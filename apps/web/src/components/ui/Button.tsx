import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

const variants: Record<Variant, string> = {
  primary:
    'bg-accent text-accent-fg font-semibold hover:bg-accent-hover shadow-[0_1px_2px_oklch(0.4_0.1_35/0.25),0_4px_12px_oklch(0.5_0.14_35/0.2)] dark:shadow-none',
  secondary:
    'bg-surface text-text font-medium shadow-[0_0_0_1px_var(--border)] hover:bg-surface-muted',
  ghost: 'text-text font-medium hover:bg-surface-muted',
  // Soft, not filled: filled red sits too close to the terracotta accent and would read as primary.
  danger:
    'bg-danger-soft text-danger font-semibold hover:bg-[color-mix(in_oklch,var(--danger-soft),var(--danger)_12%)]',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5',
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full whitespace-nowrap select-none',
        'transition-[background-color,opacity,scale] duration-150 ease-out active:scale-[0.97]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      )}
      {children}
    </button>
  )
}
