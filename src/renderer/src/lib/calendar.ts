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

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}
