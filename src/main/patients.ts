import type { PatientDto, PatientInput, PatientSearchResult } from '../shared/ipc'
import { parseRmisPatientId } from '../shared/rmis'
import { getPrisma } from './db'

/** Сколько совпадений отдаём в renderer (полное число — в total). */
export const PATIENT_SEARCH_LIMIT = 200

/**
 * Строка таблицы patients (модель Patient в prisma/schema.prisma) — собственная
 * таблица пациентов v2: данные приносит разовый перенос из v1, а дальше строки
 * ищет, правит и создаёт само приложение.
 *
 * Все колонки объявлены как NOT NULL, но исторические данные из v1 могут содержать
 * пустые значения — нормализуем их на всякий случай.
 */
interface PatientRow {
  id: number
  lastName: string | null
  firstName: string | null
  patronymic: string | null
  birthDate: string | null
  address: string | null
  rmisPatientId: number | null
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

/** Дата рождения в том виде, в котором её вводит и показывает карточка: ДД.ММ.ГГГГ. */
const DISPLAY_BIRTH_DATE = /^(\d{2})\.(\d{2})\.(\d{4})$/

/** «09111983» → «09.11.1983». Незнакомый формат оставляем как есть. */
function formatBirthDate(raw: string): string {
  const match = BIRTH_DATE.exec(raw)
  return match ? `${match[1]}.${match[2]}.${match[3]}` : raw
}

/**
 * «09.11.1983» → «09111983» — обратное к formatBirthDate преобразование для записи.
 * В v1 дата рождения хранится восемью цифрами, и колонку не смешиваем форматами:
 * от них зависит и индекс idx_patients_birth_date, и сортировка строк.
 */
function toStorageBirthDate(raw: string): string {
  const match = DISPLAY_BIRTH_DATE.exec(raw)
  return match ? `${match[1]}${match[2]}${match[3]}` : raw
}

/**
 * Приводит ввод поля «id пациента в РМИС» к значению колонки: пустая строка — «не
 * заполнено», цифры или вставленная ссылка РМИС — разобранный id. Если id в строке
 * нет, это ошибка ввода: иначе поле молча потеряло бы значение, которое в v1 хранилось
 * ссылкой целиком.
 */
function toStorageRmisPatientId(raw: string): number | null {
  const value = raw.trim()
  if (value.length === 0) return null

  const patientId = parseRmisPatientId(value)
  if (patientId === null) {
    throw new Error(
      `некорректный id пациента в РМИС: «${value}», ожидались цифры или ссылка из РМИС`
    )
  }
  return patientId
}

function toIndexedPatient(row: PatientRow): IndexedPatient {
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
      address: row.address ?? '',
      rmisPatientId: row.rmisPatientId ?? null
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

/**
 * Кэш разобранных строк. Таблица меняется редко: разовым переносом из v1
 * (`npm run db:import`) и правками карточки пациента, поэтому 14 тыс. строк читаем
 * один раз, а свежесть кэша проверяем по числу строк и максимальному id — это
 * дешёвый запрос. Свои записи (addPatient/updatePatient/deletePatient) кэш сбрасывают
 * целиком: в нём лежат уже разобранные ФИО и даты, а total и maxId при изменении строки
 * не менялись бы.
 */
interface PatientCache {
  total: number
  maxId: number
  patients: IndexedPatient[]
}

let cache: PatientCache | null = null

/** Сколько пациентов в базе (0 — данные из v1 ещё не перенесены). */
export async function countPatients(): Promise<number> {
  const stats = await getPrisma().patient.aggregate({ _count: { _all: true } })
  return stats._count._all
}

/** Данные формы пациента, приведённые к значениям колонок таблицы. */
interface PatientRowData {
  lastName: string
  firstName: string
  patronymic: string
  birthDate: string
  address: string
  rmisPatientId: number | null
}

/**
 * Проверяет и приводит данные формы к значениям колонок: дата рождения уходит восемью
 * цифрами (пустая — «дата неизвестна»), id РМИС — из цифр или вставленной из браузера
 * ссылки. Проверки одинаковые для создания и правки, поэтому живут здесь.
 */
function preparePatientData(input: PatientInput): PatientRowData {
  const birthDate = toStorageBirthDate(input.birthDate.trim())
  // Пустая дата допустима (неизвестна), а всё остальное должно быть восемью цифрами:
  // иначе непонятно, как такую дату показывать и искать по ней.
  if (birthDate.length > 0 && !BIRTH_DATE.test(birthDate)) {
    throw new Error(`некорректная дата рождения: «${input.birthDate}», ожидался формат ДД.ММ.ГГГГ`)
  }

  return {
    lastName: input.lastName.trim(),
    firstName: input.firstName.trim(),
    patronymic: input.patronymic.trim(),
    birthDate,
    address: input.address.trim(),
    // Поле принимает и голый id, и ссылку, скопированную из РМИС: в v1 там была ссылка,
    // поэтому пользователь может вставить её как есть.
    rmisPatientId: toStorageRmisPatientId(input.rmisPatientId)
  }
}

/**
 * Создаёт пациента и возвращает строку в том же виде, что отдаёт поиск, — renderer
 * кладёт её в выдачу без повторного запроса. created_at объявлен NOT NULL без значения
 * по умолчанию, поэтому заполняем сами — ISO-строкой, как это делала v1.
 */
export async function addPatient(input: PatientInput): Promise<PatientDto> {
  const row = await getPrisma().patient.create({
    data: { ...preparePatientData(input), createdAt: new Date().toISOString() }
  })

  cache = null
  return toIndexedPatient(row).dto
}

/**
 * Сохраняет правки карточки пациента и возвращает строку в том же виде, что отдаёт
 * поиск, — renderer обновляет карточку и выдачу, не перезапрашивая данные.
 */
export async function updatePatient(id: number, input: PatientInput): Promise<PatientDto> {
  const row = await getPrisma().patient.update({
    where: { id },
    data: preparePatientData(input)
  })

  cache = null
  return toIndexedPatient(row).dto
}

/**
 * Удаляет пациента из таблицы v2 (кнопка «Удалить пациента» в правке карточки).
 *
 * Вместе с пациентом уходят его рентген-исследования: связь повторяет внешний ключ v1
 * (ON DELETE CASCADE), но полагаться на него одного нельзя — соединение SQLite открыто
 * без включённых внешних ключей, и строки исследований остались бы висеть без пациента.
 * Поэтому чистим их сами, в одной транзакции с удалением карточки.
 *
 * Кэш разобранных строк сбрасываем сразу, как и у других своих записей: в нём лежит
 * выдача поиска целиком, и держать в ней удалённую строку нечего.
 */
export async function deletePatient(id: number): Promise<void> {
  const prisma = getPrisma()
  await prisma.$transaction([
    prisma.xrayStudy.deleteMany({ where: { patientId: id } }),
    prisma.patient.delete({ where: { id } })
  ])
  cache = null
}

async function getPatients(): Promise<PatientCache> {
  const prisma = getPrisma()
  const stats = await prisma.patient.aggregate({
    _count: { _all: true },
    _max: { id: true }
  })
  const total = stats._count._all
  const maxId = stats._max.id ?? 0

  if (cache !== null && cache.total === total && cache.maxId === maxId) return cache

  // Поиск идёт по ФИО и дате рождения, а SQLite сравнивает кириллицу без учёта
  // регистра только после нашей нормализации — поэтому читаем строки целиком.
  const rows = await prisma.patient.findMany({
    select: {
      id: true,
      lastName: true,
      firstName: true,
      patronymic: true,
      birthDate: true,
      address: true,
      rmisPatientId: true
    }
  })
  cache = { total, maxId, patients: rows.map(toIndexedPatient) }
  return cache
}

export async function searchPatients(query: string): Promise<PatientSearchResult> {
  const segments = prepareSegments(typeof query === 'string' ? query : '')
  if (segments.length === 0) return { total: 0, items: [] }

  const { patients } = await getPatients()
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
