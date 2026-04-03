import React from 'react'

export default function MiniOrb({ emotion = 'neutral', onClick }) {
  return (
    <div className="w-full h-full flex items-center justify-center" style={{ background: 'transparent' }}>
      <button
        onClick={onClick}
        className={`mini-orb orb-${emotion} flex items-center justify-center shadow-2xl hover:scale-110 transition-transform`}
        title="Click to expand RAVEN"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="white" opacity="0.9">
          <circle cx="12" cy="12" r="4" />
          <circle cx="8" cy="10" r="1.5" />
          <circle cx="16" cy="10" r="1.5" />
        </svg>
      </button>
    </div>
  )
}
