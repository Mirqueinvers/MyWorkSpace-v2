#!/usr/bin/env node
/**
 * Разовый перенос данных из базы v1 в собственные таблицы приложения v2.
 *
 * Переносятся две таблицы (см. TABLES): пациенты и рентгенологические исследования.
 * Пациенты в v1 называются xray_patients — имена источника и цели разведены
 * (source/target), потому что приложение свою таблицу переименовывать не должно;
 * исследования в обеих базах лежат в xray_studies, поэтому у них имена совпадают.
 * Порядок заливки — как в TABLES: строки исследований ссылаются на пациента внешним
 * ключом, поэтому пациенты идут первыми.
 *
 * Приложение ведёт таблицу пациентов само: ищет, правит и создаёт строки; исследования оно
 * тоже заводит (кнопка «Новое исследование» во вкладке «Рентген» карты). Данные, накопленные
 * в v1, приносит этот скрипт — запускается один раз, после чего v1 больше не нужна. Схему
 * таблиц он берёт из миграций Prisma, поэтому база, наполненная импортом, устроена так же,
 * как созданная приложением «с нуля».
 *
 * Отдельный шаг — id пациента в РМИС: в v1 он лежал внутри ссылки rmis_url (ссылка
 * целиком, у всех пациентов одинаковая кроме этого id), а в v2 под него отведена
 * колонка rmis_patient_id, из которой приложение собирает ссылки (src/shared/rmis.ts).
 * Поэтому rmis_url не копируется как есть, а разбирается на id.
 *
 * Внимание: импорт перезаписывает таблицы целиком — это разовая заливка данных v1.
 * Пациенты и исследования, заведённые или отредактированные в v2, при повторном запуске
 * будут затёрты, поэтому после перехода скрипт больше не нужен.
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
 */

import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { PROJECT_ROOT, defaultAppDatabasePath } from './lib/app-paths.mjs'
import { readRmisPatientId } from './lib/rmis-url.mjs'

/**
 * Что переносим: таблица приложения, её имя в источнике, колонки и суффикс миграции,
 * из которой берётся DDL. Порядок записи — порядок заливки: строки исследований
 * ссылаются на пациента внешним ключом, поэтому пациенты идут первыми.
 */
const TABLES = [
  {
    /** Таблица приложения v2, в которую заливаются данные: своя, а не зеркало v1. */
    target: 'patients',
    /** Как эта же таблица называется в базе v1: оттуда берётся содержимое. */
    source: 'xray_patients',
    /** Без неё переносить нечего — источник обязан содержать эту таблицу. */
    required: true,
    /** Суффикс имени миграции, создающей таблицу. */
    migrationSuffix: '_add_patients',
    /** Колонки для переноса: порядок и состав совпадают с миграцией Prisma. */
    columns: ['id', 'last_name', 'first_name', 'patronymic', 'birth_date', 'address', 'created_at']
  },
  {
    /** Рентгенологические исследования: в v1 и v2 таблица называется одинаково. */
    target: 'xray_studies',
    source: 'xray_studies',
    /** Старая база могла её не иметь — тогда перенос пропускаем с предупреждением. */
    required: false,
    migrationSuffix: '_add_xray_studies',
    columns: [
      'id',
      'patient_id',
      'referral_diagnosis',
      'study_area',
      'study_type',
      'cassette',
      'study_count',
      'radiation_dose',
      'referred_by',
      'created_at',
      'study_date',
      'description'
    ]
  }
]

/** Пациенты: к ним относятся и ссылка РМИС в источнике, и разбор id из неё. */
const PATIENTS = TABLES[0]
/** В v1 id пациента РМИС спрятан внутри ссылки — она переносится в id разбором. */
const SOURCE_RMIS_URL = 'rmis_url'
/** Колонка v2, в которую попадает разобранный id (ссылки собирает src/shared/rmis.ts). */
const TARGET_RMIS_ID = 'rmis_patient_id'

function fail(message) {
  console.error(`\n[db:import] ${message}\n`)
  process.exit(1)
}

function printUsage() {
  console.log(`
Перенос данных из базы v1 в базу приложения v2.

${TABLES.map((plan) => `  ${plan.source} → ${plan.target}`).join('\n')}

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

/** Читает DDL из миграции Prisma: единственный источник правды по схеме таблицы. */
function readCreateStatements(migrationSuffix) {
  const migrationsDir = join(PROJECT_ROOT, 'prisma', 'migrations')
  if (!existsSync(migrationsDir)) fail(`не найдена папка миграций: ${migrationsDir}`)

  const migration = readdirSync(migrationsDir).find((name) => name.endsWith(migrationSuffix))
  if (!migration) fail(`в ${migrationsDir} нет миграции *${migrationSuffix}`)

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
function ensureSchemaObjects(db, statements, table) {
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
    if (tables.has(table)) continue
    db.exec(statement)
    tables.add(table)
  }
}

/** Колонки таблицы в указанной схеме БД ('main' или имя подключённой базы). */
function tableColumns(db, schema, table) {
  const rows = db.prepare(`PRAGMA ${schema}.table_info("${table}")`).all()
  return new Set(rows.map((row) => row.name))
}

/** Путь для ATTACH: SQLite ждёт одинарные слэши и не любит кавычки. */
function escapeSqlString(value) {
  return value.replace(/\\/g, '/').replace(/'/g, "''")
}

/**
 * Заменяет содержимое таблиц приложения данными источника. Все таблицы — в одной
 * транзакции: база либо обновляется целиком, либо остаётся такой, какой была.
 * Порядок таблиц — как в TABLES: строки исследований ссылаются на пациента.
 */
function replaceTables(db, sourcePath, plans) {
  db.exec(`ATTACH DATABASE '${escapeSqlString(sourcePath)}' AS v1`)

  try {
    // BEGIN IMMEDIATE — блокировка записи берётся сразу, поэтому параллельный
    // запуск скрипта (или приложение) не влезет между DELETE и INSERT.
    db.exec('BEGIN IMMEDIATE')
    try {
      const results = []
      for (const plan of plans) {
        const columnList = plan.columns.map((column) => `"${column}"`).join(', ')
        const removed = db.prepare(`DELETE FROM main."${plan.target}"`).run().changes
        const copied = db
          .prepare(
            `INSERT INTO main."${plan.target}" (${columnList})` +
              ` SELECT ${columnList} FROM v1."${plan.source}"`
          )
          .run().changes
        results.push({ target: plan.target, removed, copied })
      }
      db.exec('COMMIT')
      return results
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  } finally {
    db.exec('DETACH DATABASE v1')
  }
}

/**
 * Переносит id пациента РМИС: в источнике он спрятан внутри ссылки rmis_url, а в цели
 * под него отведена колонка rmis_patient_id (ссылки собирает src/shared/rmis.ts).
 * Возвращает null, если переносить нечего: в источнике нет ссылок или в цели — колонки.
 */
function copyRmisPatientIds(db, sourcePath, sourceColumns, targetColumns) {
  if (!sourceColumns.has(SOURCE_RMIS_URL) || !targetColumns.has(TARGET_RMIS_ID)) return null

  db.exec(`ATTACH DATABASE '${escapeSqlString(sourcePath)}' AS v1`)

  try {
    const rows = db
      .prepare(`SELECT "id" AS id, "${SOURCE_RMIS_URL}" AS url FROM v1."${PATIENTS.source}"`)
      .all()
    const update = db.prepare(
      `UPDATE main."${PATIENTS.target}" SET "${TARGET_RMIS_ID}" = ? WHERE "id" = ?`
    )

    let moved = 0
    db.exec('BEGIN IMMEDIATE')
    try {
      for (const row of rows) {
        const patientId = readRmisPatientId(row.url ?? '')
        if (patientId === null) continue
        moved += update.run(patientId, row.id).changes
      }
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }

    return { total: rows.length, moved }
  } finally {
    db.exec('DETACH DATABASE v1')
  }
}

/** Хеш содержимого таблицы: так проверяем, что перенос прошёл без потерь. */
function fingerprint(db, table, columns) {
  const columnList = columns.map((column) => `"${column}"`).join(', ')
  const rows = db.prepare(`SELECT ${columnList} FROM "${table}" ORDER BY "id"`).all()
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
  const targetPath = resolve(args.dst ?? defaultAppDatabasePath())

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

  // Миграции читаем до открытия баз: отсутствие нужной схемы должно останавливать импорт
  // сразу, а не после того, как часть таблиц уже перезаписана.
  const plans = TABLES.map((plan) => ({ ...plan, ...readCreateStatements(plan.migrationSuffix) }))
  const source = new DatabaseSync(sourcePath, { readOnly: true })
  const target = new DatabaseSync(targetPath)

  try {
    target.exec('PRAGMA busy_timeout = 5000')

    const sourceTables = existingObjects(source, 'table')
    const required = TABLES.find((plan) => plan.required && !sourceTables.has(plan.source))
    if (required !== undefined) {
      fail(`в источнике нет таблицы ${required.source}: ${sourcePath}`)
    }

    console.log(`[db:import] источник  : ${sourcePath}`)
    console.log(
      `[db:import] цель      : ${targetPath} (${TABLES.map((plan) => plan.target).join(', ')})`
    )

    // По каждой таблице: создаём недостающую схему в цели и оставляем те колонки,
    // которые есть и у источника, и у цели (старая база v1 могла не иметь части колонок).
    const pending = []
    for (const plan of plans) {
      if (!sourceTables.has(plan.source)) {
        console.warn(
          `[db:import] внимание  : в источнике нет таблицы ${plan.source} — ${plan.target} пропущена`
        )
        continue
      }

      ensureSchemaObjects(target, plan.statements, plan.target)

      const sourceColumns = tableColumns(source, 'main', plan.source)
      const targetColumns = tableColumns(target, 'main', plan.target)
      const skipped = plan.columns.filter(
        (column) => !sourceColumns.has(column) || !targetColumns.has(column)
      )
      if (skipped.length > 0) {
        console.warn(
          `[db:import] внимание  : ${plan.target}: колонки ${skipped.join(', ')} пропущены` +
            ' (нет в источнике или в цели)'
        )
      }
      const columns = plan.columns.filter(
        (column) => sourceColumns.has(column) && targetColumns.has(column)
      )
      if (columns.length === 0) {
        fail(`у таблиц ${plan.source} и ${plan.target} нет общих колонок — проверьте структуру баз`)
      }

      if (
        plan.target === PATIENTS.target &&
        sourceColumns.has(SOURCE_RMIS_URL) &&
        !targetColumns.has(TARGET_RMIS_ID)
      ) {
        fail(
          `в цели (${targetPath}) нет колонки ${TARGET_RMIS_ID}: схему обновляет приложение —` +
            ' запустите его хотя бы раз (npm run dev) и повторите импорт'
        )
      }

      console.log(`[db:import] схема     : ${plan.target} ← миграция ${plan.migration}`)
      pending.push({
        target: plan.target,
        source: plan.source,
        columns,
        sourceColumns,
        targetColumns
      })
    }

    for (const result of replaceTables(target, sourcePath, pending)) {
      console.log(
        `[db:import] ${result.target.padEnd(12)}: удалено ${result.removed},` +
          ` перенесено ${result.copied} строк(и)`
      )
    }

    const patients = pending.find((plan) => plan.target === PATIENTS.target)
    const rmisIds = copyRmisPatientIds(
      target,
      sourcePath,
      patients.sourceColumns,
      patients.targetColumns
    )
    if (rmisIds === null) {
      console.log(`[db:import] id РМИС   : ссылок ${SOURCE_RMIS_URL} в источнике нет`)
    } else {
      console.log(
        `[db:import] id РМИС   : разобрано ${rmisIds.moved} из ${rmisIds.total} строк(и)` +
          (rmisIds.moved < rmisIds.total
            ? ' (в остальных id не нашёлся — например, поле пустое)'
            : '')
      )
    }

    // Сверяем содержимое источника и цели по каждой перенесённой таблице.
    let sameContent = true
    for (const plan of pending) {
      const fromSource = fingerprint(source, plan.source, plan.columns)
      const toTarget = fingerprint(target, plan.target, plan.columns)
      const matches = fromSource.digest === toTarget.digest && fromSource.count === toTarget.count
      sameContent = sameContent && matches
      console.log(
        `[db:import] проверка  : ${plan.target}: ${toTarget.count} строк(и),` +
          ` sha256 ${matches ? 'совпадает' : 'НЕ СОВПАДАЕТ'}`
      )
    }
    console.log(
      `[db:import] integrity : ${target.prepare('PRAGMA integrity_check').get().integrity_check}`
    )

    if (!sameContent) fail('содержимое цели отличается от источника — импорт выполнен некорректно')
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
