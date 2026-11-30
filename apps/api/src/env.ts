import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  // Neon's pooled connection string (-pooler host), used by the running app.
  DATABASE_URL: z.url(),
  // Signs the session tokens. Anyone with this can log in as anyone: keep it out of git.
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters.'),
  // How many proxies sit in front of the API (Vercel + Render in production), so rate
  // limiting sees the real client IP. 0 locally.
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment variables:', z.prettifyError(parsed.error))
  process.exit(1)
}

export const env = parsed.data
