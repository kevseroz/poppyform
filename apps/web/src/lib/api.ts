import { t } from 'i18next'
import { apiErrorSchema, type ApiErrorBody, type Locale } from '@poppyform/shared'
import { currentLocale } from '@/i18n'

const baseUrl = import.meta.env.VITE_API_URL ?? '/api'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly issues?: ApiErrorBody['issues'],
  ) {
    super(message)
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Let the request finish even if the page is closing (last autosave on tab close). */
  keepalive?: boolean
  /** The language to answer in, when it isn't the app's (a form in its own language). */
  locale?: Locale
}

export async function api(
  path: string,
  { method = 'GET', body, keepalive, locale = currentLocale() }: Options = {},
): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      credentials: 'include',
      keepalive,
      // The API answers errors (and chart labels like "Other") in this language.
      headers: {
        'accept-language': locale,
        ...(body !== undefined && { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, t('common.unreachable'))
  }

  if (res.status === 204) return undefined
  const data: unknown = await res.json().catch(() => undefined)
  if (!res.ok) {
    const parsed = apiErrorSchema.safeParse(data)
    throw new ApiError(
      res.status,
      parsed.success ? parsed.data.error : t('common.serverError'),
      parsed.success ? parsed.data.issues : undefined,
    )
  }
  return data
}
