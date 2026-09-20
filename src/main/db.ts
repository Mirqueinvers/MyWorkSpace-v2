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

/** Закрывает соединение с БД перед выходом приложения. */
export async function disconnectPrisma(): Promise<void> {
  if (prisma === null) return
  const client = prisma
  prisma = null
  await client.$disconnect()
}

/**
 * Создаёт таблицы приложения в рантайм-базе (userData/myworkspace.db).
 * Prisma-клиент не запускает миграции сам, а сама база создаётся «с нуля»,
 * поэтому схема дублируется в виде идемпотентных CREATE TABLE IF NOT EXISTS,
 * синхронных с prisma/schema.prisma и prisma/migrations.
 */
export async function ensureDatabaseSchema(): Promise<void> {
  const prisma = getPrisma()
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "AppSetting" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "key" TEXT NOT NULL,
      "value" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `)
  await prisma.$executeRawUnsafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS "AppSetting_key_key" ON "AppSetting"("key")`
  )
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Reminder" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "text" TEXT NOT NULL,
      "date" DATETIME NOT NULL,
      "time" TEXT NOT NULL,
      "repeat" TEXT NOT NULL,
      "nextAt" DATETIME NOT NULL,
      "firedAt" DATETIME,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `)
  await ensureReminderColumn('firedAt', 'DATETIME')
  await ensureXrayPatientsTable()
}

/**
 * Зеркало таблицы xray_patients из v1. Строки приносит разовый перенос данных
 * (`npm run db:import`, scripts/import-v1-db.mjs), а правит их карточка пациента
 * в v2 — новых строк приложение не создаёт. DDL синхронизирован с миграцией
 * prisma/migrations/20260920175437_add_xray_patients/migration.sql.
 */
async function ensureXrayPatientsTable(): Promise<void> {
  const prisma = getPrisma()
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "xray_patients" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "last_name" TEXT NOT NULL,
      "first_name" TEXT NOT NULL,
      "patronymic" TEXT NOT NULL,
      "birth_date" TEXT NOT NULL,
      "address" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "rmis_url" TEXT
    )
  `)
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "idx_xray_patients_birth_date" ON "xray_patients"("birth_date")`
  )
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "idx_xray_patients_created_at" ON "xray_patients"("created_at" DESC, "id" DESC)`
  )
}

/**
 * SQLite не поддерживает «ALTER TABLE ... ADD COLUMN IF NOT EXISTS»,
 * поэтому проверяем состав колонок через PRAGMA и добавляем недостающие.
 * Нужно для рантайм-БД, созданной до добавления колонки в схему.
 */
async function ensureReminderColumn(column: string, definition: string): Promise<void> {
  const prisma = getPrisma()
  const rows = (await prisma.$queryRawUnsafe(`PRAGMA table_info("Reminder")`)) as Array<{
    name: string
  }>
  const hasColumn = rows.some((row) => row.name === column)
  if (!hasColumn) {
    await prisma.$executeRawUnsafe(`ALTER TABLE "Reminder" ADD COLUMN "${column}" ${definition}`)
  }
}
