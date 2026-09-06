import { useState } from 'react'
import {
  WEEKDAY_LABELS,
  buildCalendarCells,
  isSameLocalDay,
  pad2,
  startOfDayLocal
} from '../lib/calendar'

const MONTH_LABELS = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек'
]

const navButtonClassName =
  'flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-neutral-500 ' +
  'transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

interface ReminderDatePickerProps {
  value: Date
  minDate: Date
  onSelect: (date: Date) => void
}

/** Небольшой календарь для выбора даты напоминания (навигация по месяцам). */
export default function ReminderDatePicker({
  value,
  minDate,
  onSelect
}: ReminderDatePickerProps): React.JSX.Element {
  const [viewYear, setViewYear] = useState(value.getFullYear())
  const [viewMonth, setViewMonth] = useState(value.getMonth() + 1) // 1–12

  const cells = buildCalendarCells(viewYear, viewMonth)
  const caption = `${MONTH_LABELS[viewMonth - 1]} ${viewYear}`
  const minDay = startOfDayLocal(minDate)

  const goToPrevMonth = (): void => {
    if (viewMonth === 1) {
      setViewMonth(12)
      setViewYear(viewYear - 1)
    } else {
      setViewMonth(viewMonth - 1)
    }
  }

  const goToNextMonth = (): void => {
    if (viewMonth === 12) {
      setViewMonth(1)
      setViewYear(viewYear + 1)
    } else {
      setViewMonth(viewMonth + 1)
    }
  }

  const selectDay = (day: number): void => {
    const date = new Date(viewYear, viewMonth - 1, day, 0, 0, 0, 0)
    if (date >= minDay) onSelect(date)
  }

  return (
    <div className="w-full select-none">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Предыдущий месяц"
          title="Предыдущий месяц"
          onClick={goToPrevMonth}
          className={navButtonClassName}
        >
          ‹
        </button>
        <span className="text-[0.68rem] font-medium text-neutral-700">{caption}</span>
        <button
          type="button"
          aria-label="Следующий месяц"
          title="Следующий месяц"
          onClick={goToNextMonth}
          className={navButtonClassName}
        >
          ›
        </button>
      </div>

      <div className="mt-1 grid grid-cols-7">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="pb-0.5 text-center text-[0.6rem] leading-none text-neutral-400"
          >
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((day, index) => {
          if (day === null) return <span key={index} className="aspect-square" />

          const date = new Date(viewYear, viewMonth - 1, day, 0, 0, 0, 0)
          const isDisabled = date < minDay
          const isSelected = isSameLocalDay(date, value)
          const isToday = isSameLocalDay(date, new Date())

          return (
            <button
              key={index}
              type="button"
              disabled={isDisabled}
              onClick={() => selectDay(day)}
              aria-pressed={isSelected}
              aria-label={`${pad2(day)}.${pad2(viewMonth)}.${viewYear}`}
              className={
                isSelected
                  ? 'flex aspect-square w-full items-center justify-center rounded-md bg-neutral-900 text-[0.68rem] leading-none font-medium text-white tabular-nums'
                  : isDisabled
                    ? 'flex aspect-square w-full cursor-default items-center justify-center rounded-md text-[0.68rem] leading-none text-neutral-300 tabular-nums'
                    : isToday
                      ? 'flex aspect-square w-full items-center justify-center rounded-md text-[0.68rem] leading-none font-medium text-neutral-900 ring-1 ring-neutral-300 ring-inset tabular-nums transition-colors duration-100 hover:bg-neutral-100 focus-visible:bg-neutral-100 focus-visible:outline-none'
                      : 'flex aspect-square w-full items-center justify-center rounded-md text-[0.68rem] leading-none text-neutral-700 tabular-nums transition-colors duration-100 hover:bg-neutral-100 focus-visible:bg-neutral-100 focus-visible:outline-none'
              }
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
