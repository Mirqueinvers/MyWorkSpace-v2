import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'

const SRC = process.argv[2]
const DST = process.argv[3]
const TABLE = 'xray_patients'

function fingerprint(db, table) {
  const cols = db.prepare(`PRAGMA table_info("${table}")`).all().map((c) => c.name)
  const rows = db
    .prepare(`SELECT ${cols.map((c) => `"${c}"`).join(', ')} FROM "${table}" ORDER BY id`)
    .all()
  const hash = createHash('sha256')
  for (const row of rows) {
    hash.update(JSON.stringify(cols.map((c) => (row[c] ?? null))) + '\n')
  }
  return { count: rows.length, digest: hash.digest('hex'), cols }
}

const src = new DatabaseSync(SRC, { readOnly: true })
const dst = new DatabaseSync(DST, { readOnly: true })

const a = fingerprint(src, TABLE)
const b = fingerprint(dst, TABLE)

console.log(`src: ${a.count} rows sha256=${a.digest}`)
console.log(`dst: ${b.count} rows sha256=${b.digest}`)
console.log(`identical content : ${a.digest === b.digest ? 'YES' : 'NO'}`)
console.log(`same column order : ${a.cols.join(',') === b.cols.join(',') ? 'YES' : 'NO'}`)

console.log(`\nsrc max(id) : ${src.prepare(`SELECT MAX(id) m FROM "${TABLE}"`).get().m}`)
console.log(`dst max(id) : ${dst.prepare(`SELECT MAX(id) m FROM "${TABLE}"`).get().m}`)

const seq = dst
  .prepare(`SELECT name, seq FROM sqlite_sequence WHERE name = ?`)
  .get(TABLE)
console.log(`dst sqlite_sequence: ${seq ? `seq=${seq.seq}` : 'MISSING'}`)

console.log('\n=== target tables ===')
for (const t of dst.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`).all()) {
  const c = dst.prepare(`SELECT COUNT(*) c FROM "${t.name}"`).get().c
  console.log(`${t.name.padEnd(20)} rows=${c}`)
}

console.log('\nintegrity_check : ' + dst.prepare('PRAGMA integrity_check').get().integrity_check)
console.log('foreign_key_chk : ' + (dst.prepare('PRAGMA foreign_key_check').all().length === 0 ? 'ok' : 'VIOLATIONS'))

src.close()
dst.close()
