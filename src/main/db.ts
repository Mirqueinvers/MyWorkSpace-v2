import { app } from 'electron'
import { join } from 'node:path'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from './generated/prisma/client'

let prisma: PrismaClient | null = null

/**
 * Returns a singleton Prisma Client backed by SQLite.
 * The database file lives in the app's user-data directory, so it stays
 * writable both in development and in the packaged application.
 */
export function getPrisma(): PrismaClient {
  if (!prisma) {
    const databaseFile = join(app.getPath('userData'), 'myworkspace.db')
    const adapter = new PrismaBetterSqlite3({ url: `file:${databaseFile}` })
    prisma = new PrismaClient({ adapter })
  }
  return prisma
}

export async function pingDatabase(): Promise<void> {
  await getPrisma().$queryRaw`SELECT 1`
}
