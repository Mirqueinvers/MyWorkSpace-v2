import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { WEEKDAY_LABELS, buildCalendarCells, isSameLocalDay, pad2 } from '../../lib/calendar'

/**
 * Поле «Дата исследования» с календарём: как ReminderDatePicker, но в поповере и с тремя
 * уровнями — сетка дней, сетка месяцев и сетка годов. Подпись календаря — одна кнопка,
 * которая ведёт вглубь: «янв 2026» → сетка месяцев («2026») → сетка годов («2020 – 2029»)
 * → снова дни. Так дату можно поставить и в прошлом году, не листая календарь помесячно:
 * у исследований дата бывает давней.
 *
 * Панель устроена как у пикеров расписания (ReminderTimePicker/ReminderRepeatPicker): поле
 * того же вида, а календарь открывается порталом поверх окна, чтобы его не подрезала форма
 * модального окна. Дни сетки — те же помощники, что и в ReminderDatePicker (lib/calendar.ts):
 * календарь один, поэтому и раскладка недель общая. Ограничения «не раньше» здесь нет —
 * исследование заводят и задним числом, и на сегодня; дату повторно проверяет main.
 */

/** Короткие названия месяцев: подпись календаря и ячейки сетки выбора месяца. */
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

/** Полные названия месяцев — только для aria-label: в сетке значение читается озвучкой. */
const MONTH_FULL_LABELS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь'
]

/**
 * Сетка годов — десятилетие (например, 2020–2029); на столько же листает её навигация.
 * Так подпись читается как «2020 – 2029», а не разрывным «2016 – 2027».
 */
const YEARS_PER_PAGE = 10

/** Уровень календаря: сетка дней, месяцев или годов. */
type CalendarView = 'days' | 'months' | 'years'

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Дата в поле — в том же формате ДД.ММ.ГГГГ, что и остальные даты приложения. */
function formatDisplay(date: Date): string {
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.${date.getFullYear()}`
}

const triggerClassName =
  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-neutral-300 ' +
  'bg-white px-2.5 py-1.5 text-sm text-neutral-900 outline-none transition-colors duration-100 ' +
  'hover:border-neutral-400 focus-visible:border-neutral-500 disabled:cursor-default disabled:bg-neutral-100'

const navButtonClassName =
  'flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-neutral-500 ' +
  'transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none ' +
  'disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent ' +
  'disabled:hover:text-neutral-500'

const captionButtonClassName =
  'rounded-md px-1 py-0.5 text-[0.68rem] font-medium text-neutral-700 transition-colors ' +
  'duration-100 hover:bg-neutral-200 hover:text-neutral-900 focus-visible:bg-neutral-200 ' +
  'focus-visible:text-neutral-900 focus-visible:outline-none disabled:cursor-default ' +
  'disabled:hover:bg-transparent disabled:hover:text-neutral-700'

/** Ячейка сетки месяца или года: выбранная залита, текущая обведена — как день у сегодня. */
const gridCellClassName = (isSelected: boolean, isCurrent: boolean): string =>
  'flex h-7 w-full items-center justify-center rounded-md text-[0.68rem] leading-none ' +
  'tabular-nums transition-colors duration-100 focus-visible:outline-none ' +
  'disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent ' +
  (isSelected
    ? 'bg-sky-700 font-medium text-white'
    : isCurrent
      ? 'font-medium text-sky-700 ring-1 ring-sky-500 ring-inset hover:bg-sky-50 focus-visible:bg-sky-50'
      : 'text-neutral-700 hover:bg-neutral-100 focus-visible:bg-neutral-100')

const dayCellClassName = (isSelected: boolean, isToday: boolean): string =>
  'flex aspect-square w-full items-center justify-center rounded-md text-[0.68rem] ' +
  'leading-none tabular-nums transition-colors duration-100 focus-visible:outline-none ' +
  'disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent ' +
  (isSelected
    ? 'bg-sky-700 font-medium text-white'
    : isToday
      ? 'font-medium text-sky-700 ring-1 ring-sky-500 ring-inset hover:bg-sky-50 focus-visible:bg-sky-50'
      : 'text-neutral-700 hover:bg-neutral-100 focus-visible:bg-neutral-100')

interface PatientXrayStudyDatePickerProps {
  /** Выбранная дата — её показывает поле и подсвечивает календарь. */
  value: Date
  onSelect: (date: Date) => void
  /** Идёт сохранение: поле ждёт ответа main и не открывает календарь. */
  disabled?: boolean
}

export default function PatientXrayStudyDatePicker({
  value,
  onSelect,
  disabled = false
}: PatientXrayStudyDatePickerProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<CalendarView>('days')
  const [viewYear, setViewYear] = useState(value.getFullYear())
  const [viewMonth, setViewMonth] = useState(value.getMonth() + 1) // 1–12
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  /** Закрыть панель и вернуть фокус в поле — туда же возвращает и выбор дня. */
  const close = (): void => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  // Позиционирование панели у поля при открытии — как у ReminderTimePicker.
  useLayoutEffect(() => {
    if (!open) return
    const trigger = triggerRef.current
    const panel = panelRef.current
    if (trigger === null || panel === null) return

    const triggerRect = trigger.getBoundingClientRect()
    const width = panel.offsetWidth
    const spaceBelow = window.innerHeight - triggerRect.bottom
    const openUpward = spaceBelow < panel.offsetHeight + 8 && triggerRect.top > spaceBelow
    const top = openUpward
      ? Math.max(8, triggerRect.top - panel.offsetHeight - 6)
      : triggerRect.bottom + 6
    panel.style.left = `${clamp(triggerRect.left, 8, window.innerWidth - width - 8)}px`
    panel.style.top = `${top}px`

    panel.focus()
  }, [open])

  // Закрытие по клику вне панели, Escape и ресайзу окна.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    // Escape перехватываем в фазе захвата: панель лежит поверх модального окна, и его
    // собственный обработчик Escape на window закрыл бы всё окно вместе с календарём.
    // stopPropagation в захвате до window (bubble) окна не доходит, поэтому не закрывает его.
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setOpen(false)
      triggerRef.current?.focus()
    }
    const onResize = (): void => setOpen(false)
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const toggleOpen = (): void => {
    if (disabled) return
    if (open) {
      setOpen(false)
      return
    }
    // Каждое открытие начинается с сетки дней выбранного месяца: по месяцу и году отсюда и
    // листают, держать прошлый уровень между открытиями незачем.
    setView('days')
    setViewYear(value.getFullYear())
    setViewMonth(value.getMonth() + 1)
    setOpen(true)
  }

  const today = new Date()
  // Страница годов выровнена по YEARS_PER_PAGE — листание идёт соседними страницами, а не
  // «год за годом»: так 2026 и 2016 попадают на одну страницу.
  const yearPageStart = Math.floor(viewYear / YEARS_PER_PAGE) * YEARS_PER_PAGE

  const goToPrev = (): void => {
    if (view === 'days') {
      if (viewMonth === 1) {
        setViewMonth(12)
        setViewYear(viewYear - 1)
      } else {
        setViewMonth(viewMonth - 1)
      }
    } else if (view === 'months') {
      setViewYear(viewYear - 1)
    } else {
      setViewYear(viewYear - YEARS_PER_PAGE)
    }
  }

  const goToNext = (): void => {
    if (view === 'days') {
      if (viewMonth === 12) {
        setViewMonth(1)
        setViewYear(viewYear + 1)
      } else {
        setViewMonth(viewMonth + 1)
      }
    } else if (view === 'months') {
      setViewYear(viewYear + 1)
    } else {
      setViewYear(viewYear + YEARS_PER_PAGE)
    }
  }

  const selectDay = (day: number): void => {
    onSelect(new Date(viewYear, viewMonth - 1, day, 0, 0, 0, 0))
    close()
  }

  const selectMonth = (month: number): void => {
    setViewMonth(month)
    setView('days')
  }

  const selectYear = (year: number): void => {
    setViewYear(year)
    setView('months')
  }

  const navLabel =
    view === 'days'
      ? { prev: 'Предыдущий месяц', next: 'Следующий месяц' }
      : view === 'months'
        ? { prev: 'Предыдущий год', next: 'Следующий год' }
        : { prev: 'Предыдущие годы', next: 'Следующие годы' }

  // Подпись — одна кнопка, которая ведёт по уровням вглубь и обратно:
  // «янв 2026» → месяцы → годы → снова дни.
  const cycleView = (): void => {
    setView((current) => (current === 'days' ? 'months' : current === 'months' ? 'years' : 'days'))
  }

  const caption =
    view === 'days'
      ? {
          text: `${MONTH_LABELS[viewMonth - 1]} ${viewYear}`,
          action: 'Показать месяцы',
          title: 'Выбрать месяц'
        }
      : view === 'months'
        ? { text: String(viewYear), action: 'Показать годы', title: 'Выбрать год' }
        : {
            text: `${yearPageStart} – ${yearPageStart + YEARS_PER_PAGE - 1}`,
            action: 'Показать дни',
            title: 'Вернуться к календарю'
          }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Дата исследования: ${formatDisplay(value)}`}
        disabled={disabled}
        autoFocus
        onClick={toggleOpen}
        className={triggerClassName}
      >
        <span className="truncate font-medium text-neutral-900 tabular-nums">
          {formatDisplay(value)}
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
            role="dialog"
            aria-label="Выбор даты исследования"
            tabIndex={-1}
            className="fixed top-0 left-0 z-[60] w-72 rounded-xl border border-neutral-200 bg-white p-2.5 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.3)] outline-none"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label={navLabel.prev}
                title={navLabel.prev}
                disabled={disabled}
                onClick={goToPrev}
                className={navButtonClassName}
              >
                ‹
              </button>

              <button
                type="button"
                aria-label={caption.action}
                title={caption.title}
                disabled={disabled}
                onClick={cycleView}
                className={captionButtonClassName}
              >
                {caption.text}
              </button>

              <button
                type="button"
                aria-label={navLabel.next}
                title={navLabel.next}
                disabled={disabled}
                onClick={goToNext}
                className={navButtonClassName}
              >
                ›
              </button>
            </div>

            {view === 'days' && (
              <>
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
                  {buildCalendarCells(viewYear, viewMonth).map((day, index) => {
                    if (day === null) return <span key={index} className="aspect-square" />

                    const date = new Date(viewYear, viewMonth - 1, day)
                    const isSelected = isSameLocalDay(date, value)
                    const isToday = isSameLocalDay(date, today)

                    return (
                      <button
                        key={index}
                        type="button"
                        disabled={disabled}
                        onClick={() => selectDay(day)}
                        aria-pressed={isSelected}
                        aria-label={`${pad2(day)}.${pad2(viewMonth)}.${viewYear}`}
                        className={dayCellClassName(isSelected, isToday)}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {view === 'months' && (
              <div className="mt-1 grid grid-cols-3 gap-1">
                {MONTH_LABELS.map((label, index) => {
                  const month = index + 1
                  const isSelected =
                    value.getFullYear() === viewYear && value.getMonth() + 1 === month
                  const isCurrent =
                    today.getFullYear() === viewYear && today.getMonth() + 1 === month

                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={disabled}
                      onClick={() => selectMonth(month)}
                      aria-pressed={isSelected}
                      aria-label={MONTH_FULL_LABELS[index]}
                      className={gridCellClassName(isSelected, isCurrent)}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            )}

            {view === 'years' && (
              <div className="mt-1 grid grid-cols-5 gap-1">
                {Array.from({ length: YEARS_PER_PAGE }, (_, index) => yearPageStart + index).map(
                  (year) => {
                    const isSelected = value.getFullYear() === year
                    const isCurrent = today.getFullYear() === year

                    return (
                      <button
                        key={year}
                        type="button"
                        disabled={disabled}
                        onClick={() => selectYear(year)}
                        aria-pressed={isSelected}
                        aria-label={String(year)}
                        className={gridCellClassName(isSelected, isCurrent)}
                      >
                        {year}
                      </button>
                    )
                  }
                )}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  )
}
