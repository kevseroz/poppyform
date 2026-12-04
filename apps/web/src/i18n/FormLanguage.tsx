import i18n from 'i18next'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import type { Locale } from '@poppyform/shared'
import { isLoaded, loadLocale } from '.'

/**
 * Shows a form in its own language, whatever language the app is in: the fill page, and the
 * builder's previews. Everything inside (buttons, hints, answer checks) uses this language.
 * The copy shares the app's loaded text, so a language is only downloaded once.
 */
export function FormLanguage({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [loaded, setLoaded] = useState(() => isLoaded(locale))
  const [shown, setShown] = useState(locale)
  if (shown !== locale) {
    setShown(locale)
    setLoaded(isLoaded(locale))
  }

  useEffect(() => {
    if (loaded) return
    let live = true
    void loadLocale(locale).then((ok) => live && ok && setLoaded(true))
    return () => {
      live = false
    }
  }, [locale, loaded])

  // A new instance once the text arrives, so everything inside re-renders in the language.
  const instance = useMemo(
    () => i18n.cloneInstance({ lng: loaded ? locale : i18n.language }),
    [locale, loaded],
  )

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>
}
