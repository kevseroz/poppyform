import { describe, expect, it } from 'vitest'
import { contrast, mix } from './color'
import { draftContentSchema } from './content'
import { defaultTheme, deriveColors, matchingPreset, THEME_PRESETS, themeProblems } from './theme'

describe('colour helpers', () => {
  it('matches the WCAG contrast ratios', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
  })

  it('mixes in OKLab and keeps the ends exact', () => {
    expect(mix('#336699', '#ffffff', 1)).toBe('#336699')
    expect(mix('#336699', '#ffffff', 0)).toBe('#ffffff')
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#636363') // OKLab L 0.5, not sRGB #808080
  })
})

describe('themes', () => {
  it.each(THEME_PRESETS)('the $name preset is readable', ({ theme }) => {
    expect(themeProblems(theme)).toEqual([])
    const c = deriveColors(theme)
    expect(contrast(c.muted, c.background)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.danger, c.background)).toBeGreaterThanOrEqual(4.5)
  })

  it('picks dark button text for a light accent', () => {
    const theme = defaultTheme()
    theme.colors.accent = '#ffd166'
    expect(deriveColors(theme).accentText).toBe(theme.colors.text)
  })

  it('warns about unreadable colours instead of blocking', () => {
    const theme = defaultTheme()
    theme.colors.text = '#e9e2d8'
    expect(themeProblems(theme)).toEqual([
      'The text is hard to read on this background. Make one lighter or darker.',
    ])
  })

  it('knows when settings still match a preset', () => {
    const theme = defaultTheme()
    expect(matchingPreset(theme)?.name).toBe('Bloom')
    theme.radius = 'sharp'
    expect(matchingPreset(theme)).toBeUndefined()
  })

  it('gives drafts saved before themes existed the default theme', () => {
    const old = { questions: [], rules: [] }
    expect(draftContentSchema.parse(old).theme).toEqual(defaultTheme())
  })

  it('rejects colours that are not #rrggbb', () => {
    const theme = { ...defaultTheme(), colors: { ...defaultTheme().colors, accent: 'red' } }
    expect(draftContentSchema.safeParse({ questions: [], rules: [], theme }).success).toBe(false)
  })
})
