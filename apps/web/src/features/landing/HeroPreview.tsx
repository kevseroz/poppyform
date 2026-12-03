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

/** A few contrasting themes; the Design tab has all of them. */
const SHOWN = ['bloom', 'poppy', 'lilac', 'sage', 'ocean', 'midnight']
const presets = SHOWN.map((id) => THEME_PRESETS.find((p) => p.id === id)!)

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
      <fieldset className="grid grid-cols-3 gap-1.5">
        <legend className="sr-only">Preview theme</legend>
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === presetId}
            onClick={() => setPresetId(p.id)}
            className={cn(
              'flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring',
              p.id === presetId
                ? 'bg-surface text-text shadow-[0_0_0_1.5px_var(--text)]'
                : 'text-text-muted hover:bg-surface hover:text-text',
            )}
          >
            <span
              aria-hidden
              className="size-6 rounded-full shadow-[inset_0_0_0_1px_oklch(0_0_0/0.12)]"
              style={{
                background: `linear-gradient(135deg, ${p.theme.colors.background} 50%, ${p.theme.colors.accent} 50%)`,
              }}
            />
            {p.name}
          </button>
        ))}
      </fieldset>
    </div>
  )
}
