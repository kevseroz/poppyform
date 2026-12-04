import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import type {
  AnswerValue,
  MultipleChoiceAnswer,
  Option,
  Question,
  QuestionOf,
  Screens,
  SingleChoiceAnswer,
} from '@poppyform/shared'
import { MAX_OPTIONS, TEXT_MAX } from '@poppyform/shared'
import { cn } from '@/lib/cn'
import { InlineText } from './InlineText'
import { Loader } from '@/components/ui/Loader'

/** advance: the person picked by clicking or by letter key, so the form may move on. */
export type AnswerChange = (value: AnswerValue | undefined, opts?: { advance?: boolean }) => void

export const OTHER = 'other'

export const letter = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1))

/** Options in the order this person sees them, plus "Other" when allowed. */
export function displayOptions(q: Question, order?: string[], otherLabel = 'Other'): Option[] {
  if (!('options' in q)) return []
  const options = order
    ? order.map((id) => q.options.find((o) => o.id === id)).filter((o): o is Option => !!o)
    : q.options
  const other = 'allowOther' in q && q.allowOther ? [{ id: OTHER, label: otherLabel }] : []
  return [...options, ...other]
}

/*
 * Choices are real radio/checkbox inputs, visually hidden inside a styled label. Screen
 * readers, arrow keys between radios and form semantics all come from the browser.
 */
const choiceBase =
  'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-(--f-radius) px-3 text-start transition-colors duration-150 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--f-accent)'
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
  const { t } = useTranslation()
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
        {label || <span className="opacity-50">{t('fill.emptyOption')}</span>}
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
  const { t } = useTranslation()
  const ref = useRef<HTMLInputElement>(null)
  // Focused once when "Other" is picked: the next thing to do is type.
  useEffect(() => ref.current?.focus(), [])
  return (
    <input
      ref={ref}
      aria-label={t('fill.otherAnswer')}
      value={value}
      maxLength={500}
      onChange={(e) => onChange(e.target.value)}
      placeholder={t('fill.otherPlaceholder')}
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
  const { t } = useTranslation()
  const name = useId()
  const pointer = usePointerPick()
  const isOther = !!value && 'other' in value
  return (
    <Group legend={q.title || t('fill.options')} className="flex max-w-md flex-col gap-2">
      {displayOptions(q, order, t('fill.other')).map((o, i) => (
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
  const { t } = useTranslation()
  const name = useId()
  const ids = value?.optionIds ?? []
  const hasOther = value?.other !== undefined
  const set = (next: MultipleChoiceAnswer) =>
    onChange(next.optionIds.length || next.other !== undefined ? next : undefined)

  return (
    <Group legend={q.title || t('fill.options')} className="flex max-w-md flex-col gap-2">
      {(q.minSelected || q.maxSelected) && (
        <p className="text-sm text-(--f-muted)">
          {q.minSelected && q.maxSelected
            ? q.minSelected === q.maxSelected
              ? t('fill.chooseExactly', { count: q.minSelected })
              : t('fill.chooseRange', { min: q.minSelected, max: q.maxSelected })
            : q.minSelected
              ? t('fill.chooseAtLeast', { count: q.minSelected })
              : t('fill.chooseUpTo', { count: q.maxSelected ?? 0 })}
        </p>
      )}
      {displayOptions(q, order, t('fill.other')).map((o, i) => (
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
  const { t } = useTranslation()
  const name = useId()
  const pointer = usePointerPick()
  const pick = (n: number) => onChange(n, { advance: pointer.consume() })

  if (q.scale === 'stars') {
    return (
      <Group legend={q.title || t('fill.rating')} className="flex flex-col gap-2">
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
                aria-label={t('fill.stars', { count: n })}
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
    <Group legend={q.title || t('fill.score')} className="flex max-w-lg flex-col gap-2">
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
      <span className="text-end">{high}</span>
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
  const { t } = useTranslation()
  const name = useId()
  const pointer = usePointerPick()
  return (
    <Group legend={q.title || t('fill.yesNo')} className="flex max-w-xs gap-2">
      {(
        [
          [true, t('fill.yes')],
          [false, t('fill.no')],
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
  const { t } = useTranslation()
  const label = q.title || t('fill.answer')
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
          placeholder={q.placeholder || t('fill.typeHere')}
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
          placeholder={q.placeholder || t('fill.typeHere')}
          maxLength={q.maxLength ?? undefined}
          className={cn(lineInput, 'field-sizing-content resize-none')}
        />
      )
    case 'email':
      return (
        <input
          {...field}
          type="email"
          // Addresses are written left to right, in any language.
          dir="ltr"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder={q.placeholder || t('fill.emailPlaceholder')}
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
          placeholder={t('fill.typeNumber')}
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
            {t('fill.chooseOption')}
          </option>
          {displayOptions(q, order, t('fill.other')).map((o) => (
            <option key={o.id} value={o.id}>
              {o.label || t('fill.emptyOption')}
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

/** Builder editor only: change part of the question (grouped for undo, like the sidebar). */
export type QuestionEdit = (patch: Partial<Question>, group: string) => void

/** Looks like a field or a choice, but isn't one: the editor doesn't take answers. */
const staticLine = 'w-full max-w-md border-b-2 border-(--f-line) pb-2 text-xl text-(--f-muted)/70'
const staticChoice = cn(
  'flex min-h-12 w-full items-center gap-3 rounded-(--f-radius) px-3',
  choiceIdle,
)

function LetterBadge({ index }: { index: number }) {
  return (
    <span
      aria-hidden
      className="grid size-6 shrink-0 place-items-center rounded-(--f-radius-sm) text-xs font-bold shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--f-accent)_50%,transparent)]"
    >
      {letter(index)}
    </span>
  )
}

/**
 * The answer area in the builder's editor. Everything the owner wrote (placeholders, option
 * labels, rating labels) can be typed into in place; everything else only shows how it looks.
 */
function EditableAnswer({
  q,
  onEdit,
  onAddOption,
}: {
  q: Question
  onEdit: QuestionEdit
  onAddOption?: () => void
}) {
  const { t } = useTranslation()
  switch (q.type) {
    case 'short_text':
    case 'long_text':
    case 'email':
      return (
        <div className={staticLine}>
          <InlineText
            label={t('fill.editor.placeholder')}
            value={q.placeholder}
            placeholder={q.type === 'email' ? t('fill.emailPlaceholder') : t('fill.typeHere')}
            maxLength={100}
            onChange={(v) => onEdit({ placeholder: v }, 'placeholder')}
          />
        </div>
      )
    case 'number':
      return <div className={cn(staticLine, 'max-w-60')}>{t('fill.typeNumber')}</div>
    case 'date':
      return <div className={cn(staticLine, 'max-w-60')}>{t('fill.editor.dateFormat')}</div>
    case 'single_choice':
    case 'multiple_choice':
    case 'dropdown': {
      const setLabel = (id: string, label: string) =>
        onEdit(
          { options: q.options.map((o) => (o.id === id ? { ...o, label } : o)) },
          `label:${id}`,
        )
      return (
        <div className="flex max-w-xl flex-col gap-2">
          {q.type === 'dropdown' && (
            <p className="text-sm text-(--f-muted)">{t('fill.editor.dropdownOptions')}</p>
          )}
          {q.options.map((o, i) => (
            <div key={o.id} className={staticChoice}>
              {q.type === 'dropdown' ? (
                <span aria-hidden className="w-6 shrink-0 text-center text-sm text-(--f-muted)">
                  {i + 1}
                </span>
              ) : (
                <LetterBadge index={i} />
              )}
              <InlineText
                label={t('fill.editor.option', { n: i + 1 })}
                value={o.label}
                placeholder={t('builder.options.option', { n: i + 1 })}
                maxLength={200}
                onChange={(v) => setLabel(o.id, v)}
                className="flex-1 py-3"
              />
            </div>
          ))}
          {'allowOther' in q && q.allowOther && (
            <div className={staticChoice}>
              <LetterBadge index={q.options.length} />
              <span className="flex-1 text-(--f-muted)">{t('fill.other')}</span>
            </div>
          )}
          {onAddOption && q.options.length < MAX_OPTIONS && (
            <button
              type="button"
              onClick={onAddOption}
              className="w-fit rounded-(--f-radius-sm) px-3 py-1.5 text-sm font-medium text-(--f-muted) hover:bg-(--f-accent)/8 hover:text-(--f-text) focus-visible:outline-2 focus-visible:outline-(--f-accent)"
            >
              {t('fill.editor.addOption')}
            </button>
          )}
        </div>
      )
    }
    case 'rating':
      return (
        <div className={cn('flex flex-col gap-2', q.scale === 'stars' ? 'max-w-64' : 'max-w-lg')}>
          {q.scale === 'stars' ? (
            <div aria-hidden className="flex gap-1 text-3xl leading-none text-(--f-accent)">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className="grid size-12 place-items-center">
                  ☆
                </span>
              ))}
            </div>
          ) : (
            <div aria-hidden className="grid grid-cols-11 gap-1">
              {Array.from({ length: 11 }, (_, n) => (
                <span
                  key={n}
                  className={cn(
                    'grid h-11 place-items-center rounded-(--f-radius-sm) text-sm font-semibold tabular-nums',
                    choiceIdle,
                  )}
                >
                  {n}
                </span>
              ))}
            </div>
          )}
          <div className="flex justify-between gap-4 text-sm text-(--f-muted)">
            <InlineText
              label={t('fill.editor.low')}
              value={q.lowLabel}
              placeholder={t('fill.editor.lowPlaceholder')}
              maxLength={40}
              onChange={(v) => onEdit({ lowLabel: v }, 'lowLabel')}
            />
            <InlineText
              label={t('fill.editor.high')}
              value={q.highLabel}
              placeholder={t('fill.editor.highPlaceholder')}
              maxLength={40}
              onChange={(v) => onEdit({ highLabel: v }, 'highLabel')}
              className="text-end"
            />
          </div>
        </div>
      )
    case 'yes_no':
      return (
        <div className="flex max-w-xs gap-2">
          {[t('fill.yes'), t('fill.no')].map((label, i) => (
            <div key={label} className={staticChoice}>
              <LetterBadge index={i} />
              {label}
            </div>
          ))}
        </div>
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
  nextLabel,
  pending = false,
  onEdit,
  onAddOption,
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
  /** Builder editor only: the owner's text is typed into in place; answers aren't taken. */
  onEdit?: QuestionEdit
  onAddOption?: () => void
}) {
  const { t } = useTranslation()
  const errorId = useId()
  const multiLine = question.type === 'long_text'
  return (
    <div className="flex w-full max-w-2xl flex-col">
      <p className="text-sm font-semibold text-(--f-accent)">
        {number}{' '}
        <span aria-hidden className="inline-block rtl:-scale-x-100">
          →
        </span>
      </p>
      <h2 className="mt-2 text-2xl leading-snug font-semibold text-balance break-words sm:text-3xl">
        {onEdit ? (
          <InlineText
            label={t('fill.editor.question')}
            value={question.title}
            placeholder={t('fill.editor.questionPlaceholder')}
            maxLength={TEXT_MAX}
            onChange={(v) => onEdit({ title: v }, 'title')}
            suffix={question.required && <span className="text-(--f-accent)"> *</span>}
          />
        ) : (
          <>
            {question.title || (
              <span className="opacity-40">{t('fill.editor.questionPlaceholder')}</span>
            )}
            {question.required && (
              <span className="text-(--f-accent)" aria-label={t('fill.required')}>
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
          label={t('fill.editor.description')}
          value={question.description}
          placeholder={t('fill.editor.descriptionPlaceholder')}
          maxLength={TEXT_MAX * 2}
          onChange={(v) => onEdit({ description: v }, 'description')}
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
        {onEdit ? (
          <EditableAnswer q={question} onEdit={onEdit} onAddOption={onAddOption} />
        ) : (
          <Answer
            q={question}
            value={value}
            onChange={onChange}
            order={order}
            errorId={errorId}
            invalid={!!error}
          />
        )}
      </div>
      <p
        id={errorId}
        role="alert"
        className="mt-3 flex min-h-6 gap-1.5 text-sm font-medium text-(--f-danger)"
      >
        {error && (
          <>
            <span aria-hidden>!</span>
            <span>{error}</span>
          </>
        )}
      </p>
      {/* In the editor the button is only for looks. */}
      <div className="mt-4 flex items-center gap-3" inert={onEdit ? true : undefined}>
        <button
          type="button"
          onClick={onNext}
          disabled={pending}
          className="flex h-12 min-w-24 items-center justify-center gap-2 rounded-(--f-radius) bg-(--f-accent) px-6 font-semibold text-(--f-accent-fg) transition-[opacity,scale] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--f-accent) disabled:opacity-60"
        >
          {pending && <Loader inline size={16} />}
          {nextLabel ?? t('fill.ok')}
        </button>
        <span className="hidden text-sm text-(--f-muted) sm:inline">
          <Trans
            i18nKey="fill.press"
            values={{ keys: multiLine ? t('fill.ctrlEnter') : t('fill.enter') }}
            components={{ kbd: <kbd className="font-semibold" /> }}
          />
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
  onAddOption,
}: {
  question: Question
  number: number
  onEdit?: QuestionEdit
  onAddOption?: () => void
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
      onAddOption={onAddOption}
    />
  )
}

/** Builder preview only: a screen's title and description typed into in place. */
type ScreenEdit = (field: 'title' | 'description' | 'buttonLabel', value: string) => void

export function WelcomeView({
  screen,
  onStart,
  onEdit,
}: {
  screen: Screens['welcome']
  onStart?: () => void
  onEdit?: ScreenEdit
}) {
  const { t } = useTranslation()
  return (
    <div className="flex w-full max-w-xl flex-col items-start">
      <h1 className="w-full text-3xl leading-tight font-semibold text-balance sm:text-4xl">
        {onEdit ? (
          <InlineText
            label={t('fill.editor.welcomeTitle')}
            value={screen.title}
            placeholder={t('fill.editor.welcomeTitlePlaceholder')}
            maxLength={TEXT_MAX}
            onChange={(v) => onEdit('title', v)}
          />
        ) : (
          screen.title || (
            <span className="opacity-40">{t('fill.editor.welcomeTitlePlaceholder')}</span>
          )
        )}
      </h1>
      {onEdit ? (
        <InlineText
          multiline
          label={t('fill.editor.welcomeDescription')}
          value={screen.description}
          placeholder={t('fill.editor.descriptionPlaceholder')}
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
      {onEdit ? (
        // Looks like the button; its text is typed into.
        <span className="mt-8 flex h-12 items-center rounded-(--f-radius) bg-(--f-accent) px-6 font-semibold text-(--f-accent-fg)">
          <InlineText
            inline
            label={t('fill.editor.welcomeButton')}
            value={screen.buttonLabel}
            placeholder={t('fill.start')}
            maxLength={40}
            onChange={(v) => onEdit('buttonLabel', v)}
          />
        </span>
      ) : (
        <button
          type="button"
          onClick={onStart}
          className="mt-8 flex h-12 items-center rounded-(--f-radius) bg-(--f-accent) px-6 font-semibold text-(--f-accent-fg) transition-[scale] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--f-accent)"
        >
          {screen.buttonLabel || t('fill.start')}
        </button>
      )}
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
  const { t } = useTranslation()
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
            label={t('fill.editor.thankYouTitle')}
            value={screen.title}
            placeholder={t('fill.editor.thankYouTitlePlaceholder')}
            maxLength={TEXT_MAX}
            onChange={(v) => onEdit('title', v)}
            className="text-center"
          />
        ) : (
          screen.title || (
            <span className="opacity-40">{t('fill.editor.thankYouTitlePlaceholder')}</span>
          )
        )}
      </h1>
      {onEdit ? (
        <InlineText
          multiline
          label={t('fill.editor.thankYouDescription')}
          value={screen.description}
          placeholder={t('fill.editor.descriptionPlaceholder')}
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
