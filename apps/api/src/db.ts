import { PrismaPg } from '@prisma/adapter-pg'
import { env } from './env'
import { PrismaClient } from './generated/prisma/client'

// Neon's connection strings say sslmode=require. node-postgres already treats that as
// verify-full (check the certificate and host name); say so explicitly to make it clear.
const url = new URL(env.DATABASE_URL)
if (['prefer', 'require', 'verify-ca'].includes(url.searchParams.get('sslmode') ?? '')) {
  url.searchParams.set('sslmode', 'verify-full')
}

// One pool for the whole process. The API is a long-running server, so node-postgres
// with Neon's pooled connection string is the right driver (not the serverless HTTP one).
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url.toString() }),
  // Prisma waits 2 s by default to start a transaction. A free Neon database waking up or
  // under load can take longer to hand out a connection, which failed demo creation.
  transactionOptions: { maxWait: 10_000, timeout: 20_000 },
})
