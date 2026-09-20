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

/**
 * Строка таблицы xray_patients (модель XrayPatient в prisma/schema.prisma).
 * В v1 все колонки объявлены как NOT NULL, но исторические данные могут содержать
 * пустые значения — нормализуем их на всякий случай.
 */
interface XrayPatientRow {
  id: number
  lastName: string | null
  firstName: string | null
  patronymic: string | null
  birthDate: string | null
  address: string | null
}

interface IndexedPatient {
  dto: PatientDto
  /** Нормализованные части ФИО по порядку: фамилия, имя, отчество. Пустые отброшены. */
  parts: string[]
  /** ФИО для сортировки выдачи. */
  sortKey: string
  /** Дата рождения одними цифрами: «12101990». */
  dateDigits: string
}

/** Слово запроса, разобранное на буквенный «ключ» ФИО и цифры даты. */
interface QuerySegment {
  /** Буквы слова без цифр и разделителей: «кдю», «кузнецов». */
  nameKey: string
  /** Все цифры слова: «12101990». */
  dateDigits: string
}

const YO = /ё/g
const NON_NAME_CHAR = /[^\p{L}-]/gu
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

/** «09111983» → «09.11.1983». Незнакомый формат оставляем как есть. */
function formatBirthDate(raw: string): string {
  const match = BIRTH_DATE.exec(raw)
  return match ? `${match[1]}.${match[2]}.${match[3]}` : raw
}

function toIndexedPatient(row: XrayPatientRow): IndexedPatient {
  const lastName = row.lastName ?? ''
  const firstName = row.firstName ?? ''
  const patronymic = row.patronymic ?? ''
  const birthDate = row.birthDate ?? ''

  const parts = [lastName, firstName, patronymic]
    .map((part) => normalize(part))
    .filter((part) => part.length > 0)

  return {
    dto: {
      id: row.id,
      lastName,
      firstName,
      patronymic,
      birthDate: formatBirthDate(birthDate),
      address: row.address ?? ''
    },
    parts,
    sortKey: parts.join(' '),
    dateDigits: birthDate.replace(/\D/g, '')
  }
}

/**
 * Разбирает слово запроса на буквенный ключ и цифры даты.
 * Разделители (точки, запятые) отбрасываются, поэтому «12.10.1990» — это
 * целиком дата, а «кузнецов12.10.1990» — фамилия плюс та же дата.
 */
function parseSegment(raw: string): QuerySegment {
  return {
    nameKey: normalize(raw.replace(NON_NAME_CHAR, '')),
    dateDigits: raw.replace(/\D/g, '')
  }
}

function prepareSegments(query: string): QuerySegment[] {
  return query
    .trim()
    .split(/\s+/)
    .map(parseSegment)
    .filter((segment) => segment.nameKey.length > 0 || segment.dateDigits.length > 0)
}

/**
 * Сопоставляет буквенный ключ с частями ФИО, начиная с части `from`.
 *
 * Ключ — это последовательность приставок частей ФИО в порядке фамилия → имя →
 * отчество, где часть можно пропустить: «кдю» — приставки фамилии, имени и
 * отчества, «кузнецов12101990» — только фамилия (имя и отчество пропущены).
 *
 * Возвращает индекс следующей несопоставленной части или -1, если ключ не подошёл.
 * Перебираем приставки от длинной к короткой с возвратом — частей всего три,
 * поэтому полный перебор дешевле любых эвристик.
 */
function matchNameKey(parts: string[], rest: string, offset: number, index: number): number {
  if (offset >= rest.length) return index
  if (index >= parts.length) return -1

  const part = parts[index]
  const limit = Math.min(part.length, rest.length - offset)

  for (let length = limit; length >= 1; length -= 1) {
    if (rest.startsWith(part.slice(0, length), offset)) {
      const next = matchNameKey(parts, rest, offset + length, index + 1)
      if (next !== -1) return next
    }
  }

  // Ни одной приставки этой части не подошло — пропускаем часть целиком.
  return matchNameKey(parts, rest, offset, index + 1)
}

/** Все слова запроса должны совпасть, а части ФИО — идти по порядку. */
function matchesSegments(patient: IndexedPatient, segments: QuerySegment[]): boolean {
  let index = 0

  for (const segment of segments) {
    // Дату ищем по цифрам в любом месте: «1983», «12.10», «12101990».
    if (segment.dateDigits.length > 0 && !patient.dateDigits.includes(segment.dateDigits)) {
      return false
    }
    if (segment.nameKey.length > 0) {
      index = matchNameKey(patient.parts, segment.nameKey, 0, index)
      if (index === -1) return false
    }
  }

  return true
}

async function loadPatients(): Promise<IndexedPatient[]> {
  // Таблица перенесена из v1 и приложением не изменяется, а поиск идёт по ФИО и
  // дате рождения, которые SQLite всё равно сравнивает без учёта регистра
  // кириллицы — поэтому читаем все строки и фильтруем их в памяти.
  const rows = await getPrisma().xrayPatient.findMany({
    select: {
      id: true,
      lastName: true,
      firstName: true,
      patronymic: true,
      birthDate: true,
      address: true
    }
  })
  return rows.map(toIndexedPatient)
}

/** Сколько пациентов в базе (0 — данные из v1 ещё не перенесены). */
export async function countPatients(): Promise<number> {
  return getPrisma().xrayPatient.count()
}

export async function searchPatients(query: string): Promise<PatientSearchResult> {
  const segments = prepareSegments(typeof query === 'string' ? query : '')
  if (segments.length === 0) return { total: 0, items: [] }

  const patients = await loadPatients()
  const matched = patients
    .filter((patient) => matchesSegments(patient, segments))
    .sort(
      (a, b) => a.sortKey.localeCompare(b.sortKey, 'ru') || a.dateDigits.localeCompare(b.dateDigits)
    )

  return {
    total: matched.length,
    items: matched.slice(0, PATIENT_SEARCH_LIMIT).map((patient) => patient.dto)
  }
}
