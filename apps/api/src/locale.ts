import type { Request } from 'express'
import { isLocale, pickLocale, type Locale } from '@poppyform/shared'

/**
 * The reader's language: `?lang=` for plain links (the CSV download, where the browser sets
 * its own headers), otherwise Accept-Language, which the web app sets to the chosen language.
 */
export function localeOf(req: Request): Locale {
  const lang = req.query.lang
  return isLocale(lang) ? lang : pickLocale(req.headers['accept-language'])
}
