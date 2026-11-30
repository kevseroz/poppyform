import { z } from 'zod'
import { ApiError } from '@/lib/api'

export type FieldErrors = Record<string, string | undefined>

/** First problem per field, from a Zod result or an API 400/409. */
export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const fields = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v?.[0]]))
}

export function apiFieldErrors(err: Error): { fields: FieldErrors; message: string | null } {
  if (err instanceof ApiError && err.issues) {
    const fields = Object.fromEntries(Object.entries(err.issues).map(([k, v]) => [k, v[0]]))
    // If the API named a field, the message sits under it; no need to repeat it on top.
    return { fields, message: null }
  }
  return { fields: {}, message: err.message }
}
