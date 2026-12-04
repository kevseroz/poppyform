import { useId, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  hint?: string
  error?: string
}

export function TextArea({ label, hint, error, id, className, ...props }: TextAreaProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={inputId}
        rows={2}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        dir="auto"
        className={cn(
          'field-sizing-content min-h-11 resize-none rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base text-text',
          'placeholder:text-text-muted',
          'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring',
          'aria-invalid:border-danger',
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
