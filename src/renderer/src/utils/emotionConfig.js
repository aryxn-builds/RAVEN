export const EMOTIONS = {
  happy:     { color: '#FFD700', label: 'Happy',     voiceRate: 1.1,  voicePitch: 1.05 },
  sad:       { color: '#6495ED', label: 'Sad',       voiceRate: 0.85, voicePitch: 0.92 },
  angry:     { color: '#DC3232', label: 'Angry',     voiceRate: 1.05, voicePitch: 0.95 },
  jealous:   { color: '#00C896', label: 'Jealous',   voiceRate: 0.9,  voicePitch: 0.98 },
  thinking:  { color: '#7F77DD', label: 'Thinking',  voiceRate: 0.9,  voicePitch: 1.0 },
  excited:   { color: '#FFA500', label: 'Excited',   voiceRate: 1.2,  voicePitch: 1.1 },
  surprised: { color: '#FF69B4', label: 'Surprised', voiceRate: 1.1,  voicePitch: 1.08 },
  neutral:   { color: '#9696AA', label: 'Neutral',   voiceRate: 1.0,  voicePitch: 1.0 }
}

export const AVATAR_EXPRESSIONS = {
  happy:     { eyeScale: 1.05, browY: -2, mouthCurve: 12, blushOpacity: 0.3, pupilY: 0 },
  sad:       { eyeScale: 0.9,  browY: 3,  mouthCurve: -8, blushOpacity: 0,   pupilY: 2 },
  angry:     { eyeScale: 0.8,  browY: -4, mouthCurve: -3, blushOpacity: 0,   pupilY: 0,  browRotate: -12 },
  jealous:   { eyeScale: 0.95, browY: -1, mouthCurve: -2, blushOpacity: 0,   pupilY: 1,  browRotate: -6 },
  thinking:  { eyeScale: 1.0,  browY: -2, mouthCurve: 0,  blushOpacity: 0,   pupilY: -3, pupilX: -2 },
  excited:   { eyeScale: 1.15, browY: -4, mouthCurve: 15, blushOpacity: 0.4, pupilY: 0 },
  surprised: { eyeScale: 1.2,  browY: -6, mouthCurve: 8,  blushOpacity: 0.2, pupilY: 0,  mouthOpen: true },
  neutral:   { eyeScale: 1.0,  browY: 0,  mouthCurve: 3,  blushOpacity: 0.1, pupilY: 0 }
}
