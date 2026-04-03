import React from 'react'

export default function SuggestionPills({ suggestions, onClick }) {
  if (!suggestions || suggestions.length === 0) return null

  return (
    <div className="px-3 py-2 flex flex-wrap gap-2">
      {suggestions.map((s, i) => (
        <button key={i} className="pill no-drag" onClick={() => onClick(s)}>
          {s}
        </button>
      ))}
    </div>
  )
}
