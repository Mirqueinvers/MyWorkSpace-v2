import { Notification } from 'electron'
import { getPrisma } from './db'

/** Время по умолчанию, если пользователь не заполнил поле «время уведомления». */
export const DEFAULT_REMINDER_TIME = '08:00'

export const REMINDER_REPEATS = ['NONE', 'DAILY', 'MONTHLY', 'YEARLY', 'FIRST_WORKDAY'] as const
export type ReminderRepeat = (typeof REMINDER_REPEATS)[number]

/** Обогащённая запись из БД — то, что renderer получает через IPC. */
export interface ReminderDto {
  id: string
  text: string
  /** Выбранная пользователем дата, YYYY-MM-DD (по местному времени). */
  date: string
  /** 'HH:MM' по местному времени (всегда заполнено: '08:00', если не указано). */
  time: string
  repeat: ReminderRepeat
  /** Следующая дата+время срабатывания (ISO). */
  nextAt: string
  /** Когда напоминание реально сработало (уведомление показано), ISO или null. */
  firedAt: string | null
  createdAt: string
}

/** Входные данные от renderer при добавлении напоминания. */
export interface ReminderInput {
  text: string
  date: string
  time?: string | null
  repeat?: string | null
}

interface ReminderRule {
  /** Начало выбранного дня (по местному времени). */
  date: Date
  /** 'HH:MM' по местному времени. */
  time: string
  repeat: ReminderRepeat
}

function isReminderRepeat(value: string | null | undefined): value is ReminderRepeat {
  return value != null && (REMINDER_REPEATS as readonly string[]).includes(value)
}

function parseClock(value: string): { hours: number; minutes: number } {
  const [hours, minutes] = value.split(':').map(Number)
  return { hours, minutes }
}

function makeDateTime(date: Date, time: string): Date {
  const clock = parseClock(time)
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    clock.hours,
    clock.minutes,
    0,
    0
  )
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate()
}

function startOfDayLocal(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
}

function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function isWorkingDay(date: Date): boolean {
  const day = date.getDay()
  return day >= 1 && day <= 5 // пн–пт
}

/**
 * Вычисляет следующую дату+время срабатывания напоминания начиная с `after`.
 * Возвращает null, если срабатываний больше нет (одноразовое с уже прошедшей датой).
 */
export function nextOccurrence(rule: ReminderRule, after: Date): Date | null {
  const anchorYear = rule.date.getFullYear()
  const anchorMonth = rule.date.getMonth() // 0–11
  const anchorDay = rule.date.getDate()

  switch (rule.repeat) {
    case 'NONE': {
      const candidate = makeDateTime(rule.date, rule.time)
      return candidate >= after ? candidate : null
    }

    case 'DAILY': {
      let candidate = startOfDayLocal(rule.date)
      const anchorStart = startOfDayLocal(rule.date)
      const afterDay = startOfDayLocal(after)
      if (afterDay > anchorStart) candidate = afterDay
      const due = makeDateTime(candidate, rule.time)
      if (due >= after) return due
      const nextDay = new Date(
        candidate.getFullYear(),
        candidate.getMonth(),
        candidate.getDate() + 1
      )
      return makeDateTime(nextDay, rule.time)
    }

    case 'MONTHLY': {
      let year = anchorYear
      let month = anchorMonth
      for (let i = 0; i < 10_000; i += 1) {
        const day = Math.min(anchorDay, daysInMonth(year, month))
        const candidate = makeDateTime(new Date(year, month, day), rule.time)
        if (candidate >= after) return candidate
        month += 1
        if (month > 11) {
          month = 0
          year += 1
        }
      }
      return null
    }

    case 'YEARLY': {
      for (let year = anchorYear; year < anchorYear + 10_000; year += 1) {
        const day = Math.min(anchorDay, daysInMonth(year, anchorMonth))
        const candidate = makeDateTime(new Date(year, anchorMonth, day), rule.time)
        if (candidate >= after) return candidate
      }
      return null
    }

    case 'FIRST_WORKDAY': {
      let year = anchorYear
      let month = anchorMonth
      for (let i = 0; i < 10_000; i += 1) {
        const totalDays = daysInMonth(year, month)
        for (let day = 1; day <= Math.min(7, totalDays); day += 1) {
          const date = new Date(year, month, day)
          if (!isWorkingDay(date)) continue
          const candidate = makeDateTime(date, rule.time)
          if (candidate >= after) return candidate
          break
        }
        month += 1
        if (month > 11) {
          month = 0
          year += 1
        }
      }
      return null
    }
  }
}

/**
 * «Базовая» дата срабатывания одноразового напоминания (даже если она уже прошла —
 * планировщик сам решит, уведомить «по-доброму» в тот же день или молча убрать).
 */
function oneTimeCandidate(rule: ReminderRule): Date {
  return makeDateTime(rule.date, rule.time)
}

async function toDto(row: {
  id: string
  text: string
  date: Date
  time: string
  repeat: string
  nextAt: Date
  firedAt: Date | null
  createdAt: Date
}): Promise<ReminderDto> {
  return {
    id: row.id,
    text: row.text,
    date: toDateOnlyString(row.date),
    time: row.time,
    repeat: row.repeat as ReminderRepeat,
    nextAt: row.nextAt.toISOString(),
    firedAt: row.firedAt === null ? null : row.firedAt.toISOString(),
    createdAt: row.createdAt.toISOString()
  }
}

function toDateOnlyString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Разбирает 'YYYY-MM-DD' в локальную дату (начало дня). */
function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day, 0, 0, 0, 0)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return date
}

function normalizeTime(value: string | null | undefined): string | null {
  const time = (value ?? '').trim()
  if (!time) return DEFAULT_REMINDER_TIME
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : null
}

export async function listReminders(): Promise<ReminderDto[]> {
  const prisma = getPrisma()
  const rows = await prisma.reminder.findMany({
    orderBy: [{ nextAt: 'asc' }, { createdAt: 'asc' }]
  })
  return Promise.all(rows.map((row) => toDto(row)))
}

export async function addReminder(input: ReminderInput): Promise<ReminderDto> {
  const text = input.text.trim()
  if (!text) throw new Error('Текст напоминания не может быть пустым')
  if (text.length > 200) throw new Error('Текст напоминания слишком длинный')

  const date = parseDateOnly(input.date)
  if (!date) throw new Error('Некорректная дата напоминания')

  const time = normalizeTime(input.time)
  if (!time) throw new Error('Некорректное время уведомления')

  const repeat = isReminderRepeat(input.repeat) ? input.repeat : 'NONE'

  const rule: ReminderRule = { date, time, repeat }
  const now = new Date()
  const computed = nextOccurrence(rule, now)
  const nextAt = computed ?? oneTimeCandidate(rule)

  const prisma = getPrisma()
  const row = await prisma.reminder.create({
    data: { text, date, time, repeat, nextAt }
  })
  return toDto(row)
}

export async function deleteReminder(id: string): Promise<void> {
  const prisma = getPrisma()
  await prisma.reminder.delete({ where: { id } })
}

function showNotification(reminder: { text: string; nextAt: Date }): void {
  if (!Notification.isSupported()) return
  const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  })
  const scheduled = dateTimeFormatter.format(reminder.nextAt)
  new Notification({
    title: 'Напоминание',
    body: `${reminder.text} (${scheduled})`
  }).show()
}

/**
 * Сработало ли напоминание уже для текущего срабатывания (nextAt).
 * firedAt хранит дату последнего реально показанного уведомления и не сбрасывается,
 * поэтому «один раз на срабатывание» определяется сравнением локальных дней.
 */
function hasFiredForOccurrence(firedAt: Date | null, nextAt: Date): boolean {
  return firedAt !== null && isSameLocalDay(firedAt, nextAt)
}

/**
 * Обрабатывает «созревшие» напоминания (nextAt ≤ now):
 * - если срабатывание приходится на сегодня и ещё не было показано уведомление —
 *   показывает системное уведомление (один раз на одно срабатывание);
 * - сработавшее напоминание НЕ удаляется и НЕ прячется планировщиком: оно остаётся
 *   в списке, пока пользователь не удалит его вручную. Повторяющиеся при этом
 *   продолжают молча сдвигаться на следующие даты и снова уведомляют;
 * - если приложение было выключено и напоминание так и не сработало — не навёрстывает:
 *   одноразовые удаляются, повторяющиеся молча сдвигаются на следующую дату.
 */
export async function runReminderCheck(): Promise<boolean> {
  const prisma = getPrisma()
  const now = new Date()
  const todayStart = startOfDayLocal(now)

  const dueRows = await prisma.reminder.findMany({
    where: { nextAt: { lte: now } }
  })
  if (dueRows.length === 0) return false

  let changed = false
  for (const row of dueRows) {
    const repeat = row.repeat as ReminderRepeat
    const dueToday = row.nextAt >= todayStart

    if (dueToday) {
      // Срабатывание «пришло» сегодня. Уведомляем один раз для этого срабатывания
      // и оставляем напоминание в списке до ручного удаления.
      if (!hasFiredForOccurrence(row.firedAt, row.nextAt)) {
        showNotification({ text: row.text, nextAt: row.nextAt })
        await prisma.reminder.update({ where: { id: row.id }, data: { firedAt: now } })
        changed = true
      }
      continue
    }

    // День срабатывания уже прошёл.
    if (repeat === 'NONE') {
      // Одноразовое, которое так и не сработало (приложение было выключено), — молча убираем.
      // Уже сработавшие не удаляем: их убирает только пользователь.
      if (row.firedAt === null) {
        await prisma.reminder.delete({ where: { id: row.id } })
        changed = true
      }
    } else {
      // Повторяющееся: сдвигаем на следующую дату. firedAt не сбрасываем —
      // он больше не отвечает за видимость, а только за «одно уведомление на срабатывание».
      const rule: ReminderRule = { date: row.date, time: row.time, repeat }
      const next = nextOccurrence(rule, now)
      if (next === null) {
        await prisma.reminder.delete({ where: { id: row.id } })
      } else {
        await prisma.reminder.update({
          where: { id: row.id },
          data: { nextAt: next }
        })
      }
      changed = true
    }
  }
  return changed
}

let schedulerTimer: ReturnType<typeof setInterval> | null = null
let busy = false

/** Запускает периодическую проверку созревших напоминаний (раз в 30 секунд). */
export function startReminderScheduler(onChanged: () => void): void {
  if (schedulerTimer !== null) return

  const check = async (): Promise<void> => {
    if (busy) return
    busy = true
    try {
      const changed = await runReminderCheck()
      if (changed) onChanged()
    } catch (error) {
      console.error('[reminders] check failed:', error)
    } finally {
      busy = false
    }
  }

  // Первый прогон — сразу после появления окна (небольшая задержка на загрузку).
  setTimeout(() => void check(), 2000)
  schedulerTimer = setInterval(() => void check(), 30_000)
}
