/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        raven: {
          purple: '#7F77DD',
          ember: '#D85A30',
          teal: '#0F6E56',
          dark: '#0A0A0F',
          card: 'rgba(15, 15, 25, 0.85)',
          border: 'rgba(127, 119, 221, 0.2)',
          glow: 'rgba(127, 119, 221, 0.15)',
          text: '#E8E6F0',
          muted: '#8A8599'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'sans-serif']
      },
      animation: {
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
        'breathe': 'breathe 4s ease-in-out infinite',
        'blink': 'blink 4s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'orb-pulse': 'orbPulse 2s ease-in-out infinite'
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(127, 119, 221, 0.1)' },
          '50%': { boxShadow: '0 0 40px rgba(127, 119, 221, 0.25)' }
        },
        breathe: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.015)' }
        },
        blink: {
          '0%, 90%, 100%': { transform: 'scaleY(1)' },
          '95%': { transform: 'scaleY(0.1)' }
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' }
        },
        orbPulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.9' },
          '50%': { transform: 'scale(1.08)', opacity: '1' }
        }
      }
    }
  },
  plugins: []
}
