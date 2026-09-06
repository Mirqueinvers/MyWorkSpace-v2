import { useEffect, useRef, useState } from 'react'

/** Высота строки (text-xs + leading-4 = 16px). */
const ROW_HEIGHT = 16
/** py-1 (по 4px сверху и снизу). */
const PADDING_Y = 8
/** border (по 1px сверху и снизу). */
const BORDER_Y = 2
const MIN_ROWS = 1
/** Во сколько строк плавно разворачивается поле при фокусе. */
const FOCUSED_ROWS = 3
/** Предел авторасширения под длинный текст. */
const MAX_ROWS = 10

function heightForRows(rows: number): number {
  return rows * ROW_HEIGHT + PADDING_Y + BORDER_Y
}

function clampRows(value: number): number {
  return Math.max(MIN_ROWS, Math.min(value, MAX_ROWS))
}

/** Считает реальное число строк контента (с учётом переносов), не трогая видимую высоту. */
function measureRows(element: HTMLTextAreaElement): number {
  const previousTransition = element.style.transition
  const previousHeight = element.offsetHeight
  element.style.transition = 'none'
  element.style.height = `${PADDING_Y + BORDER_Y}px`
  const contentRows = clampRows(
    Math.max(1, Math.round((element.scrollHeight - PADDING_Y) / ROW_HEIGHT))
  )
  element.style.height = `${previousHeight}px`
  element.style.transition = previousTransition
  return contentRows
}

interface ReminderTextAreaProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
  /** Enter без Shift отправляет форму (как раньше у обычного input). */
  onSubmit?: () => void
}

/** Авторастущее поле текста напоминания: при фокусе плавно разворачивается вниз. */
export default function ReminderTextArea({
  value,
  onChange,
  placeholder,
  maxLength,
  onSubmit
}: ReminderTextAreaProps): React.JSX.Element {
  const [focused, setFocused] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const prevFocusedRef = useRef(false)

  // Подгоняем высоту под содержимое.
  useEffect(() => {
    const element = textareaRef.current
    if (element === null) return

    const focusChanged = focused !== prevFocusedRef.current
    prevFocusedRef.current = focused

    const currentHeight = element.offsetHeight
    const overflows = element.scrollHeight > element.clientHeight + 1
    let targetHeight: number | null = null

    if (overflows) {
      // Текст не помещается: узнаём точное число строк и подстраиваем высоту.
      const rows = measureRows(element)
      targetHeight = heightForRows(focused ? Math.max(FOCUSED_ROWS, rows) : rows)
    } else if (focusChanged) {
      if (focused) {
        // Раскрытие: минимум FOCUSED_ROWS строк.
        const minimum = heightForRows(FOCUSED_ROWS)
        if (currentHeight + 0.5 < minimum) targetHeight = minimum
      } else {
        // Сворачивание: высота по содержимому (пустое поле — одна строка).
        const rows = measureRows(element)
        targetHeight = heightForRows(rows)
      }
    } else if (focused && currentHeight + 0.5 < heightForRows(FOCUSED_ROWS)) {
      // Редкий случай: поле ещё не успело раскрыться, а текст уже вводят.
      targetHeight = heightForRows(FOCUSED_ROWS)
    }

    if (targetHeight === null) return
    if (Math.abs(currentHeight - targetHeight) < 0.5) return

    if (focused && !focusChanged) {
      // Рост при наборе — мгновенно, без «заиканий» на каждую букву.
      const transition = element.style.transition
      element.style.transition = 'none'
      element.style.height = `${targetHeight}px`
      element.style.transition = transition
      return
    }

    // Раскрытие/сворачивание по фокусу анимируем со следующего кадра,
    // чтобы CSS-переход точно «поймал» начало движения.
    const frameId = window.requestAnimationFrame(() => {
      element.style.height = `${targetHeight}px`
    })
    return () => window.cancelAnimationFrame(frameId)
  }, [focused, value])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault()
      onSubmit?.()
    }
  }

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onKeyDown={handleKeyDown}
      placeholder={placeholder}
      maxLength={maxLength}
      rows={MIN_ROWS}
      aria-label="Текст напоминания"
      style={{ height: heightForRows(MIN_ROWS) }}
      className="no-scrollbar w-full resize-none overflow-y-auto rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs leading-4 break-words text-neutral-900 outline-none transition-[height] duration-300 ease-[cubic-bezier(0.33,1,0.68,1)] placeholder:text-neutral-400 focus:border-neutral-500"
    />
  )
}
