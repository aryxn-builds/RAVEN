import React, { useMemo } from 'react'
import { AVATAR_EXPRESSIONS } from '../utils/emotionConfig'

export default function Avatar({ emotion = 'neutral', size = 120 }) {
  const expr = useMemo(() => AVATAR_EXPRESSIONS[emotion] || AVATAR_EXPRESSIONS.neutral, [emotion])

  const browRotateL = expr.browRotate || 0
  const browRotateR = -(expr.browRotate || 0)
  const pupilX = expr.pupilX || 0
  const pupilY = expr.pupilY || 0

  return (
    <div className="avatar-container avatar-idle flex justify-center" style={{ width: size, height: size + 20 }}>
      <svg viewBox="0 0 200 220" width={size} height={size + 20} xmlns="http://www.w3.org/2000/svg">
        {/* Hair background */}
        <ellipse cx="100" cy="85" rx="72" ry="78" fill="#1a1a2e" />
        <path d="M 28 85 Q 28 30 100 25 Q 172 30 172 85 L 172 120 Q 175 160 160 180 L 40 180 Q 25 160 28 120 Z"
          fill="#12121f" />
        {/* Hair strands */}
        <path d="M 45 50 Q 60 20 100 18 Q 140 20 155 50" stroke="#2a2a45" strokeWidth="3" fill="none" />
        <path d="M 35 70 Q 50 30 100 25 Q 150 30 165 70" stroke="#1e1e35" strokeWidth="4" fill="none" />

        {/* Face */}
        <ellipse cx="100" cy="115" rx="58" ry="68" fill="#f0dcc8" />
        <ellipse cx="100" cy="115" rx="58" ry="68" fill="url(#faceGrad)" />

        {/* Blush */}
        <circle cx="62" cy="130" r="12"
          fill={`rgba(240, 150, 150, ${expr.blushOpacity})`}
          style={{ transition: 'fill 0.5s ease' }} />
        <circle cx="138" cy="130" r="12"
          fill={`rgba(240, 150, 150, ${expr.blushOpacity})`}
          style={{ transition: 'fill 0.5s ease' }} />

        {/* Left Eye Group */}
        <g style={{ transform: `scaleY(${expr.eyeScale})`, transformOrigin: '75px 108px', transition: 'transform 0.4s ease' }}>
          <ellipse cx="75" cy="108" rx="15" ry="11" fill="white" />
          <circle cx={75 + pupilX} cy={108 + pupilY} r="7" fill="#2d1b4e"
            style={{ transition: 'cx 0.3s, cy 0.3s' }} />
          <circle cx={75 + pupilX} cy={108 + pupilY} r="4" fill="#0a0a0f"
            style={{ transition: 'cx 0.3s, cy 0.3s' }} />
          <circle cx={73 + pupilX} cy={106 + pupilY} r="2" fill="white" opacity="0.8" />
          {/* Eyelid line */}
          <path d="M 60 102 Q 75 98 90 102" stroke="#c4a882" strokeWidth="1.5" fill="none" />
        </g>

        {/* Right Eye Group */}
        <g style={{ transform: `scaleY(${expr.eyeScale})`, transformOrigin: '125px 108px', transition: 'transform 0.4s ease' }}>
          <ellipse cx="125" cy="108" rx="15" ry="11" fill="white" />
          <circle cx={125 + pupilX} cy={108 + pupilY} r="7" fill="#2d1b4e"
            style={{ transition: 'cx 0.3s, cy 0.3s' }} />
          <circle cx={125 + pupilX} cy={108 + pupilY} r="4" fill="#0a0a0f"
            style={{ transition: 'cx 0.3s, cy 0.3s' }} />
          <circle cx={123 + pupilX} cy={106 + pupilY} r="2" fill="white" opacity="0.8" />
          <path d="M 110 102 Q 125 98 140 102" stroke="#c4a882" strokeWidth="1.5" fill="none" />
        </g>

        {/* Eyebrows */}
        <path d="M 58 96 Q 75 90 92 94"
          stroke="#1a1a2e" strokeWidth="2.5" fill="none" strokeLinecap="round"
          style={{
            transform: `translateY(${expr.browY}px) rotate(${browRotateL}deg)`,
            transformOrigin: '75px 93px',
            transition: 'transform 0.4s ease'
          }} />
        <path d="M 108 94 Q 125 90 142 96"
          stroke="#1a1a2e" strokeWidth="2.5" fill="none" strokeLinecap="round"
          style={{
            transform: `translateY(${expr.browY}px) rotate(${browRotateR}deg)`,
            transformOrigin: '125px 93px',
            transition: 'transform 0.4s ease'
          }} />

        {/* Nose */}
        <path d="M 97 118 Q 100 128 97 133 Q 100 136 103 133 Q 100 128 103 118"
          stroke="#d4b89c" strokeWidth="1" fill="none" />

        {/* Mouth */}
        {expr.mouthOpen ? (
          <ellipse cx="100" cy="148" rx="12" ry="8" fill="#c45555" stroke="#b04040" strokeWidth="1"
            style={{ transition: 'all 0.4s ease' }} />
        ) : (
          <path
            d={`M 82 148 Q 100 ${148 + expr.mouthCurve} 118 148`}
            stroke="#c47373" strokeWidth="2.5" fill="none" strokeLinecap="round"
            style={{ transition: 'd 0.4s ease' }} />
        )}

        {/* Lower lip hint for smile */}
        {expr.mouthCurve > 5 && (
          <path d={`M 86 150 Q 100 ${155 + expr.mouthCurve * 0.3} 114 150`}
            stroke="#d49090" strokeWidth="1" fill="none" opacity="0.5" />
        )}

        {/* Gradient definitions */}
        <defs>
          <radialGradient id="faceGrad" cx="50%" cy="40%">
            <stop offset="0%" stopColor="rgba(255,220,200,0.1)" />
            <stop offset="100%" stopColor="rgba(200,170,140,0.05)" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  )
}
