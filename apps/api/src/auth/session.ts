import type { CookieOptions, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../env'

export const SESSION_COOKIE = 'fb_session'
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

const cookieOptions: CookieOptions = {
  httpOnly: true, // page scripts can't read it, so an XSS bug can't steal it
  secure: env.NODE_ENV === 'production', // HTTPS only (localhost is plain HTTP)
  sameSite: 'lax', // not sent on cross-site POSTs: blocks classic CSRF
  path: '/',
}

/** maxAgeMs: shorter for demo accounts, so the session ends when the demo does. */
export function startSession(res: Response, userId: string, maxAgeMs = MAX_AGE_MS) {
  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    expiresIn: Math.floor(maxAgeMs / 1000),
    algorithm: 'HS256',
  })
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: maxAgeMs })
}

export function endSession(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions)
}

/** The user id inside a valid, unexpired token, or null. */
export function readSession(token: unknown): string | null {
  if (typeof token !== 'string') return null
  try {
    // Pin the algorithm so a token can't choose a weaker one (e.g. "none").
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}
