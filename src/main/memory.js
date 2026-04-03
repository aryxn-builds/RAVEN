/* ═══════════════════════════════════════════════════
   RAVEN MEMORY — 4-Layer Infinite Memory System
   Uses sql.js (pure JS SQLite — no native build)
   ═══════════════════════════════════════════════════ */

import { join, dirname } from 'path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)

export class MemoryManager {
  constructor(dataDir) {
    this.dataDir = dataDir
    if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true })
    this.dbPath = join(dataDir, 'raven.db')
    this.db = null
    this.hotMessages = []
    this.ready = false
  }

  async init() {
    const initSqlJs = require('sql.js')
    const sqlJsPath = dirname(require.resolve('sql.js'))
    const wasmPath = join(sqlJsPath, 'dist', 'sql-wasm.wasm')

    let config = {}
    if (existsSync(wasmPath)) {
      config.locateFile = () => wasmPath
    }

    const SQL = await initSqlJs(config)

    if (existsSync(this.dbPath)) {
      const fileBuffer = readFileSync(this.dbPath)
      this.db = new SQL.Database(fileBuffer)
    } else {
      this.db = new SQL.Database()
    }

    this._initTables()
    this.ready = true
    return this
  }

  _initTables() {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        summary TEXT,
        messages TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `)
    this.db.run(`
      CREATE TABLE IF NOT EXISTS facts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT NOT NULL UNIQUE,
        value TEXT NOT NULL,
        source_session TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `)
    this.db.run(`
      CREATE TABLE IF NOT EXISTS episodes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        emotion TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `)
    this.db.run(`
      CREATE TABLE IF NOT EXISTS people (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        relationship TEXT,
        birthday TEXT,
        notes TEXT,
        last_mentioned TEXT DEFAULT (datetime('now'))
      )
    `)
    this._save()
  }

  _save() {
    try {
      const data = this.db.export()
      const buffer = Buffer.from(data)
      writeFileSync(this.dbPath, buffer)
    } catch (e) {
      console.error('[Memory] Save failed:', e.message)
    }
  }

  _query(sql, params = []) {
    try {
      const stmt = this.db.prepare(sql)
      stmt.bind(params)
      const rows = []
      while (stmt.step()) rows.push(stmt.getAsObject())
      stmt.free()
      return rows
    } catch (e) {
      console.error('[Memory] Query failed:', sql, e.message)
      return []
    }
  }

  _run(sql, params = []) {
    try {
      this.db.run(sql, params)
      this._save()
    } catch (e) {
      console.error('[Memory] Run failed:', sql, e.message)
    }
  }

  /* ── Layer 1: Hot Memory (current session, in RAM) ── */
  addHotMessage(role, content) {
    this.hotMessages.push({ role, content, timestamp: Date.now() })
    if (this.hotMessages.length > 20) this.hotMessages = this.hotMessages.slice(-20)
  }

  getHotMessages() { return this.hotMessages }
  clearHotMessages() { this.hotMessages = [] }

  /* ── Layer 2: Warm Memory (compressed past sessions) ── */
  compressSession() {
    if (this.hotMessages.length < 2) return
    const sessionId = `session_${Date.now()}`
    const messagesJson = JSON.stringify(this.hotMessages)
    const userMsgs = this.hotMessages.filter(m => m.role === 'user').map(m => m.content)
    const summary = `Session with ${userMsgs.length} user messages. Topics: ${userMsgs.slice(0, 3).join('; ').slice(0, 200)}`
    this._run('INSERT INTO conversations (session_id, summary, messages) VALUES (?, ?, ?)',
      [sessionId, summary, messagesJson])
    this.hotMessages = []
  }

  getWarmContext() {
    const rows = this._query('SELECT summary FROM conversations ORDER BY created_at DESC LIMIT 5')
    return rows.map(r => r.summary).join(' | ') || ''
  }

  /* ── Layer 3: Cold Memory (extracted facts) ── */
  addFact(key, value) {
    this._run(`INSERT INTO facts (key, value, source_session) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value, `session_${Date.now()}`])
  }

  getFacts() {
    return this._query('SELECT * FROM facts ORDER BY created_at DESC')
  }

  deleteFact(key) {
    this._run('DELETE FROM facts WHERE key = ?', [key])
  }

  /* ── Layer 4: Episodic Memory (life moments) ── */
  addEpisode(title, description, emotion) {
    this._run('INSERT INTO episodes (title, description, emotion) VALUES (?, ?, ?)',
      [title, description, emotion])
  }

  getEpisodes() {
    return this._query('SELECT * FROM episodes ORDER BY created_at DESC')
  }

  getRecentEpisodes(n = 3) {
    return this._query('SELECT * FROM episodes ORDER BY created_at DESC LIMIT ?', [n])
  }

  /* ── People ── */
  addPerson(name, relationship) {
    this._run(`INSERT INTO people (name, relationship) VALUES (?, ?)
      ON CONFLICT(name) DO UPDATE SET relationship = excluded.relationship, last_mentioned = datetime('now')`,
      [name, relationship])
  }

  getPeople() {
    return this._query('SELECT * FROM people ORDER BY last_mentioned DESC')
  }

  /* ── Clear layers ── */
  clearLayer(layer) {
    switch (layer) {
      case 'hot': this.hotMessages = []; break
      case 'warm': this._run('DELETE FROM conversations'); break
      case 'cold': this._run('DELETE FROM facts'); break
      case 'episodic': this._run('DELETE FROM episodes'); break
      case 'all':
        this.hotMessages = []
        this._run('DELETE FROM conversations')
        this._run('DELETE FROM facts')
        this._run('DELETE FROM episodes')
        break
    }
  }
}
