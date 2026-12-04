import * as RadixSelect from '@radix-ui/react-select'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'

export type SelectOption = { value: string; label: string; disabled?: boolean }

type Variant = 'field' | 'compact' | 'pill'

const triggers: Record<Variant, string> = {
  // Form fields with a label above (question type, "Show in preview").
  field: 'h-11 rounded-xl px-3.5 text-base',
  // Inline controls in a row (logic rules). 16px on phones so iOS doesn't zoom in.
  compact: 'h-10 rounded-xl px-3 text-base sm:text-sm',
  // A filter in a toolbar (results date range).
  pill: 'h-9 rounded-full pe-3 ps-4 text-base sm:text-sm',
}

function ChevronIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="shrink-0">
      <path
        d="m2.5 4.5 3.5 3.5 3.5-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <path
        d="m3 7.5 2.5 2.5L11 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * A dropdown in Poppyform's own style (the browser's <select> menu can't be styled).
 * Radix handles the keyboard (arrows, typing to jump, Esc), focus and screen readers.
 * An empty value shows the placeholder.
 */
export function Dropdown({
  value,
  onChange,
  options,
  placeholder,
  variant = 'compact',
  id,
  className,
  ...aria
}: {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  variant?: Variant
  id?: string
  className?: string
  'aria-label'?: string
  'aria-labelledby'?: string
}) {
  const { t } = useTranslation()
  return (
    <RadixSelect.Root value={value || undefined} onValueChange={onChange}>
      <RadixSelect.Trigger
        id={id}
        {...aria}
        className={cn(
          'group flex min-w-0 items-center justify-between gap-2 border border-border bg-surface text-start text-text',
          'transition-colors duration-150 hover:border-text-muted/40',
          'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring',
          'data-placeholder:text-text-muted data-[state=open]:border-text-muted/40',
          triggers[variant],
          className,
        )}
      >
        <span className="min-w-0 truncate">
          <RadixSelect.Value placeholder={placeholder ?? t('common.choose')} />
        </span>
        <RadixSelect.Icon className="text-text-muted transition-transform duration-150 group-data-[state=open]:rotate-180">
          <ChevronIcon />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className={cn(
            'z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) max-w-[min(28rem,calc(100vw-1.5rem))]',
            'origin-(--radix-select-content-transform-origin) animate-menu-in',
            'overflow-hidden rounded-2xl border border-border bg-surface text-text shadow-pop',
          )}
        >
          <RadixSelect.Viewport className="p-1.5">
            {options.map((o) => (
              <RadixSelect.Item
                key={o.value}
                value={o.value}
                disabled={o.disabled}
                className={cn(
                  'relative flex min-h-9 cursor-default items-center rounded-xl py-1.5 pe-3 ps-8 text-sm outline-none select-none',
                  'data-highlighted:bg-surface-muted data-[state=checked]:font-medium',
                  'data-disabled:text-text-muted',
                )}
              >
                <RadixSelect.ItemIndicator className="absolute start-2.5 text-accent">
                  <CheckIcon />
                </RadixSelect.ItemIndicator>
                <RadixSelect.ItemText>{o.label}</RadixSelect.ItemText>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  )
}

/** A dropdown with a visible label above it, for settings panels. */
export function Select({
  label,
  ...props
}: Omit<Parameters<typeof Dropdown>[0], 'aria-label' | 'aria-labelledby' | 'id'> & {
  label: string
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Dropdown id={id} variant="field" {...props} />
    </div>
  )
}
