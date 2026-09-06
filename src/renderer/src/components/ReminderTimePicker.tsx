import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { pad2 } from '../lib/calendar'

/**
 * Время по умолчанию, если пользователь не заполнил поле.
 * Дублирует DEFAULT_REMINDER_TIME из src/main/reminders.ts (процессы не делят код).
 */
const DEFAULT_TIME = '08:00'

/** Пустое поле трактуется как DEFAULT_TIME — как в normalizeTime из main. */
function parseClock(value: string): { hours: number; minutes: number } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  if (match) return { hours: Number(match[1]), minutes: Number(match[2]) }
  const [hours, minutes] = DEFAULT_TIME.split(':').map(Number)
  return { hours, minutes }
}

function toTime(hours: number, minutes: number): string {
  return `${pad2(hours)}:${pad2(minutes)}`
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function wrap(value: number, length: number): number {
  return (value + length) % length
}

const ROW_HEIGHT = 26
// 52px — половина высоты колонки минус одна строка: нужно, чтобы
// первую и последнюю строки можно было прокрутить ровно в центр.
const HOUR_VALUES: readonly number[] = Array.from({ length: 24 }, (_, index) => index)
const MINUTE_VALUES: readonly number[] = Array.from({ length: 60 }, (_, index) => index)
const PRESET_TIMES: readonly string[] = ['08:00', '09:00', '12:00', '18:00', '21:00']

const labelClassName = 'text-[0.62rem] leading-none text-neutral-500'
const triggerClassName =
  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-neutral-300 ' +
  'bg-white px-2 py-1 text-xs outline-none transition-colors duration-100 ' +
  'placeholder:text-neutral-400 hover:border-neutral-400 focus-visible:border-neutral-500'

interface WheelColumnProps {
  ariaLabel: string
  values: readonly number[]
  selected: number
  scrollRef: React.RefObject<HTMLDivElement | null>
  onCommit: (index: number) => void
}

/** Одно «колесо» (часы или минуты): листаемый список с выделением в центре. */
function WheelColumn({
  ariaLabel,
  values,
  selected,
  scrollRef,
  onCommit
}: WheelColumnProps): React.JSX.Element {
  const settleTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (settleTimer.current !== null) window.clearTimeout(settleTimer.current)
    }
  }, [])

  const commitCentered = (): void => {
    const element = scrollRef.current
    if (element === null) return
    const index = clamp(Math.round(element.scrollTop / ROW_HEIGHT), 0, values.length - 1)
    const target = index * ROW_HEIGHT
    if (Math.abs(element.scrollTop - target) > 1) {
      element.scrollTo({ top: target, behavior: 'smooth' })
    }
    onCommit(index)
  }

  const handleScroll = (): void => {
    if (settleTimer.current !== null) window.clearTimeout(settleTimer.current)
    settleTimer.current = window.setTimeout(commitCentered, 140)
  }

  const selectIndex = (index: number): void => {
    scrollRef.current?.scrollTo({ top: index * ROW_HEIGHT, behavior: 'smooth' })
    onCommit(index)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Home') {
      event.preventDefault()
      selectIndex(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      selectIndex(values.length - 1)
      return
    }
    let delta = 0
    if (event.key === 'ArrowUp') delta = -1
    else if (event.key === 'ArrowDown') delta = 1
    else if (event.key === 'PageUp') delta = -5
    else if (event.key === 'PageDown') delta = 5
    else return
    event.preventDefault()
    selectIndex(wrap(selected + delta, values.length))
  }

  return (
    <div className="relative h-[130px] w-[56px] overflow-hidden rounded-lg">
      <div
        ref={scrollRef}
        role="listbox"
        aria-label={ariaLabel}
        tabIndex={0}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        className="no-scrollbar h-full w-full overflow-y-auto overscroll-contain outline-none"
      >
        <div className="h-[52px] w-full shrink-0" aria-hidden="true" />
        {values.map((value, index) => {
          const isSelected = value === selected
          return (
            <button
              key={value}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={-1}
              onClick={() => selectIndex(index)}
              className="group flex h-[26px] w-full shrink-0 cursor-pointer items-center justify-center focus-visible:outline-none"
            >
              <span
                className={
                  isSelected
                    ? 'flex h-5 w-11 items-center justify-center rounded-md bg-neutral-900 text-[0.7rem] font-semibold text-white tabular-nums shadow-sm'
                    : 'flex h-5 w-11 items-center justify-center rounded-md text-[0.7rem] text-neutral-500 tabular-nums transition-colors duration-75 group-hover:bg-neutral-200/70 group-hover:text-neutral-900'
                }
              >
                {pad2(value)}
              </span>
            </button>
          )
        })}
        <div className="h-[52px] w-full shrink-0" aria-hidden="true" />
      </div>

      {/* Мягкие градиентные «шторки» сверху и снизу, чтобы колесо выглядело объёмным. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-neutral-50 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-neutral-50 to-transparent" />
    </div>
  )
}

interface ReminderTimePickerProps {
  value: string
  onChange: (time: string) => void
}

/** Кастомный выбор времени уведомления вместо нативного <input type="time">. */
export default function ReminderTimePicker({
  value,
  onChange
}: ReminderTimePickerProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const hourScrollRef = useRef<HTMLDivElement | null>(null)
  const minuteScrollRef = useRef<HTMLDivElement | null>(null)

  const clock = parseClock(value)
  const displayTime = value || DEFAULT_TIME
  const normalizedValue = value || DEFAULT_TIME

  // Позиционирование панели у поля ввода при открытии.
  useLayoutEffect(() => {
    if (!open) return
    const trigger = triggerRef.current
    const panel = panelRef.current
    if (trigger === null || panel === null) return

    const triggerRect = trigger.getBoundingClientRect()
    const width = Math.min(Math.max(panel.offsetWidth, triggerRect.width), window.innerWidth - 16)
    panel.style.width = `${width}px`

    const spaceBelow = window.innerHeight - triggerRect.bottom
    const openUpward = spaceBelow < panel.offsetHeight + 8 && triggerRect.top > spaceBelow
    const top = openUpward
      ? Math.max(8, triggerRect.top - panel.offsetHeight - 6)
      : triggerRect.bottom + 6
    panel.style.left = `${clamp(triggerRect.left, 8, window.innerWidth - width - 8)}px`
    panel.style.top = `${top}px`

    hourScrollRef.current?.focus()
  }, [open])

  // Центрируем колёса на текущем значении (открытие, выбор пресета, коммит колеса).
  useLayoutEffect(() => {
    if (!open) return
    const hourElement = hourScrollRef.current
    if (hourElement !== null) {
      const top = clock.hours * ROW_HEIGHT
      if (Math.abs(hourElement.scrollTop - top) > 1) {
        hourElement.scrollTo({ top, behavior: 'smooth' })
      }
    }
    const minuteElement = minuteScrollRef.current
    if (minuteElement !== null) {
      const top = clock.minutes * ROW_HEIGHT
      if (Math.abs(minuteElement.scrollTop - top) > 1) {
        minuteElement.scrollTo({ top, behavior: 'smooth' })
      }
    }
  }, [open, value]) // eslint-disable-line react-hooks/exhaustive-deps

  // Закрытие по клику вне панели, Escape и ресайзу окна.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onResize = (): void => setOpen(false)
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const commitClock = (nextHours: number, nextMinutes: number): void => {
    const next = toTime(nextHours, nextMinutes)
    if (next !== normalizedValue) onChange(next)
  }

  const commitHour = (hours: number): void => commitClock(hours, clock.minutes)
  const commitMinute = (minutes: number): void => commitClock(clock.hours, minutes)

  return (
    <div className="flex w-full flex-col gap-1">
      <span className={labelClassName}>Время уведомления</span>

      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={
          value === ''
            ? `Время уведомления: не задано, по умолчанию ${DEFAULT_TIME}`
            : `Время уведомления: ${value}`
        }
        onClick={() => setOpen((current) => !current)}
        className={triggerClassName}
      >
        <span
          className={
            value === ''
              ? 'truncate text-neutral-400 tabular-nums'
              : 'truncate font-medium text-neutral-900 tabular-nums'
          }
        >
          {value === '' ? DEFAULT_TIME : value}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className={`h-3 w-3 shrink-0 text-neutral-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        >
          <path
            d="M3 4.5 6 7.5l3-3"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.3"
          />
        </svg>
      </button>

      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="group"
            aria-label="Выбор времени уведомления"
            className="fixed top-0 left-0 z-50 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-[0_16px_40px_-16px_rgb(0_0_0_/_0.3)]"
          >
            <div className="flex items-center justify-between border-b border-neutral-100 px-3 py-2">
              <span className="text-[0.62rem] font-medium tracking-wide text-neutral-400 uppercase">
                Время уведомления
              </span>
              <span className="text-sm font-semibold text-neutral-900 tabular-nums">
                {displayTime}
              </span>
            </div>

            <div className="flex items-center gap-1 px-3 pt-2">
              {PRESET_TIMES.map((preset) => {
                const isSelected = preset === normalizedValue
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChange(preset)}
                    aria-pressed={isSelected}
                    className={
                      isSelected
                        ? 'min-w-0 flex-1 cursor-pointer rounded-md border border-transparent bg-neutral-900 px-0.5 py-1 text-[0.6rem] leading-none font-medium whitespace-nowrap text-white transition-colors duration-100 tabular-nums focus-visible:outline-none'
                        : 'min-w-0 flex-1 cursor-pointer rounded-md border border-neutral-200 bg-white px-0.5 py-1 text-[0.6rem] leading-none whitespace-nowrap text-neutral-600 transition-colors duration-100 tabular-nums hover:border-neutral-400 hover:text-neutral-900 focus-visible:border-neutral-500 focus-visible:outline-none'
                    }
                  >
                    {preset}
                  </button>
                )
              })}
            </div>

            <div className="mt-1.5 mb-2 flex items-center justify-center gap-1 rounded-lg bg-neutral-50 px-1.5 pt-1.5 pb-1">
              <WheelColumn
                ariaLabel="Часы"
                values={HOUR_VALUES}
                selected={clock.hours}
                scrollRef={hourScrollRef}
                onCommit={commitHour}
              />
              <span aria-hidden="true" className="text-sm font-light text-neutral-300">
                :
              </span>
              <WheelColumn
                ariaLabel="Минуты"
                values={MINUTE_VALUES}
                selected={clock.minutes}
                scrollRef={minuteScrollRef}
                onCommit={commitMinute}
              />
            </div>

            <p className="border-t border-neutral-100 px-3 pt-1.5 pb-2 text-[0.6rem] leading-snug text-neutral-400">
              Если время не выбрано — уведомление придёт в {DEFAULT_TIME}.
            </p>
          </div>,
          document.body
        )}
    </div>
  )
}
