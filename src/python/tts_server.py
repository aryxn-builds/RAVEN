import os
import io
import wave
import numpy as np
import librosa
import soundfile as sf
from flask import Flask, request, send_file
from flask_cors import CORS
from TTS.api import TTS
from langdetect import detect

app = Flask(__name__)
CORS(app)

print("Loading Coqui TTS Models... this may take some time.")
# English VITS
en_tts = TTS("tts_models/en/ljspeech/vits")
# Hindi XTTS v2
hi_tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2")

# We need a reference audio for XTTS_v2. We'll generate one using VITS if it doesn't exist.
REF_WAV_PATH = "ref_speaker.wav"
if not os.path.exists(REF_WAV_PATH):
    print("Generating reference wav for XTTS...")
    en_tts.tts_to_file(text="Hi there, I am your personal AI assistant Raven. I am online and ready.", file_path=REF_WAV_PATH)

print("Models loaded successfully.")

def apply_emotion_params(y, sr, rate, pitch, volume):
    # Adjust pitch
    if pitch != 1.0:
        n_steps = 12 * np.log2(pitch) # Approximate pitch shift in semitones
        y = librosa.effects.pitch_shift(y, sr=sr, n_steps=n_steps)
    
    # Adjust rate (time stretch)
    if rate != 1.0:
        y = librosa.effects.time_stretch(y, rate=rate)
    
    # Adjust volume
    if volume != 1.0:
        y = y * volume
    
    return y

@app.route('/synthesize', methods=['POST'])
def synthesize():
    data = request.json
    text = data.get('text', '')
    if not text.strip():
        return "No text provided", 400

    print(f"Synthesizing: {text}")

    try:
        lang = detect(text)
    except:
        lang = 'en'

    # Emotion params
    emotion = data.get('emotion', 'neutral').lower()
    rate = 1.0
    pitch = 1.0
    volume = 1.0

    if emotion == 'happy':
        rate = 1.1
        pitch = 1.05
    elif emotion == 'excited':
        rate = 1.2
        pitch = 1.10
    elif emotion == 'sad':
        rate = 0.85
        pitch = 0.92
    elif emotion == 'angry':
        rate = 1.05
        pitch = 0.95
        volume = 1.10
    elif emotion == 'thinking':
        rate = 0.9
        if not text.lower().startswith("hmm"):
            text = "hmm... " + text
    elif emotion == 'jealous':
        rate = 0.95
        pitch = 1.0 # cold flat tone

    # Apply whisper param if needed
    if data.get('whisper'):
        volume = 0.3

    # Route based on language
    try:
        if lang == 'hi':
            print("Using XTTS v2 for Hindi")
            wav = hi_tts.tts(text=text, speaker_wav=REF_WAV_PATH, language="hi")
            sr = 24000
        else:
            print("Using VITS for English")
            wav = en_tts.tts(text=text)
            sr = 22050
    except Exception as e:
        print(f"TTS generation error: {e}")
        # fallback to English
        wav = en_tts.tts(text=text)
        sr = 22050

    wav_np = np.array(wav, dtype=np.float32)

    # Apply acoustic adjustments based on emotion
    wav_np = apply_emotion_params(wav_np, sr, rate, pitch, volume)

    # Convert to bytes
    byte_io = io.BytesIO()
    sf.write(byte_io, wav_np, sr, format='WAV', subtype='PCM_16')
    byte_io.seek(0)

    return send_file(byte_io, mimetype='audio/wav')

@app.route('/filler', methods=['GET'])
def filler():
    emotion = request.args.get('emotion', 'neutral').lower()
    type_ = request.args.get('type', 'hmm').lower() # hmm or think
    
    text = "hmm..." if type_ == 'hmm' else "let me think..."

    wav = en_tts.tts(text=text)
    sr = 22050

    wav_np = np.array(wav, dtype=np.float32)
    # Give it a softer, slower sound for fillers
    wav_np = apply_emotion_params(wav_np, sr, 0.8, 0.95, 0.8)

    byte_io = io.BytesIO()
    sf.write(byte_io, wav_np, sr, format='WAV', subtype='PCM_16')
    byte_io.seek(0)
    return send_file(byte_io, mimetype='audio/wav')

if __name__ == '__main__':
    # Force cpu if needed, or rely on torch defaults.
    app.run(host='0.0.0.0', port=5500, debug=False)
