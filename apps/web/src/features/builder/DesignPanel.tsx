import { useEffect, useId, useMemo, useState } from 'react'
import {
  BACKGROUND_OPTIONS,
  FONT_OPTIONS,
  FONTS,
  matchingPreset,
  RADIUS_OPTIONS,
  THEME_PRESETS,
  themeProblems,
  type Theme,
} from '@poppyform/shared'
import { Select } from '@/components/ui/Select'
import { fontFamily, loadThemeFont, themeStyle } from '@/features/form-view/themeStyle'
import { cn } from '@/lib/cn'
import { Segmented } from './Settings'
import { useBuilder } from './store'

const sectionTitle = 'text-xs font-semibold tracking-wide text-text-muted uppercase'
const HEX = /^#[0-9a-f]{6}$/

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (hex: string) => void
}) {
  const id = useId()
  // The text box may hold a half-typed colour; it follows the theme when that changes
  // elsewhere (a preset, undo).
  const [text, setText] = useState(value)
  const [shown, setShown] = useState(value)
  if (shown !== value) {
    setShown(value)
    setText(value)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`Pick the ${label.toLowerCase()} color`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-border bg-surface p-1 focus-visible:outline-2 focus-visible:outline-ring [&::-moz-color-swatch]:rounded-lg [&::-moz-color-swatch]:border-none [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-none [&::-webkit-color-swatch-wrapper]:p-0"
        />
        <input
          id={id}
          value={text}
          spellCheck={false}
          autoComplete="off"
          maxLength={7}
          onChange={(e) => {
            const raw = e.target.value.trim().toLowerCase()
            const hex = raw.startsWith('#') ? raw : `#${raw}`
            setText(e.target.value)
            if (HEX.test(hex)) onChange(hex)
          }}
          onBlur={() => setText(value)}
          className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3.5 font-mono text-base text-text uppercase focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring sm:text-sm"
        />
      </div>
    </div>
  )
}

function PresetCard({
  name,
  theme,
  active,
  onPick,
}: {
  name: string
  theme: Theme
  active: boolean
  onPick: () => void
}) {
  const style = useMemo(() => themeStyle(theme), [theme])
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onPick}
      className="group flex flex-col gap-1.5 rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        aria-hidden
        style={style}
        className="flex h-16 w-full flex-col justify-between rounded-xl p-2.5 text-(--f-text) shadow-[inset_0_0_0_1px_oklch(0_0_0/0.1)] transition-shadow duration-150 group-hover:shadow-[inset_0_0_0_1px_oklch(0_0_0/0.25)] group-aria-pressed:shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--text)]"
      >
        <span className="text-base leading-none font-semibold">Aa</span>
        <span className="h-2 w-8 rounded-(--f-radius-sm) bg-(--f-accent)" />
      </span>
      <span className="text-sm font-medium">{name}</span>
    </button>
  )
}

function PreviewTarget() {
  const draft = useBuilder((s) => s.draft)
  const selected = useBuilder((s) => s.selected)
  const select = useBuilder((s) => s.select)
  const { questions, screens } = draft
  return (
    <Select
      label="Show in preview"
      value={selected ?? questions[0]?.id ?? ''}
      // With no questions yet, the preview shows a sample question (the placeholder).
      placeholder="Sample question"
      onChange={(value) => select(value)}
      options={[
        ...(screens.welcome.enabled ? [{ value: 'welcome', label: 'Welcome screen' }] : []),
        ...questions.map((q, i) => ({
          value: q.id,
          label: `${i + 1}. ${q.title || 'Untitled question'}`.slice(0, 60),
        })),
        { value: 'thankYou', label: 'Thank-you screen' },
      ]}
    />
  )
}

export function DesignPanel() {
  const theme = useBuilder((s) => s.draft.theme)
  const updateTheme = useBuilder((s) => s.updateTheme)
  const setTheme = useBuilder((s) => s.setTheme)
  const preset = matchingPreset(theme)
  const problems = useMemo(() => themeProblems(theme), [theme])

  // Each font name and preset card is drawn in its own font.
  useEffect(() => FONTS.forEach(loadThemeFont), [])

  return (
    <div className="flex flex-col gap-7 p-5">
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className={sectionTitle}>Themes</h2>
          {!preset && <span className="text-xs text-text-muted">Custom</span>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {THEME_PRESETS.map((p) => (
            <PresetCard
              key={p.id}
              name={p.name}
              theme={p.theme}
              active={preset?.id === p.id}
              onPick={() => setTheme(p.theme)}
            />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className={sectionTitle}>Colors</h2>
        <ColorField
          label="Background"
          value={theme.colors.background}
          onChange={(background) => updateTheme({ colors: { background } }, 'background')}
        />
        <ColorField
          label="Text"
          value={theme.colors.text}
          onChange={(text) => updateTheme({ colors: { text } }, 'text')}
        />
        <ColorField
          label="Accent"
          value={theme.colors.accent}
          onChange={(accent) => updateTheme({ colors: { accent } }, 'accent')}
        />
        <p className="text-sm text-text-muted">
          Softer shades, like hints and lines, are worked out from these three.
        </p>
        {/* The live region stays mounted so screen readers announce warnings as they appear. */}
        <div aria-live="polite">
          {problems.length > 0 && (
            <ul className="flex flex-col gap-1.5 rounded-xl bg-warning-soft p-3 text-sm">
              {problems.map((p) => (
                <li key={p} className="flex gap-2">
                  <span aria-hidden className="font-semibold text-warning">
                    !
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className={sectionTitle}>Font</h2>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="sr-only">Font</legend>
          {FONT_OPTIONS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={theme.font === f.id}
              onClick={() => updateTheme({ font: f.id })}
              className={cn(
                'flex items-baseline justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring',
                theme.font === f.id
                  ? 'bg-surface-muted shadow-[inset_0_0_0_2px_var(--text)]'
                  : 'hover:bg-surface-muted',
              )}
            >
              <span style={{ fontFamily: fontFamily(f.id) }} className="text-lg font-semibold">
                {f.label}
              </span>
              <span className="text-xs text-text-muted">{f.hint}</span>
            </button>
          ))}
        </fieldset>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className={sectionTitle}>Shape</h2>
        <Segmented
          label="Corners"
          value={theme.radius}
          options={RADIUS_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
          onChange={(radius) => updateTheme({ radius })}
        />
        <Segmented
          label="Background"
          value={theme.backgroundStyle}
          options={BACKGROUND_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
          onChange={(backgroundStyle) => updateTheme({ backgroundStyle })}
        />
      </section>

      <section className="flex flex-col gap-3 border-t border-border pt-5">
        <PreviewTarget />
        <p className="text-sm text-pretty text-text-muted">
          Design changes reach your public link when you publish, like question edits.
        </p>
      </section>
    </div>
  )
}
