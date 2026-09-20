import { app } from 'electron'
import { join } from 'node:path'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { parseRmisPatientId } from '../shared/rmis'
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
  await ensureRmisPatientIds()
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
      "rmis_patient_id" INTEGER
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
 * Состав колонок таблицы. SQLite не поддерживает «ALTER TABLE ... ADD COLUMN IF NOT
 * EXISTS», поэтому недостающие колонки ищем через PRAGMA и добавляем сами — это нужно
 * рантайм-базам, созданным до изменения схемы.
 */
async function tableColumns(table: string): Promise<Set<string>> {
  const rows = (await getPrisma().$queryRawUnsafe(`PRAGMA table_info("${table}")`)) as Array<{
    name: string
  }>
  return new Set(rows.map((row) => row.name))
}

/** Добавляет колонку в Reminder, если её ещё нет (база создана до её появления). */
async function ensureReminderColumn(column: string, definition: string): Promise<void> {
  const columns = await tableColumns('Reminder')
  if (columns.has(column)) return
  await getPrisma().$executeRawUnsafe(`ALTER TABLE "Reminder" ADD COLUMN "${column}" ${definition}`)
}

/**
 * Колонка с id пациента в РМИС. В v1 здесь лежала ссылка целиком, поэтому у баз,
 * созданных до перехода, колонки rmis_patient_id нет: добавляем её и разбираем id из
 * ещё не перенесённых ссылок (rmis_url). Саму колонку со ссылкой приложение не удаляет
 * — это делает `npm run db:rmis-id`, чтобы перенос не терял данные молча.
 */
async function ensureRmisPatientIds(): Promise<void> {
  const prisma = getPrisma()
  const columns = await tableColumns('xray_patients')

  if (!columns.has('rmis_patient_id')) {
    await prisma.$executeRawUnsafe(
      'ALTER TABLE "xray_patients" ADD COLUMN "rmis_patient_id" INTEGER'
    )
  }

  if (!columns.has('rmis_url')) return

  const pending = (await prisma.$queryRawUnsafe(
    'SELECT "id" AS id, "rmis_url" AS url FROM "xray_patients"' +
      ' WHERE "rmis_patient_id" IS NULL AND "rmis_url" IS NOT NULL'
  )) as Array<{ id: number; url: string }>
  if (pending.length === 0) return

  let moved = 0
  for (const row of pending) {
    const patientId = parseRmisPatientId(row.url)
    if (patientId === null) continue
    await prisma.$executeRawUnsafe(
      'UPDATE "xray_patients" SET "rmis_patient_id" = ? WHERE "id" = ?',
      patientId,
      row.id
    )
    moved += 1
  }

  console.log(`[db] id РМИС перенесён из ссылок: ${moved} из ${pending.length}`)
}
