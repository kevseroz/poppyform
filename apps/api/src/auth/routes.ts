import { Router, type Response } from 'express'
import { rateLimit } from 'express-rate-limit'
import { loginSchema, registerSchema, type User } from '@formbloom/shared'
import { prisma } from '../db'
import { Prisma } from '../generated/prisma/client'
import { HttpError, parseBody } from '../http'
import { checkPassword, DUMMY_HASH, hashPassword } from './password'
import { currentUserId, requireAuth } from './requireAuth'
import { endSession, startSession } from './session'

const userSelect = { id: true, name: true, email: true } satisfies Prisma.UserSelect

/** 10 tries per 15 minutes per IP. Successful logins don't count, so typos don't lock you out. */
const limiter = (skipSuccessfulRequests: boolean) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ error: 'Too many attempts. Wait a few minutes and try again.' })
    },
  })

function sendUser(res: Response, user: User, status = 200) {
  res.status(status).json(user)
}

export const authRouter = Router()

authRouter.post('/register', limiter(false), async (req, res) => {
  const input = parseBody(registerSchema, req.body)
  let user: User
  try {
    user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
      },
      select: userSelect,
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new HttpError(409, 'An account with this email already exists.', {
        email: ['An account with this email already exists. Log in instead.'],
      })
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
  if (!user || !ok) throw new HttpError(401, 'Email or password is wrong.')
  startSession(res, user.id)
  sendUser(res, { id: user.id, name: user.name, email: user.email })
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
    throw new HttpError(401, 'Log in to continue.')
  }
  sendUser(res, user)
})
