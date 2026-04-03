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

    this.stop() // Interrupt currently playing speech
    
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
      console.warn('Speech synthesis failed:', err)
      // Removed native fallback as Coqui TTS is strictly required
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


  stop() {
    this.queue = []
    if (this.currentSource) {
      try {
        this.currentSource.stop()
        this.currentSource.disconnect()
      } catch (err) {
        // Source might already be stopped
      }
      this.currentSource = null
    }
    this.isPlaying = false
  }
}

export const ravenAudio = new AudioPlayer()
