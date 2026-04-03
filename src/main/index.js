import { app, BrowserWindow, Tray, Menu, ipcMain, globalShortcut, screen, nativeImage, shell } from 'electron'
import { join } from 'path'
import { RavenBrain } from './brain.js'
import { MemoryManager } from './memory.js'
import { searchDuckDuckGo, searchWikipedia } from './search.js'
import { SystemAction } from './automation.js'
import { Key } from '@nut-tree-fork/nut-js'

let mainWindow = null
let tray = null
let isOrbMode = false
let isMuted = false
let brain = null
let memory = null
let ttsServerProcess = null
let wakeWorker = null

/* ── Settings (simple JSON file) ── */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { spawn } from 'child_process'
import { Worker } from 'worker_threads'

const DATA_DIR = join(app.getPath('userData'), 'raven-data')
const SETTINGS_PATH = join(DATA_DIR, 'settings.json')

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
}

const DEFAULT_SETTINGS = {
  ravenName: 'RAVEN',
  userName: 'Ishu',
  groqKey1: process.env.GROQ_KEY1 || '',
  groqKey2: process.env.GROQ_KEY2 || '',
  groqKey3: process.env.GROQ_KEY3 || '',
  geminiKey: process.env.GEMINI_KEY || '',
  voiceSpeed: 1.0,
  emotionIntensity: 0.8,
  cameraEnabled: false,
  language: 'auto'
}

function loadSettings() {
  ensureDataDir()
  try {
    if (existsSync(SETTINGS_PATH)) return { ...DEFAULT_SETTINGS, ...JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8')) }
  } catch {}
  return { ...DEFAULT_SETTINGS }
}

function saveSettings(s) {
  ensureDataDir()
  writeFileSync(SETTINGS_PATH, JSON.stringify(s, null, 2), 'utf-8')
}

let settings = {}

/* ── Tray Icon (programmatic purple eye) ── */
function createTrayIcon() {
  const size = 32
  const canvas = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
    <circle cx="16" cy="16" r="14" fill="#7F77DD"/>
    <circle cx="16" cy="16" r="6" fill="#0A0A0F"/>
    <circle cx="14" cy="14" r="2" fill="#E8E6F0"/>
  </svg>`
  const b64 = Buffer.from(canvas).toString('base64')
  return nativeImage.createFromDataURL(`data:image/svg+xml;base64,${b64}`)
}

/* ── Create Window ── */
function createWindow() {
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize

  mainWindow = new BrowserWindow({
    width: 400,
    height: sh,
    x: sw - 400,
    y: 0,
    frame: false,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => { mainWindow = null })
}

/* ── System Tray ── */
function createTray() {
  tray = new Tray(createTrayIcon())
  tray.setToolTip('RAVEN — Always watching')

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show/Hide RAVEN', click: () => toggleWindow() },
    { type: 'separator' },
    { label: 'Mute', type: 'checkbox', checked: isMuted, click: (item) => { isMuted = item.checked; sendToRenderer('raven:mute-changed', isMuted) } },
    { type: 'separator' },
    { label: 'Quit RAVEN', click: () => app.quit() }
  ])
  tray.setContextMenu(contextMenu)
  tray.on('double-click', toggleWindow)
}

function toggleWindow() {
  if (!mainWindow) return
  mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show()
}

function sendToRenderer(channel, data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, data)
  }
}

/* ── IPC Handlers ── */
function setupIPC() {
  // Chat message
  ipcMain.handle('raven:send-message', async (_, message) => {
    try {
      memory.addHotMessage('user', message)
      const hotMessages = memory.getHotMessages()
      let fullResponse = ''

      for await (const chunk of brain.chat(hotMessages, currentVisionContext)) {
        fullResponse += chunk
        sendToRenderer('raven:response-chunk', chunk)
      }

      // Parse emotion
      const emotionMatch = fullResponse.match(/\[EMOTION:\s*(\w+)\]/i)
      const emotion = emotionMatch ? emotionMatch[1].toLowerCase() : 'neutral'
      const cleanResponse = fullResponse.replace(/\[EMOTION:\s*\w+\]/gi, '').trim()

      // Parse suggestions
      const suggestions = []
      const sugMatch = fullResponse.match(/\[SUGGEST:\s*(.+?)\]/gi)
      if (sugMatch) sugMatch.forEach(s => suggestions.push(s.replace(/\[SUGGEST:\s*/i, '').replace(/\]$/, '')))

      memory.addHotMessage('assistant', cleanResponse)

      // Background: extract facts
      brain.extractFacts(message, cleanResponse).catch(() => {})

      sendToRenderer('raven:response-done', { content: cleanResponse, emotion, suggestions })
      return { content: cleanResponse, emotion, suggestions }
    } catch (err) {
      console.error('Chat error:', err)
      const fallback = "Ishu... something went wrong with my brain. Give me a sec. [EMOTION: sad]"
      sendToRenderer('raven:response-done', { content: fallback, emotion: 'sad', suggestions: [] })
      return { content: fallback, emotion: 'sad', suggestions: [] }
    }
  })

  // Settings
  ipcMain.handle('raven:get-settings', () => settings)
  ipcMain.handle('raven:save-settings', (_, newSettings) => {
    settings = { ...settings, ...newSettings }
    saveSettings(settings)
    brain.updateSettings(settings)
    return settings
  })

  // Memory
  ipcMain.handle('raven:get-facts', () => memory.getFacts())
  ipcMain.handle('raven:get-episodes', () => memory.getEpisodes())
  ipcMain.handle('raven:clear-memory', (_, layer) => { memory.clearLayer(layer); return true })
  ipcMain.handle('raven:get-session-messages', () => memory.getHotMessages())

  // Search
  ipcMain.handle('raven:search', async (_, query) => {
    try {
      const [ddg, wiki] = await Promise.allSettled([searchDuckDuckGo(query), searchWikipedia(query)])
      return {
        ddg: ddg.status === 'fulfilled' ? ddg.value : null,
        wiki: wiki.status === 'fulfilled' ? wiki.value : null
      }
    } catch { return { ddg: null, wiki: null } }
  })

  // Window controls
  ipcMain.handle('raven:toggle-orb', () => {
    isOrbMode = !isOrbMode
    if (mainWindow) {
      const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize
      if (isOrbMode) {
        mainWindow.setSize(80, 80)
        mainWindow.setPosition(sw - 100, sh - 100)
      } else {
        mainWindow.setSize(400, sh)
        mainWindow.setPosition(sw - 400, 0)
      }
    }
    return isOrbMode
  })

  // Phase 3: Vision & Automation
  let currentVisionContext = ''
  ipcMain.handle('raven:vision-report', (_, report) => {
    currentVisionContext = report || ''
    // Inform brain about the latest visual context
    // This could just be adding it to the system instruction or warm context
    // For now we will hold it in a variable, but in `brain.js` we can inject it.
  })

  ipcMain.handle('raven:action', async (_, actionString) => {
    // Expected format: "[ACTION: TYPE, 'hello']"
    console.log('[SystemAction] Executing:', actionString)
    try {
      const parts = actionString.replace('[ACTION: ', '').replace(']', '').split(',')
      const cmd = parts[0].trim().toUpperCase()
      const arg = parts.length > 1 ? parts[1].trim().replace(/^['"]|['"]$/g, '') : null

      switch (cmd) {
        case 'TYPE': await SystemAction.typeText(arg); break;
        case 'OPEN': await SystemAction.openApp(arg); break;
        case 'PRESS': 
          // Very basic parsing for Hotkeys
          const keys = arg.split('+').map(k => Key['Audio' + k] || Key[k]).filter(Boolean)
          if(keys.length) await SystemAction.triggerKeyCombination(keys)
          break;
        case 'VOL_UP': await SystemAction.volumeUp(); break;
        case 'VOL_DOWN': await SystemAction.volumeDown(); break;
        case 'VOL_MUTE': await SystemAction.volumeMute(); break;
        case 'PLAY_PAUSE': await SystemAction.playPause(); break;
        default: console.warn('Unknown Action:', cmd)
      }
    } catch (e) {
      console.error('[SystemAction] Failed:', e)
    }
    return true
  })
}

/* ── Hotkeys ── */
function registerHotkeys() {
  globalShortcut.register('CommandOrControl+Shift+R', toggleWindow)
  globalShortcut.register('CommandOrControl+Shift+M', () => {
    isMuted = !isMuted
    sendToRenderer('raven:mute-changed', isMuted)
  })
}

/* ── Background Services ── */
function startBackgroundServices() {
  // 1. Python TTS Server
  const pyPath = join(__dirname, '../../src/python/tts_server.py')
  const venvPythonPath = join(process.cwd(), 'venv/Scripts/python.exe')
  const pythonCmd = existsSync(venvPythonPath) ? venvPythonPath : 'python'
  
  console.log(`[TTS] Starting with: ${pythonCmd}`)
  ttsServerProcess = spawn(pythonCmd, [pyPath], { stdio: 'pipe' })
  ttsServerProcess.stdout.on('data', (d) => console.log(`[TTS] ${d}`))
  ttsServerProcess.stderr.on('data', (d) => console.error(`[TTS ERR] ${d}`))
  
  // 2. Wake Word Worker
  const workerPath = join(__dirname, 'wake_worker.js')
  wakeWorker = new Worker(workerPath, { workerData: { accessKey: settings.porcupineKey || '' } })
  wakeWorker.on('message', (msg) => {
    if (msg.type === 'wake') {
      if (mainWindow) mainWindow.show()
      sendToRenderer('raven:wake-word-detected', {})
    } else {
      console.log(`[WakeWorker] ${msg.message}`)
    }
  })
}

/* ── App Lifecycle ── */
app.whenReady().then(async () => {
  settings = loadSettings()
  memory = new MemoryManager(DATA_DIR)
  await memory.init()
  brain = new RavenBrain(memory, settings)

  startBackgroundServices()
  createWindow()
  createTray()
  setupIPC()
  registerHotkeys()

  // Send startup briefing after window loads
  mainWindow.webContents.on('did-finish-load', () => {
    const hour = new Date().getHours()
    let greeting = 'Hey'
    if (hour < 12) greeting = 'Good morning'
    else if (hour < 17) greeting = 'Good afternoon'
    else if (hour < 21) greeting = 'Good evening'
    else greeting = 'Late night, huh'

    sendToRenderer('raven:startup', {
      greeting: `${greeting} ${settings.userName}!`,
      brainLevel: brain.currentLevel,
      factCount: memory.getFacts().length,
      episodeCount: memory.getEpisodes().length
    })
  })
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  if (memory) memory.compressSession()
  if (ttsServerProcess) ttsServerProcess.kill()
  if (wakeWorker) wakeWorker.postMessage('STOP')
})

app.on('window-all-closed', (e) => e.preventDefault())
