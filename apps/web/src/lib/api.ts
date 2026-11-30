import { apiErrorSchema, type ApiErrorBody } from '@formbloom/shared'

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
}

export async function api(
  path: string,
  { method = 'GET', body, keepalive }: Options = {},
): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      credentials: 'include',
      keepalive,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Can’t reach the server. Check your connection and try again.')
  }

  if (res.status === 204) return undefined
  const data: unknown = await res.json().catch(() => undefined)
  if (!res.ok) {
    const parsed = apiErrorSchema.safeParse(data)
    throw new ApiError(
      res.status,
      parsed.success ? parsed.data.error : 'Something went wrong. Try again.',
      parsed.success ? parsed.data.issues : undefined,
    )
  }
  return data
}
