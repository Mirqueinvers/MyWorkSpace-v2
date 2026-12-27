export const WEEKDAY_LABELS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']

export function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function getDaysInMonth(year: number, month: number): number {
  // month: 1–12. День 0 следующего месяца — это последний день текущего.
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function getFirstWeekdayOffset(year: number, month: number): number {
  // 0 = понедельник … 6 = воскресенье.
  return (new Date(Date.UTC(year, month - 1, 1, 12)).getUTCDay() + 6) % 7
}

export function buildCalendarCells(year: number, month: number): Array<number | null> {
  const firstWeekdayOffset = getFirstWeekdayOffset(year, month)
  const totalDays = getDaysInMonth(year, month)

  const cells: Array<number | null> = Array.from({ length: firstWeekdayOffset }, () => null)
  for (let day = 1; day <= totalDays; day += 1) cells.push(day)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

/** Начало локального дня (00:00:00). */
export function startOfDayLocal(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
}

/** 'YYYY-MM-DD' по местному времени. */
export function toISODateString(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/**
 * 'YYYY-MM-DD' → локальная дата (начало дня) — обратное к toISODateString. null — строка не в
 * этом формате или такого дня нет (2030-02-31 подходит под маску, но его не существует):
 * форма исследования ждёт день, который можно показать в календаре.
 */
export function parseISODateString(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (match === null) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > getDaysInMonth(year, month)) return null

  return startOfDayLocal(new Date(year, month - 1, day))
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

/**
 * Дата в формате ДД.ММ.ГГГГ — так её вводит и показывает форма (дата рождения пациента,
 * дата рентген-исследования). Помощники формата идут одним набором: маска ввода, приведение
 * значения из базы к полю и проверка. Разъезжаться им нельзя — поле, маска и сообщение об
 * ошибке описывают один и тот же формат, поэтому и живут рядом.
 */
export const DISPLAY_DATE = /^(\d{2})\.(\d{2})\.(\d{4})$/

/** Восемь цифр без разделителей — так часть колонок держит дату в базе («09111983»). */
const DIGITS_DATE = /^\d{8}$/

/** Оставляет в вводе только цифры и расставляет точки: «12101990» → «12.10.1990». */
export function maskDisplayDate(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}.${digits.slice(2)}`
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`
}

/**
 * Значение поля даты: восемь цифр из базы разворачиваем в ДД.ММ.ГГГГ, остальное — как есть
 * (в базе дата может лежать и в другом формате, и портить её при показе незачем).
 */
export function toDisplayDateInput(raw: string): string {
  return DIGITS_DATE.test(raw) ? maskDisplayDate(raw) : raw
}

/**
 * Текст ошибки для даты в формате ДД.ММ.ГГГГ или null, если дата корректна либо не заполнена.
 * Проверка общая для обоих полей с этим форматом — и для правки карточки пациента, и для
 * формы нового исследования (её повторяет main перед записью в базу).
 */
export function validateDisplayDate(value: string): string | null {
  if (value.length === 0) return null

  const match = DISPLAY_DATE.exec(value)
  if (match === null) return 'Формат даты: ДД.ММ.ГГГГ'

  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  // Заодно отсекаем 31.02 и подобное — «Такой даты не существует».
  if (month < 1 || month > 12 || day < 1 || day > getDaysInMonth(year, month)) {
    return 'Такой даты не существует'
  }

  return null
}

/**
 * ДД.ММ.ГГГГ → 'YYYY-MM-DD' — формат колонок, которые держат дату по ISO (study_date).
 * null — дата не разобрана или её не существует; и то и другое перед отправкой ловит
 * validateDisplayDate, так что null здесь означает «поле не заполнили».
 */
export function displayDateToISODate(value: string): string | null {
  if (validateDisplayDate(value) !== null) return null

  const match = DISPLAY_DATE.exec(value)
  return match === null ? null : `${match[3]}-${match[2]}-${match[1]}`
}
