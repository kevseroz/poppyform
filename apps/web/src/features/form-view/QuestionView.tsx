import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type {
  AnswerValue,
  MultipleChoiceAnswer,
  Option,
  Question,
  QuestionOf,
  Screens,
  SingleChoiceAnswer,
} from '@poppyform/shared'
import { TEXT_MAX } from '@poppyform/shared'
import { cn } from '@/lib/cn'
import { InlineText } from './InlineText'

/** advance: the person picked by clicking or by letter key, so the form may move on. */
export type AnswerChange = (value: AnswerValue | undefined, opts?: { advance?: boolean }) => void

export const OTHER = 'other'

export const letter = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1))

/** Options in the order this person sees them, plus "Other" when allowed. */
export function displayOptions(q: Question, order?: string[]): Option[] {
  if (!('options' in q)) return []
  const options = order
    ? order.map((id) => q.options.find((o) => o.id === id)).filter((o): o is Option => !!o)
    : q.options
  const other = 'allowOther' in q && q.allowOther ? [{ id: OTHER, label: 'Other' }] : []
  return [...options, ...other]
}

/*
 * Choices are real radio/checkbox inputs, visually hidden inside a styled label. Screen
 * readers, arrow keys between radios and form semantics all come from the browser.
 */
const choiceBase =
  'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-(--f-radius) px-3 text-left transition-colors duration-150 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--f-accent)'
const choiceIdle =
  'bg-(--f-accent)/8 shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--f-accent)_35%,transparent)] hover:bg-(--f-accent)/14'
const choiceOn = 'bg-(--f-accent)/18 shadow-[inset_0_0_0_2px_var(--f-accent)]'

/**
 * Tells a click apart from arrow keys: arrows also change a radio, but moving through
 * options with the keyboard must not jump to the next question.
 */
function usePointerPick() {
  const byPointer = useRef(false)
  return {
    onPointerDown: () => (byPointer.current = true),
    onKeyDown: () => (byPointer.current = false),
    consume: () => {
      const was = byPointer.current
      byPointer.current = false
      return was
    },
  }
}

function Choice({
  name,
  index,
  label,
  checked,
  onChange,
  multiple,
  pointer,
}: {
  name: string
  index: number
  label: string
  checked: boolean
  onChange: () => void
  multiple?: boolean
  pointer?: ReturnType<typeof usePointerPick>
}) {
  return (
    <label
      className={cn(choiceBase, checked ? choiceOn : choiceIdle)}
      onPointerDown={pointer?.onPointerDown}
    >
      <input
        type={multiple ? 'checkbox' : 'radio'}
        name={name}
        checked={checked}
        onChange={onChange}
        onKeyDown={pointer?.onKeyDown}
        className="sr-only"
      />
      <span
        aria-hidden
        className={cn(
          'grid size-6 shrink-0 place-items-center rounded-(--f-radius-sm) text-xs font-bold',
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

const lineInput =
  'w-full max-w-md border-b-2 border-(--f-line) bg-transparent pb-2 text-xl text-(--f-text) placeholder:text-(--f-muted)/70 focus-visible:border-(--f-accent) focus-visible:outline-none aria-invalid:border-(--f-danger)'

function OtherInput({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  // Focused once when "Other" is picked: the next thing to do is type.
  useEffect(() => ref.current?.focus(), [])
  return (
    <input
      ref={ref}
      aria-label="Your other answer"
      value={value}
      maxLength={500}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Type your answer…"
      className={cn(lineInput, 'mt-1 text-lg')}
    />
  )
}

function SingleChoice({
  q,
  value,
  onChange,
  order,
}: {
  q: QuestionOf<'single_choice'>
  value: SingleChoiceAnswer | undefined
  onChange: AnswerChange
  order?: string[]
}) {
  const name = useId()
  const pointer = usePointerPick()
  const isOther = !!value && 'other' in value
  return (
    <Group legend={q.title || 'Options'} className="flex max-w-md flex-col gap-2">
      {displayOptions(q, order).map((o, i) => (
        <Choice
          key={o.id}
          name={name}
          index={i}
          label={o.label}
          pointer={pointer}
          checked={
            o.id === OTHER ? isOther : !!value && 'optionId' in value && value.optionId === o.id
          }
          onChange={() => {
            const byPointer = pointer.consume()
            if (o.id === OTHER)
              onChange({ other: isOther ? (value as { other: string }).other : '' })
            else onChange({ optionId: o.id }, { advance: byPointer })
          }}
        />
      ))}
      {isOther && (
        <OtherInput
          value={(value as { other: string }).other}
          onChange={(other) => onChange({ other })}
        />
      )}
    </Group>
  )
}

function MultipleChoice({
  q,
  value,
  onChange,
  order,
}: {
  q: QuestionOf<'multiple_choice'>
  value: MultipleChoiceAnswer | undefined
  onChange: AnswerChange
  order?: string[]
}) {
  const name = useId()
  const ids = value?.optionIds ?? []
  const hasOther = value?.other !== undefined
  const set = (next: MultipleChoiceAnswer) =>
    onChange(next.optionIds.length || next.other !== undefined ? next : undefined)

  return (
    <Group legend={q.title || 'Options'} className="flex max-w-md flex-col gap-2">
      {(q.minSelected || q.maxSelected) && (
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
      {displayOptions(q, order).map((o, i) => (
        <Choice
          key={o.id}
          name={name}
          index={i}
          label={o.label}
          multiple
          checked={o.id === OTHER ? hasOther : ids.includes(o.id)}
          onChange={() => {
            if (o.id === OTHER) {
              set({ optionIds: ids, ...(hasOther ? {} : { other: '' }) })
            } else {
              const next = ids.includes(o.id) ? ids.filter((x) => x !== o.id) : [...ids, o.id]
              set({ optionIds: next, ...(hasOther ? { other: value?.other } : {}) })
            }
          }}
        />
      ))}
      {hasOther && (
        <OtherInput
          value={value?.other ?? ''}
          onChange={(other) => set({ optionIds: ids, other })}
        />
      )}
    </Group>
  )
}

function Rating({
  q,
  value,
  onChange,
}: {
  q: QuestionOf<'rating'>
  value: number | undefined
  onChange: AnswerChange
}) {
  const name = useId()
  const pointer = usePointerPick()
  const pick = (n: number) => onChange(n, { advance: pointer.consume() })

  if (q.scale === 'stars') {
    return (
      <Group legend={q.title || 'Rating'} className="flex flex-col gap-2">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              onPointerDown={pointer.onPointerDown}
              className="grid size-12 cursor-pointer place-items-center rounded-(--f-radius) text-3xl leading-none text-(--f-accent) has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-(--f-accent)"
            >
              <input
                type="radio"
                name={name}
                checked={value === n}
                onChange={() => pick(n)}
                onKeyDown={pointer.onKeyDown}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                className="sr-only"
              />
              <span aria-hidden>{value !== undefined && n <= value ? '★' : '☆'}</span>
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
            onPointerDown={pointer.onPointerDown}
            className={cn(
              'grid h-11 cursor-pointer place-items-center rounded-(--f-radius-sm) text-sm font-semibold tabular-nums has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--f-accent)',
              value === n ? 'bg-(--f-accent) text-(--f-accent-fg)' : choiceIdle,
            )}
          >
            <input
              type="radio"
              name={name}
              checked={value === n}
              onChange={() => pick(n)}
              onKeyDown={pointer.onKeyDown}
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

function YesNo({
  q,
  value,
  onChange,
}: {
  q: QuestionOf<'yes_no'>
  value: boolean | undefined
  onChange: AnswerChange
}) {
  const name = useId()
  const pointer = usePointerPick()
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
          pointer={pointer}
          checked={value === v}
          onChange={() => onChange(v, { advance: pointer.consume() })}
        />
      ))}
    </Group>
  )
}

function Answer({
  q,
  value,
  onChange,
  order,
  errorId,
  invalid,
}: {
  q: Question
  value: AnswerValue | undefined
  onChange: AnswerChange
  order?: string[]
  errorId: string
  invalid: boolean
}) {
  const label = q.title || 'Answer'
  const text = typeof value === 'string' ? value : ''
  const field = {
    'aria-label': label,
    'aria-invalid': invalid || undefined,
    'aria-describedby': invalid ? errorId : undefined,
    'data-answer-input': true,
  }

  switch (q.type) {
    case 'short_text':
      return (
        <input
          {...field}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder={q.placeholder || 'Type your answer here…'}
          maxLength={q.maxLength ?? undefined}
          className={lineInput}
        />
      )
    case 'long_text':
      return (
        <textarea
          {...field}
          rows={3}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder={q.placeholder || 'Type your answer here…'}
          maxLength={q.maxLength ?? undefined}
          className={cn(lineInput, 'field-sizing-content resize-none')}
        />
      )
    case 'email':
      return (
        <input
          {...field}
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder={q.placeholder || 'name@example.com'}
          className={lineInput}
        />
      )
    case 'number':
      return (
        <input
          {...field}
          type="number"
          inputMode={q.integer ? 'numeric' : 'decimal'}
          min={q.min ?? undefined}
          max={q.max ?? undefined}
          step={q.integer ? 1 : 'any'}
          value={typeof value === 'number' ? value : ''}
          onChange={(e) => onChange(e.target.value === '' ? undefined : e.target.valueAsNumber)}
          placeholder="Type a number…"
          className={cn(lineInput, 'max-w-60')}
        />
      )
    case 'single_choice':
      return (
        <SingleChoice
          q={q}
          value={value as SingleChoiceAnswer | undefined}
          onChange={onChange}
          order={order}
        />
      )
    case 'multiple_choice':
      return (
        <MultipleChoice
          q={q}
          value={value as MultipleChoiceAnswer | undefined}
          onChange={onChange}
          order={order}
        />
      )
    case 'dropdown':
      return (
        <select
          {...field}
          value={text}
          onChange={(e) => onChange(e.target.value || undefined)}
          className={cn(lineInput, 'appearance-none')}
        >
          <option value="" disabled>
            Choose an option…
          </option>
          {displayOptions(q, order).map((o) => (
            <option key={o.id} value={o.id}>
              {o.label || 'Empty option'}
            </option>
          ))}
        </select>
      )
    case 'rating':
      return (
        <Rating q={q} value={typeof value === 'number' ? value : undefined} onChange={onChange} />
      )
    case 'date':
      return (
        <input
          {...field}
          type="date"
          value={text}
          onChange={(e) => onChange(e.target.value || undefined)}
          className={cn(lineInput, 'max-w-60')}
        />
      )
    case 'yes_no':
      return (
        <YesNo q={q} value={typeof value === 'boolean' ? value : undefined} onChange={onChange} />
      )
  }
}

export function QuestionView({
  question,
  number,
  value,
  onChange,
  error,
  order,
  onNext,
  nextLabel = 'OK',
  pending = false,
  onEdit,
}: {
  question: Question
  number: number
  value: AnswerValue | undefined
  onChange: AnswerChange
  error?: string | null
  order?: string[]
  onNext?: () => void
  nextLabel?: string
  pending?: boolean
  /** Builder preview only: the title and description can be typed into in place. */
  onEdit?: (field: 'title' | 'description', value: string) => void
}) {
  const errorId = useId()
  const multiLine = question.type === 'long_text'
  return (
    <div className="flex w-full max-w-2xl flex-col">
      <p className="text-sm font-semibold text-(--f-accent)">
        {number} <span aria-hidden>→</span>
      </p>
      <h2 className="mt-2 text-2xl leading-snug font-semibold text-balance break-words sm:text-3xl">
        {onEdit ? (
          <InlineText
            label="Question in preview"
            value={question.title}
            placeholder="Your question here"
            maxLength={TEXT_MAX}
            onChange={(v) => onEdit('title', v)}
            suffix={question.required && <span className="text-(--f-accent)"> *</span>}
          />
        ) : (
          <>
            {question.title || <span className="opacity-40">Your question here</span>}
            {question.required && (
              <span className="text-(--f-accent)" aria-label="(required)">
                {' '}
                *
              </span>
            )}
          </>
        )}
      </h2>
      {onEdit ? (
        <InlineText
          multiline
          label="Description in preview"
          value={question.description}
          placeholder="Add a description (optional)"
          maxLength={TEXT_MAX * 2}
          onChange={(v) => onEdit('description', v)}
          className="mt-2 text-(--f-muted)"
        />
      ) : (
        question.description && (
          <p className="mt-2 text-pretty whitespace-pre-line text-(--f-muted)">
            {question.description}
          </p>
        )
      )}
      <div className="mt-8">
        <Answer
          q={question}
          value={value}
          onChange={onChange}
          order={order}
          errorId={errorId}
          invalid={!!error}
        />
      </div>
      <p id={errorId} role="alert" className="mt-3 min-h-6 text-sm font-medium text-(--f-danger)">
        {error && (
          <>
            <span aria-hidden>! </span>
            {error}
          </>
        )}
      </p>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onNext}
          disabled={pending}
          className="flex h-12 min-w-24 items-center justify-center gap-2 rounded-(--f-radius) bg-(--f-accent) px-6 font-semibold text-(--f-accent-fg) transition-[opacity,scale] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--f-accent) disabled:opacity-60"
        >
          {pending && (
            <span
              aria-hidden
              className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent"
            />
          )}
          {nextLabel}
        </button>
        <span className="hidden text-sm text-(--f-muted) sm:inline">
          press <kbd className="font-semibold">{multiLine ? 'Ctrl + Enter' : 'Enter ↵'}</kbd>
        </span>
      </div>
    </div>
  )
}

/** The builder's preview: a question you can click through, with nothing sent anywhere. */
export function PreviewQuestion({
  question,
  number,
  onEdit,
}: {
  question: Question
  number: number
  onEdit?: (field: 'title' | 'description', value: string) => void
}) {
  const [value, setValue] = useState<AnswerValue | undefined>(undefined)
  // Start fresh when the question or its type changes.
  const [key, setKey] = useState(question.id + question.type)
  if (key !== question.id + question.type) {
    setKey(question.id + question.type)
    setValue(undefined)
  }
  return (
    <QuestionView
      question={question}
      number={number}
      value={value}
      onChange={(v) => setValue(v)}
      onEdit={onEdit}
    />
  )
}

/** Builder preview only: a screen's title and description typed into in place. */
type ScreenEdit = (field: 'title' | 'description', value: string) => void

export function WelcomeView({
  screen,
  onStart,
  onEdit,
}: {
  screen: Screens['welcome']
  onStart?: () => void
  onEdit?: ScreenEdit
}) {
  return (
    <div className="flex w-full max-w-xl flex-col items-start">
      <h1 className="w-full text-3xl leading-tight font-semibold text-balance sm:text-4xl">
        {onEdit ? (
          <InlineText
            label="Welcome title in preview"
            value={screen.title}
            placeholder="Welcome title"
            maxLength={TEXT_MAX}
            onChange={(v) => onEdit('title', v)}
          />
        ) : (
          screen.title || <span className="opacity-40">Welcome title</span>
        )}
      </h1>
      {onEdit ? (
        <InlineText
          multiline
          label="Welcome description in preview"
          value={screen.description}
          placeholder="Add a description (optional)"
          maxLength={TEXT_MAX * 2}
          onChange={(v) => onEdit('description', v)}
          className="mt-3 w-full text-(--f-muted)"
        />
      ) : (
        screen.description && (
          <p className="mt-3 text-pretty whitespace-pre-line text-(--f-muted)">
            {screen.description}
          </p>
        )
      )}
      <button
        type="button"
        onClick={onStart}
        className="mt-8 flex h-12 items-center rounded-(--f-radius) bg-(--f-accent) px-6 font-semibold text-(--f-accent-fg) transition-[scale] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--f-accent)"
      >
        {screen.buttonLabel || 'Start'}
      </button>
    </div>
  )
}

export function ThankYouView({
  screen,
  footer,
  onEdit,
}: {
  screen: Screens['thankYou']
  footer?: ReactNode
  onEdit?: ScreenEdit
}) {
  return (
    <div className="flex max-w-md flex-col items-center text-center">
      <span
        aria-hidden
        className="grid size-14 place-items-center rounded-full bg-(--f-accent) text-2xl text-(--f-accent-fg)"
      >
        ✓
      </span>
      <h1 className="mt-5 w-full text-2xl font-semibold text-balance sm:text-3xl">
        {onEdit ? (
          <InlineText
            label="Thank-you title in preview"
            value={screen.title}
            placeholder="Thank-you title"
            maxLength={TEXT_MAX}
            onChange={(v) => onEdit('title', v)}
            className="text-center"
          />
        ) : (
          screen.title || <span className="opacity-40">Thank-you title</span>
        )}
      </h1>
      {onEdit ? (
        <InlineText
          multiline
          label="Thank-you description in preview"
          value={screen.description}
          placeholder="Add a description (optional)"
          maxLength={TEXT_MAX * 2}
          onChange={(v) => onEdit('description', v)}
          className="mt-2 w-full text-center text-(--f-muted)"
        />
      ) : (
        screen.description && (
          <p className="mt-2 text-pretty whitespace-pre-line text-(--f-muted)">
            {screen.description}
          </p>
        )
      )}
      {footer}
    </div>
  )
}
