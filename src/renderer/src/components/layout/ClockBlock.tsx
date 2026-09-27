import { useEffect, useState } from 'react'
import Reminders from '../reminders/Reminders'
import { WEEKDAY_LABELS, buildCalendarCells, pad2 } from '../../lib/calendar'

const MOSCOW_TIME_ZONE = 'Europe/Moscow'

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

function normalizeSpaces(value: string): string {
  return value.replace(/[\u00a0\u202f\u2009]/g, ' ')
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
      aria-label="Московское время, календарь и напоминания"
      className="@container flex w-1/6 shrink-0 flex-col overflow-hidden border-l border-neutral-200 bg-white text-neutral-900"
    >
      <div className="flex shrink-0 flex-col items-center px-4 pt-10 pb-8 text-center">
        <time
          dateTime={now.toISOString()}
          className="text-[clamp(2.25rem,32cqw,4rem)] font-extralight leading-none tabular-nums tracking-tight"
        >
          {timeLabel}
        </time>

        <p className="mt-3 text-[clamp(0.8rem,8cqw,1rem)] leading-snug text-neutral-500">
          {dateLabel}
        </p>

        <section aria-label={monthTitle} className="mt-8 w-full max-w-60">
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
                      ? 'flex aspect-square w-full items-center justify-center rounded-md bg-sky-700 text-xs font-medium text-white tabular-nums'
                      : 'flex aspect-square w-full items-center justify-center rounded-md text-xs text-neutral-700 tabular-nums'
                  }
                >
                  {day}
                </div>
              )
            )}
          </div>
        </section>
      </div>

      {/* Напоминания располагаются ниже блока часов и календаря. */}
      <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden border-t border-neutral-200">
        <Reminders />
      </div>
    </aside>
  )
}
