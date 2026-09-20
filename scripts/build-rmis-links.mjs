#!/usr/bin/env node
/**
 * Достаёт из базы приложения адрес РМИС и «слепок» состояния списка услуг, из
 * которых собираются ссылки на карту пациента (src/shared/rmis.ts), и кладёт их
 * в src/shared/rmis-links.json.
 *
 * Приложение хранит по пациенту только числовой id РМИС, а сами ссылки строит код,
 * поэтому адрес и слепок состояния — это константы, а не данные пациента. Ссылки
 * собирались вручную в браузере, поэтому единственный способ узнать, что именно в
 * них было, — разобрать значения rmis_url, оставшиеся от v1.
 *
 *   npm run db:rmis-links                      база приложения (userData)
 *   npm run db:rmis-links -- "<путь к базе>"   конкретный файл
 *
 * Скрипт открывает базу только на чтение и падает, если ссылки формата «Услуга»
 * расходятся по состоянию списка услуг: тогда шаблон не один и константу выбрать
 * автоматически нельзя.
 *
 * Нужен Node.js 22.13+ — используется встроенный модуль node:sqlite.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PROJECT_ROOT, defaultAppDatabasePath } from './lib/app-paths.mjs'
import { readBackUrl } from './lib/rmis-url.mjs'

/** Куда пишем константы: файл читают и main, и renderer (через src/shared/rmis.ts). */
const OUTPUT_FILE = join(PROJECT_ROOT, 'src', 'shared', 'rmis-links.json')

/** Путь карточки услуги в реестре: по нему узнаём состояние списка услуг. */
const SERVICE_NEW_PATH = '/cases/service/new'

/** Путь создания услуги внутри карты пациента: отсюда берём hash панели. */
const PATIENT_SERVICE_PATH = /\/cases\/patient\/\d+\/service\/new$/

function fail(message) {
  console.error(`\n[db:rmis-links] ${message}\n`)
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

/** Считает, сколько раз встретилось каждое значение (для проверки единственности). */
function countBy(values) {
  const counts = new Map()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return counts
}

/** Печатает варианты с числом повторов — чтобы было видно, что именно расходится. */
function describeVariants(counts) {
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([value, count]) => `  x${count} (${value.length} симв.): ${value.slice(0, 80)}…`)
    .join('\n')
}

/** Разбор адреса: origin + путь без завершающих слэшей. */
function splitUrl(url) {
  const match = /^(https?:\/\/[^/]+)(\/[^?#]*)?/.exec(url)
  if (!match) return null
  return { origin: match[1], path: (match[2] ?? '').replace(/\/+$/, '') || '/' }
}

const db = new DatabaseSync(databasePath, { readOnly: true })

let urls
try {
  urls = db
    .prepare('SELECT rmis_url AS u FROM xray_patients WHERE rmis_url IS NOT NULL')
    .all()
    .map((row) => (row.u ?? '').trim())
    .filter((url) => url.length > 0)
} catch (error) {
  fail(`не удалось прочитать xray_patients: ${error.message}`)
} finally {
  db.close()
}

console.log(`[db:rmis-links] база     : ${databasePath}`)
console.log(`[db:rmis-links] ссылок   : ${urls.length}`)

if (urls.length === 0) {
  fail('в базе нет заполненных ссылок РМИС — константы не из чего собрать')
}

const origins = countBy(
  urls
    .map((url) => splitUrl(url)?.origin)
    .filter((origin) => origin !== undefined && origin !== null)
)
const [baseUrl, baseUrlCount] = [...origins].sort((a, b) => b[1] - a[1])[0] ?? []
if (!baseUrl) fail('не удалось определить адрес РМИС: ни одна ссылка не похожа на http(s)')
if (origins.size > 1) {
  console.log(`[db:rmis-links] внимание : в базе ${origins.size} адресов РМИС:`)
  console.log(describeVariants(origins))
}
console.log(`[db:rmis-links] адрес    : ${baseUrl} (у ${baseUrlCount} ссылок)`)

// Состояние списка услуг берём из ссылок «создать услугу» вне карты пациента:
// у них в backUrl лежит слепок фильтров и колонок таблицы.
const serviceStates = urls
  .filter((url) => splitUrl(url)?.path === SERVICE_NEW_PATH)
  .map(readBackUrl)
  .filter((back) => back !== null)

if (serviceStates.length === 0) {
  fail(`в базе нет ссылок вида ${SERVICE_NEW_PATH}?backUrl=… — слепок состояния неизвестен`)
}

const stateCounts = countBy(serviceStates)
if (stateCounts.size > 1) {
  fail(
    `ссылок с разным состоянием списка услуг: ${stateCounts.size} — шаблон не один:\n` +
      describeVariants(stateCounts)
  )
}

const servicesBack = [...stateCounts.keys()][0]
const separator = servicesBack.indexOf('#')
if (separator <= 0) {
  fail(`в backUrl нет hash с состоянием: ${servicesBack.slice(0, 80)}…`)
}

const servicesPath = servicesBack.slice(0, separator)
const servicesState = servicesBack.slice(separator + 1)
console.log(
  `[db:rmis-links] слепок   : ${servicesPath}#… (${servicesState.length} симв., x${serviceStates.length})`
)

// Hash панели «Услуги»: он же стоит в адресе ссылки и внутри её backUrl.
const panelHashes = urls
  .filter((url) => PATIENT_SERVICE_PATH.test(splitUrl(url)?.path ?? ''))
  .map((url) => {
    const hashAt = url.indexOf('#')
    const hash = hashAt >= 0 ? url.slice(hashAt + 1) : ''
    const inner = readBackUrl(url) ?? ''
    const innerAt = inner.indexOf('#')
    const innerHash = innerAt >= 0 ? inner.slice(innerAt + 1) : ''
    return hash.length > 0 && hash === innerHash ? hash : null
  })
  .filter((hash) => hash !== null)

let servicesPanelHash = null
if (panelHashes.length > 0) {
  const hashCounts = countBy(panelHashes)
  if (hashCounts.size > 1) {
    fail(`hash панели в ссылках «услуга из карты» расходится:\n${describeVariants(hashCounts)}`)
  }
  servicesPanelHash = [...hashCounts.keys()][0]
  console.log(`[db:rmis-links] hash     : ${servicesPanelHash} (x${panelHashes.length})`)
} else if (existsSync(OUTPUT_FILE)) {
  // Ссылок третьего формата в базе может не быть — тогда оставляем прежнее значение,
  // чтобы не затирать константу пустым результатом.
  servicesPanelHash = JSON.parse(readFileSync(OUTPUT_FILE, 'utf8')).servicesPanelHash ?? null
  console.log('[db:rmis-links] hash     : в базе нет ссылок «услуга из карты», оставлен прежний')
}

if (!servicesPanelHash) {
  fail('hash панели не найден ни в базе, ни в текущем src/shared/rmis-links.json')
}

const payload = {
  $comment:
    'Сгенерировано scripts/build-rmis-links.mjs из значений rmis_url базы v1: править скриптом, не руками.',
  baseUrl,
  servicesPath,
  servicesState,
  servicesPanelHash
}

writeFileSync(OUTPUT_FILE, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
console.log(`[db:rmis-links] записано : ${OUTPUT_FILE}`)
console.log('[db:rmis-links] ok')
