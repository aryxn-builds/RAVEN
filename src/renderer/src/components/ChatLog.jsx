import React, { useRef, useEffect } from 'react'

export default function ChatLog({ messages, streamingText, isTyping }) {
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingText])

  const formatTime = (ts) => {
    const d = new Date(ts)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="flex-1 overflow-y-auto px-3 py-2 space-y-3">
      {messages.map((msg) => (
        <div key={msg.id} className={`fade-in flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-[85%] px-4 py-3 ${msg.role === 'user' ? 'msg-user' : 'msg-raven'}`}>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
            <div className="flex items-center justify-between mt-2 gap-2">
              <span className="text-[10px] text-raven-muted">{formatTime(msg.timestamp)}</span>
              {msg.emotion && msg.role === 'raven' && (
                <span className={`emotion-badge emotion-${msg.emotion}`}>
                  {msg.emotion}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}

      {/* Streaming response */}
      {isTyping && streamingText && (
        <div className="fade-in flex justify-start">
          <div className="max-w-[85%] px-4 py-3 msg-raven">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {streamingText.replace(/\[EMOTION:\s*\w+\]/gi, '').replace(/\[SUGGEST:.*?\]/gi, '')}
            </p>
          </div>
        </div>
      )}

      {/* Typing indicator */}
      {isTyping && !streamingText && (
        <div className="flex justify-start fade-in">
          <div className="px-4 py-3 msg-raven flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-raven-purple typing-dot" />
            <div className="w-2 h-2 rounded-full bg-raven-purple typing-dot" />
            <div className="w-2 h-2 rounded-full bg-raven-purple typing-dot" />
          </div>
        </div>
      )}

      <div ref={endRef} />
    </div>
  )
}
