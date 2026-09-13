import { DatabaseSync } from 'node:sqlite'

const SRC = process.argv[2]
const DST = process.argv[3]
const TABLE = 'xray_patients'

const dst = new DatabaseSync(DST)
const src = new DatabaseSync(SRC, { readOnly: true })

const quote = (s) => `"${s.replace(/"/g, '""')}"`

// DDL берём прямо из источника, чтобы структура была идентичной.
const tableDdl = src
  .prepare(`SELECT sql FROM sqlite_master WHERE type='table' AND name = ?`)
  .get(TABLE)?.sql
if (!tableDdl) throw new Error(`table ${TABLE} not found in source`)

const indexDdls = src
  .prepare(`SELECT name, sql FROM sqlite_master WHERE type='index' AND tbl_name = ? AND sql IS NOT NULL`)
  .all(TABLE)

const columns = src.prepare(`PRAGMA table_info(${quote(TABLE)})`).all().map((c) => c.name)
const srcCount = src.prepare(`SELECT COUNT(*) AS c FROM ${quote(TABLE)}`).get().c

dst.exec('PRAGMA foreign_keys = OFF')
// ATTACH/DETACH нельзя выполнять внутри транзакции, поэтому до BEGIN.
dst.exec(`ATTACH DATABASE '${SRC.replace(/\\/g, '/')}' AS src`)

dst.exec('BEGIN')
try {
  dst.exec(tableDdl)
  for (const idx of indexDdls) dst.exec(idx.sql)

  const colList = columns.map(quote).join(', ')
  const insert = dst.prepare(
    `INSERT INTO ${quote(TABLE)} (${colList}) SELECT ${colList} FROM src.${quote(TABLE)}`
  )
  const result = insert.run()

  dst.exec('COMMIT')
  dst.exec('DETACH DATABASE src')

  const dstCount = dst.prepare(`SELECT COUNT(*) AS c FROM ${quote(TABLE)}`).get().c
  const maxId = dst.prepare(`SELECT MAX(id) AS m FROM ${quote(TABLE)}`).get().m
  console.log(`columns        : ${columns.join(', ')}`)
  console.log(`indexes copied : ${indexDdls.map((i) => i.name).join(', ') || '(none)'}`)
  console.log(`inserted       : ${result.changes}`)
  console.log(`src rows       : ${srcCount}`)
  console.log(`dst rows       : ${dstCount}`)
  console.log(`dst max(id)    : ${maxId}`)
  console.log(`counts match   : ${srcCount === dstCount ? 'YES' : 'NO'}`)
} catch (error) {
  try {
    dst.exec('ROLLBACK')
  } catch {
    // транзакция уже откачена
  }
  throw error
} finally {
  src.close()
  dst.close()
}
