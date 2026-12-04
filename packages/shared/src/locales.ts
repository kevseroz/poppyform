/** The languages Poppyform speaks. No imports, so any module can use these. */

export const LOCALES = ['en', 'tr', 'es'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'en'

/** Each language's own name, for the language switcher. */
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', tr: 'Türkçe', es: 'Español' }

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value)

/**
 * The best supported language from a list like navigator.languages, or an Accept-Language
 * header ("tr-TR,tr;q=0.9,en;q=0.8"). Only the language part counts: tr-TR is Turkish.
 */
export function pickLocale(wanted: string | readonly string[] | undefined | null): Locale {
  const list = typeof wanted === 'string' ? wanted.split(',') : (wanted ?? [])
  for (const item of list) {
    const lang = item.split(';')[0]!.trim().split('-')[0]!.toLowerCase()
    if (isLocale(lang)) return lang
  }
  return DEFAULT_LOCALE
}
