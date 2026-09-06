import { useEffect, useState } from 'react'

const MOSCOW_TIME_ZONE = 'Europe/Moscow'

const WEEKDAY_LABELS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']

interface MoscowDateTime {
  year: number
  month: number // 1–12
  day: number
  hours: number
  minutes: number
}

const partsFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: MOSCOW_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
})

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: MOSCOW_TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long'
})

const monthFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: MOSCOW_TIME_ZONE,
  month: 'long'
})

function getMoscowDateTime(date: Date): MoscowDateTime {
  const values: Record<string, string> = {}
  for (const part of partsFormatter.formatToParts(date)) {
    if (part.type !== 'literal') values[part.type] = part.value
  }
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hours: Number(values.hour),
    minutes: Number(values.minute)
  }
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function normalizeSpaces(value: string): string {
  return value.replace(/[\u00a0\u202f\u2009]/g, ' ')
}

function getDaysInMonth(year: number, month: number): number {
  // День 0 следующего месяца — это последний день текущего месяца.
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function getFirstWeekdayOffset(year: number, month: number): number {
  // 0 = понедельник … 6 = воскресенье.
  return (new Date(Date.UTC(year, month - 1, 1, 12)).getUTCDay() + 6) % 7
}

function buildCalendarCells(year: number, month: number): Array<number | null> {
  const firstWeekdayOffset = getFirstWeekdayOffset(year, month)
  const totalDays = getDaysInMonth(year, month)

  const cells: Array<number | null> = Array.from({ length: firstWeekdayOffset }, () => null)
  for (let day = 1; day <= totalDays; day += 1) cells.push(day)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export default function ClockBlock(): React.JSX.Element {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timeoutId: number | undefined

    const scheduleTick = (): void => {
      setNow(new Date())
      timeoutId = window.setTimeout(scheduleTick, 1000 - new Date().getMilliseconds())
    }

    timeoutId = window.setTimeout(scheduleTick, 1000 - new Date().getMilliseconds())
    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId)
    }
  }, [])

  const moscow = getMoscowDateTime(now)
  const timeLabel = `${pad2(moscow.hours)}:${pad2(moscow.minutes)}`
  const dateLabel = normalizeSpaces(dateFormatter.format(now))
  const monthTitle = `${normalizeSpaces(monthFormatter.format(now))} ${moscow.year}`
  const calendarCells = buildCalendarCells(moscow.year, moscow.month)

  return (
    <aside
      aria-label="Московское время и календарь"
      className="@container flex w-1/6 shrink-0 flex-col items-center border-l border-neutral-200 bg-white px-4 py-10 text-center text-neutral-900"
    >
      <time
        dateTime={now.toISOString()}
        className="text-[clamp(2.25rem,32cqw,4rem)] font-extralight leading-none tabular-nums tracking-tight"
      >
        {timeLabel}
      </time>

      <p className="mt-3 text-[clamp(0.8rem,8cqw,1rem)] leading-snug text-neutral-500">
        {dateLabel}
      </p>

      <section aria-label={monthTitle} className="mt-10 w-full max-w-[15rem]">
        <h2 className="text-xs font-medium text-neutral-500">{monthTitle}</h2>

        <div className="mt-3 grid grid-cols-7">
          {WEEKDAY_LABELS.map((label) => (
            <div key={label} className="pb-1 text-[0.65rem] text-neutral-400">
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-0.5">
          {calendarCells.map((day, index) =>
            day === null ? (
              <span key={index} className="aspect-square" />
            ) : (
              <div
                key={index}
                aria-current={day === moscow.day ? 'date' : undefined}
                className={
                  day === moscow.day
                    ? 'flex aspect-square w-full items-center justify-center rounded-md bg-neutral-900 text-xs font-medium text-white tabular-nums'
                    : 'flex aspect-square w-full items-center justify-center rounded-md text-xs text-neutral-700 tabular-nums'
                }
              >
                {day}
              </div>
            )
          )}
        </div>
      </section>
    </aside>
  )
}
