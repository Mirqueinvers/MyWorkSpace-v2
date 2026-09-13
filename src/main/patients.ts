import { getPrisma } from './db'

/** Сколько совпадений отдаём в renderer (полное число — в total). */
export const PATIENT_SEARCH_LIMIT = 200

/** Пациент в том виде, в котором его получает renderer. */
export interface PatientDto {
  id: number
  lastName: string
  firstName: string
  patronymic: string
  /** Дата рождения в формате ДД.ММ.ГГГГ (в БД хранится как ДДММГГГГ). */
  birthDate: string
  address: string
}

export interface PatientSearchResult {
  /** Всего совпадений, может быть больше, чем в items. */
  total: number
  items: PatientDto[]
}

/** Строка таблицы xray_patients (схема перенесена из v1 «как есть»). */
interface XrayPatientRow {
  id: unknown
  last_name: string | null
  first_name: string | null
  patronymic: string | null
  birth_date: string | null
  address: string | null
}

interface IndexedPatient {
  dto: PatientDto
  /** Нормализованное ФИО — по нему идёт поиск по тексту. */
  name: string
  /** Дата рождения одними цифрами: «09111983». */
  dateDigits: string
}

const YO = /ё/g
const HAS_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u
const BIRTH_DATE = /^(\d{2})(\d{2})(\d{4})$/

/**
 * SQLite без ICU сворачивает регистр только у латиницы: `'Иванов' LIKE '%иванов%'`
 * не совпадает, а `lower()` кириллицу не трогает. Поэтому нормализуем строки сами —
 * и то же самое делаем с поисковым запросом. Заодно приравниваем «ё» к «е»,
 * чтобы «Королев» находил «Королёв».
 */
function normalize(value: string): string {
  return value.toLocaleLowerCase('ru').replace(YO, 'е')
}

/** Разбивает запрос на значимые слова. Пустые и чисто пунктуационные отбрасываем. */
function tokenize(query: string): string[] {
  return query
    .trim()
    .split(/\s+/)
    .filter((token) => HAS_LETTER_OR_DIGIT.test(token))
}

/** «09111983» → «09.11.1983». Незнакомый формат оставляем как есть. */
function formatBirthDate(raw: string): string {
  const match = BIRTH_DATE.exec(raw)
  return match ? `${match[1]}.${match[2]}.${match[3]}` : raw
}

function toIndexedPatient(row: XrayPatientRow): IndexedPatient {
  const lastName = row.last_name ?? ''
  const firstName = row.first_name ?? ''
  const patronymic = row.patronymic ?? ''
  const birthDate = row.birth_date ?? ''

  return {
    dto: {
      // Prisma может отдать SQLite INTEGER как bigint — приводим к number.
      id: Number(row.id),
      lastName,
      firstName,
      patronymic,
      birthDate: formatBirthDate(birthDate),
      address: row.address ?? ''
    },
    name: normalize(`${lastName} ${firstName} ${patronymic}`),
    dateDigits: birthDate.replace(/\D/g, '')
  }
}

/**
 * Слово запроса совпадает, если встречается в ФИО или в дате рождения.
 * Дату ищем по цифрам, поэтому «09.11.1983», «09111983», «09.11» и «1983»
 * находят одну и ту же запись.
 */
function matchesToken(patient: IndexedPatient, token: string): boolean {
  const text = normalize(token)
  if (text && patient.name.includes(text)) return true

  const digits = token.replace(/\D/g, '')
  return digits.length > 0 && patient.dateDigits.includes(digits)
}

/** Все слова запроса должны совпасть (как в поиске Google). */
function matches(patient: IndexedPatient, tokens: string[]): boolean {
  return tokens.every((token) => matchesToken(patient, token))
}

async function loadPatients(): Promise<IndexedPatient[]> {
  const prisma = getPrisma()
  const rows = await prisma.$queryRaw<XrayPatientRow[]>`
    SELECT id, last_name, first_name, patronymic, birth_date, address
    FROM xray_patients
  `
  return rows.map(toIndexedPatient)
}

export async function searchPatients(query: string): Promise<PatientSearchResult> {
  const tokens = tokenize(typeof query === 'string' ? query : '')
  if (tokens.length === 0) return { total: 0, items: [] }

  const patients = await loadPatients()
  const matched = patients
    .filter((patient) => matches(patient, tokens))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru') || a.dateDigits.localeCompare(b.dateDigits))

  return {
    total: matched.length,
    items: matched.slice(0, PATIENT_SEARCH_LIMIT).map((patient) => patient.dto)
  }
}
