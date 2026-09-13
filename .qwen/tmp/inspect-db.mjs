import { DatabaseSync } from 'node:sqlite'

const dbPath = process.argv[2]
const db = new DatabaseSync(dbPath, { readOnly: true })

const tables = db
  .prepare(
    `SELECT name, type FROM sqlite_master
     WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%'
     ORDER BY name`
  )
  .all()

console.log(`DB: ${dbPath}`)
console.log(`user_version: ${db.prepare('PRAGMA user_version').get().user_version}`)
console.log(`journal_mode: ${db.prepare('PRAGMA journal_mode').get().journal_mode}`)
console.log(`page_count: ${db.prepare('PRAGMA page_count').get().page_count}`)
console.log(`page_size: ${db.prepare('PRAGMA page_size').get().page_size}`)
console.log(`\n=== objects (${tables.length}) ===`)

for (const t of tables) {
  let count = '?'
  try {
    count = db.prepare(`SELECT COUNT(*) AS c FROM "${t.name}"`).get().c
  } catch (e) {
    count = `err: ${e.message}`
  }
  console.log(`${t.type.padEnd(5)} ${t.name.padEnd(40)} rows=${count}`)
}

console.log('\n=== schema ===')
for (const row of db
  .prepare(`SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY name`)
  .all()) {
  console.log(row.sql)
  console.log('---')
}

db.close()
