# RAVEN â€” Real-time Adaptive Voice & Emotion Network

RAVEN is a specialized Desktop AI companion designed to provide a deeply human and expressive interaction experience. 

## Features
- **Hybrid AI Brain**: Seamlessly switches between Groq (Llama-3.3-70B), Gemini 2.0 Flash, and local Ollama for maximum reliability.
- **Dynamic Emotion System**: Expressive personality with real-time emotion detection and voice modulation.
- **Multilingual TTS**: Integrated Coqui TTS for natural English and Hindi (XTTS v2) speech.
- **Physical Interaction**: Capable of computer automation (typing, opening apps, hotkeys) via nut.js.
- **Ambient Awareness**: Wake-word detection (Porcupine) and vision-reporting capabilities.

## Tech Stack
- **Shell**: Electron + Vite
- **Frontend**: React + Tailwind CSS
- **Local Logic**: Node.js & Python
- **Voice**: Coqui TTS + Porcupine Wake-Word

## Development
1. Install dependencies: `npm install`
2. Set up Python environment: `python -m venv venv`
3. Install Python requirements: `source venv/bin/activate; pip install -r src/python/requirements.txt`
4. Run development mode: `npm run dev`

---
*Created by aryxn-builds*
