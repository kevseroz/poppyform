import type { Request, RequestHandler } from 'express'
import { HttpError } from '../http'
import { readSession, SESSION_COOKIE } from './session'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string
    }
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const userId = readSession(req.cookies?.[SESSION_COOKIE])
  if (!userId) throw new HttpError(401, 'errors.loginRequired')
  req.userId = userId
  next()
}

/** The logged-in user's id. Only call in routes behind requireAuth. */
export function currentUserId(req: Request) {
  if (!req.userId) throw new HttpError(401, 'errors.loginRequired')
  return req.userId
}
