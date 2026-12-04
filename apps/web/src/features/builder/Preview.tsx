import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Question } from '@poppyform/shared'
import { EyeIcon } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { FormTheme } from '@/features/form-view/FormTheme'
import { PreviewQuestion, ThankYouView, WelcomeView } from '@/features/form-view/QuestionView'
import { FormLanguage } from '@/i18n/FormLanguage'
import { cn } from '@/lib/cn'
import { newOption } from './factory'
import { useBuilder } from './store'
import { TypePicker } from './TypePicker'

type Device = 'desktop' | 'phone'

/**
 * One screen of the form, next to the editor. design: used on the Design tab, where it always
 * shows a question to style. onFullScreen opens the clickable, full-screen preview.
 */
export function Preview({
  design = false,
  onFullScreen,
}: {
  design?: boolean
  onFullScreen: () => void
}) {
  const { t } = useTranslation()
  const [device, setDevice] = useState<Device>('desktop')
  /** Shown on the Design tab while a form has no questions, so there is something to style. */
  const sampleQuestion = useMemo<Question>(
    () => ({
      id: 'q_sample',
      type: 'single_choice',
      title: t('builder.preview.sampleTitle'),
      description: t('builder.preview.sampleDescription'),
      required: true,
      options: [
        { id: 'o_sample1', label: t('builder.preview.sampleFriend') },
        { id: 'o_sample2', label: t('builder.preview.sampleSocial') },
        { id: 'o_sample3', label: t('builder.preview.sampleSearch') },
      ],
      allowOther: false,
      shuffle: false,
    }),
    [t],
  )
  const draft = useBuilder((s) => s.draft)
  const rawSelected = useBuilder((s) => s.selected)
  const addQuestion = useBuilder((s) => s.addQuestion)
  const updateQuestion = useBuilder((s) => s.updateQuestion)
  const updateScreen = useBuilder((s) => s.updateScreen)
  const total = draft.questions.length
  const selected =
    design && total === 0 && rawSelected === null
      ? 'sample'
      : (rawSelected ?? draft.questions[0]?.id ?? null)
  const index = draft.questions.findIndex((q) => q.id === selected)
  const question = selected === 'sample' ? sampleQuestion : draft.questions[index]

  if (total === 0 && !design && selected !== 'welcome' && selected !== 'thankYou') {
    return (
      <div className="grid h-full place-items-center p-6">
        <div className="w-full max-w-md text-center">
          <p className="font-display text-2xl font-semibold">
            {t('builder.preview.firstQuestion')}
          </p>
          <p className="mt-1.5 text-text-muted">{t('builder.preview.pickType')}</p>
          <TypePicker
            onPick={addQuestion}
            className="mt-6 rounded-3xl border border-border bg-surface p-2 text-start"
          />
        </div>
      </div>
    )
  }

  const progress =
    selected === 'thankYou' ? 1 : selected === 'welcome' || index < 0 ? 0 : (index + 1) / total

  return (
    <div className="flex h-full flex-col p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">
            {design ? t('builder.preview.previewTitle') : t('builder.preview.editorTitle')}
          </h2>
          <p className="text-xs text-pretty text-text-muted">
            {design ? t('builder.preview.designHint') : t('builder.preview.editorHint')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <fieldset className="flex rounded-full bg-surface p-1 text-xs font-medium shadow-[0_0_0_1px_var(--border)]">
            <legend className="sr-only">{t('builder.preview.size')}</legend>
            {(['desktop', 'phone'] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={cn(
                  'rounded-full px-3 py-1 focus-visible:outline-2 focus-visible:outline-ring',
                  device === d ? 'bg-text text-bg' : 'text-text-muted hover:text-text',
                )}
              >
                {t(`builder.preview.${d}`)}
              </button>
            ))}
          </fieldset>
          {total > 0 && (
            <Button variant="secondary" size="sm" onClick={onFullScreen}>
              <EyeIcon size={15} />
              {t('builder.previewButton')}
            </Button>
          )}
        </div>
      </div>
      {/* The form in its own language, like people will see it. */}
      <FormLanguage locale={draft.locale}>
        <FormTheme
          lang={draft.locale}
          theme={draft.theme}
          className={cn(
            'mx-auto flex min-h-[28rem] w-full flex-1 flex-col overflow-hidden rounded-3xl shadow-card',
            device === 'phone' && 'max-w-[24rem]',
          )}
        >
          <div className="h-1 bg-(--f-line)">
            <div
              className="h-full bg-(--f-accent) transition-[width] duration-300 ease-out"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <div
            className={cn(
              'flex flex-1 flex-col justify-center overflow-y-auto',
              device === 'phone' ? 'px-6 py-10' : 'px-8 py-12 sm:px-14',
              selected === 'thankYou' && 'items-center',
            )}
          >
            {selected === 'welcome' ? (
              draft.screens.welcome.enabled ? (
                <WelcomeView
                  screen={draft.screens.welcome}
                  onEdit={
                    design
                      ? undefined
                      : (field, value) => updateScreen('welcome', { [field]: value }, field)
                  }
                />
              ) : (
                <p className="text-center text-(--f-muted)">{t('builder.preview.welcomeOff')}</p>
              )
            ) : selected === 'thankYou' ? (
              <ThankYouView
                screen={draft.screens.thankYou}
                onEdit={
                  design
                    ? undefined
                    : (field, value) => updateScreen('thankYou', { [field]: value }, field)
                }
              />
            ) : question ? (
              <PreviewQuestion
                question={question}
                number={Math.max(1, index + 1)}
                // The Design tab only shows the look; editing happens on the Questions tab.
                onEdit={
                  design ? undefined : (patch, group) => updateQuestion(question.id, patch, group)
                }
                onAddOption={
                  design || !('options' in question)
                    ? undefined
                    : () =>
                        updateQuestion(question.id, { options: [...question.options, newOption()] })
                }
              />
            ) : (
              <p className="text-center text-(--f-muted)">{t('builder.preview.selectQuestion')}</p>
            )}
          </div>
        </FormTheme>
      </FormLanguage>
    </div>
  )
}
