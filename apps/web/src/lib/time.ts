import { intlLocale } from '@poppyform/shared'
import i18n, { t } from 'i18next'

const steps: [Intl.RelativeTimeFormatUnit, number][] = [
  ['second', 60],
  ['minute', 60],
  ['hour', 24],
  ['day', 30],
  ['month', 12],
  ['year', Infinity],
]

/** "just now", "5 minutes ago", "yesterday", "3 months ago", in the app's language. */
export function timeAgo(iso: string, now = Date.now()) {
  const rtf = new Intl.RelativeTimeFormat(intlLocale(i18n.language), { numeric: 'auto' })
  let value = (new Date(iso).getTime() - now) / 1000
  if (Math.abs(value) < 45) return t('common.justNow')
  for (const [unit, size] of steps) {
    if (Math.abs(value) < size) return rtf.format(Math.round(value), unit)
    value /= size
  }
  return rtf.format(Math.round(value), 'year')
}
