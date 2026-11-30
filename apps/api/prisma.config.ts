import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

// Locally, `neon deploy` writes the connection strings to the repo root .env.local.
// In CI and on the host they come from real environment variables.
const neonEnv = new URL('../../.env.local', import.meta.url)
if (existsSync(neonEnv)) process.loadEnvFile(neonEnv)

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Migrations need a direct connection: PgBouncer (the -pooler host) breaks Prisma Migrate.
  // Read directly, not with env(), so `prisma generate` still works where no database is set.
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? '' },
})
