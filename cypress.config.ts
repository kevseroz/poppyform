import { existsSync, mkdirSync, renameSync } from 'node:fs'
import { basename, dirname } from 'node:path'
import { defineConfig } from 'cypress'
import { Client } from 'pg'

// The tests run against the local dev servers (npm run dev) and the real database.
const neonEnv = new URL('./.env.local', import.meta.url)
if (existsSync(neonEnv)) process.loadEnvFile(neonEnv)

export default defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL ?? 'http://localhost:5173',
    viewportWidth: 1280,
    viewportHeight: 800,
    video: false,
    retries: { runMode: 1, openMode: 0 },
    // The tests use the real (free) database, which is sometimes slow to answer.
    defaultCommandTimeout: 10_000,
    responseTimeout: 60_000,
    specPattern: 'cypress/e2e/**/*.cy.ts',
    setupNodeEvents(on) {
      // cypress/docs/screenshots.cy.ts names its shots "out:<folder>/<name>": move them there
      // (e.g. docs/screenshots/builder.png) instead of Cypress's own folder.
      on('after:screenshot', (details) => {
        const name = basename(details.path, '.png').replace(/ \(attempt \d+\)$/, '')
        if (!name.startsWith('out_')) return {}
        const target = `${name.slice(4).replaceAll('__', '/')}.png`
        mkdirSync(dirname(target), { recursive: true })
        renameSync(details.path, target)
        return { path: target }
      })

      on('task', {
        /** Deletes one test account; its forms and responses go with it (ON DELETE CASCADE). */
        async deleteUser(where: { email?: string; id?: string }) {
          const client = new Client({ connectionString: process.env.DATABASE_URL })
          await client.connect()
          try {
            const { rowCount } = where.id
              ? await client.query('DELETE FROM "User" WHERE id = $1', [where.id])
              : await client.query('DELETE FROM "User" WHERE email = $1', [where.email])
            return rowCount
          } finally {
            await client.end()
          }
        },
      })
    },
  },
})
