import { useEffect, useRef, useState } from 'react'
import { FilesetResolver, FaceLandmarker, GestureRecognizer } from '@mediapipe/tasks-vision'

export function useCamera(settings) {
  const videoRef = useRef(null)
  const isEnabled = settings?.cameraEnabled
  const [visionReport, setVisionReport] = useState('Camera initialization pending...')
  
  const faceLandmarkerRef = useRef(null)
  const gestureRecognizerRef = useRef(null)
  const animFrameRef = useRef(null)
  const lastUpdateRef = useRef(0)

  useEffect(() => {
    if (!isEnabled) {
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop())
        videoRef.current.srcObject = null
      }
      return
    }

    let isSubscribed = true

    async function initMediaPipe() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        )
        
        faceLandmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
            delegate: "GPU"
          },
          outputFaceBlendshapes: true,
          runningMode: "VIDEO",
          numFaces: 1
        })

        gestureRecognizerRef.current = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO"
        })

        if (!isSubscribed) return

        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.addEventListener('loadeddata', predictWebcam)
        }
      } catch (err) {
        console.warn('MediaPipe Init Error', err)
      }
    }

    async function predictWebcam() {
      const video = videoRef.current
      if (!video) return

      const startTimeMs = performance.now()
      let reportStr = ''

      // 1. Gesture
      if (gestureRecognizerRef.current) {
        const gestureResults = gestureRecognizerRef.current.recognizeForVideo(video, startTimeMs)
        if (gestureResults.gestures.length > 0) {
          const gestureName = gestureResults.gestures[0][0].categoryName
          if (gestureName !== 'None') {
            reportStr += `User is showing hand gesture: ${gestureName}. `
          }
        }
      }

      // 2. Face
      if (faceLandmarkerRef.current) {
        const faceResults = faceLandmarkerRef.current.detectForVideo(video, startTimeMs)
        if (faceResults.faceBlendshapes.length > 0) {
          const shapes = faceResults.faceBlendshapes[0].categories
          const smileLeft = shapes.find(s => s.categoryName === 'mouthSmileLeft')?.score || 0
          const smileRight = shapes.find(s => s.categoryName === 'mouthSmileRight')?.score || 0
          const eyeBlink = shapes.find(s => s.categoryName === 'eyeBlinkLeft')?.score || 0

          let state = 'User is looking at the screen.'
          if (smileLeft > 0.4 || smileRight > 0.4) state = 'User is smiling.'
          if (eyeBlink > 0.6) state = 'User is blinking.'
          
          reportStr += state
        } else {
          reportStr += 'User is not currently visible.'
        }
      }

      // Limit IPC reports to once per 2 seconds
      if (startTimeMs - lastUpdateRef.current > 2000) {
        setVisionReport(reportStr)
        window.raven.reportVision(reportStr)
        lastUpdateRef.current = startTimeMs
      }

      if (isEnabled && isSubscribed) {
        animFrameRef.current = requestAnimationFrame(predictWebcam)
      }
    }

    initMediaPipe()

    return () => {
      isSubscribed = false
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop())
      }
    }
  }, [isEnabled])

  return { videoRef, visionReport }
}
