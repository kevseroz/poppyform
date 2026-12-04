import { useEffect, useId, useMemo, useState } from 'react'
import {
  BACKGROUND_OPTIONS,
  FONT_OPTIONS,
  FONTS,
  LOCALE_NAMES,
  LOCALES,
  matchingPreset,
  RADIUS_OPTIONS,
  THEME_PRESETS,
  themeProblems,
  type Locale,
  type Theme,
} from '@poppyform/shared'
import { useTranslation } from 'react-i18next'
import { Select } from '@/components/ui/Select'
import { useMsg } from '@/i18n'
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
  const { t, i18n } = useTranslation()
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
          aria-label={t('design.pickColor', { name: label.toLocaleLowerCase(i18n.language) })}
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
      className="group flex flex-col gap-1.5 rounded-2xl text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
  const { t } = useTranslation()
  const draft = useBuilder((s) => s.draft)
  const selected = useBuilder((s) => s.selected)
  const select = useBuilder((s) => s.select)
  const { questions, screens } = draft
  return (
    <Select
      label={t('design.showInPreview')}
      value={selected ?? questions[0]?.id ?? ''}
      // With no questions yet, the preview shows a sample question (the placeholder).
      placeholder={t('design.sampleQuestion')}
      onChange={(value) => select(value)}
      options={[
        ...(screens.welcome.enabled
          ? [{ value: 'welcome', label: t('builder.list.welcome') }]
          : []),
        ...questions.map((q, i) => ({
          value: q.id,
          label: `${i + 1}. ${q.title || t('builder.list.untitled')}`.slice(0, 60),
        })),
        { value: 'thankYou', label: t('builder.list.thankYou') },
      ]}
    />
  )
}

export function DesignPanel() {
  const { t } = useTranslation()
  const tm = useMsg()
  const theme = useBuilder((s) => s.draft.theme)
  const updateTheme = useBuilder((s) => s.updateTheme)
  const setTheme = useBuilder((s) => s.setTheme)
  const formLocale = useBuilder((s) => s.draft.locale)
  const setFormLocale = useBuilder((s) => s.setFormLocale)
  const preset = matchingPreset(theme)
  const problems = useMemo(() => themeProblems(theme), [theme])

  // Each font name and preset card is drawn in its own font.
  useEffect(() => FONTS.forEach(loadThemeFont), [])

  return (
    <div className="flex flex-col gap-7 p-5">
      <section className="flex flex-col gap-2">
        <Select
          label={t('design.language')}
          value={formLocale}
          onChange={(value) => setFormLocale(value as Locale)}
          options={LOCALES.map((l) => ({ value: l, label: LOCALE_NAMES[l] }))}
        />
        <p className="text-sm text-pretty text-text-muted">{t('design.languageHint')}</p>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className={sectionTitle}>{t('design.themes')}</h2>
          {!preset && <span className="text-xs text-text-muted">{t('design.custom')}</span>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {THEME_PRESETS.map((p) => (
            <PresetCard
              key={p.id}
              name={t(`themes.${p.id}`, p.name)}
              theme={p.theme}
              active={preset?.id === p.id}
              onPick={() => setTheme(p.theme)}
            />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className={sectionTitle}>{t('design.colors')}</h2>
        <ColorField
          label={t('design.background')}
          value={theme.colors.background}
          onChange={(background) => updateTheme({ colors: { background } }, 'background')}
        />
        <ColorField
          label={t('design.text')}
          value={theme.colors.text}
          onChange={(text) => updateTheme({ colors: { text } }, 'text')}
        />
        <ColorField
          label={t('design.accent')}
          value={theme.colors.accent}
          onChange={(accent) => updateTheme({ colors: { accent } }, 'accent')}
        />
        <p className="text-sm text-text-muted">{t('design.derived')}</p>
        {/* The live region stays mounted so screen readers announce warnings as they appear. */}
        <div aria-live="polite">
          {problems.length > 0 && (
            <ul className="flex flex-col gap-1.5 rounded-xl bg-warning-soft p-3 text-sm">
              {problems.map((p) => (
                <li key={p} className="flex gap-2">
                  <span aria-hidden className="font-semibold text-warning">
                    !
                  </span>
                  {tm(p)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className={sectionTitle}>{t('design.font')}</h2>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="sr-only">{t('design.font')}</legend>
          {FONT_OPTIONS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={theme.font === f.id}
              onClick={() => updateTheme({ font: f.id })}
              className={cn(
                'flex items-baseline justify-between gap-3 rounded-xl px-3.5 py-2.5 text-start transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring',
                theme.font === f.id
                  ? 'bg-surface-muted shadow-[inset_0_0_0_2px_var(--text)]'
                  : 'hover:bg-surface-muted',
              )}
            >
              <span style={{ fontFamily: fontFamily(f.id) }} className="text-lg font-semibold">
                {f.label}
              </span>
              <span className="text-xs text-text-muted">{t(`design.fonts.${f.id}`)}</span>
            </button>
          ))}
        </fieldset>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className={sectionTitle}>{t('design.shape')}</h2>
        <Segmented
          label={t('design.corners')}
          value={theme.radius}
          options={RADIUS_OPTIONS.map((o) => ({ value: o.id, label: t(`design.radius.${o.id}`) }))}
          onChange={(radius) => updateTheme({ radius })}
        />
        <Segmented
          label={t('design.backgroundStyle')}
          value={theme.backgroundStyle}
          options={BACKGROUND_OPTIONS.map((o) => ({
            value: o.id,
            label: t(`design.backgrounds.${o.id}`),
          }))}
          onChange={(backgroundStyle) => updateTheme({ backgroundStyle })}
        />
      </section>

      <section className="flex flex-col gap-3 border-t border-border pt-5">
        <PreviewTarget />
        <p className="text-sm text-pretty text-text-muted">{t('design.publishNote')}</p>
      </section>
    </div>
  )
}
