/* ═══════════════════════════════════════════════════
   RAVEN SEARCH — DuckDuckGo + Wikipedia (free, no keys)
   ═══════════════════════════════════════════════════ */

export async function searchDuckDuckGo(query) {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()

    return {
      abstract: data.AbstractText || null,
      abstractSource: data.AbstractSource || null,
      abstractURL: data.AbstractURL || null,
      answer: data.Answer || null,
      relatedTopics: (data.RelatedTopics || []).slice(0, 5).map(t => ({
        text: t.Text || '',
        url: t.FirstURL || ''
      })),
      image: data.Image || null
    }
  } catch (err) {
    console.error('[Search] DDG failed:', err.message)
    return null
  }
}

export async function searchWikipedia(title) {
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()

    return {
      title: data.title || title,
      extract: data.extract || null,
      thumbnail: data.thumbnail?.source || null,
      url: data.content_urls?.desktop?.page || null
    }
  } catch (err) {
    console.error('[Search] Wikipedia failed:', err.message)
    return null
  }
}
