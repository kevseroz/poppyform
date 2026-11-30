import { createApp } from './app'
import { prisma } from './db'
import { env } from './env'

const server = createApp().listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`)
})

// Close open requests and the database pool before the host stops the process.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0))
    })
  })
}
