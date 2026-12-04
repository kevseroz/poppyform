import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import type { Health } from '@poppyform/shared'
import { authRouter } from './auth/routes'
import { prisma } from './db'
import { env } from './env'
import { formsRouter } from './forms/routes'
import { publicRouter } from './public/routes'
import { errorHandler, HttpError, notFound } from './http'

export function createApp() {
  const app = express()

  app.set('trust proxy', env.TRUST_PROXY)

  app.use(helmet())
  app.use(cors({ origin: env.CORS_ORIGIN.split(','), credentials: true }))
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  // The API only takes JSON. HTML forms on other sites can only send these three types,
  // so refusing them closes the classic CSRF route on top of SameSite cookies.
  app.use((req, _res, next) => {
    if (req.method !== 'GET' && req.is(['urlencoded', 'multipart', 'text/plain'])) {
      throw new HttpError(415, 'errors.sendJson')
    }
    next()
  })

  app.get('/health', async (_req, res) => {
    let database: Health['database'] = 'up'
    try {
      await prisma.$queryRaw`SELECT 1`
    } catch (err) {
      console.error('Database health check failed:', err)
      database = 'down'
    }
    const body: Health = {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      time: new Date().toISOString(),
    }
    res.status(database === 'up' ? 200 : 503).json(body)
  })

  app.use('/auth', authRouter)
  app.use('/forms', formsRouter)
  app.use('/public', publicRouter)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
