import { DatabaseSync } from 'node:sqlite'

const db = new DatabaseSync(process.argv[2], { readOnly: true })

console.log('=== 5 sample rows ===')
for (const r of db.prepare('SELECT * FROM xray_patients ORDER BY id LIMIT 5').all()) {
  console.log(JSON.stringify(r, null, 2))
}

console.log('\n=== birth_date: length distribution ===')
for (const r of db
  .prepare('SELECT length(birth_date) AS len, COUNT(*) AS c FROM xray_patients GROUP BY len ORDER BY c DESC')
  .all()) {
  console.log(`len=${r.len}  count=${r.c}`)
}

console.log('\n=== birth_date: sample distinct values ===')
for (const r of db
  .prepare('SELECT birth_date, COUNT(*) AS c FROM xray_patients GROUP BY birth_date ORDER BY c DESC LIMIT 8')
  .all()) {
  console.log(`${JSON.stringify(r.birth_date)}  count=${r.c}`)
}

console.log('\n=== empty-string / NULL checks ===')
for (const col of ['last_name', 'first_name', 'patronymic', 'birth_date', 'address', 'rmis_url']) {
  const empties = db.prepare(`SELECT COUNT(*) c FROM xray_patients WHERE "${col}" = ''`).get().c
  const nulls = db.prepare(`SELECT COUNT(*) c FROM xray_patients WHERE "${col}" IS NULL`).get().c
  console.log(`${col.padEnd(12)} empty=${empties}  null=${nulls}`)
}

console.log('\n=== rmis_url sample ===')
for (const r of db.prepare(`SELECT rmis_url FROM xray_patients WHERE rmis_url IS NOT NULL LIMIT 3`).all()) {
  console.log(JSON.stringify(r.rmis_url))
}

console.log('\n=== ascii-case folding check: Cyrillic LIKE ===')
const total = db.prepare(`SELECT COUNT(*) c FROM xray_patients WHERE last_name LIKE '%ов%'`).get().c
const upper = db.prepare(`SELECT COUNT(*) c FROM xray_patients WHERE last_name LIKE '%ОВ%'`).get().c
console.log(`LIKE '%ов%'  -> ${total}`)
console.log(`LIKE '%ОВ%'  -> ${upper}   (если не равно — LIKE не сворачивает регистр кириллицы)`)

db.close()
