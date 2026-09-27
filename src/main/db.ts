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
  await ensurePatientsTable()
  await ensureXrayStudiesTable()
}

/**
 * Собственная таблица пациентов v2. Схема синхронизирована с миграцией
 * prisma/migrations/20260927160248_add_patients/migration.sql: колонки повторяют
 * формат v1 (birth_date — восемь цифр ДДММГГГГ, created_at — текст), потому что
 * перенос данных из v1 идёт «байт в байт», а поиск строит ключ из цифр даты.
 * Строки создаёт и правит приложение, данные из v1 приносит разовый
 * `npm run db:import` (scripts/import-v1-db.mjs).
 */
async function ensurePatientsTable(): Promise<void> {
  const prisma = getPrisma()
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "patients" (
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
    `CREATE INDEX IF NOT EXISTS "idx_patients_birth_date" ON "patients"("birth_date")`
  )
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "idx_patients_created_at" ON "patients"("created_at" DESC, "id" DESC)`
  )
}

/**
 * Рентгенологические исследования пациента. Схема синхронизирована с миграцией
 * prisma/migrations/*_add_xray_studies/migration.sql: колонки повторяют v1 (строки
 * приносит перенос «байт в байт»), а внешний ключ — как в источнике, поэтому удаление
 * пациента уносит и его исследования.
 */
async function ensureXrayStudiesTable(): Promise<void> {
  const prisma = getPrisma()
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "xray_studies" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "patient_id" INTEGER NOT NULL,
      "referral_diagnosis" TEXT NOT NULL,
      "study_area" TEXT NOT NULL,
      "study_type" TEXT NOT NULL,
      "cassette" TEXT NOT NULL,
      "study_count" INTEGER NOT NULL,
      "radiation_dose" TEXT NOT NULL,
      "referred_by" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "study_date" TEXT NOT NULL DEFAULT '',
      "description" TEXT NOT NULL DEFAULT '',
      CONSTRAINT "xray_studies_patient_id_fkey" FOREIGN KEY ("patient_id")
        REFERENCES "patients" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `)
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "idx_xray_studies_patient_created_at"` +
      ` ON "xray_studies"("patient_id", "created_at" DESC, "id" DESC)`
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
