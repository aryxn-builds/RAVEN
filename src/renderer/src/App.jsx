import React, { useState, useEffect, useRef, useCallback } from 'react'
import HUD from './components/HUD'
import MiniOrb from './components/MiniOrb'
import { EMOTIONS } from './utils/emotionConfig'
import { ravenAudio } from './utils/audioPlayer'
import { useCamera } from './hooks/useCamera'

export default function App() {
  const [messages, setMessages] = useState([])
  const [emotion, setEmotion] = useState('neutral')
  const [isOrbMode, setIsOrbMode] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [settings, setSettings] = useState({})
  const streamRef = useRef('')

  const { videoRef } = useCamera(settings)

  useEffect(() => {
    // Load settings
    window.raven.getSettings().then(s => setSettings(s))

    // Listen for streaming chunks
    const offChunk = window.raven.onResponseChunk((chunk) => {
      streamRef.current += chunk
      setStreamingText(streamRef.current)
    })

    // Listen for complete responses
    const offDone = window.raven.onResponseDone((data) => {
      // Extract ACTION tags
      const rawContent = data.content
      const actionMatch = rawContent.match(/\[ACTION:\s*(.+?)\]/i)
      if (actionMatch && window.raven.triggerAction) {
        window.raven.triggerAction(actionMatch[0])
      }

      // Clean the text for UI and TTS
      const cleanContent = rawContent.replace(/\[ACTION:.*?\]/gi, '').trim()

      const newMsg = {
        id: Date.now().toString(),
        role: 'raven',
        content: cleanContent,
        emotion: data.emotion,
        suggestions: data.suggestions || [],
        timestamp: Date.now()
      }
      setMessages(prev => [...prev, newMsg])
      setEmotion(data.emotion || 'neutral')
      setIsTyping(false)
      setStreamingText('')
      streamRef.current = ''

      // Speak if not muted
      if (!isMuted) speak(cleanContent, data.emotion)
    })

    // Startup greeting
    const offStartup = window.raven.onStartup((data) => {
      const greetMsg = {
        id: 'startup',
        role: 'raven',
        content: `${data.greeting} I'm RAVEN, and I'm fully online. What are we doing today?`,
        emotion: 'happy',
        suggestions: ['Tell me about your day', 'What should I work on?'],
        timestamp: Date.now()
      }
      setMessages([greetMsg])
      setEmotion('happy')
      if (!isMuted) speak(greetMsg.content, 'happy')
    })

    // Mute changes
    const offMute = window.raven.onMuteChanged((muted) => setIsMuted(muted))

    return () => { offChunk(); offDone(); offStartup(); offMute() }
  }, [isMuted])

  const speak = useCallback((text, emo = 'neutral') => {
    if (isMuted) return
    ravenAudio.stop()
    // We check whisper state via a global variable or ref, but we will pass it 
    // down. For now default to false. MicButton will update window.isWhispering.
    const isWhispering = window.isWhispering || false

    // Clean text of bracket tags
    const cleanText = text.replace(/\[.*?\]/g, '')
    ravenAudio.speak(cleanText, emo, isWhispering)
  }, [isMuted])

  const sendMessage = useCallback(async (text) => {
    if (!text.trim()) return
    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim(),
      timestamp: Date.now()
    }
    setMessages(prev => [...prev, userMsg])
    setIsTyping(true)
    streamRef.current = ''
    setStreamingText('')

    await window.raven.sendMessage(text.trim())
  }, [])

  const handleSuggestionClick = useCallback((suggestion) => {
    sendMessage(suggestion)
  }, [sendMessage])

  if (isOrbMode) {
    return (
      <>
        <video ref={videoRef} style={{ display: 'none' }} autoPlay playsInline muted />
        <MiniOrb emotion={emotion} onClick={() => setIsOrbMode(false)} />
      </>
    )
  }

  return (
    <>
      <video ref={videoRef} style={{ display: 'none' }} autoPlay playsInline muted />
      <HUD
        messages={messages}
        emotion={emotion}
        isTyping={isTyping}
        isMuted={isMuted}
        streamingText={streamingText}
        showSettings={showSettings}
        settings={settings}
        onSend={sendMessage}
        onSuggestionClick={handleSuggestionClick}
        onToggleMute={() => setIsMuted(!isMuted)}
        onToggleSettings={() => setShowSettings(!showSettings)}
        onToggleOrb={() => setIsOrbMode(true)}
        onSettingsChange={(newS) => {
          setSettings(newS)
          window.raven.saveSettings(newS)
        }}
      />
    </>
  )
}
