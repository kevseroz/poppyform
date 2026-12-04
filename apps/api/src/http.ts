import type { ErrorRequestHandler, RequestHandler } from 'express'
import { z } from 'zod'
import { translate, type ApiErrorBody, type Msg, type MsgKey } from '@poppyform/shared'
import { localeOf } from './locale'
import { Prisma } from './generated/prisma/client'

/**
 * An error the client should see. The message and issues are message keys (see
 * shared/messages.ts); the error handler translates them into the reader's language.
 */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly key: MsgKey,
    readonly issues?: Record<string, (Msg | string)[]>,
  ) {
    super(key)
  }
}

/** Parse a request body with a Zod schema, or answer 400 with the problems per field. */
export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body ?? {})
  if (!result.success) {
    const { formErrors, fieldErrors } = z.flattenError(result.error)
    const issues = fieldErrors as Record<string, string[]>
    if (formErrors.length) issues.general = formErrors
    throw new HttpError(400, 'errors.invalidFields', issues)
  }
  return result.data
}

export const notFound: RequestHandler = () => {
  throw new HttpError(404, 'errors.notFound')
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const locale = localeOf(req)
  const t = (message: Msg | string) => translate(locale, message)
  let status = 500
  let body: ApiErrorBody = { error: t('errors.server') }

  if (err instanceof HttpError) {
    status = err.status
    const issues =
      err.issues &&
      Object.fromEntries(Object.entries(err.issues).map(([field, list]) => [field, list.map(t)]))
    body = { error: t(err.key), issues }
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    // "Record to update/delete does not exist"
    status = 404
    body = { error: t('errors.notFound') }
  } else if (err?.type === 'entity.parse.failed') {
    status = 400
    body = { error: t('errors.badJson') }
  }

  if (status >= 500) console.error(err)
  res.status(status).json(body)
}
