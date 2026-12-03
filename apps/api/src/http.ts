import type { ErrorRequestHandler, RequestHandler } from 'express'
import { z } from 'zod'
import type { ApiErrorBody } from '@poppyform/shared'
import { Prisma } from './generated/prisma/client'

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly issues?: ApiErrorBody['issues'],
  ) {
    super(message)
  }
}

/** Parse a request body with a Zod schema, or answer 400 with the problems per field. */
export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body ?? {})
  if (!result.success) {
    const { formErrors, fieldErrors } = z.flattenError(result.error)
    const issues = fieldErrors as Record<string, string[]>
    if (formErrors.length) issues.general = formErrors
    throw new HttpError(400, 'Some fields are not valid.', issues)
  }
  return result.data
}

export const notFound: RequestHandler = () => {
  throw new HttpError(404, 'Not found')
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500
  let body: ApiErrorBody = { error: 'Something went wrong' }

  if (err instanceof HttpError) {
    status = err.status
    body = { error: err.message, issues: err.issues }
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    // "Record to update/delete does not exist"
    status = 404
    body = { error: 'Not found' }
  } else if (err?.type === 'entity.parse.failed') {
    status = 400
    body = { error: 'The request body is not valid JSON.' }
  }

  if (status >= 500) console.error(err)
  res.status(status).json(body)
}
