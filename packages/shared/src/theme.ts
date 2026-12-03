import { z } from 'zod'
import { contrast, mix } from './color'

/**
 * How a form looks to the people filling it in. Stored in the draft next to the questions,
 * so it autosaves, undoes and goes live on publish like everything else.
 *
 * The owner picks three colours; every other shade (muted text, lines, button text, the
 * error colour) is derived from them by deriveColors(), so a form can't end up half-themed.
 */

const hex = z.string().regex(/^#[0-9a-f]{6}$/, 'Use a color like #1a2b3c.')

export const FONTS = ['figtree', 'bricolage', 'fraunces', 'nunito', 'jetbrains'] as const
export const RADII = ['sharp', 'soft', 'round'] as const
export const BACKGROUND_STYLES = ['plain', 'gradient', 'dots'] as const

export const themeSchema = z.object({
  colors: z.object({ background: hex, text: hex, accent: hex }),
  font: z.enum(FONTS),
  radius: z.enum(RADII),
  backgroundStyle: z.enum(BACKGROUND_STYLES),
})
export type Theme = z.infer<typeof themeSchema>
export type ThemeFont = Theme['font']

export const FONT_OPTIONS: { id: ThemeFont; label: string; hint: string }[] = [
  { id: 'figtree', label: 'Figtree', hint: 'Clean and friendly' },
  { id: 'bricolage', label: 'Bricolage', hint: 'Bold, with character' },
  { id: 'fraunces', label: 'Fraunces', hint: 'Warm serif' },
  { id: 'nunito', label: 'Nunito', hint: 'Soft and rounded' },
  { id: 'jetbrains', label: 'JetBrains Mono', hint: 'Techy monospace' },
]

export const RADIUS_OPTIONS: { id: Theme['radius']; label: string }[] = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'soft', label: 'Soft' },
  { id: 'round', label: 'Round' },
]

export const BACKGROUND_OPTIONS: { id: Theme['backgroundStyle']; label: string }[] = [
  { id: 'plain', label: 'Plain' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'dots', label: 'Dots' },
]

/** Authored in oklch and checked by theme.test.ts: every preset passes themeProblems(). */
export const THEME_PRESETS: { id: string; name: string; theme: Theme }[] = [
  {
    id: 'bloom',
    name: 'Bloom',
    theme: {
      colors: { background: '#fcf6ee', text: '#2a1e1a', accent: '#b8492e' },
      font: 'figtree',
      radius: 'soft',
      backgroundStyle: 'plain',
    },
  },
  {
    id: 'sage',
    name: 'Sage',
    theme: {
      colors: { background: '#edf7eb', text: '#172c1c', accent: '#397247' },
      font: 'nunito',
      radius: 'round',
      backgroundStyle: 'gradient',
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    theme: {
      colors: { background: '#f0f8fe', text: '#12253c', accent: '#006bbb' },
      font: 'figtree',
      radius: 'soft',
      backgroundStyle: 'gradient',
    },
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    theme: {
      colors: { background: '#fff6d0', text: '#352211', accent: '#b05607' },
      font: 'bricolage',
      radius: 'round',
      backgroundStyle: 'dots',
    },
  },
  {
    id: 'plum',
    name: 'Plum',
    theme: {
      colors: { background: '#f8f0fa', text: '#361b34', accent: '#8e357e' },
      font: 'fraunces',
      radius: 'soft',
      backgroundStyle: 'plain',
    },
  },
  // Flowers, for Poppyform.
  {
    id: 'poppy',
    name: 'Poppy',
    theme: {
      colors: { background: '#fff3ee', text: '#2b1210', accent: '#c7321e' },
      font: 'bricolage',
      radius: 'round',
      backgroundStyle: 'gradient',
    },
  },
  {
    id: 'lilac',
    name: 'Lilac',
    theme: {
      colors: { background: '#f5f0ff', text: '#251c3d', accent: '#7046c0' },
      font: 'nunito',
      radius: 'round',
      backgroundStyle: 'dots',
    },
  },
  {
    id: 'rose',
    name: 'Rose',
    theme: {
      colors: { background: '#fdf0f2', text: '#3a1520', accent: '#b8365e' },
      font: 'fraunces',
      radius: 'soft',
      backgroundStyle: 'gradient',
    },
  },
  {
    id: 'daisy',
    name: 'Daisy',
    theme: {
      colors: { background: '#fffef8', text: '#1f2a1c', accent: '#8f6200' },
      font: 'figtree',
      radius: 'round',
      backgroundStyle: 'dots',
    },
  },
  {
    id: 'lotus',
    name: 'Lotus',
    theme: {
      colors: { background: '#eef6f3', text: '#16302c', accent: '#bb3f6b' },
      font: 'nunito',
      radius: 'soft',
      backgroundStyle: 'plain',
    },
  },
  {
    id: 'iris',
    name: 'Iris',
    theme: {
      colors: { background: '#17142b', text: '#ece9f7', accent: '#b29dff' },
      font: 'fraunces',
      radius: 'soft',
      backgroundStyle: 'gradient',
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    theme: {
      colors: { background: '#0f1624', text: '#e8ebf2', accent: '#fb906a' },
      font: 'jetbrains',
      radius: 'sharp',
      backgroundStyle: 'dots',
    },
  },
]

export const defaultTheme = (): Theme => structuredClone(THEME_PRESETS[0]!.theme)

/** The preset these exact settings came from, if they still match one. */
export function matchingPreset(theme: Theme) {
  return THEME_PRESETS.find((p) => JSON.stringify(p.theme) === JSON.stringify(theme))
}

export type ThemeColors = {
  background: string
  text: string
  /** Secondary text (descriptions, hints): as soft as possible while still readable. */
  muted: string
  /** Hairlines: input underlines, the progress track. */
  line: string
  accent: string
  /** Text on accent-coloured buttons. */
  accentText: string
  danger: string
}

const best = (on: string, candidates: string[]) =>
  candidates.reduce((a, b) => (contrast(on, b) > contrast(on, a) ? b : a))

export function deriveColors({ colors }: Theme): ThemeColors {
  const { background, text, accent } = colors

  // Start soft and step towards the text colour until it passes AA (4.5:1).
  let share = 0.62
  let muted = mix(text, background, share)
  while (contrast(muted, background) < 4.5 && share < 1) {
    share = Math.min(1, share + 0.04)
    muted = mix(text, background, share)
  }

  // Prefer the theme's own colours for button text; fall back to white or black.
  let accentText = best(accent, [background, text])
  if (contrast(accent, accentText) < 4.5) accentText = best(accent, ['#ffffff', '#000000'])

  return {
    background,
    text,
    muted,
    line: mix(text, background, 0.16),
    accent,
    accentText,
    danger: best(background, ['#c0262d', '#ff8a85']),
  }
}

/** Readability warnings for the Design tab. They warn, they don't block publishing. */
export function themeProblems(theme: Theme): string[] {
  const { background, text, accent } = theme.colors
  const c = deriveColors(theme)
  const problems: string[] = []
  if (contrast(text, background) < 4.5) {
    problems.push('The text is hard to read on this background. Make one lighter or darker.')
  }
  if (contrast(accent, background) < 3) {
    problems.push('The accent color is hard to see on this background.')
  }
  if (contrast(accent, c.accentText) < 4.5) {
    problems.push('Button text is hard to read on the accent color.')
  }
  return problems
}
