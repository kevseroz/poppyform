import { Router, type Response } from 'express'
import { rateLimit } from 'express-rate-limit'
import {
  deleteAccountSchema,
  isLocale,
  loginSchema,
  registerSchema,
  translate,
  updateMeSchema,
  type User,
} from '@poppyform/shared'
import { prisma } from '../db'
import { createDemoAccount, deleteExpiredDemos } from '../demo/seed'
import { Prisma } from '../generated/prisma/client'
import { HttpError, parseBody } from '../http'
import { localeOf } from '../locale'
import { checkPassword, DUMMY_HASH, hashPassword } from './password'
import { currentUserId, requireAuth } from './requireAuth'
import { endSession, startSession } from './session'

const userSelect = {
  id: true,
  name: true,
  email: true,
  demoExpiresAt: true,
  locale: true,
} satisfies Prisma.UserSelect

type UserRow = Prisma.UserGetPayload<{ select: typeof userSelect }>

/** 10 tries per 15 minutes per IP. Successful logins don't count, so typos don't lock you out. */
const limiter = (skipSuccessfulRequests: boolean) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({ error: translate(localeOf(req), 'errors.tooManyAttempts') })
    },
  })

/** Picks fields one by one, so a full database row (with passwordHash) can't leak out. */
function sendUser(res: Response, row: UserRow, status = 200) {
  const user: User = {
    id: row.id,
    name: row.name,
    email: row.email,
    demoExpiresAt: row.demoExpiresAt?.toISOString() ?? null,
    locale: isLocale(row.locale) ? row.locale : null,
  }
  res.status(status).json(user)
}

export const authRouter = Router()

authRouter.post('/register', limiter(false), async (req, res) => {
  const input = parseBody(registerSchema, req.body)
  let user: UserRow
  try {
    user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        locale: input.locale ?? null,
      },
      select: userSelect,
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new HttpError(409, 'errors.emailTaken', { email: ['errors.emailTakenField'] })
    }
    throw err
  }
  startSession(res, user.id)
  sendUser(res, user, 201)
})

authRouter.post('/login', limiter(true), async (req, res) => {
  const input = parseBody(loginSchema, req.body)
  const user = await prisma.user.findUnique({ where: { email: input.email } })
  // Always run bcrypt, even with no user, so both failures take the same time.
  const ok = await checkPassword(input.password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !ok) throw new HttpError(401, 'errors.wrongLogin')
  startSession(res, user.id)
  sendUser(res, user)
})

/** "Try the demo": 5 per hour per IP, since each one writes a few hundred rows. */
const demoLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({ error: translate(localeOf(req), 'errors.tooManyDemos') })
  },
})

/** A private demo account with sample forms and responses, logged in straight away. */
authRouter.post('/demo', demoLimiter, async (_req, res) => {
  // The nightly job is the real cleanup; this keeps the table tidy if it ever misses a night.
  deleteExpiredDemos().catch((err) => console.error('Demo cleanup failed:', err))
  const user = await createDemoAccount()
  startSession(res, user.id, user.demoExpiresAt!.getTime() - Date.now())
  sendUser(res, user, 201)
})

authRouter.post('/logout', (_req, res) => {
  endSession(res)
  res.status(204).end()
})

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: currentUserId(req) },
    select: userSelect,
  })
  if (!user) {
    // Valid token, but the account is gone.
    endSession(res)
    throw new HttpError(401, 'errors.loginRequired')
  }
  sendUser(res, user)
})

/** Change account settings: the language, so it follows the person to other devices. */
authRouter.patch('/me', requireAuth, async (req, res) => {
  const { locale } = parseBody(updateMeSchema, req.body)
  const user = await prisma.user.update({
    where: { id: currentUserId(req) },
    data: { locale },
    select: userSelect,
  })
  sendUser(res, user)
})

/**
 * Delete the account for good: forms, versions, responses and answers go with it
 * (ON DELETE CASCADE). The password is asked again, so a session left open on a shared
 * computer can't wipe someone's work. A wrong password is a 400, not a 401: a 401 would log
 * the person out. Wrong guesses count toward the same limit as logins. Demo accounts can't be
 * deleted by hand: nobody knows their password, and they delete themselves after 24 hours.
 */
authRouter.delete('/me', requireAuth, limiter(true), async (req, res) => {
  const { password } = parseBody(deleteAccountSchema, req.body ?? {})
  const id = currentUserId(req)
  const user = await prisma.user.findUnique({
    where: { id },
    select: { passwordHash: true, demoExpiresAt: true },
  })
  if (!user) {
    endSession(res)
    throw new HttpError(401, 'errors.loginRequired')
  }
  if (user.demoExpiresAt) {
    throw new HttpError(403, 'errors.demoNoDelete')
  }
  if (!(await checkPassword(password, user.passwordHash))) {
    throw new HttpError(400, 'errors.wrongPassword', { password: ['errors.wrongPassword'] })
  }
  await prisma.user.delete({ where: { id } })
  endSession(res)
  res.status(204).end()
})
