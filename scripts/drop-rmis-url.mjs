#!/usr/bin/env node
/**
 * Второй шаг перехода на хранение id пациента РМИС: переносит id из ссылок rmis_url
 * в колонку rmis_patient_id, а саму колонку со ссылками удаляет и сжимает базу.
 *
 *   npm run db:rmis-id                      база приложения (userData)
 *   node scripts/drop-rmis-url.mjs "<путь>" конкретный файл
 *
 * Перед изменениями скрипт делает копию базы рядом с ней (суффикс
 * .bak-before-rmis-id), поэтому откат — это замена файла копией. Если в какой-то
 * строке id из ссылки не разбирается (например, в поле лежал мусор), берётся пауза:
 * без переменной RMIS_DROP_UNRESOLVED=1 колонка не удаляется, чтобы значение не
 * потерялось молча. Разрешение задаётся переменной окружения, а не флагом, потому что
 * npm перехватывает аргументы после `--` как свои настройки и до скрипта их не доносит
 * (`--drop-unresolved` и `--force` остались синонимами для прямого запуска через node).
 *
 * Приложение колонку не удаляет само: схему оно умеет только дополнять
 * (ensureDatabaseSchema в src/main/db.ts), а неразрушающий перенос id делает при
 * каждом запуске. Этот скрипт — осознанный шаг, его запускают один раз.
 *
 * Нужен Node.js 22.13+ — используется встроенный модуль node:sqlite.
 */

import { copyFileSync, existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { defaultAppDatabasePath } from './lib/app-paths.mjs'
import { readRmisPatientId } from './lib/rmis-url.mjs'

const TABLE = 'xray_patients'
/** В v1: ссылка целиком. Здесь она источник id и то, что скрипт удаляет. */
const SOURCE_RMIS_URL = 'rmis_url'
/** Колонка v2: id пациента, из которого приложение собирает ссылки. */
const TARGET_RMIS_ID = 'rmis_patient_id'
/** Сколько примеров строк печатать, если id не разобрался. */
const SAMPLE_LIMIT = 5

function fail(message) {
  console.error(`\n[db:rmis-id] ${message}\n`)
  process.exit(1)
}

/** Размер файла в мегабайтах — для отчёта «до и после». */
function fileSizeMb(path) {
  return (statSync(path).size / 1024 / 1024).toFixed(2)
}

let DatabaseSync
try {
  ;({ DatabaseSync } = await import('node:sqlite'))
} catch {
  fail('нужен Node.js 22.13+ — используется встроенный модуль node:sqlite')
}

const argv = process.argv.slice(2)
/** Разрешение удалить ссылки там, где id не разобрался (см. описание в шапке). */
const dropUnresolved =
  process.env.RMIS_DROP_UNRESOLVED === '1' ||
  argv.includes('--drop-unresolved') ||
  argv.includes('--force')
const positional = argv.filter((argument) => !argument.startsWith('--'))
if (positional.length > 1) fail('передан лишний аргумент: нужен один путь к базе')

const databasePath = resolve(positional[0] ?? defaultAppDatabasePath())
if (!existsSync(databasePath)) {
  fail(`файл не найден: ${databasePath}`)
}

const db = new DatabaseSync(databasePath)
const backupPath = `${databasePath}.bak-before-rmis-id`

try {
  db.exec('PRAGMA busy_timeout = 5000')

  const columns = () =>
    new Set(
      db
        .prepare(`PRAGMA table_info("${TABLE}")`)
        .all()
        .map((row) => row.name)
    )

  // WAL-журнал держит часть данных вне основного файла: перед копированием
  // переносим их в базу, иначе копия будет неполной.
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)')

  console.log(`[db:rmis-id] база     : ${databasePath}`)
  console.log(`[db:rmis-id] размер   : ${fileSizeMb(databasePath)} МБ`)

  let currentColumns = columns()
  if (!currentColumns.has(SOURCE_RMIS_URL)) {
    console.log(`[db:rmis-id] колонки ${SOURCE_RMIS_URL} нет — перенос уже сделан, ничего не меняю`)
    db.close()
    process.exit(0)
  }
  if (!currentColumns.has(TARGET_RMIS_ID)) {
    fail(
      `в базе нет колонки ${TARGET_RMIS_ID}: её добавляет приложение — запустите его ` +
        '(npm run dev) и повторите'
    )
  }

  const rows = db
    .prepare(
      `SELECT "id" AS id, "${SOURCE_RMIS_URL}" AS url FROM "${TABLE}" WHERE "${SOURCE_RMIS_URL}" IS NOT NULL`
    )
    .all()
  console.log(`[db:rmis-id] ссылок   : ${rows.length}`)

  copyFileSync(databasePath, backupPath)
  console.log(`[db:rmis-id] копия    : ${backupPath} (${fileSizeMb(backupPath)} МБ)`)

  const update = db.prepare(`UPDATE "${TABLE}" SET "${TARGET_RMIS_ID}" = ? WHERE "id" = ?`)
  const unresolved = []
  let moved = 0

  db.exec('BEGIN IMMEDIATE')
  try {
    for (const row of rows) {
      const patientId = readRmisPatientId(row.url ?? '')
      if (patientId === null) {
        unresolved.push(row)
        continue
      }
      moved += update.run(patientId, row.id).changes
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  console.log(`[db:rmis-id] перенесено: ${moved} id пациентов`)
  const empty = db
    .prepare(
      `SELECT COUNT(*) AS c FROM "${TABLE}"` +
        ` WHERE "${SOURCE_RMIS_URL}" IS NOT NULL AND "${TARGET_RMIS_ID}" IS NULL`
    )
    .get().c
  console.log(`[db:rmis-id] без id   : ${empty} строк(и) со ссылкой, но без id`)

  if (empty > 0) {
    for (const row of unresolved.slice(0, SAMPLE_LIMIT)) {
      console.log(`    строка ${row.id}: ${String(row.url).slice(0, 100)}`)
    }
    if (!dropUnresolved) {
      fail(
        `в ${empty} строк(ах) id из ссылки не разобрался — колонка ${SOURCE_RMIS_URL} ` +
          'оставлена. Поправьте значения вручную или запустите с переменной ' +
          'RMIS_DROP_UNRESOLVED=1, чтобы удалить ссылки вместе с ними'
      )
    }
    console.log('[db:rmis-id] внимание : ссылки без id удаляются (RMIS_DROP_UNRESOLVED=1)')
  }

  db.exec('BEGIN IMMEDIATE')
  try {
    db.exec(`ALTER TABLE "${TABLE}" DROP COLUMN "${SOURCE_RMIS_URL}"`)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  console.log(`[db:rmis-id] колонка  : ${SOURCE_RMIS_URL} удалена`)

  db.exec('VACUUM')
  currentColumns = columns()
  const integrity = db.prepare('PRAGMA integrity_check').get().integrity_check
  console.log(`[db:rmis-id] размер   : ${fileSizeMb(databasePath)} МБ`)
  console.log(`[db:rmis-id] колонки  : ${[...currentColumns].join(', ')}`)
  console.log(`[db:rmis-id] integrity_check: ${integrity}`)

  if (integrity !== 'ok') fail('integrity_check не прошёл — восстановите базу из копии')
  console.log('[db:rmis-id] ok')
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  if (/SQLITE_BUSY|database is locked/i.test(message)) {
    fail('база занята — закройте приложение (scripts/stop-app.ps1) и повторите')
  }
  fail(message)
} finally {
  db.close()
}
