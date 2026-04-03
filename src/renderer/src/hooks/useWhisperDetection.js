import { useEffect, useRef, useState } from 'react'

export function useWhisperDetection() {
  const [isWhispering, setIsWhispering] = useState(false)
  const [volume, setVolume] = useState(0)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const streamRef = useRef(null)
  const sourceRef = useRef(null)
  const reqFrameRef = useRef(null)

  useEffect(() => {
    async function initAudio() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        streamRef.current = stream
        
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)()
        analyserRef.current = audioContextRef.current.createAnalyser()
        analyserRef.current.fftSize = 512
        
        sourceRef.current = audioContextRef.current.createMediaStreamSource(stream)
        sourceRef.current.connect(analyserRef.current)

        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)

        const checkVolume = () => {
          analyserRef.current.getByteFrequencyData(dataArray)
          let sum = 0
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i]
          }
          const avgVolume = sum / dataArray.length
          setVolume(avgVolume)

          // Threshold for whispering: very low volume
          // Normal speech usually > 20, whisper often 5-15
          if (avgVolume > 2 && avgVolume < 15) {
            setIsWhispering(true)
            window.isWhispering = true
          } else if (avgVolume >= 15) {
            setIsWhispering(false)
            window.isWhispering = false
          }

          reqFrameRef.current = requestAnimationFrame(checkVolume)
        }

        checkVolume()
      } catch (err) {
        console.warn('Microphone access denied or error for whisper detection:', err)
      }
    }

    initAudio()

    return () => {
      if (reqFrameRef.current) cancelAnimationFrame(reqFrameRef.current)
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
      if (audioContextRef.current) audioContextRef.current.close()
    }
  }, [])

  return { isWhispering, volume }
}
