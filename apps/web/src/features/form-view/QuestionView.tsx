import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import type { Question, QuestionOf, Screens } from '@formbloom/shared'
import { cn } from '@/lib/cn'

/**
 * How a form looks to the people filling it in. The builder's preview uses these now; the
 * public fill screen (Aşama 4) will reuse them. Colours come from --f-* variables so the
 * Theme tab (Aşama 7) can change them per form.
 */
export const defaultFormTheme = {
  '--f-bg': 'oklch(0.975 0.012 75)',
  '--f-text': 'oklch(0.25 0.02 40)',
  '--f-muted': 'oklch(0.49 0.022 45)',
  '--f-accent': 'oklch(0.55 0.15 35)',
  '--f-accent-fg': 'oklch(0.99 0.005 75)',
  '--f-line': 'oklch(0.86 0.02 65)',
} as CSSProperties

export function FormTheme({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div style={defaultFormTheme} className={cn('bg-(--f-bg) text-(--f-text)', className)}>
      {children}
    </div>
  )
}

const letter = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1))

/*
 * Choices are real radio/checkbox inputs, visually hidden inside a styled label. Screen
 * readers, arrow keys between radios and form semantics all come from the browser.
 */
const choiceBase =
  'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left transition-colors duration-150 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--f-accent)'
const choiceIdle =
  'bg-(--f-accent)/8 shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--f-accent)_35%,transparent)] hover:bg-(--f-accent)/14'
const choiceOn = 'bg-(--f-accent)/18 shadow-[inset_0_0_0_2px_var(--f-accent)]'

function Choice({
  name,
  index,
  label,
  checked,
  onChange,
  multiple,
}: {
  name: string
  index: number
  label: string
  checked: boolean
  onChange: () => void
  multiple?: boolean
}) {
  return (
    <label className={cn(choiceBase, checked ? choiceOn : choiceIdle)}>
      <input
        type={multiple ? 'checkbox' : 'radio'}
        name={name}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span
        aria-hidden
        className={cn(
          'grid size-6 shrink-0 place-items-center rounded-md text-xs font-bold',
          checked
            ? 'bg-(--f-accent) text-(--f-accent-fg)'
            : 'shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--f-accent)_50%,transparent)]',
        )}
      >
        {letter(index)}
      </span>
      <span className="flex-1 break-words">
        {label || <span className="opacity-50">Empty option</span>}
      </span>
      {checked && (
        <span aria-hidden className="text-(--f-accent)">
          ✓
        </span>
      )}
    </label>
  )
}

/** A group of answers with the question title as its accessible name. */
function Group({
  legend,
  children,
  className,
}: {
  legend: string
  children: ReactNode
  className?: string
}) {
  return (
    <fieldset className={className}>
      <legend className="sr-only">{legend}</legend>
      {children}
    </fieldset>
  )
}

function Choices({ q }: { q: QuestionOf<'single_choice'> | QuestionOf<'multiple_choice'> }) {
  const name = useId()
  const multiple = q.type === 'multiple_choice'
  const [picked, setPicked] = useState<string[]>([])
  const toggle = (id: string) =>
    setPicked((p) => (multiple ? (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]) : [id]))
  const all = q.allowOther ? [...q.options, { id: 'other', label: 'Other' }] : q.options

  return (
    <Group legend={q.title || 'Options'} className="flex max-w-md flex-col gap-2">
      {multiple && (q.minSelected || q.maxSelected) && (
        <p className="text-sm text-(--f-muted)">
          {q.minSelected && q.maxSelected
            ? q.minSelected === q.maxSelected
              ? `Choose ${q.minSelected}`
              : `Choose ${q.minSelected} to ${q.maxSelected}`
            : q.minSelected
              ? `Choose at least ${q.minSelected}`
              : `Choose up to ${q.maxSelected}`}
        </p>
      )}
      {all.map((o, i) => (
        <Choice
          key={o.id}
          name={name}
          index={i}
          label={o.label}
          multiple={multiple}
          checked={picked.includes(o.id)}
          onChange={() => toggle(o.id)}
        />
      ))}
      {q.shuffle && (
        <p className="text-sm text-(--f-muted)">
          Options appear in a random order for each person.
        </p>
      )}
    </Group>
  )
}

const lineInput =
  'w-full max-w-md border-b-2 border-(--f-line) bg-transparent pb-2 text-xl text-(--f-text) placeholder:text-(--f-muted)/70 focus-visible:border-(--f-accent) focus-visible:outline-none'

function Rating({ q }: { q: QuestionOf<'rating'> }) {
  const name = useId()
  const [value, setValue] = useState<number | null>(null)

  if (q.scale === 'stars') {
    return (
      <Group legend={q.title || 'Rating'} className="flex flex-col gap-2">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className="grid size-12 cursor-pointer place-items-center rounded-xl text-3xl leading-none text-(--f-accent) has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-(--f-accent)"
            >
              <input
                type="radio"
                name={name}
                checked={value === n}
                onChange={() => setValue(n)}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                className="sr-only"
              />
              <span aria-hidden>{value !== null && n <= value ? '★' : '☆'}</span>
            </label>
          ))}
        </div>
        <Ends low={q.lowLabel} high={q.highLabel} className="max-w-64" />
      </Group>
    )
  }

  return (
    <Group legend={q.title || 'Score from 0 to 10'} className="flex max-w-lg flex-col gap-2">
      <div className="grid grid-cols-11 gap-1">
        {Array.from({ length: 11 }, (_, n) => (
          <label
            key={n}
            className={cn(
              'grid h-11 cursor-pointer place-items-center rounded-lg text-sm font-semibold tabular-nums has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--f-accent)',
              value === n ? 'bg-(--f-accent) text-(--f-accent-fg)' : choiceIdle,
            )}
          >
            <input
              type="radio"
              name={name}
              checked={value === n}
              onChange={() => setValue(n)}
              className="sr-only"
            />
            {n}
          </label>
        ))}
      </div>
      <Ends low={q.lowLabel} high={q.highLabel} />
    </Group>
  )
}

function Ends({ low, high, className }: { low: string; high: string; className?: string }) {
  if (!low && !high) return null
  return (
    <div className={cn('flex justify-between gap-4 text-sm text-(--f-muted)', className)}>
      <span>{low}</span>
      <span className="text-right">{high}</span>
    </div>
  )
}

function YesNo({ q }: { q: QuestionOf<'yes_no'> }) {
  const name = useId()
  const [value, setValue] = useState<boolean | null>(null)
  return (
    <Group legend={q.title || 'Yes or no'} className="flex max-w-xs gap-2">
      {(
        [
          [true, 'Yes'],
          [false, 'No'],
        ] as const
      ).map(([v, label], i) => (
        <Choice
          key={label}
          name={name}
          index={i}
          label={label}
          checked={value === v}
          onChange={() => setValue(v)}
        />
      ))}
    </Group>
  )
}

function Answer({ q }: { q: Question }) {
  const label = q.title || 'Answer'
  switch (q.type) {
    case 'short_text':
      return (
        <input
          aria-label={label}
          placeholder={q.placeholder || 'Type your answer here…'}
          maxLength={q.maxLength ?? undefined}
          className={lineInput}
        />
      )
    case 'long_text':
      return (
        <textarea
          aria-label={label}
          rows={3}
          placeholder={q.placeholder || 'Type your answer here…'}
          maxLength={q.maxLength ?? undefined}
          className={cn(lineInput, 'field-sizing-content resize-none')}
        />
      )
    case 'email':
      return (
        <input
          aria-label={label}
          type="email"
          inputMode="email"
          placeholder={q.placeholder || 'name@example.com'}
          className={lineInput}
        />
      )
    case 'number':
      return (
        <input
          aria-label={label}
          type="number"
          inputMode={q.integer ? 'numeric' : 'decimal'}
          min={q.min ?? undefined}
          max={q.max ?? undefined}
          step={q.integer ? 1 : 'any'}
          placeholder="Type a number…"
          className={cn(lineInput, 'max-w-60')}
        />
      )
    case 'single_choice':
    case 'multiple_choice':
      return <Choices q={q} />
    case 'dropdown':
      return (
        <select aria-label={label} defaultValue="" className={cn(lineInput, 'appearance-none')}>
          <option value="" disabled>
            Choose an option…
          </option>
          {q.options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label || 'Empty option'}
            </option>
          ))}
        </select>
      )
    case 'rating':
      return <Rating q={q} />
    case 'date':
      return <input aria-label={label} type="date" className={cn(lineInput, 'max-w-60')} />
    case 'yes_no':
      return <YesNo q={q} />
  }
}

export function QuestionView({ question, number }: { question: Question; number: number }) {
  const multiLine = question.type === 'long_text'
  return (
    <div className="flex w-full max-w-2xl flex-col">
      <p className="text-sm font-semibold text-(--f-accent)">
        {number} <span aria-hidden>→</span>
      </p>
      <h2 className="mt-2 text-2xl leading-snug font-semibold text-balance break-words sm:text-3xl">
        {question.title || <span className="opacity-40">Your question here</span>}
        {question.required && (
          <span className="text-(--f-accent)" aria-label="(required)">
            {' '}
            *
          </span>
        )}
      </h2>
      {question.description && (
        <p className="mt-2 text-pretty whitespace-pre-line text-(--f-muted)">
          {question.description}
        </p>
      )}
      <div className="mt-8">
        {/* Keyed so a type change starts the answer fresh. */}
        <Answer key={question.id + question.type} q={question} />
      </div>
      <div className="mt-8 flex items-center gap-3">
        <span className="flex h-11 items-center rounded-xl bg-(--f-accent) px-5 font-semibold text-(--f-accent-fg)">
          OK
        </span>
        <span className="hidden text-sm text-(--f-muted) sm:inline">
          press <kbd className="font-semibold">{multiLine ? 'Ctrl + Enter' : 'Enter ↵'}</kbd>
        </span>
      </div>
    </div>
  )
}

export function WelcomeView({ screen }: { screen: Screens['welcome'] }) {
  return (
    <div className="flex max-w-xl flex-col items-start">
      <h1 className="text-3xl leading-tight font-semibold text-balance sm:text-4xl">
        {screen.title || <span className="opacity-40">Welcome title</span>}
      </h1>
      {screen.description && (
        <p className="mt-3 text-pretty whitespace-pre-line text-(--f-muted)">
          {screen.description}
        </p>
      )}
      <span className="mt-8 flex h-12 items-center rounded-xl bg-(--f-accent) px-6 font-semibold text-(--f-accent-fg)">
        {screen.buttonLabel || 'Start'}
      </span>
    </div>
  )
}

export function ThankYouView({ screen }: { screen: Screens['thankYou'] }) {
  return (
    <div className="flex max-w-md flex-col items-center text-center">
      <span
        aria-hidden
        className="grid size-14 place-items-center rounded-full bg-(--f-accent) text-2xl text-(--f-accent-fg)"
      >
        ✓
      </span>
      <h1 className="mt-5 text-2xl font-semibold text-balance sm:text-3xl">
        {screen.title || <span className="opacity-40">Thank-you title</span>}
      </h1>
      {screen.description && (
        <p className="mt-2 text-pretty whitespace-pre-line text-(--f-muted)">
          {screen.description}
        </p>
      )}
    </div>
  )
}
