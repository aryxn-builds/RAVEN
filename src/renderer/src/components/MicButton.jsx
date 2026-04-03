import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useWhisperDetection } from '../hooks/useWhisperDetection'

export default function MicButton({ onTranscript, isMuted, onToggleMute }) {
  const [isListening, setIsListening] = useState(false)
  const [interimText, setInterimText] = useState('')
  const recognitionRef = useRef(null)
  
  // Activate whisper detection hook
  const { isWhispering } = useWhisperDetection()

  const startListening = useCallback(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) return

    const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition
    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-IN' // supports Hindi + English

    recognition.onresult = (event) => {
      let interim = ''
      let final = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          final += transcript
        } else {
          interim += transcript
        }
      }
      setInterimText(interim)
      if (final.trim()) {
        onTranscript(final.trim())
        setInterimText('')
      }
    }

    recognition.onerror = (e) => {
      console.warn('Speech recognition error:', e.error)
      if (e.error !== 'no-speech') {
        setIsListening(false)
      }
    }

    recognition.onend = () => {
      // Auto-restart if still supposed to be listening
      if (isListening && recognitionRef.current) {
        try { recognition.start() } catch {}
      }
    }

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
  }, [onTranscript, isListening])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      // Wait for any final results before aborting completely if needed
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsListening(false)
    setInterimText('')
  }, [])

  const toggleListening = () => {
    if (isListening) stopListening()
    else startListening()
  }

  useEffect(() => {
    const offWake = window.raven.onWakeWordDetected(async () => {
      if (!isListening) {
        // Play a short UI sound immediately?
        startListening()
      }
    })

    return () => {
      if (recognitionRef.current) recognitionRef.current.abort()
      offWake()
    }
  }, [isListening, startListening])

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Interim transcription */}
      {interimText && (
        <div className="w-full px-3">
          <div className="glass-card px-3 py-2 text-xs text-raven-muted italic truncate">
            🎙️ {interimText}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        {/* Mic button */}
        <button
          onClick={toggleListening}
          className={`relative w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
            isListening
              ? 'bg-raven-ember shadow-lg shadow-raven-ember/30 scale-110'
              : 'glass-card hover:border-raven-purple/40'
          }`}
        >
          {isListening && (
            <span className="absolute inset-0 rounded-full bg-raven-ember/30 animate-ping" />
          )}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="8" y1="23" x2="16" y2="23" />
          </svg>
        </button>

        {/* Mute button */}
        <button
          onClick={onToggleMute}
          className={`w-10 h-10 rounded-full flex items-center justify-center glass-card transition-all ${
            isMuted ? 'text-raven-ember border-raven-ember/30' : 'text-raven-muted hover:text-raven-text'
          }`}
        >
          {isMuted ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          )}
        </button>

        {/* Status */}
        <span className="text-[10px] text-raven-muted uppercase tracking-wider">
          {isListening ? 'Listening...' : isMuted ? 'Muted' : 'Ready'}
        </span>
      </div>
    </div>
  )
}
