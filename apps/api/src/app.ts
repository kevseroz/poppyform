import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import type { Health } from '@formbloom/shared'
import { prisma } from './db'
import { env } from './env'
import { formsRouter } from './forms/routes'
import { errorHandler, notFound } from './http'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(cors({ origin: env.CORS_ORIGIN.split(','), credentials: true }))
  app.use(express.json({ limit: '1mb' }))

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

  app.use('/forms', formsRouter)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
