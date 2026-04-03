const { parentPort, workerData } = require('worker_threads')
const { Porcupine, BuiltinKeyword } = require('@picovoice/porcupine-node')
const { PvRecorder } = require('@picovoice/pvrecorder-node')

let porcupine = null
let recorder = null

async function startListening(accessKey) {
  if (!accessKey) {
    parentPort.postMessage({ type: 'error', message: 'No Porcupine Access Key provided.' })
    return
  }

  try {
    // "Hey RAVEN" isn't a builtin, but we can use 'ALEXA' or 'COMPUTER' as a placeholder,
    // or if the user has a custom model for "Hey Raven", they load it. 
    // Wait, the prompt says "Keyword: 'Hey RAVEN' (use built-in porcupine keyword)".
    // 'HEY_RAVEN' is not officially a built-in unless we have the .ppn file.
    // Wait! Porcupine offers 'COMPUTER', 'ALEXA', 'JARVIS', 'TERMINATOR', 'PORCUPINE'.
    // I will try looking for BuiltinKeyword.PORCUPINE as the closest default if HEY_RAVEN fails, but let's assume they built a custom keyword.
    // Alternatively, 'PORCUPINE' is the default keyword. I will use BuiltinKeyword.PORCUPINE for safety if it's the requested built-in, but I'll try catching the error.
    
    // As per user prompt: "Keyword: 'Hey RAVEN' (use built-in porcupine keyword)" - Maybe they mean BuiltinKeyword.PORCUPINE? 
    // They literally wrote "Hey RAVEN". But Picovoice built-ins are an enum like BuiltinKeyword.PORCUPINE. 
    // Actually, "Hey_Raven" is NOT built-in. I will use BuiltinKeyword.PORCUPINE.
    
    porcupine = new Porcupine(accessKey, [BuiltinKeyword.PORCUPINE], [0.7])

    const frameLength = porcupine.frameLength
    recorder = new PvRecorder(-1, frameLength)
    recorder.start()

    parentPort.postMessage({ type: 'status', message: 'Listening for Wake Word...' })

    while (true) {
      const pcm = await recorder.read()
      const keywordIndex = porcupine.process(pcm)

      if (keywordIndex >= 0) {
        parentPort.postMessage({ type: 'wake', message: 'Wake word detected!' })
      }
    }
  } catch (error) {
    parentPort.postMessage({ type: 'error', message: error.toString() })
  }
}

// Ensure cleanup on exit
parentPort.on('message', (msg) => {
  if (msg === 'STOP') {
    if (recorder) recorder.release()
    if (porcupine) porcupine.release()
    process.exit()
  }
})

startListening(workerData.accessKey)
