import React, { useState, useRef, useCallback } from 'react'
import Avatar from './Avatar'
import ChatLog from './ChatLog'
import MicButton from './MicButton'
import SuggestionPills from './SuggestionPills'
import Settings from './Settings'

export default function HUD({
  messages, emotion, isTyping, isMuted, streamingText, showSettings, settings,
  onSend, onSuggestionClick, onToggleMute, onToggleSettings, onToggleOrb, onSettingsChange
}) {
  const [inputText, setInputText] = useState('')
  const inputRef = useRef(null)

  const handleSubmit = useCallback((e) => {
    e?.preventDefault()
    if (!inputText.trim()) return
    onSend(inputText)
    setInputText('')
    inputRef.current?.focus()
  }, [inputText, onSend])

  const handleVoiceTranscript = useCallback((text) => {
    onSend(text)
  }, [onSend])

  const lastRavenMsg = [...messages].reverse().find(m => m.role === 'raven')

  return (
    <div className="w-full h-full flex flex-col glass glow-purple relative overflow-hidden">
      {/* ── Drag Region / Header ── */}
      <div className="drag-region flex items-center justify-between px-4 py-3 border-b border-raven-border/30">
        <div className="no-drag flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-raven-purple animate-pulse" />
          <span className="font-display font-bold text-sm tracking-wider text-glow">RAVEN</span>
        </div>
        <div className="no-drag flex items-center gap-2">
          <button onClick={onToggleSettings}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-raven-muted hover:text-raven-text hover:bg-white/5 transition-all">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
          </button>
          <button onClick={onToggleOrb}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-raven-muted hover:text-raven-text hover:bg-white/5 transition-all"
            title="Minimize to orb">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Avatar + Emotion ── */}
      <div className="flex flex-col items-center py-4 border-b border-raven-border/20">
        <Avatar emotion={emotion} size={100} />
        <div className="mt-2 flex items-center gap-2">
          <span className={`emotion-badge emotion-${emotion}`}>{emotion}</span>
        </div>
      </div>

      {/* ── Chat Log ── */}
      <ChatLog messages={messages} streamingText={streamingText} isTyping={isTyping} />

      {/* ── Suggestion Pills ── */}
      {lastRavenMsg?.suggestions?.length > 0 && (
        <SuggestionPills suggestions={lastRavenMsg.suggestions} onClick={onSuggestionClick} />
      )}

      {/* ── Input Area ── */}
      <div className="px-3 py-3 border-t border-raven-border/20 space-y-3">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Talk to RAVEN...`}
            className="raven-input flex-1 px-4 py-2.5 text-sm text-raven-text placeholder:text-raven-muted/50"
            disabled={isTyping}
          />
          <button type="submit" disabled={isTyping || !inputText.trim()}
            className="raven-btn px-4 py-2.5 text-sm disabled:opacity-30 disabled:cursor-not-allowed">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </form>

        <MicButton onTranscript={handleVoiceTranscript} isMuted={isMuted} onToggleMute={onToggleMute} />
      </div>

      {/* ── Settings Overlay ── */}
      {showSettings && (
        <Settings
          settings={settings}
          onChange={onSettingsChange}
          onClose={onToggleSettings}
        />
      )}
    </div>
  )
}
