import { useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
}

export function Input({ label, hint, error, id, className, ...props }: InputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        // Typed text keeps its own direction: an English title in the Arabic app reads right.
        dir="auto"
        className={cn(
          // 16px text so iOS Safari doesn't zoom the page on focus.
          'h-11 rounded-xl border border-border bg-surface px-3.5 text-base text-text',
          'placeholder:text-text-muted',
          'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring',
          'aria-invalid:border-danger aria-invalid:focus-visible:outline-danger',
          'disabled:opacity-50',
          className,
        )}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-sm text-text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
