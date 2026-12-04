import {
  QUESTION_TYPES,
  type Question,
  type QuestionOf,
  type QuestionType,
} from '@poppyform/shared'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
  return (
    <Input
      label={label}
      type="number"
      inputMode={integer ? 'numeric' : 'decimal'}
      step={integer ? 1 : 'any'}
      min={min}
      placeholder={t('builder.settings.noLimit')}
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
  const { t } = useTranslation()
  switch (q.type) {
    case 'short_text':
    case 'long_text':
      return (
        <>
          <Input
            label={t('builder.settings.placeholder')}
            value={q.placeholder}
            maxLength={100}
            placeholder={t('builder.settings.textPlaceholder')}
            onChange={(e) => update({ placeholder: e.target.value }, 'placeholder')}
          />
          <NumberField
            label={t('builder.settings.maxChars')}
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
          label={t('builder.settings.placeholder')}
          value={q.placeholder}
          maxLength={100}
          placeholder={t('builder.settings.emailPlaceholder')}
          onChange={(e) => update({ placeholder: e.target.value }, 'placeholder')}
        />
      )
    case 'number': {
      const badRange = q.min !== null && q.max !== null && q.min > q.max
      return (
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label={t('builder.settings.min')}
              value={q.min}
              integer={q.integer}
              onChange={(min) => update({ min }, 'min')}
            />
            <NumberField
              label={t('builder.settings.max')}
              value={q.max}
              integer={q.integer}
              onChange={(max) => update({ max }, 'max')}
              error={badRange ? t('builder.settings.maxBelowMin') : undefined}
            />
          </div>
          <Switch
            label={t('builder.settings.wholeNumbers')}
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
                label={t('builder.settings.other')}
                checked={q.allowOther}
                onChange={(allowOther) => update({ allowOther })}
              />
              <Switch
                label={t('builder.settings.shuffle')}
                hint={t('builder.settings.shuffleHint')}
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
            label={t('builder.settings.scale')}
            value={q.scale}
            options={[
              { value: 'stars', label: t('builder.settings.stars') },
              { value: 'nps', label: t('builder.settings.nps') },
            ]}
            onChange={(scale) => update({ scale })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={t('builder.settings.lowLabel')}
              value={q.lowLabel}
              maxLength={40}
              placeholder={
                q.scale === 'nps' ? t('builder.settings.npsLow') : t('builder.settings.starsLow')
              }
              onChange={(e) => update({ lowLabel: e.target.value }, 'lowLabel')}
            />
            <Input
              label={t('builder.settings.highLabel')}
              value={q.highLabel}
              maxLength={40}
              placeholder={
                q.scale === 'nps' ? t('builder.settings.npsHigh') : t('builder.settings.starsHigh')
              }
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
  const { t } = useTranslation()
  const badRange = q.minSelected !== null && q.maxSelected !== null && q.minSelected > q.maxSelected
  return (
    <div className="grid grid-cols-2 gap-3">
      <NumberField
        label={t('builder.settings.atLeast')}
        integer
        min={1}
        value={q.minSelected}
        onChange={(minSelected) => update({ minSelected }, 'minSelected')}
      />
      <NumberField
        label={t('builder.settings.atMost')}
        integer
        min={1}
        value={q.maxSelected}
        onChange={(maxSelected) => update({ maxSelected }, 'maxSelected')}
        error={badRange ? t('builder.settings.atMostBelowMin') : undefined}
      />
    </div>
  )
}

function QuestionSettings({ q }: { q: Question }) {
  const { t } = useTranslation()
  const updateQuestion = useBuilder((s) => s.updateQuestion)
  const changeType = useBuilder((s) => s.changeType)
  const duplicateQuestion = useBuilder((s) => s.duplicateQuestion)
  const removeQuestion = useBuilder((s) => s.removeQuestion)
  const update = (patch: Partial<Question>, group?: string) => updateQuestion(q.id, patch, group)

  return (
    <div className="flex flex-col gap-4">
      <h2 className={sectionTitle}>{t('builder.settings.heading')}</h2>
      <Select
        label={t('builder.settings.type')}
        value={q.type}
        onChange={(value) => changeType(q.id, value as QuestionType)}
        options={QUESTION_TYPES.map(({ type }) => ({
          value: type,
          label: t(`questionTypes.${type}.label`),
        }))}
      />
      <TextArea
        label={t('builder.settings.question')}
        value={q.title}
        maxLength={500}
        placeholder={t('builder.settings.questionPlaceholder')}
        onChange={(e) => update({ title: e.target.value }, 'title')}
      />
      <TextArea
        label={t('builder.settings.description')}
        value={q.description}
        maxLength={1000}
        placeholder={t('builder.settings.descriptionPlaceholder')}
        onChange={(e) => update({ description: e.target.value }, 'description')}
      />
      <TypeSettings q={q} update={update} />
      <div className="border-t border-border pt-3">
        <Switch
          label={t('builder.settings.required')}
          hint={t('builder.settings.requiredHint')}
          checked={q.required}
          onChange={(required) => update({ required })}
        />
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button variant="secondary" size="sm" onClick={() => duplicateQuestion(q.id)}>
          {t('builder.settings.duplicate')}
        </Button>
        <Button variant="danger" size="sm" onClick={() => removeQuestion(q.id)}>
          {t('builder.settings.delete')}
        </Button>
      </div>
      <p className="text-xs text-text-muted">{t('builder.settings.undoTip')}</p>
    </div>
  )
}

function WelcomeSettings() {
  const { t } = useTranslation()
  const welcome = useBuilder((s) => s.draft.screens.welcome)
  const updateScreen = useBuilder((s) => s.updateScreen)
  return (
    <div className="flex flex-col gap-4">
      <h2 className={sectionTitle}>{t('builder.settings.welcomeHeading')}</h2>
      <Switch
        label={t('builder.settings.showWelcome')}
        hint={t('builder.settings.showWelcomeHint')}
        checked={welcome.enabled}
        onChange={(enabled) => updateScreen('welcome', { enabled })}
      />
      {welcome.enabled && (
        <>
          <TextArea
            label={t('builder.settings.title')}
            value={welcome.title}
            maxLength={500}
            placeholder={t('builder.settings.welcomeTitlePlaceholder')}
            onChange={(e) => updateScreen('welcome', { title: e.target.value }, 'title')}
          />
          <TextArea
            label={t('builder.settings.description')}
            value={welcome.description}
            maxLength={1000}
            placeholder={t('builder.settings.welcomeDescriptionPlaceholder')}
            onChange={(e) =>
              updateScreen('welcome', { description: e.target.value }, 'description')
            }
          />
          <Input
            label={t('builder.settings.button')}
            value={welcome.buttonLabel}
            maxLength={40}
            placeholder={t('builder.settings.buttonPlaceholder')}
            onChange={(e) => updateScreen('welcome', { buttonLabel: e.target.value }, 'button')}
          />
        </>
      )}
    </div>
  )
}

function ThankYouSettings() {
  const { t } = useTranslation()
  const thankYou = useBuilder((s) => s.draft.screens.thankYou)
  const updateScreen = useBuilder((s) => s.updateScreen)
  return (
    <div className="flex flex-col gap-4">
      <h2 className={sectionTitle}>{t('builder.settings.thankYouHeading')}</h2>
      <TextArea
        label={t('builder.settings.title')}
        value={thankYou.title}
        maxLength={500}
        onChange={(e) => updateScreen('thankYou', { title: e.target.value }, 'title')}
      />
      <TextArea
        label={t('builder.settings.description')}
        value={thankYou.description}
        maxLength={1000}
        placeholder={t('builder.settings.optional')}
        onChange={(e) => updateScreen('thankYou', { description: e.target.value }, 'description')}
      />
    </div>
  )
}

export function Settings() {
  const { t } = useTranslation()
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
        <p className="pt-2 text-sm text-text-muted">{t('builder.settings.selectQuestion')}</p>
      )}
    </div>
  )
}
