import { DatabaseSync } from 'node:sqlite'

const db = new DatabaseSync(process.argv[2], { readOnly: true })

console.log('=== Кузнецов Дмитрий * ===')
const rows = db
  .prepare(
    `SELECT id, last_name, first_name, patronymic, birth_date, address
     FROM xray_patients
     WHERE last_name = 'Кузнецов' AND first_name = 'Дмитрий'
     ORDER BY birth_date`
  )
  .all()
for (const r of rows) {
  console.log(`${r.id}  ${r.last_name} ${r.first_name} ${r.patronymic}  ${r.birth_date}`)
}
console.log(`всего: ${rows.length}`)

console.log('\n=== кто родился 12.10.1990 ===')
const sameDate = db
  .prepare(`SELECT id, last_name, first_name, patronymic FROM xray_patients WHERE birth_date = '12101990'`)
  .all()
for (const r of sameDate) {
  console.log(`${r.id}  ${r.last_name} ${r.first_name} ${r.patronymic}`)
}
console.log(`всего: ${sameDate.length}`)

db.close()
