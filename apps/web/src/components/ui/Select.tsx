import { useId, type SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export function Select({
  label,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          className={cn(
            'h-11 w-full appearance-none rounded-xl border border-border bg-surface pr-10 pl-3.5 text-base text-text',
            'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <svg
          aria-hidden
          width="12"
          height="12"
          viewBox="0 0 12 12"
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-text-muted"
        >
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      </div>
    </div>
  )
}
