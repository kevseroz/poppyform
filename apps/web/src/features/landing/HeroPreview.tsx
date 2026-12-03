import { useState } from 'react'
import { THEME_PRESETS, type Question } from '@poppyform/shared'
import { FormTheme } from '@/features/form-view/FormTheme'
import { PreviewQuestion } from '@/features/form-view/QuestionView'
import { cn } from '@/lib/cn'

const question: Question = {
  id: 'q_hero1',
  type: 'single_choice',
  title: 'What should we build next?',
  description: 'Pick one. This preview is real: click an answer or switch the theme below.',
  required: true,
  options: [
    { id: 'o_hero1a', label: 'Offline mode' },
    { id: 'o_hero1b', label: 'Calendar sync' },
    { id: 'o_hero1c', label: 'Team spaces' },
  ],
  allowOther: false,
  shuffle: false,
}

const presets = THEME_PRESETS

/** The landing page's live form: the same components as the real fill page. */
export default function HeroPreview() {
  const [presetId, setPresetId] = useState('bloom')
  const preset = presets.find((p) => p.id === presetId) ?? presets[0]!

  return (
    <div className="flex flex-col gap-4">
      <FormTheme
        theme={preset.theme}
        className="flex min-h-[26rem] flex-col overflow-hidden rounded-3xl shadow-pop"
      >
        <div aria-hidden className="h-1 bg-(--f-line)">
          <div className="h-full w-2/5 bg-(--f-accent)" />
        </div>
        <div className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-10">
          <PreviewQuestion question={question} number={2} />
        </div>
      </FormTheme>
      {/* Every theme as a small swatch: compact enough to show them all under the preview. */}
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 flex items-baseline gap-2 text-sm">
          <span className="text-text-muted">Theme</span>
          <span aria-live="polite" className="font-semibold">
            {preset.name}
          </span>
        </legend>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-12 sm:gap-1.5">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-label={p.name}
              title={p.name}
              aria-pressed={p.id === presetId}
              onClick={() => setPresetId(p.id)}
              className={cn(
                'aspect-square w-full max-w-11 rounded-full shadow-[inset_0_0_0_1px_oklch(0_0_0/0.12)] transition-[scale,box-shadow] duration-150 ease-out hover:scale-110 active:scale-95',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                p.id === presetId &&
                  'shadow-[inset_0_0_0_1px_oklch(0_0_0/0.12),0_0_0_2px_var(--bg),0_0_0_4px_var(--text)]',
              )}
              style={{
                background: `linear-gradient(135deg, ${p.theme.colors.background} 50%, ${p.theme.colors.accent} 50%)`,
              }}
            />
          ))}
        </div>
      </fieldset>
    </div>
  )
}
