/**
 * Deletes expired demo accounts. Run nightly by .github/workflows/demo-cleanup.yml:
 *   npm run demo:cleanup -w apps/api
 */
import { prisma } from '../db'
import { deleteExpiredDemos } from './seed'

try {
  const count = await deleteExpiredDemos()
  console.log(`Deleted ${count} expired demo account${count === 1 ? '' : 's'}.`)
} finally {
  await prisma.$disconnect()
}
