#!/usr/bin/env node
/**
 * Диагностика SQLite-базы: состав объектов, число строк и DDL таблиц.
 *
 *   npm run db:inspect                        база приложения (userData)
 *   npm run db:inspect -- "<путь к базе>"     конкретный файл
 *
 * Удобно проверять результат `npm run db:import` и разбирать чужие базы.
 * Нужен Node.js 22.13+ — используется встроенный модуль node:sqlite.
 */

import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { defaultAppDatabasePath } from './lib/app-paths.mjs'

function fail(message) {
  console.error(`\n[db:inspect] ${message}\n`)
  process.exit(1)
}

let DatabaseSync
try {
  ;({ DatabaseSync } = await import('node:sqlite'))
} catch {
  fail('нужен Node.js 22.13+ — используется встроенный модуль node:sqlite')
}

const databasePath = resolve(process.argv[2] ?? defaultAppDatabasePath())
if (!existsSync(databasePath)) {
  fail(`файл не найден: ${databasePath}`)
}

const db = new DatabaseSync(databasePath, { readOnly: true })

try {
  const sizeMb = (statSync(databasePath).size / 1024 / 1024).toFixed(2)
  console.log(`База    : ${databasePath}`)
  console.log(`Размер  : ${sizeMb} МБ`)
  console.log(`journal : ${db.prepare('PRAGMA main.journal_mode').get().journal_mode}`)

  const objects = db
    .prepare(
      `SELECT name, type, sql FROM main.sqlite_master
       WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%'
       ORDER BY name`
    )
    .all()

  console.log(`\n=== Объекты (${objects.length}) ===`)
  for (const object of objects) {
    let rows
    try {
      rows = db.prepare(`SELECT COUNT(*) AS c FROM main."${object.name}"`).get().c
    } catch (error) {
      rows = `ошибка чтения: ${error.message}`
    }
    console.log(`${object.type.padEnd(5)} ${object.name.padEnd(26)} строк: ${rows}`)
  }

  console.log('\n=== Схема ===')
  for (const object of objects) {
    if (!object.sql) continue
    console.log(`${object.sql.trim()};`)
    console.log('---')
  }

  const indexes = db
    .prepare(
      `SELECT name, sql FROM main.sqlite_master
       WHERE type = 'index' AND sql IS NOT NULL ORDER BY name`
    )
    .all()
  console.log(`=== Индексы (${indexes.length}) ===`)
  for (const index of indexes) console.log(`${index.sql.trim()};`)

  console.log(
    `\nintegrity_check: ${db.prepare('PRAGMA main.integrity_check').get().integrity_check}`
  )
} finally {
  db.close()
}
