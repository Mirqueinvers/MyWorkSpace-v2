import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

const labelClassName = 'text-[0.62rem] leading-none text-neutral-500'
const triggerClassName =
  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-neutral-300 ' +
  'bg-white px-2 py-1 text-xs outline-none transition-colors duration-100 ' +
  'placeholder:text-neutral-400 hover:border-neutral-400 focus-visible:border-neutral-500'

const optionRowClassName = (isSelected: boolean): string =>
  'flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs outline-none ' +
  'transition-colors duration-75 ' +
  (isSelected
    ? 'bg-neutral-100 font-medium text-neutral-900'
    : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:bg-neutral-100')

interface ReminderRepeatPickerProps<T extends string> {
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange: (value: T) => void
}

/**
 * Кастомный селект «Повторять» вместо нативного <select>.
 * Открывается такой же аккуратной панелью, как выбор времени.
 */
export default function ReminderRepeatPicker<T extends string>({
  value,
  options,
  onChange
}: ReminderRepeatPickerProps<T>): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  )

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

    listRef.current?.focus()
  }, [open])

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

  const choose = (index: number, close: boolean): void => {
    const option = options[index]
    if (option !== undefined) onChange(option.value)
    if (close) {
      setOpen(false)
      triggerRef.current?.focus()
    }
  }

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Enter' || event.key === ' ') {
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
    if (event.key === 'ArrowDown') nextIndex = (selectedIndex + 1) % options.length
    else if (event.key === 'ArrowUp')
      nextIndex = (selectedIndex - 1 + options.length) % options.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = options.length - 1
    if (nextIndex !== null) {
      event.preventDefault()
      choose(nextIndex, false)
    }
  }

  const currentLabel =
    options.find((option) => option.value === value)?.label ?? options[0]?.label ?? ''

  return (
    <div className="flex w-full flex-col gap-1">
      <span className={labelClassName}>Повторять</span>

      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Повторять: ${currentLabel}`}
        onClick={() => setOpen((current) => !current)}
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
            aria-label="Повторение напоминания"
            className="fixed top-0 left-0 z-50 overflow-hidden rounded-xl border border-neutral-200 bg-white py-1 shadow-[0_16px_40px_-16px_rgb(0_0_0_/_0.3)]"
          >
            <div
              ref={listRef}
              role="listbox"
              aria-label="Повторять"
              tabIndex={0}
              onKeyDown={handleListKeyDown}
              className="max-h-64 overflow-y-auto outline-none"
            >
              {options.map((option, index) => {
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
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
