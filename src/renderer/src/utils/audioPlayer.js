class AudioPlayer {
  constructor() {
    this.queue = []
    this.isPlaying = false
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
    this.currentSource = null
  }

  // Play filler sound from the TTS server
  async playFiller(emotion, type = 'hmm') {
    try {
      const response = await fetch(`http://localhost:5500/filler?emotion=${emotion}&type=${type}`)
      if (!response.ok) return
      
      const arrayBuffer = await response.arrayBuffer()
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer)
      
      await this.playBuffer(audioBuffer)
    } catch (err) {
      console.warn('Filler playback failed', err)
    }
  }

  // Speak main text
  async speak(text, emotion = 'neutral', whisper = false) {
    if (!text || text.trim() === '') return

    this.queue.push({ text, emotion, whisper })
    if (!this.isPlaying) {
      this.processQueue()
    }
  }

  async processQueue() {
    if (this.queue.length === 0) {
      this.isPlaying = false
      return
    }

    this.isPlaying = true
    const { text, emotion, whisper } = this.queue.shift()

    try {
      // Natural filler sounds logic
      const wordCount = text.split(' ').length
      if (wordCount > 50) {
        await this.playFiller(emotion, 'think')
      } else if (wordCount > 20 && Math.random() > 0.7) {
        await this.playFiller(emotion, 'hmm')
      }

      // Synthesize main text
      const response = await fetch('http://localhost:5500/synthesize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text, emotion, whisper })
      })

      if (!response.ok) throw new Error('Network error doing synthesis')

      const arrayBuffer = await response.arrayBuffer()
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer)

      await this.playBuffer(audioBuffer)
    } catch (err) {
      console.warn('Speech synthesis failed:', err, 'Falling back to native browser synthesis.')
      // Fallback
      await this.playNativeTTS(text, emotion)
    }

    // Continue queue
    this.processQueue()
  }

  playBuffer(audioBuffer) {
    return new Promise((resolve) => {
      // Create source
      this.currentSource = this.audioContext.createBufferSource()
      this.currentSource.buffer = audioBuffer

      // Connect to output
      this.currentSource.connect(this.audioContext.destination)
      this.currentSource.onended = () => {
        this.currentSource = null
        resolve()
      }

      this.currentSource.start(0)
    })
  }

  playNativeTTS(text, emotion) {
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text)
      
      const voices = window.speechSynthesis.getVoices()
      // try to find a female English voice, Microsoft Zira or Google UK English Female
      const preferredVoices = voices.filter(v => 
        (v.name.includes('Zira') || v.name.includes('Female')) && v.lang.startsWith('en')
      )
      if (preferredVoices.length > 0) {
        utterance.voice = preferredVoices[0]
      }

      utterance.rate = 1.0
      utterance.pitch = 1.0

      if (emotion === 'happy' || emotion === 'excited') utterance.pitch = 1.2
      if (emotion === 'sad') utterance.pitch = 0.8

      utterance.onend = resolve
      utterance.onerror = resolve

      window.speechSynthesis.speak(utterance)
    })
  }

  stop() {
    this.queue = []
    if (this.currentSource) {
      this.currentSource.stop()
      this.currentSource = null
    }
    this.isPlaying = false
  }
}

export const ravenAudio = new AudioPlayer()
