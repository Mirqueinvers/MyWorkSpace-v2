import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

const labelClassName = 'text-[0.62rem] leading-none text-neutral-500'
const triggerClassName =
  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-neutral-300 ' +
  'bg-white px-2 py-1 text-xs text-neutral-900 outline-none transition-colors duration-100 ' +
  'hover:border-neutral-400 focus-visible:border-neutral-500 ' +
  'disabled:cursor-default disabled:bg-neutral-100 disabled:hover:border-neutral-300'

const searchInputClassName =
  'w-full rounded-md border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 ' +
  'focus:border-neutral-400 focus:bg-white'

const optionRowClassName = (isSelected: boolean): string =>
  'flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs outline-none ' +
  'transition-colors duration-75 ' +
  (isSelected
    ? 'bg-neutral-100 font-medium text-neutral-900'
    : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:bg-neutral-100')

export interface SelectOption<T extends string> {
  value: T
  label: string
}

interface SelectProps<T extends string> {
  /** Выбранное значение — его показывает поле и подсвечивает список. */
  value: T
  options: ReadonlyArray<SelectOption<T>>
  onChange: (value: T) => void
  /**
   * Подпись над полем. Без неё рисуется одно поле: подпись может дать вызывающий код,
   * когда стиль подписи в форме свой (как у остальных полей карты пациента).
   */
  label?: string
  /** Идёт сохранение: поле ждёт ответа и не открывает список. */
  disabled?: boolean
  /**
   * Строка поиска над списком. По умолчанию выключена: коротким спискам (повторение,
   * кассета) поиск только мешает — включают там, где вариантов много.
   */
  searchable?: boolean
}

/**
 * Кастомный селект вместо нативного <select>: поле и выпадающая панель —
 * как у ReminderRepeatPicker, поэтому из него и вырос этот компонент. Список
 * открывается порталом поверх окна (z-[60] — выше оверлея модального окна),
 * чтобы форма не подрезала панель своей прокруткой.
 *
 * Пустой вариант («Не выбрано») — это обычная опция со значением '': отдельной
 * подсказки у компонента нет, потому что значение селекта всегда реально выбрано.
 * Поиск (searchable) фильтрует опции по подписи и по умолчанию выключен.
 */
export default function Select<T extends string>({
  value,
  options,
  onChange,
  label,
  disabled = false,
  searchable = false
}: SelectProps<T>): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  // Поиск фильтрует варианты по подписи; пустой запрос показывает весь список.
  const normalizedQuery = query.trim().toLowerCase()
  const visibleOptions = searchable
    ? options.filter((option) => option.label.toLowerCase().includes(normalizedQuery))
    : options

  // Индекс выбранного среди видимых: поиск мог убрать его из списка — тогда -1,
  // и стрелки начинают с края, а не с середины.
  const selectedIndex = visibleOptions.findIndex((option) => option.value === value)

  const currentLabel =
    options.find((option) => option.value === value)?.label ?? options[0]?.label ?? ''

  // Позиционирование панели у поля при открытии.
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

    // Фокус — в поиск, если он есть: так сразу можно начать набирать; иначе — в список.
    if (searchable) searchInputRef.current?.focus()
    else listRef.current?.focus()
  }, [open, searchable])

  // Закрытие по клику вне панели, Escape и ресайзу окна.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    // Escape перехватываем в фазе захвата: панель лежит поверх модального окна, и его
    // собственный обработчик Escape на window закрыл бы всё окно вместе со списком.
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

  const choose = (index: number, close: boolean): void => {
    const option = visibleOptions[index]
    if (option !== undefined) onChange(option.value)
    if (close) {
      setOpen(false)
      triggerRef.current?.focus()
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
      return
    }
    // Пробел закрывает список только без поиска: в строке поиска он набирает пробел.
    if (event.key === ' ' && !searchable) {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
      return
    }
    if (event.key === 'Tab') {
      setOpen(false)
      return
    }
    let nextIndex: number | null = null
    if (event.key === 'ArrowDown')
      nextIndex = selectedIndex === -1 ? 0 : (selectedIndex + 1) % visibleOptions.length
    else if (event.key === 'ArrowUp')
      nextIndex =
        selectedIndex === -1
          ? visibleOptions.length - 1
          : (selectedIndex - 1 + visibleOptions.length) % visibleOptions.length
    // Home/End листают только список без поиска: в строке поиска они двигают курсор.
    else if (event.key === 'Home' && !searchable) nextIndex = 0
    else if (event.key === 'End' && !searchable) nextIndex = visibleOptions.length - 1
    if (nextIndex !== null && visibleOptions.length > 0) {
      event.preventDefault()
      choose(nextIndex, false)
    }
  }

  const toggleOpen = (): void => {
    if (disabled) return
    if (open) {
      setOpen(false)
      return
    }
    // Каждое открытие начинается с чистого поиска: прошлый запрос уже неактуален.
    setQuery('')
    setOpen(true)
  }

  return (
    <div className="flex w-full flex-col gap-1">
      {label !== undefined && <span className={labelClassName}>{label}</span>}

      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label === undefined ? currentLabel : `${label}: ${currentLabel}`}
        onClick={toggleOpen}
        className={triggerClassName}
      >
        <span className="truncate text-neutral-900">{currentLabel}</span>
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
            aria-label={label ?? 'Выбор значения'}
            onKeyDown={handleKeyDown}
            className="fixed top-0 left-0 z-[60] overflow-hidden rounded-xl border border-neutral-200 bg-white py-1 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.3)]"
          >
            {searchable && (
              <div className="px-1.5 pt-0.5 pb-1">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  autoComplete="off"
                  spellCheck={false}
                  aria-label={label === undefined ? 'Поиск' : `Поиск: ${label}`}
                  placeholder="Поиск…"
                  onChange={(event) => setQuery(event.target.value)}
                  className={searchInputClassName}
                />
              </div>
            )}

            <div
              ref={listRef}
              role="listbox"
              aria-label={label ?? 'Варианты'}
              tabIndex={searchable ? -1 : 0}
              className="max-h-64 overflow-y-auto outline-none"
            >
              {visibleOptions.length === 0 ? (
                <p className="px-3 py-2 text-xs text-neutral-400">Ничего не найдено</p>
              ) : (
                visibleOptions.map((option, index) => {
                  const isSelected = option.value === value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={-1}
                      onClick={() => choose(index, true)}
                      className={optionRowClassName(isSelected)}
                    >
                      <span className="min-w-0 truncate">{option.label}</span>
                      <span
                        aria-hidden="true"
                        className="flex h-3.5 w-3.5 shrink-0 items-center justify-center"
                      >
                        {isSelected && (
                          <svg viewBox="0 0 12 12" className="h-3 w-3 text-neutral-900">
                            <path
                              d="M2.5 6.5 5 9l4.5-6"
                              fill="none"
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="1.4"
                            />
                          </svg>
                        )}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
