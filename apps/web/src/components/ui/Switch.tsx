import { useId } from 'react'
import { cn } from '@/lib/cn'

export function Switch({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const hintId = useId()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={hint ? hintId : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl py-1.5 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
    >
      <span className="flex flex-col">
        <span className="text-sm font-medium">{label}</span>
        {hint && (
          <span id={hintId} className="text-sm text-text-muted">
            {hint}
          </span>
        )}
      </span>
      <span
        aria-hidden
        className={cn(
          'flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150',
          checked ? 'bg-accent' : 'bg-border',
        )}
      >
        <span
          className={cn(
            'size-5 rounded-full bg-surface shadow-sm transition-transform duration-150 ease-out',
            checked && 'translate-x-4 rtl:-translate-x-4',
          )}
        />
      </span>
    </button>
  )
}
