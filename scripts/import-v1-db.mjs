#!/usr/bin/env node
/**
 * Разовый перенос таблицы xray_patients из базы v1 в рантайм-базу приложения v2.
 *
 * Приложение эту таблицу только читает (поиск пациентов), своих строк туда не пишет,
 * поэтому данные приносит этот скрипт. Схему таблицы он берёт из миграции Prisma —
 * так импортированная база устроена одинаково с базой, созданной приложением «с нуля».
 *
 * Запуск (нужен Node.js 22.13+ — используется встроенный модуль node:sqlite):
 *   npm run db:import -- "C:\path\to\v1.db"          (пути можно и флагами --src/--dst)
 *   V1_DB_PATH="C:\path\to\v1.db" npm run db:import  (переменная читается из .env)
 *
 * При прямом запуске через `node scripts/import-v1-db.mjs` Node покажет
 * ExperimentalWarning про node:sqlite — на работу это не влияет,
 * в npm-скрипте предупреждение отключено.
 *
 * Целевая база по умолчанию — та же, что у приложения (%APPDATA%\myworkspace-v2\
 * myworkspace.db в Windows, см. src/main/db.ts). Её создаёт само приложение при первом
 * запуске, поэтому перед импортом приложение нужно хотя бы раз запустить.
 * Повторный запуск скрипта перезаписывает таблицу целиком.
 */

import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'

const TABLE = 'xray_patients'
/** Колонки для переноса: порядок и состав совпадают с миграцией Prisma. */
const COLUMNS = [
  'id',
  'last_name',
  'first_name',
  'patronymic',
  'birth_date',
  'address',
  'created_at',
  'rmis_url'
]
/** Суффикс имени миграции, создающей таблицу. */
const MIGRATION_SUFFIX = '_add_xray_patients'
/** Имя файла рантайм-базы (см. src/main/db.ts). */
const DB_FILE_NAME = 'myworkspace.db'
const PROJECT_ROOT = join(import.meta.dirname, '..')

function fail(message) {
  console.error(`\n[db:import] ${message}\n`)
  process.exit(1)
}

function printUsage() {
  console.log(`
Перенос таблицы ${TABLE} из базы v1 в базу приложения v2.

  npm run db:import -- "<путь к базе v1>" [<путь к myworkspace.db>]
  npm run db:import -- --src "<путь к базе v1>" [--dst "<путь к myworkspace.db>"]

Путь к источнику можно задать переменной V1_DB_PATH (см. .env.example).
Целевая база по умолчанию — userData приложения.
`)
}

function parseArgs(argv) {
  const args = {}
  const positional = []
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--help' || arg === '-h') {
      printUsage()
      process.exit(0)
    }
    if (arg !== '--src' && arg !== '--dst') {
      // Пути можно передавать и позиционно: Windows PowerShell 5.1 «съедает»
      // флаги вида --src при передаче аргументов в npm-скрипт.
      if (arg.startsWith('-')) fail(`неизвестный аргумент «${arg}»`)
      positional.push(arg)
      continue
    }
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) fail(`для ${arg} не указан путь`)
    args[arg.slice(2)] = value
    index += 1
  }
  if (positional.length > 2) fail('передано больше двух путей — используйте --src и --dst')
  if (args.src === undefined) args.src = positional[0]
  if (args.dst === undefined) args.dst = positional[1]
  return args
}

/** Путь к рантайм-базе приложения: повторяет логику Electron app.getPath('userData'). */
function defaultTargetPath() {
  const manifest = JSON.parse(readFileSync(join(PROJECT_ROOT, 'package.json'), 'utf8'))
  // Electron берёт имя каталога из productName, иначе из name (см. app.getName()).
  const appName = manifest.productName ?? manifest.name
  if (process.platform === 'win32') {
    return join(process.env.APPDATA ?? homedir(), appName, DB_FILE_NAME)
  }
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Application Support', appName, DB_FILE_NAME)
  }
  return join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), appName, DB_FILE_NAME)
}

/** Читает DDL из миграции Prisma: единственный источник правды по схеме таблицы. */
function readCreateStatements() {
  const migrationsDir = join(PROJECT_ROOT, 'prisma', 'migrations')
  if (!existsSync(migrationsDir)) fail(`не найдена папка миграций: ${migrationsDir}`)

  const migration = readdirSync(migrationsDir).find((name) => name.endsWith(MIGRATION_SUFFIX))
  if (!migration) fail(`в ${migrationsDir} нет миграции *${MIGRATION_SUFFIX}`)

  const sql = readFileSync(join(migrationsDir, migration, 'migration.sql'), 'utf8')
  // В миграции только CREATE TABLE и CREATE INDEX — делим по «;» в конце строки
  // и убираем строки-комментарии Prisma («-- CreateTable»).
  const statements = sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((chunk) =>
      chunk
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n')
        .trim()
    )
    .filter((statement) => statement.length > 0)

  if (statements.length === 0) fail(`миграция ${migration} не содержит SQL`)
  return { migration, statements }
}

/** Имена объектов в sqlite_master — чтобы не выполнять уже применённый DDL. */
function existingObjects(db, type) {
  return new Set(
    db
      .prepare('SELECT name FROM sqlite_master WHERE type = ?')
      .all(type)
      .map((row) => row.name)
  )
}

const INDEX_NAME = /^CREATE(?:\s+UNIQUE)?\s+INDEX\s+"?([^"\s(]+)"?/i

/**
 * Создаёт таблицу и индексы, которых ещё нет. Существующие объекты не трогаем:
 * так импорт не ломает базу, которую уже создало приложение (и наоборот).
 */
function ensureSchemaObjects(db, statements) {
  const tables = existingObjects(db, 'table')
  const indexes = existingObjects(db, 'index')

  for (const statement of statements) {
    const indexName = INDEX_NAME.exec(statement)?.[1]
    if (indexName !== undefined) {
      if (indexes.has(indexName)) continue
      db.exec(statement)
      indexes.add(indexName)
      continue
    }
    if (tables.has(TABLE)) continue
    db.exec(statement)
    tables.add(TABLE)
  }
}

/** Колонки таблицы в указанной схеме БД ('main' или имя подключённой базы). */
function tableColumns(db, schema) {
  const rows = db.prepare(`PRAGMA ${schema}.table_info("${TABLE}")`).all()
  return new Set(rows.map((row) => row.name))
}

/** Путь для ATTACH: SQLite ждёт одинарные слэши и не любит кавычки. */
function escapeSqlString(value) {
  return value.replace(/\\/g, '/').replace(/'/g, "''")
}

/** Заменяет содержимое таблицы данными источника (одной транзакцией). */
function copyRows(db, sourcePath, columns) {
  const columnList = columns.map((column) => `"${column}"`).join(', ')
  db.exec(`ATTACH DATABASE '${escapeSqlString(sourcePath)}' AS v1`)

  try {
    // BEGIN IMMEDIATE — блокировка записи берётся сразу, поэтому параллельный
    // запуск скрипта (или приложение) не влезет между DELETE и INSERT.
    db.exec('BEGIN IMMEDIATE')
    try {
      const removed = db.prepare(`DELETE FROM main."${TABLE}"`).run().changes
      const copied = db
        .prepare(
          `INSERT INTO main."${TABLE}" (${columnList}) SELECT ${columnList} FROM v1."${TABLE}"`
        )
        .run().changes
      db.exec('COMMIT')
      return { removed, copied }
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  } finally {
    db.exec('DETACH DATABASE v1')
  }
}

/** Хеш содержимого таблицы: так проверяем, что перенос прошёл без потерь. */
function fingerprint(db, columns) {
  const columnList = columns.map((column) => `"${column}"`).join(', ')
  const rows = db.prepare(`SELECT ${columnList} FROM "${TABLE}" ORDER BY "id"`).all()
  const hash = createHash('sha256')
  for (const row of rows) {
    hash.update(JSON.stringify(columns.map((column) => row[column] ?? null)) + '\n')
  }
  return { count: rows.length, digest: hash.digest('hex') }
}

async function main() {
  // V1_DB_PATH можно держать в .env (см. .env.example).
  loadEnv({ quiet: true })

  const args = parseArgs(process.argv.slice(2))
  const sourceArg = args.src ?? process.env.V1_DB_PATH
  if (!sourceArg) {
    printUsage()
    fail('не указан путь к базе v1: --src "<файл>" или переменная V1_DB_PATH')
  }

  const sourcePath = resolve(sourceArg)
  const targetPath = resolve(args.dst ?? defaultTargetPath())

  if (sourcePath === targetPath) fail('источник и цель — один и тот же файл')
  if (!existsSync(sourcePath)) fail(`не найден файл базы v1: ${sourcePath}`)
  if (!existsSync(targetPath)) {
    fail(
      `не найдена база приложения: ${targetPath}\n` +
        'Запустите приложение хотя бы один раз (npm run dev) — оно создаст базу, ' +
        'после чего повторите импорт.'
    )
  }

  let DatabaseSync
  try {
    ;({ DatabaseSync } = await import('node:sqlite'))
  } catch {
    fail('нужен Node.js 22.13+ — используется встроенный модуль node:sqlite')
  }

  const { migration, statements } = readCreateStatements()
  const source = new DatabaseSync(sourcePath, { readOnly: true })
  const target = new DatabaseSync(targetPath)

  try {
    target.exec('PRAGMA busy_timeout = 5000')

    if (!existingObjects(source, 'table').has(TABLE)) {
      fail(`в источнике нет таблицы ${TABLE}: ${sourcePath}`)
    }

    console.log(`[db:import] источник  : ${sourcePath}`)
    console.log(`[db:import] цель      : ${targetPath}`)
    console.log(`[db:import] схема     : миграция ${migration}`)

    ensureSchemaObjects(target, statements)

    const sourceColumns = tableColumns(source, 'main')
    const targetColumns = tableColumns(target, 'main')
    const skipped = COLUMNS.filter(
      (column) => !sourceColumns.has(column) || !targetColumns.has(column)
    )
    if (skipped.length > 0) {
      console.warn(
        `[db:import] внимание  : колонки ${skipped.join(', ')} пропущены (нет в источнике или в цели)`
      )
    }
    const columns = COLUMNS.filter(
      (column) => sourceColumns.has(column) && targetColumns.has(column)
    )
    if (columns.length === 0) fail('у таблиц нет общих колонок — проверьте структуру баз')

    const { removed, copied } = copyRows(target, sourcePath, columns)
    const sourceFingerprint = fingerprint(source, columns)
    const targetFingerprint = fingerprint(target, columns)
    const integrity = target.prepare('PRAGMA integrity_check').get().integrity_check
    const sameContent = sourceFingerprint.digest === targetFingerprint.digest

    console.log(`[db:import] удалено   : ${removed} строк(и)`)
    console.log(`[db:import] перенесено: ${copied} строк(и)`)
    console.log(
      `[db:import] проверка  : ${targetFingerprint.count} строк(и) в цели, ` +
        `sha256 ${sameContent ? 'совпадает' : 'НЕ СОВПАДАЕТ'}, integrity_check: ${integrity}`
    )

    if (!sameContent || sourceFingerprint.count !== targetFingerprint.count) {
      fail('содержимое цели отличается от источника — импорт выполнен некорректно')
    }
  } finally {
    source.close()
    target.close()
  }
}

try {
  await main()
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  if (/SQLITE_BUSY|database is locked/i.test(message)) {
    fail('база занята — закройте приложение и повторите импорт')
  }
  fail(message)
}
