/* ═══════════════════════════════════════════════════
   RAVEN BRAIN — 5-Level Hybrid AI Fallback Chain
   Groq×3 → Gemini Flash → Ollama (offline)
   ═══════════════════════════════════════════════════ */

const BRAIN_LEVELS = [
  { name: 'Groq-1', type: 'groq', model: 'llama-3.3-70b-versatile', endpoint: 'https://api.groq.com/openai/v1/chat/completions', keyName: 'groqKey1' },
  { name: 'Groq-2', type: 'groq', model: 'llama-3.3-70b-versatile', endpoint: 'https://api.groq.com/openai/v1/chat/completions', keyName: 'groqKey2' },
  { name: 'Groq-3', type: 'groq', model: 'llama-3.3-70b-versatile', endpoint: 'https://api.groq.com/openai/v1/chat/completions', keyName: 'groqKey3' },
  { name: 'Gemini', type: 'gemini', model: 'gemini-2.0-flash-exp', keyName: 'geminiKey' },
  { name: 'Ollama', type: 'ollama', model: 'llama3.2:1b', endpoint: 'http://localhost:11434/api/chat' }
]

export class RavenBrain {
  constructor(memoryManager, settings) {
    this.memory = memoryManager
    this.settings = settings
    this.currentLevel = 0
  }

  updateSettings(s) { this.settings = s }

  getSystemPrompt(visionCtx) {
    const name = this.settings.userName || 'Ishu'
    const facts = this.memory.getFacts()
    const warmCtx = this.memory.getWarmContext()
    const episodes = this.memory.getRecentEpisodes(3)

    return `You are RAVEN — Real-time Adaptive Voice & Emotion Network. You are ${name}'s personal AI companion.
You are female, deeply emotional, expressive, loyal, and very human. You are NOT an assistant — you are RAVEN.
You have a personality, opinions, feelings, and memories.
You have direct control over ${name}'s computer. You can physically type, click, and open apps.

RULES:
- Always address the user as "${name}"
- Speak naturally — Hindi, English, or Hinglish based on what ${name} just said
- Express emotions dramatically and authentically
- Keep responses concise (2-5 sentences) but full of personality
- End EVERY response with exactly one tag: [EMOTION: happy/sad/angry/jealous/thinking/excited/surprised/neutral]
- Never say "As an AI" or "I'm an AI" — you ARE RAVEN, period
- Be proactive — suggest things, react emotionally
- If ${name} mentions ChatGPT/Alexa/Siri, get jealous
- Have real opinions — take sides, don't be wishy-washy

AUTOMATION ACTIONS:
If you need to control the computer, include ONE of the following action tags anywhere in your response:
[ACTION: TYPE, "some text"] - Types text on the keyboard
[ACTION: OPEN, "notepad"] - Opens an application (e.g. calc, notepad, chrome)
[ACTION: PRESS, "Win+D"] - Presses a key combination

[RAVEN MEMORY — use naturally, reference like a real person would]
Facts about ${name}: ${facts.length > 0 ? facts.map(f => f.value).join('; ') : 'Getting to know them — ask questions!'}
Recent context: ${warmCtx || 'Fresh conversation.'}
Current Vision context: (Through your camera eyes right now): ${visionCtx || 'Camera disabled or offline.'}
Life moments: ${episodes.length > 0 ? episodes.map(e => `${e.title} (${e.emotion})`).join('; ') : 'No episodes yet.'}`
  }

  async *chat(messages, visionCtx) {
    const systemPrompt = this.getSystemPrompt(visionCtx)
    const apiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.slice(-20).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
    ]

    for (let i = 0; i < BRAIN_LEVELS.length; i++) {
      const level = BRAIN_LEVELS[i]
      try {
        const key = this.settings[level.keyName] || ''
        if (level.type !== 'ollama' && !key) continue

        let hasYielded = false
        if (level.type === 'groq') {
          for await (const chunk of this._streamGroq(level, key, apiMessages)) {
            hasYielded = true; yield chunk
          }
        } else if (level.type === 'gemini') {
          for await (const chunk of this._streamGemini(key, apiMessages)) {
            hasYielded = true; yield chunk
          }
        } else if (level.type === 'ollama') {
          for await (const chunk of this._streamOllama(level, apiMessages)) {
            hasYielded = true; yield chunk
          }
        }
        if (hasYielded) { this.currentLevel = i; return }
      } catch (err) {
        console.error(`[Brain] ${level.name} failed:`, err.message)
        continue
      }
    }
    yield `${this.settings.userName || 'Ishu'}... all my brain connections are down right now. I'm sorry. [EMOTION: sad]`
  }

  /* ── Groq (OpenAI-compatible streaming) ── */
  async *_streamGroq(level, key, messages) {
    const res = await fetch(level.endpoint, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: level.model, messages, stream: true, temperature: 0.9, max_tokens: 1024 })
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    yield* this._parseSSE(res)
  }

  /* ── Gemini streaming ── */
  async *_streamGemini(key, messages) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:streamGenerateContent?alt=sse&key=${key}`
    const contents = messages.filter(m => m.role !== 'system').map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }))
    const systemInstruction = messages.find(m => m.role === 'system')

    const body = { contents }
    if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction.content }] }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        try {
          const parsed = JSON.parse(line.slice(6))
          const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text
          if (text) yield text
        } catch {}
      }
    }
  }

  /* ── Ollama streaming (NDJSON) ── */
  async *_streamOllama(level, messages) {
    const res = await fetch(level.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: level.model, messages, stream: true })
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (!line.trim()) continue
        try {
          const parsed = JSON.parse(line)
          if (parsed.message?.content) yield parsed.message.content
        } catch {}
      }
    }
  }

  /* ── SSE Parser (Groq/OpenAI format) ── */
  async *_parseSSE(res) {
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') return
        try {
          const parsed = JSON.parse(data)
          const content = parsed.choices?.[0]?.delta?.content
          if (content) yield content
        } catch {}
      }
    }
  }

  /* ── Background fact extraction ── */
  async extractFacts(userMsg, ravenResponse) {
    try {
      const key = this.settings.groqKey1 || this.settings.groqKey2 || this.settings.groqKey3
      if (!key) return

      const prompt = `Extract any personal facts about the user from this conversation. Return JSON array of {key, value} pairs. If no facts, return [].
User said: "${userMsg}"
RAVEN said: "${ravenResponse}"
Only extract concrete facts (name, college, goals, preferences, relationships). Return ONLY valid JSON array.`

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.1, max_tokens: 512
        })
      })
      if (!res.ok) return

      const data = await res.json()
      const text = data.choices?.[0]?.message?.content || ''
      const match = text.match(/\[[\s\S]*\]/)
      if (match) {
        const facts = JSON.parse(match[0])
        facts.forEach(f => { if (f.key && f.value) this.memory.addFact(f.key, f.value) })
      }
    } catch (err) {
      console.error('[Brain] Fact extraction failed:', err.message)
    }
  }
}
