import { PrismaPg } from '@prisma/adapter-pg'
import { env } from './env'
import { PrismaClient } from './generated/prisma/client'

// One pool for the whole process. The API is a long-running server, so node-postgres
// with Neon's pooled connection string is the right driver (not the serverless HTTP one).
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
})
