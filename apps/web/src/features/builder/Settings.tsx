import {
  QUESTION_TYPES,
  type Question,
  type QuestionOf,
  type QuestionType,
} from '@poppyform/shared'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Switch } from '@/components/ui/Switch'
import { TextArea } from '@/components/ui/TextArea'
import { cn } from '@/lib/cn'
import { OptionsEditor } from './OptionsEditor'
import { useBuilder, useSelectedQuestion } from './store'

const sectionTitle = 'text-xs font-semibold tracking-wide text-text-muted uppercase'

/** A number field where empty means "no limit". */
function NumberField({
  label,
  value,
  onChange,
  min,
  integer,
  error,
}: {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  min?: number
  integer?: boolean
  error?: string
}) {
  return (
    <Input
      label={label}
      type="number"
      inputMode={integer ? 'numeric' : 'decimal'}
      step={integer ? 1 : 'any'}
      min={min}
      placeholder="No limit"
      value={value ?? ''}
      error={error}
      onChange={(e) => {
        if (e.target.value === '') return onChange(null)
        const n = integer ? parseInt(e.target.value, 10) : Number(e.target.value)
        if (Number.isFinite(n)) onChange(n)
      }}
    />
  )
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex rounded-full bg-surface-muted p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-9 flex-1 rounded-full text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring',
              value === o.value
                ? 'bg-surface text-text shadow-[0_0_0_1px_var(--border)]'
                : 'text-text-muted hover:text-text',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function TypeSettings({
  q,
  update,
}: {
  q: Question
  update: (patch: Partial<Question>, group?: string) => void
}) {
  switch (q.type) {
    case 'short_text':
    case 'long_text':
      return (
        <>
          <Input
            label="Placeholder"
            value={q.placeholder}
            maxLength={100}
            placeholder="Type your answer here…"
            onChange={(e) => update({ placeholder: e.target.value }, 'placeholder')}
          />
          <NumberField
            label="Max characters"
            integer
            min={1}
            value={q.maxLength}
            onChange={(maxLength) => update({ maxLength }, 'maxLength')}
          />
        </>
      )
    case 'email':
      return (
        <Input
          label="Placeholder"
          value={q.placeholder}
          maxLength={100}
          placeholder="name@example.com"
          onChange={(e) => update({ placeholder: e.target.value }, 'placeholder')}
        />
      )
    case 'number': {
      const badRange = q.min !== null && q.max !== null && q.min > q.max
      return (
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Min"
              value={q.min}
              integer={q.integer}
              onChange={(min) => update({ min }, 'min')}
            />
            <NumberField
              label="Max"
              value={q.max}
              integer={q.integer}
              onChange={(max) => update({ max }, 'max')}
              error={badRange ? 'Max must be at least min.' : undefined}
            />
          </div>
          <Switch
            label="Whole numbers only"
            checked={q.integer}
            onChange={(integer) => update({ integer })}
          />
        </>
      )
    }
    case 'single_choice':
    case 'multiple_choice':
    case 'dropdown':
      return (
        <>
          <OptionsEditor
            options={q.options}
            onChange={(options, group) => update({ options }, group)}
          />
          {q.type !== 'dropdown' && (
            <div className="flex flex-col">
              <Switch
                label="Add an “Other” option"
                checked={q.allowOther}
                onChange={(allowOther) => update({ allowOther })}
              />
              <Switch
                label="Shuffle options"
                hint="A new order for each person"
                checked={q.shuffle}
                onChange={(shuffle) => update({ shuffle })}
              />
            </div>
          )}
          {q.type === 'multiple_choice' && <SelectionLimits q={q} update={update} />}
        </>
      )
    case 'rating':
      return (
        <>
          <Segmented
            label="Scale"
            value={q.scale}
            options={[
              { value: 'stars', label: '1–5 stars' },
              { value: 'nps', label: '0–10 (NPS)' },
            ]}
            onChange={(scale) => update({ scale })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Low end label"
              value={q.lowLabel}
              maxLength={40}
              placeholder={q.scale === 'nps' ? 'Not likely' : 'Poor'}
              onChange={(e) => update({ lowLabel: e.target.value }, 'lowLabel')}
            />
            <Input
              label="High end label"
              value={q.highLabel}
              maxLength={40}
              placeholder={q.scale === 'nps' ? 'Very likely' : 'Great'}
              onChange={(e) => update({ highLabel: e.target.value }, 'highLabel')}
            />
          </div>
        </>
      )
    case 'date':
    case 'yes_no':
      return null
  }
}

function SelectionLimits({
  q,
  update,
}: {
  q: QuestionOf<'multiple_choice'>
  update: (patch: Partial<Question>, group?: string) => void
}) {
  const badRange = q.minSelected !== null && q.maxSelected !== null && q.minSelected > q.maxSelected
  return (
    <div className="grid grid-cols-2 gap-3">
      <NumberField
        label="At least"
        integer
        min={1}
        value={q.minSelected}
        onChange={(minSelected) => update({ minSelected }, 'minSelected')}
      />
      <NumberField
        label="At most"
        integer
        min={1}
        value={q.maxSelected}
        onChange={(maxSelected) => update({ maxSelected }, 'maxSelected')}
        error={badRange ? 'Must be at least the minimum.' : undefined}
      />
    </div>
  )
}

function QuestionSettings({ q }: { q: Question }) {
  const updateQuestion = useBuilder((s) => s.updateQuestion)
  const changeType = useBuilder((s) => s.changeType)
  const duplicateQuestion = useBuilder((s) => s.duplicateQuestion)
  const removeQuestion = useBuilder((s) => s.removeQuestion)
  const update = (patch: Partial<Question>, group?: string) => updateQuestion(q.id, patch, group)

  return (
    <div className="flex flex-col gap-4">
      <h2 className={sectionTitle}>Question settings</h2>
      <Select
        label="Type"
        value={q.type}
        onChange={(e) => changeType(q.id, e.target.value as QuestionType)}
      >
        {QUESTION_TYPES.map((t) => (
          <option key={t.type} value={t.type}>
            {t.label}
          </option>
        ))}
      </Select>
      <TextArea
        label="Question"
        value={q.title}
        maxLength={500}
        placeholder="What do you want to ask?"
        onChange={(e) => update({ title: e.target.value }, 'title')}
      />
      <TextArea
        label="Description"
        value={q.description}
        maxLength={1000}
        placeholder="Optional help text"
        onChange={(e) => update({ description: e.target.value }, 'description')}
      />
      <TypeSettings q={q} update={update} />
      <div className="border-t border-border pt-3">
        <Switch
          label="Required"
          hint="People can’t skip it"
          checked={q.required}
          onChange={(required) => update({ required })}
        />
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button variant="secondary" size="sm" onClick={() => duplicateQuestion(q.id)}>
          Duplicate
        </Button>
        <Button variant="danger" size="sm" onClick={() => removeQuestion(q.id)}>
          Delete question
        </Button>
      </div>
      <p className="text-xs text-text-muted">
        Deleted something by mistake? Ctrl+Z / ⌘Z brings it back.
      </p>
    </div>
  )
}

function WelcomeSettings() {
  const welcome = useBuilder((s) => s.draft.screens.welcome)
  const updateScreen = useBuilder((s) => s.updateScreen)
  return (
    <div className="flex flex-col gap-4">
      <h2 className={sectionTitle}>Welcome screen</h2>
      <Switch
        label="Show a welcome screen"
        hint="Before the first question"
        checked={welcome.enabled}
        onChange={(enabled) => updateScreen('welcome', { enabled })}
      />
      {welcome.enabled && (
        <>
          <TextArea
            label="Title"
            value={welcome.title}
            maxLength={500}
            placeholder="Help us make the meetup better"
            onChange={(e) => updateScreen('welcome', { title: e.target.value }, 'title')}
          />
          <TextArea
            label="Description"
            value={welcome.description}
            maxLength={1000}
            placeholder="It takes about 2 minutes."
            onChange={(e) =>
              updateScreen('welcome', { description: e.target.value }, 'description')
            }
          />
          <Input
            label="Button"
            value={welcome.buttonLabel}
            maxLength={40}
            placeholder="Start"
            onChange={(e) => updateScreen('welcome', { buttonLabel: e.target.value }, 'button')}
          />
        </>
      )}
    </div>
  )
}

function ThankYouSettings() {
  const thankYou = useBuilder((s) => s.draft.screens.thankYou)
  const updateScreen = useBuilder((s) => s.updateScreen)
  return (
    <div className="flex flex-col gap-4">
      <h2 className={sectionTitle}>Thank-you screen</h2>
      <TextArea
        label="Title"
        value={thankYou.title}
        maxLength={500}
        onChange={(e) => updateScreen('thankYou', { title: e.target.value }, 'title')}
      />
      <TextArea
        label="Description"
        value={thankYou.description}
        maxLength={1000}
        placeholder="Optional"
        onChange={(e) => updateScreen('thankYou', { description: e.target.value }, 'description')}
      />
    </div>
  )
}

export function Settings() {
  const selected = useBuilder((s) => s.selected)
  const question = useSelectedQuestion()

  return (
    <div className="p-4">
      {selected === 'welcome' ? (
        <WelcomeSettings />
      ) : selected === 'thankYou' ? (
        <ThankYouSettings />
      ) : question ? (
        // Keyed so that switching questions resets local field state (and focus).
        <QuestionSettings key={question.id} q={question} />
      ) : (
        <p className="pt-2 text-sm text-text-muted">Select a question to edit it.</p>
      )}
    </div>
  )
}
