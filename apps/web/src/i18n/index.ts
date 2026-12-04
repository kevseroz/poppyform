import i18n, { changeLanguage, use } from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import {
  DEFAULT_LOCALE,
  dirOf,
  isLocale,
  pickLocale,
  translate,
  type Locale,
  type Msg,
  intlLocale,
} from '@poppyform/shared'
import { en, type Catalog } from './en'

/**
 * The app's language. English ships with the app; other languages load when picked, so
 * nobody downloads a language they don't use. The choice is remembered on this device and,
 * when logged in, on the account (see LanguageMenu and useMe).
 */

const STORAGE_KEY = 'locale'

const loaders: Record<Exclude<Locale, 'en'>, () => Promise<Catalog>> = {
  tr: () => import('./tr').then((m) => m.tr),
  es: () => import('./es').then((m) => m.es),
  ar: () => import('./ar').then((m) => m.ar),
}

function savedLocale(): Locale | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return isLocale(saved) ? saved : null
  } catch {
    return null
  }
}

export const currentLocale = (): Locale =>
  isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng
  // Arabic turns the whole page right to left; the layout uses start/end, so it mirrors.
  document.documentElement.dir = isLocale(lng) ? dirOf(lng) : 'ltr'
})

export const isLoaded = (locale: Locale) =>
  locale === 'en' || i18n.hasResourceBundle(locale, 'translation')

/** Download a language's text if it isn't here yet. False if it couldn't be loaded. */
export async function loadLocale(locale: Locale) {
  if (locale === 'en' || isLoaded(locale)) return true
  try {
    i18n.addResourceBundle(locale, 'translation', await loaders[locale]())
    return true
  } catch {
    // Offline or a stale deploy: stay in the current language rather than show keys.
    return false
  }
}

/** Switch language. Resolves once the language's text is loaded and shown. */
export async function setLocale(locale: Locale, { remember = true } = {}) {
  if (!(await loadLocale(locale))) return
  await changeLanguage(locale)
  if (!remember) return
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // Private mode: the choice lasts until the tab closes.
  }
}

/** Before the first render: the saved language, else the browser's, else English. */
export async function setupI18n() {
  await use(initReactI18next).init({
    lng: DEFAULT_LOCALE,
    fallbackLng: DEFAULT_LOCALE,
    resources: { en: { translation: en } },
    interpolation: { escapeValue: false }, // React escapes already
  })
  await setLocale(savedLocale() ?? pickLocale(navigator.languages), { remember: false })
}

/** Shows a shared message (an answer check, a logic warning, a field error) in the app's language. */
export function useMsg() {
  const { i18n: instance } = useTranslation()
  const locale = isLocale(instance.language) ? instance.language : DEFAULT_LOCALE
  return (message: Msg | string) => translate(locale, message)
}

/** Numbers in the app's language: 1,234.5 in English, 1.234,5 in Turkish. */
export function useNumber() {
  const { i18n: instance } = useTranslation()
  return (n: number, digits = 1) =>
    n.toLocaleString(intlLocale(instance.language), { maximumFractionDigits: digits })
}
