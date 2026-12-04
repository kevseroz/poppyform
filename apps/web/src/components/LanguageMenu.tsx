import { useTranslation } from 'react-i18next'
import { LOCALE_NAMES, LOCALES, type Locale } from '@poppyform/shared'
import { useQueryClient } from '@tanstack/react-query'
import { GlobeIcon } from '@/components/icons'
import { meKey, useMe, useSaveLocale } from '@/features/auth/queries'
import { currentLocale, setLocale } from '@/i18n'
import { Menu } from './ui/Menu'

/** Pick the app's language. Remembered on this device, and on the account when logged in. */
export function LanguageMenu({ up = false }: { up?: boolean }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const me = useMe()
  const save = useSaveLocale()
  const locale = currentLocale()

  async function choose(next: Locale) {
    if (next === locale) return
    await setLocale(next)
    // Some text comes from the API in the language it was asked in (chart labels like "Other").
    void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== meKey[0] })
    if (me.data) save.mutate(next)
  }

  return (
    <Menu
      bare
      up={up}
      label={`${t('language.label')}: ${LOCALE_NAMES[locale]}`}
      className="flex h-10 items-center gap-1.5 px-3 text-sm font-medium text-text-muted hover:text-text"
      items={LOCALES.map((l) => ({
        label: LOCALE_NAMES[l],
        lang: l,
        checked: l === locale,
        onSelect: () => void choose(l),
      }))}
    >
      <GlobeIcon size={16} />
      <span className="uppercase">{locale}</span>
    </Menu>
  )
}
