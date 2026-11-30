import { createContext, useContext, type ReactNode } from 'react'

export const NotesVisible = createContext(true)

/** A numbered marker placed on the sketch. The matching text is in <Notes>. */
export function N({ n, className = '' }: { n: number; className?: string }) {
  const visible = useContext(NotesVisible)
  if (!visible) return null
  return (
    <span
      aria-label={`Note ${n}`}
      className={`inline-grid size-5 shrink-0 place-items-center rounded-full bg-[oklch(0.6_0.2_300)] text-[11px] font-bold text-white tabular-nums shadow-[0_0_0_2px_var(--bg)] ${className}`}
    >
      {n}
    </span>
  )
}

export function Notes({ items }: { items: ReactNode[] }) {
  const visible = useContext(NotesVisible)
  if (!visible) return null
  return (
    <ol className="mt-8 grid max-w-5xl gap-x-10 gap-y-3 sm:grid-cols-2">
      {items.map((text, i) => (
        <li key={i} className="flex gap-3 text-sm text-pretty">
          <N n={i + 1} className="mt-px" />
          <span>{text}</span>
        </li>
      ))}
    </ol>
  )
}
