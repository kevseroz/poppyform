import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * Text you can click and type into, styled exactly like the text around it: no border, no
 * box. An invisible copy of the text sizes the field, so it grows with what's typed (wider,
 * then onto more lines) without measuring anything in JavaScript.
 */
export function InlineText({
  value,
  onChange,
  label,
  placeholder,
  maxLength,
  multiline = false,
  inline = false,
  suffix,
  className,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder: string
  maxLength: number
  /** Allow line breaks (descriptions). Titles stay on one logical line: Enter finishes. */
  multiline?: boolean
  /** Sit in a line of text (a title followed by its * mark) instead of taking the full width. */
  inline?: boolean
  /** Shown right after the last word, e.g. a title's * mark. */
  suffix?: ReactNode
  className?: string
}) {
  return (
    <span className={cn(inline ? 'inline-grid align-top' : 'grid', 'max-w-full', className)}>
      <span
        aria-hidden
        className="invisible col-start-1 row-start-1 break-words whitespace-pre-wrap text-wrap"
      >
        {/* Both copies wrap the same way (no balancing), so they break lines in the same
            places. The zero-width space keeps a trailing line break from collapsing. */}
        {(value || placeholder) + '​'}
        {/* Visible inside the invisible copy, so it lands exactly after the text. */}
        {suffix && <span className="visible">{suffix}</span>}
      </span>
      <textarea
        aria-label={label}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={1}
        // No built-in width; the copy above decides it.
        cols={1}
        spellCheck
        onChange={(e) => onChange(multiline ? e.target.value : e.target.value.replace(/\n/g, ' '))}
        onKeyDown={(e) => {
          if (!multiline && e.key === 'Enter') {
            e.preventDefault()
            e.currentTarget.blur()
          }
        }}
        className="col-start-1 row-start-1 m-0 h-full w-full min-w-0 resize-none overflow-hidden border-0 bg-transparent p-0 break-words text-wrap outline-none placeholder:text-current placeholder:opacity-40"
      />
    </span>
  )
}
