import React, { useState } from 'react'

export default function Settings({ settings, onChange, onClose }) {
  const [local, setLocal] = useState({ ...settings })
  const [activeTab, setActiveTab] = useState('general')

  const update = (key, value) => {
    const next = { ...local, [key]: value }
    setLocal(next)
    onChange(next)
  }

  const tabs = [
    { id: 'general', label: '⚙️ General' },
    { id: 'brain', label: '🧠 Brain' },
    { id: 'memory', label: '💾 Memory' }
  ]

  return (
    <div className="settings-overlay absolute inset-0 z-50 flex flex-col glass overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-raven-border/30">
        <span className="font-display font-bold text-sm tracking-wider">Settings</span>
        <button onClick={onClose}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-raven-muted hover:text-white hover:bg-white/10 transition-all">
          ✕
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-raven-border/20 px-2">
        {tabs.map(tab => (
          <button key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2 text-xs font-medium transition-all border-b-2 ${
              activeTab === tab.id
                ? 'border-raven-purple text-raven-text'
                : 'border-transparent text-raven-muted hover:text-raven-text'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'general' && (
          <>
            <Field label="RAVEN's Name" value={local.ravenName || ''} onChange={v => update('ravenName', v)} />
            <Field label="Your Name" value={local.userName || ''} onChange={v => update('userName', v)} />
            <SliderField label="Voice Speed" value={local.voiceSpeed || 1} min={0.5} max={2} step={0.1}
              onChange={v => update('voiceSpeed', v)} />
            <SliderField label="Emotion Intensity" value={local.emotionIntensity || 0.8} min={0.1} max={1} step={0.1}
              onChange={v => update('emotionIntensity', v)} />
            <CheckboxField label="Enable Vision (Camera)" value={local.cameraEnabled || false}
              onChange={v => update('cameraEnabled', v)} />
            <p className="text-xs text-raven-muted">Requires app restart to initialize tracking.</p>
          </>
        )}

        {activeTab === 'brain' && (
          <>
            <PasswordField label="Groq API Key 1" value={local.groqKey1 || ''} onChange={v => update('groqKey1', v)} />
            <PasswordField label="Groq API Key 2" value={local.groqKey2 || ''} onChange={v => update('groqKey2', v)} />
            <PasswordField label="Groq API Key 3" value={local.groqKey3 || ''} onChange={v => update('groqKey3', v)} />
            <PasswordField label="Gemini API Key" value={local.geminiKey || ''} onChange={v => update('geminiKey', v)} />
            <div className="glass-card p-3 text-xs text-raven-muted">
              <p>💡 RAVEN uses a 5-level brain chain:</p>
              <p className="mt-1">Groq 1 → Groq 2 → Groq 3 → Gemini → Ollama (offline)</p>
            </div>
          </>
        )}

        {activeTab === 'memory' && (
          <>
            <MemoryAction label="Clear Current Session" desc="Hot memory — last 20 messages"
              onClear={() => window.raven.clearMemory('hot')} />
            <MemoryAction label="Clear Past Conversations" desc="Warm memory — compressed summaries"
              onClear={() => window.raven.clearMemory('warm')} />
            <MemoryAction label="Clear Facts" desc="Cold memory — extracted facts about you"
              onClear={() => window.raven.clearMemory('cold')} />
            <MemoryAction label="Clear Life Episodes" desc="Episodic memory — important moments"
              onClear={() => window.raven.clearMemory('episodic')} />
            <div className="pt-2 border-t border-raven-border/20">
              <MemoryAction label="⚠️ Clear ALL Memory" desc="This cannot be undone"
                onClear={() => window.raven.clearMemory('all')} danger />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Field({ label, value, onChange }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-raven-muted uppercase tracking-wider">{label}</span>
      <input type="text" value={value} onChange={e => onChange(e.target.value)}
        className="raven-input w-full px-3 py-2 text-sm text-raven-text" />
    </label>
  )
}

function PasswordField({ label, value, onChange }) {
  const [show, setShow] = useState(false)
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-raven-muted uppercase tracking-wider">{label}</span>
      <div className="relative">
        <input type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)}
          className="raven-input w-full px-3 py-2 pr-10 text-sm text-raven-text font-mono" />
        <button onClick={() => setShow(!show)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-raven-muted hover:text-raven-text text-xs">
          {show ? '🙈' : '👁️'}
        </button>
      </div>
    </label>
  )
}

function SliderField({ label, value, min, max, step, onChange }) {
  return (
    <label className="block space-y-1">
      <div className="flex justify-between">
        <span className="text-xs font-medium text-raven-muted uppercase tracking-wider">{label}</span>
        <span className="text-xs text-raven-purple font-medium">{value.toFixed(1)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="w-full h-1 bg-raven-border rounded-lg appearance-none cursor-pointer accent-raven-purple" />
    </label>
  )
}

function MemoryAction({ label, desc, onClear, danger }) {
  const [confirmed, setConfirmed] = useState(false)
  return (
    <div className="glass-card p-3 flex items-center justify-between">
      <div>
        <p className={`text-sm font-medium ${danger ? 'text-red-400' : 'text-raven-text'}`}>{label}</p>
        <p className="text-xs text-raven-muted mt-0.5">{desc}</p>
      </div>
      {confirmed ? (
        <div className="flex gap-1">
          <button onClick={() => { onClear(); setConfirmed(false) }}
            className="px-3 py-1 text-xs rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30">Yes</button>
          <button onClick={() => setConfirmed(false)}
            className="px-3 py-1 text-xs rounded-lg bg-white/5 text-raven-muted hover:bg-white/10">No</button>
        </div>
      ) : (
        <button onClick={() => setConfirmed(true)}
          className="px-3 py-1 text-xs rounded-lg bg-white/5 text-raven-muted hover:bg-white/10 transition-all">
          Clear
        </button>
      )}
    </div>
  )
}

function CheckboxField({ label, value, onChange }) {
  return (
    <label className="flex items-center space-x-3 cursor-pointer">
      <input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)}
        className="form-checkbox w-4 h-4 rounded border-raven-border text-raven-purple focus:ring-raven-purple bg-white/5" />
      <span className="text-sm font-medium text-raven-text">{label}</span>
    </label>
  )
}
