import {
  XRAY_CASSETTES,
  XRAY_STUDY_AREAS,
  XRAY_STUDY_COUNTS,
  XRAY_STUDY_TYPES,
  type XrayStudyDto,
  type XrayStudyInput,
  type XrayStudyUpdateInput
} from '../shared/ipc'
import { getPrisma } from './db'

/** Поля исследования, которые уходят в renderer (состав описан в XrayStudyDto). */
const STUDY_FIELDS = {
  id: true,
  patientId: true,
  referralDiagnosis: true,
  studyArea: true,
  studyType: true,
  cassette: true,
  studyCount: true,
  radiationDose: true,
  referredBy: true,
  studyDate: true,
  description: true
} as const

/**
 * Рентгенологические исследования пациента для вкладки «Рентген» в карте — свежие сверху.
 *
 * Строки приходят двумя путями: разовым переносом из v1 (`npm run db:import`) и из формы
 * «Новое исследование» (addXrayStudy ниже). Сортировка по study_date и id, а не по
 * created_at: дата исследования вводится вручную и может отличаться от момента заведения
 * строки (в источнике такие расхождения есть).
 *
 * Пустой ответ означает одно из двух — у пациента нет исследований или переноса ещё не
 * было; различить помогает countXrayStudies.
 */
export async function listXrayStudies(patientId: number): Promise<XrayStudyDto[]> {
  // id приходит из renderer: некорректный просто не имеет строк, а не роняет запрос.
  if (!Number.isInteger(patientId) || patientId <= 0) return []

  return getPrisma().xrayStudy.findMany({
    where: { patientId },
    select: STUDY_FIELDS,
    orderBy: [{ studyDate: 'desc' }, { id: 'desc' }]
  })
}

/** Сколько исследований в базе: 0 — данные из v1 ещё не перенесены. */
export async function countXrayStudies(): Promise<number> {
  return getPrisma().xrayStudy.count()
}

/** Дата исследования: 'YYYY-MM-DD' — ровно так её держит колонка study_date. */
const STUDY_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Дата разобрана и существует: одной маски мало — 2030-02-31 подходит под формат, но такого
 * дня нет (та же проверка, что у даты рождения в форме пациента). Считаем через UTC, а не
 * через локальные компоненты Date: иначе результат зависел бы от часового пояса машины.
 */
function isRealStudyDate(value: string): boolean {
  const match = STUDY_DATE.exec(value)
  if (match === null) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

/** Значение есть среди вариантов контракта: у SQLite нет enum, список проверяем сами. */
function isListedValue(values: readonly string[], value: string): boolean {
  return values.includes(value)
}

/** Что готовит prepareStudyData: колонки строки без служебных (пациент, время, описание). */
interface PreparedStudy {
  studyDate: string
  referralDiagnosis: string
  studyArea: string
  studyType: string
  cassette: string
  studyCount: number
  radiationDose: string
  referredBy: string
}

/**
 * Данные формы → колонки строки. Значения сверяются со списками контракта (src/shared/ipc.ts):
 * из них же нарисованы селекты формы, поэтому «своё» значение здесь означает не расхождение
 * с формой, а испорченный запрос — такую строку в базу не пишем. Правило одно для заведения
 * и правки: в v1 встречаются значения вне списков (латинская «x» в кассете, 12 и 21 снимок),
 * и строка с ними правится только после того, как поле выбрано из списка заново.
 *
 * Строки обрезаются по краям: в поле их легко набрать с пробелом, а в списке и в отчётах
 * (именно так эти значения и читаются) хвостовой пробел уже мешает. Диагноз, доза и
 * «Направил» могут быть пустыми — так их держит и v1.
 */
function prepareStudyData(input: XrayStudyUpdateInput): PreparedStudy {
  const studyDate = input.studyDate.trim()
  if (!isRealStudyDate(studyDate)) {
    throw new Error(`некорректная дата исследования: «${studyDate}», ожидался формат ГГГГ-ММ-ДД`)
  }

  const studyArea = input.studyArea.trim()
  if (!isListedValue(XRAY_STUDY_AREAS, studyArea)) {
    throw new Error(`неизвестная область исследования: «${studyArea}»`)
  }

  const studyType = input.studyType.trim()
  if (!isListedValue(XRAY_STUDY_TYPES, studyType)) {
    throw new Error(`неизвестный вид исследования: «${studyType}»`)
  }

  const cassette = input.cassette.trim()
  if (!isListedValue(XRAY_CASSETTES, cassette)) {
    throw new Error(`неизвестный размер кассеты: «${cassette}»`)
  }

  if (!(XRAY_STUDY_COUNTS as readonly number[]).includes(input.studyCount)) {
    throw new Error(`недопустимое число снимков: ${input.studyCount}`)
  }

  return {
    studyDate,
    referralDiagnosis: input.referralDiagnosis.trim(),
    studyArea,
    studyType,
    cassette,
    studyCount: input.studyCount,
    radiationDose: input.radiationDose.trim(),
    referredBy: input.referredBy.trim()
  }
}

/**
 * Заводит рентген-исследование пациенту — форма «Новое исследование» в навигаторе разделов
 * карты. Возвращает строку в том же виде, что отдаёт список: renderer может показать её
 * сразу, не перезапрашивая таблицу.
 *
 * Пациента проверяем сами: соединение SQLite открыто без включённых внешних ключей, и без
 * этой проверки исследование осталось бы без пациента — так же и deletePatient
 * (src/main/patients.ts) чистит строки вручную, не полагаясь на ON DELETE CASCADE.
 *
 * created_at заполняем ISO-строкой: колонка объявлена NOT NULL без значения по умолчанию
 * (в v1 её писал журнал рентгена).
 */
export async function addXrayStudy(input: XrayStudyInput): Promise<XrayStudyDto> {
  const patientId = input.patientId
  if (!Number.isInteger(patientId) || patientId <= 0) {
    throw new Error(`некорректный пациент исследования: ${patientId}`)
  }

  const prisma = getPrisma()
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: { id: true }
  })
  if (patient === null) throw new Error(`пациент ${patientId} не найден в базе`)

  return prisma.xrayStudy.create({
    data: {
      ...prepareStudyData(input),
      // Описания в форме нет: его пишут по ходу снимка. Пустая строка — то же, что у части
      // строк v1; ни список, ни окно области исследования описания не показывают.
      description: '',
      patientId,
      createdAt: new Date().toISOString()
    },
    select: STUDY_FIELDS
  })
}

/**
 * Сохраняет поля исследования из формы «Редактирование исследования» — та же форма, что
 * заводит строку, только открытая по карандашу в строке списка. Описание не трогаем: оно
 * живёт своей кнопкой (updateXrayStudyDescription ниже) и в форме его нет, а правка кассеты
 * или дозы не должна затирать текст, набранный в окне исследования.
 *
 * Существование строки проверяем сами — как и в updateXrayStudyDescription: окно ждёт
 * обычного отказа с понятным текстом, а не ошибку Prisma.
 */
export async function updateXrayStudy(
  id: number,
  input: XrayStudyUpdateInput
): Promise<XrayStudyDto> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(`некорректный id исследования: ${id}`)
  }

  const prisma = getPrisma()
  const study = await prisma.xrayStudy.findUnique({ where: { id }, select: { id: true } })
  if (study === null) throw new Error(`исследование ${id} не найдено в базе`)

  return prisma.xrayStudy.update({
    where: { id },
    data: prepareStudyData(input),
    select: STUDY_FIELDS
  })
}

/**
 * Удаляет исследование — кнопка «Удалить исследование» в правке той же формы. Описание уходит
 * вместе со строкой: оно её колонка.
 *
 * Существование строки проверяем сами, как и в updateXrayStudy: окно ждёт обычного отказа
 * с понятным текстом, а не ошибку Prisma.
 */
export async function deleteXrayStudy(id: number): Promise<void> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(`некорректный id исследования: ${id}`)
  }

  const prisma = getPrisma()
  const study = await prisma.xrayStudy.findUnique({ where: { id }, select: { id: true } })
  if (study === null) throw new Error(`исследование ${id} не найдено в базе`)

  await prisma.xrayStudy.delete({ where: { id } })
}

/**
 * Сохраняет описание исследования — колонку description целиком, вместе с заключением:
 * renderer собирает её в том же виде, в каком её писал v1 («описание\n\nЗаключение: вывод»),
 * и разбирает обратно при открытии окна исследования.
 *
 * Существование строки проверяем сами: иначе Prisma бросила бы свою ошибку, а окно ждёт
 * обычного отказа с понятным текстом (как и с некорректным id).
 */
export async function updateXrayStudyDescription(
  id: number,
  description: string
): Promise<XrayStudyDto> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(`некорректный id исследования: ${id}`)
  }

  const prisma = getPrisma()
  const study = await prisma.xrayStudy.findUnique({ where: { id }, select: { id: true } })
  if (study === null) throw new Error(`исследование ${id} не найдено в базе`)

  return prisma.xrayStudy.update({
    where: { id },
    data: { description: description.trim() },
    select: STUDY_FIELDS
  })
}

/**
 * Кто направлял исследования раньше — уникальные непустые значения колонки referred_by по
 * всей таблице: направивший врач общий для пациентов, а не список на каждого. Это подсказки
 * поля «Направил» в форме нового исследования, поэтому список растёт сам собой — каждое
 * заведённое исследование приносит в него своё значение (вместе с врачами из v1).
 *
 * Сортировку делает JS: SQLite сравнивает кириллицу по байтам, и «Фл дообследование» встало
 * бы после «Хирурга» (о том же говорит normalize в src/main/patients.ts). Уникальность
 * добираем вручную: distinct в базе не знает про обрезку пробелов.
 */
export async function listReferredBy(): Promise<string[]> {
  const rows = await getPrisma().xrayStudy.findMany({
    distinct: ['referredBy'],
    select: { referredBy: true }
  })

  const values = new Set(
    rows.map((row) => row.referredBy.trim()).filter((value) => value.length > 0)
  )
  return [...values].sort((a, b) => a.localeCompare(b, 'ru'))
}
