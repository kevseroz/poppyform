import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { CheckIcon } from '@/components/icons'
import { cn } from '@/lib/cn'

export type MenuItem = {
  label: string
  onSelect: () => void
  danger?: boolean
  /** Set on every item to make a pick-one list (the current one gets a check). */
  checked?: boolean
  /** The label's language, when it differs from the page's (e.g. "Türkçe"). */
  lang?: string
}

/** A button that opens a small list of actions. Arrow keys move, Escape closes. */
export function Menu({
  label,
  items,
  children,
  className,
  bare = false,
  up = false,
}: {
  label: string
  items: MenuItem[]
  children: ReactNode
  className?: string
  /** Skip the round icon-button look, for a trigger with text in it. */
  bare?: boolean
  /** Open above the button, for menus near the bottom of the page. */
  up?: boolean
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const menuItems = () => [
      ...(root.current?.querySelectorAll<HTMLElement>('[role^=menuitem]') ?? []),
    ]
    // Start on the current choice in a pick-one list, else on the first item.
    const first = menuItems()
    ;(first.find((el) => el.getAttribute('aria-checked') === 'true') ?? first[0])?.focus()

    const onPointerDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      } else if (e.key === 'Tab') {
        setOpen(false)
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const els = menuItems()
        const i = els.indexOf(document.activeElement as HTMLElement)
        const next = e.key === 'ArrowDown' ? i + 1 : i - 1
        els[(next + els.length) % els.length]?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'rounded-full transition-colors duration-150 hover:bg-surface-muted aria-expanded:bg-surface-muted',
          !bare && 'grid size-9 place-items-center text-text-muted hover:text-text',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          className,
        )}
      >
        {children}
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className={cn(
            'absolute end-0 z-20 w-44 rounded-2xl border border-border bg-surface p-1.5 shadow-pop',
            up
              ? 'bottom-full mb-1 origin-bottom-right rtl:origin-bottom-left'
              : 'mt-1 origin-top-right rtl:origin-top-left',
          )}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
              aria-checked={item.checked}
              lang={item.lang}
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
              className={cn(
                'flex h-9 w-full items-center justify-between gap-2 rounded-xl px-3 text-start hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none',
                item.danger && 'text-danger',
              )}
            >
              {item.label}
              {item.checked && <CheckIcon size={16} className="text-accent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function DotsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <circle cx="3.5" cy="8" r="1.3" />
      <circle cx="8" cy="8" r="1.3" />
      <circle cx="12.5" cy="8" r="1.3" />
    </svg>
  )
}
