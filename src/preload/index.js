import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('raven', {
  // Chat
  sendMessage: (message) => ipcRenderer.invoke('raven:send-message', message),

  // Streaming responses
  onResponseChunk: (cb) => {
    const handler = (_, chunk) => cb(chunk)
    ipcRenderer.on('raven:response-chunk', handler)
    return () => ipcRenderer.removeListener('raven:response-chunk', handler)
  },
  onResponseDone: (cb) => {
    const handler = (_, data) => cb(data)
    ipcRenderer.on('raven:response-done', handler)
    return () => ipcRenderer.removeListener('raven:response-done', handler)
  },

  // Startup
  onStartup: (cb) => {
    const handler = (_, data) => cb(data)
    ipcRenderer.on('raven:startup', handler)
    return () => ipcRenderer.removeListener('raven:startup', handler)
  },

  // Mute
  onMuteChanged: (cb) => {
    const handler = (_, muted) => cb(muted)
    ipcRenderer.on('raven:mute-changed', handler)
    return () => ipcRenderer.removeListener('raven:mute-changed', handler)
  },

  // Wake Word
  onWakeWordDetected: (cb) => {
    const handler = () => cb()
    ipcRenderer.on('raven:wake-word-detected', handler)
    return () => ipcRenderer.removeListener('raven:wake-word-detected', handler)
  },

  // Phase 3: Vision & Actions
  reportVision: (reportStr) => ipcRenderer.invoke('raven:vision-report', reportStr),
  triggerAction: (actionStr) => ipcRenderer.invoke('raven:action', actionStr),

  // Settings
  getSettings: () => ipcRenderer.invoke('raven:get-settings'),
  saveSettings: (s) => ipcRenderer.invoke('raven:save-settings', s),

  // Memory
  getFacts: () => ipcRenderer.invoke('raven:get-facts'),
  getEpisodes: () => ipcRenderer.invoke('raven:get-episodes'),
  clearMemory: (layer) => ipcRenderer.invoke('raven:clear-memory', layer),
  getSessionMessages: () => ipcRenderer.invoke('raven:get-session-messages'),

  // Search
  search: (query) => ipcRenderer.invoke('raven:search', query),

  // Window
  toggleOrb: () => ipcRenderer.invoke('raven:toggle-orb')
})
