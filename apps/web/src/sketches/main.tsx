import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Builder } from './Builder'
import { Fill } from './Fill'
import { NotesVisible } from './Note'
import { Summary } from './Summary'
import './sketches.css'

const sketches = [
  { id: 'builder', label: 'Builder', Component: Builder },
  { id: 'fill', label: 'Fill screen', Component: Fill },
  { id: 'summary', label: 'Response summary', Component: Summary },
]

function App() {
  const [current, setCurrent] = useState(() => {
    const s = new URLSearchParams(location.search).get('s')
    return Math.max(
      0,
      sketches.findIndex((x) => x.id === s),
    )
  })
  const [notes, setNotes] = useState(true)

  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('s', sketches[current]!.id)
    history.replaceState(null, '', url)
  }, [current])

  const { Component } = sketches[current]!
  return (
    <NotesVisible.Provider value={notes}>
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="text-sm text-text-muted">sketches</span>
          </div>
          <nav aria-label="Sketches" className="flex gap-1">
            {sketches.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-current={i === current ? 'page' : undefined}
                onClick={() => setCurrent(i)}
                className={`h-9 rounded-full px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  i === current ? 'bg-text text-bg' : 'text-text-muted hover:text-text'
                }`}
              >
                {s.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={notes}
                onChange={(e) => setNotes(e.target.checked)}
                className="size-4 accent-[oklch(0.6_0.2_300)]"
              />
              Show notes
            </label>
            <ThemeToggle />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[90rem] px-4 py-8 sm:px-6">
        <Component />
      </div>
    </NotesVisible.Provider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
