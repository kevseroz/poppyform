import type { CSSProperties } from 'react'
import { deriveColors, luminance, type Theme, type ThemeFont } from '@formbloom/shared'

/**
 * Applies a form's theme as --f-* CSS variables. Everything inside (questions, buttons,
 * the progress bar) is styled with those variables, so the public fill page and the
 * builder's preview change look without any component knowing about themes.
 */

const families: Record<ThemeFont, string> = {
  figtree: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif",
  bricolage: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif",
  fraunces: "'Fraunces Variable', ui-serif, Georgia, serif",
  nunito: "'Nunito Variable', ui-rounded, ui-sans-serif, system-ui, sans-serif",
  jetbrains: "'JetBrains Mono Variable', ui-monospace, Menlo, monospace",
}

/** Figtree and Bricolage ship with the app; the others download only when a form uses them. */
const loaders: Partial<Record<ThemeFont, () => Promise<unknown>>> = {
  fraunces: () => import('@fontsource-variable/fraunces/wght.css'),
  nunito: () => import('@fontsource-variable/nunito/wght.css'),
  jetbrains: () => import('@fontsource-variable/jetbrains-mono/wght.css'),
}

export function loadThemeFont(font: ThemeFont) {
  void loaders[font]?.()
}

/** CSS font stack for a theme font, e.g. to show each font's name in its own face. */
export const fontFamily = (font: ThemeFont) => families[font]

const radii: Record<Theme['radius'], [string, string]> = {
  sharp: ['0.25rem', '0.125rem'],
  soft: ['0.75rem', '0.375rem'],
  round: ['1.5rem', '9999px'],
}

const backgrounds: Record<Theme['backgroundStyle'], string> = {
  plain: 'var(--f-bg)',
  gradient:
    'radial-gradient(120% 70% at 50% 0%, color-mix(in oklab, var(--f-accent) 16%, var(--f-bg)), var(--f-bg) 75%) var(--f-bg)',
  dots: 'radial-gradient(color-mix(in oklab, var(--f-text) 16%, transparent) 1px, transparent 1.5px) 0 0 / 20px 20px var(--f-bg)',
}

export function themeStyle(theme: Theme): CSSProperties {
  const c = deriveColors(theme)
  const [radius, radiusSm] = radii[theme.radius]
  return {
    '--f-bg': c.background,
    '--f-text': c.text,
    '--f-muted': c.muted,
    '--f-line': c.line,
    '--f-accent': c.accent,
    '--f-accent-fg': c.accentText,
    '--f-danger': c.danger,
    '--f-radius': radius,
    '--f-radius-sm': radiusSm,
    background: backgrounds[theme.backgroundStyle],
    fontFamily: families[theme.font],
    // Dark themes get dark native controls (date picker, dropdown list, scrollbars).
    colorScheme: luminance(c.background) < 0.2 ? 'dark' : 'light',
  } as CSSProperties
}
