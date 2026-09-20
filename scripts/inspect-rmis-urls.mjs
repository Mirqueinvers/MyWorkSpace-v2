#!/usr/bin/env node
/**
 * Проверяет, что ссылки, которые приложение собирает из id пациента РМИС
 * (src/shared/rmis.ts), совпадают с теми, что лежат в базе от v1, — символ в символ.
 *
 *   npm run db:inspect-rmis                      база приложения (userData)
 *   npm run db:inspect-rmis -- "<путь к базе>"   конкретный файл
 *
 * Отчёт делит значения rmis_url на три формы кнопок карточки («Услуга», «Карта
 * пациента», «БЦА») и на «прочие» — те, что тремя кнопками не выражаются (переходы
 * на редактирование услуги, мусорные значения). Расхождение внутри первых трёх форм
 * означает, что константы в src/shared/rmis-links.json разошлись с данными, и это
 * ошибка: скрипт завершается кодом 1.
 *
 * Сборщик ссылок здесь продублирован намеренно: скрипт — обычный Node.js и не может
 * импортировать TypeScript. Эталон — src/shared/rmis.ts; правки вносить в оба места,
 * иначе проверка перестанет ловить расхождения.
 *
 * Нужен Node.js 22.13+ — используется встроенный модуль node:sqlite.
 */

import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PROJECT_ROOT, defaultAppDatabasePath } from './lib/app-paths.mjs'
import { buildRmisLinks, readRmisPatientId } from './lib/rmis-url.mjs'

const LINKS_FILE = join(PROJECT_ROOT, 'src', 'shared', 'rmis-links.json')

/** Сколько примеров расхождений и «прочих» форм печатать. */
const SAMPLE_LIMIT = 5

function fail(message) {
  console.error(`\n[db:inspect-rmis] ${message}\n`)
  process.exit(1)
}

let DatabaseSync
try {
  ;({ DatabaseSync } = await import('node:sqlite'))
} catch {
  fail('нужен Node.js 22.13+ — используется встроенный модуль node:sqlite')
}

if (!existsSync(LINKS_FILE)) {
  fail(`не найден ${LINKS_FILE} — сначала выполните npm run db:rmis-links`)
}

const constants = JSON.parse(readFileSync(LINKS_FILE, 'utf8'))

/** Адрес РМИС нужен ещё и для распознавания варианта карты с label=<id>. */
const { baseUrl } = constants

/** Подпись формы ссылки — по пути, без query и hash. */
function pathOf(url) {
  const match = /^https?:\/\/[^/]+(\/[^?#]*)?/.exec(url)
  return (match?.[1] ?? '').replace(/\/+$/, '') || '/'
}

/** К какой кнопке относится ссылка; null — форма, которой у кнопок нет. */
function classify(url) {
  const path = pathOf(url)
  if (path === '/cases/service/new') return 'service'
  if (path === '/cases/tree') return 'card'
  if (/\/cases\/patient\/\d+\/service\/new$/.test(path)) return 'bca'
  return null
}

/** Первая позиция, в которой строки расходятся, — так видно, что именно поменялось. */
function firstDifference(left, right) {
  const limit = Math.min(left.length, right.length)
  for (let index = 0; index < limit; index += 1) {
    if (left[index] !== right[index]) return index
  }
  return limit
}

/** JSON из hash ссылки (или null, если hash — не base64 JSON). */
function decodeHashState(url) {
  const at = url.indexOf('#')
  if (at < 0) return null
  try {
    return JSON.parse(Buffer.from(url.slice(at + 1), 'base64').toString('utf8'))
  } catch {
    return null
  }
}

/**
 * Разбирает, чем сохранённая ссылка отличается от собранной, и возвращает описание
 * известного варианта РМИС или null, если это настоящее расхождение.
 *
 * Приложение собирает по одной ссылке на кнопку, а РМИС умеет дописывать в адрес своё
 * состояние интерфейса. В базе v1 такие варианты есть: 359 карт пациента сохранены с
 * дополнительным label=<id>, а 12 ссылок «Услуга» — с hash состояния формы услуги.
 */
function knownVariant(kind, stored, patientId, built) {
  if (stored === built) return null

  // «Услуга»: тот же адрес плюс hash с состоянием формы (активное тело вкладки).
  if (kind === 'service') {
    const state = decodeHashState(stored)
    if (stored.startsWith(`${built}#`) && state?.state?.TabBody !== undefined) {
      return 'плюс hash состояния формы услуги'
    }
    return null
  }

  // «Карта пациента»: РМИС сохраняет тот же адрес с label=<id> — он дублирует value.
  if (kind === 'card') {
    const withoutHash = stored.split('#')[0]
    if (withoutHash === `${baseUrl}/cases/tree?label=${patientId}&value=${patientId}`) {
      return 'плюс label=<id> (вариант РМИС)'
    }
    if (withoutHash === built && decodeHashState(stored)?.mcTabPanel !== undefined) {
      return 'плюс hash открытой панели'
    }
    return null
  }

  return null
}

/**
 * База для проверки: сравнивать нужно с колонкой rmis_url, поэтому после перехода на
 * id (npm run db:rmis-id) в рабочей базе её уже нет — тогда берём резервную копию,
 * которую оставляет этот переход.
 */
function openWithRmisUrl(path) {
  const handle = new DatabaseSync(path, { readOnly: true })
  const columns = handle
    .prepare('PRAGMA table_info("xray_patients")')
    .all()
    .map((row) => row.name)
  if (columns.includes('rmis_url')) return handle
  handle.close()
  return null
}

const requestedPath = resolve(process.argv[2] ?? defaultAppDatabasePath())
if (!existsSync(requestedPath)) {
  fail(`файл не найден: ${requestedPath}`)
}

let databasePath = requestedPath
let db = openWithRmisUrl(requestedPath)
if (db === null) {
  const backupPath = `${requestedPath}.bak-before-rmis-id`
  if (!existsSync(backupPath)) {
    fail(`в ${requestedPath} нет колонки rmis_url, и нет копии ${backupPath} — сравнивать не с чем`)
  }
  db = openWithRmisUrl(backupPath)
  if (db === null) fail(`в копии ${backupPath} тоже нет колонки rmis_url`)
  databasePath = backupPath
  console.log('[db:inspect-rmis] ссылки уже перенесены в id: проверяю по резервной копии')
}

let rows
try {
  rows = db.prepare('SELECT id, rmis_url AS u FROM xray_patients WHERE rmis_url IS NOT NULL').all()
} catch (error) {
  fail(`не удалось прочитать xray_patients: ${error.message}`)
} finally {
  db.close()
}

console.log(`[db:inspect-rmis] база  : ${databasePath}`)
console.log(`[db:inspect-rmis] ссылок: ${rows.length}`)

const kinds = { service: [], card: [], bca: [] }
const others = []
let withoutId = 0

for (const row of rows) {
  const url = (row.u ?? '').trim()
  if (url.length === 0) continue

  const kind = classify(url)
  const patientId = readRmisPatientId(url)

  if (patientId === null) {
    withoutId += 1
    others.push({ rowId: row.id, url, reason: 'id не найден' })
    continue
  }

  if (kind === null) {
    others.push({ rowId: row.id, url, reason: 'форма вне трёх кнопок', patientId })
    continue
  }

  kinds[kind].push({
    rowId: row.id,
    url,
    patientId,
    built: buildRmisLinks(constants, patientId)[kind]
  })
}

const labels = { service: 'Услуга', card: 'Карта пациента', bca: 'БЦА' }
const variantCounts = new Map()
const mismatchExamples = []
let mismatches = 0

for (const kind of ['service', 'card', 'bca']) {
  const entries = kinds[kind]
  const exact = entries.filter((entry) => entry.url === entry.built)
  const variants = []

  for (const entry of entries) {
    if (entry.url === entry.built) continue
    const variant = knownVariant(kind, entry.url, entry.patientId, entry.built)
    if (variant === null) {
      mismatches += 1
      if (mismatchExamples.length < SAMPLE_LIMIT) mismatchExamples.push({ kind, entry })
      continue
    }
    variants.push(variant)
    const key = `${labels[kind]}: ${variant}`
    variantCounts.set(key, (variantCounts.get(key) ?? 0) + 1)
  }

  console.log(
    `[db:inspect-rmis] ${labels[kind].padEnd(14)}: всего ${entries.length}, ` +
      `совпало байт-в-байт ${exact.length}, ` +
      `известных вариантов РМИС ${variants.length}, расхождений ${mismatches}`
  )
}

if (variantCounts.size > 0) {
  console.log('[db:inspect-rmis] варианты РМИС (собираются без этих добавок):')
  for (const [key, count] of [...variantCounts].sort((a, b) => b[1] - a[1])) {
    console.log(`    x${count} — ${key}`)
  }
}

for (const { kind, entry } of mismatchExamples) {
  const at = firstDifference(entry.url, entry.built)
  console.log(
    `[db:inspect-rmis] расхождение (${labels[kind]}), строка ${entry.rowId}, ` +
      `id ${entry.patientId}, с ${at}-го символа:`
  )
  console.log(`      в базе: ${entry.url.slice(Math.max(0, at - 20), at + 60)}`)
  console.log(`      код   : ${entry.built.slice(Math.max(0, at - 20), at + 60)}`)
}

// «Прочие» — не ошибка: это ссылки форм, которых в трёх кнопках нет (переход на
// редактирование услуги и подобное) и мусорные значения. Показываем формы целиком.
const otherShapes = new Map()
for (const entry of others) {
  const shape = entry.url
    .replace(/(value|label)=\d+/g, (match, name) => `${name}=ID`)
    .replace(/\/(patient|service)\/\d+\//g, (match, name) => `/${name}/ID/`)
  const bucket = otherShapes.get(shape) ?? { count: 0, reasons: new Set(), rows: [] }
  bucket.count += 1
  bucket.reasons.add(entry.reason)
  if (bucket.rows.length < 2) bucket.rows.push(entry.rowId)
  otherShapes.set(shape, bucket)
}

console.log(
  `[db:inspect-rmis] прочие        : ${others.length} ` +
    `(форм ${otherShapes.size}, без распознанного id ${withoutId})`
)
for (const [shape, bucket] of [...otherShapes].sort((a, b) => b[1].count - a[1].count)) {
  console.log(`    x${bucket.count} ${[...bucket.reasons].join(', ')}: ${shape.slice(0, 140)}`)
}

console.log(`[db:inspect-rmis] итог  : расхождений ${mismatches} из ${rows.length}`)

if (mismatches > 0) {
  fail(
    'собранные ссылки не совпали с базой — константы в src/shared/rmis-links.json ' +
      'и сборка в src/shared/rmis.ts разошлись с данными'
  )
}

console.log('[db:inspect-rmis] ok')
