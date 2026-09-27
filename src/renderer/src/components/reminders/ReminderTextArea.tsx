import { useEffect, useRef, useState } from 'react'

/** Высота строки (text-xs + leading-4 = 16px). */
const ROW_HEIGHT = 16
/** py-1 (по 4px сверху и снизу). */
const PADDING_Y = 8
/** border (по 1px сверху и снизу). */
const BORDER_Y = 2
const MIN_ROWS = 1
/** Во сколько строк разворачивается поле при фокусе. */
const FOCUSED_ROWS = 3
/** Предел авторасширения под длинный текст. */
const MAX_ROWS = 10
/** Длительность плавного раскрытия/сворачивания, мс. */
const ANIMATION_DURATION = 260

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

function easeOutCubic(value: number): number {
  return 1 - Math.pow(1 - value, 3)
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
  const animationFrameRef = useRef<number | null>(null)

  const stopHeightAnimation = (): void => {
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
  }

  // Не даём анимации «дожить» до размонтирования.
  useEffect(() => stopHeightAnimation, [])

  // Подгоняем высоту под содержимое.
  useEffect(() => {
    const element = textareaRef.current
    if (element === null) return

    const focusChanged = focused !== prevFocusedRef.current
    prevFocusedRef.current = focused

    // При смене фокуса останавливаем предыдущую анимацию.
    if (focusChanged) stopHeightAnimation()

    // Пока идёт анимация раскрытия, набор текста её не прерывает.
    if (focused && !focusChanged && animationFrameRef.current !== null) return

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
      element.style.height = `${targetHeight}px`
      return
    }

    // Раскрытие/сворачивание анимируем вручную по кадрам — плавно и предсказуемо.
    const fromHeight = currentHeight
    const toHeight = targetHeight
    const startTime = performance.now()

    const tick = (now: number): void => {
      const progress = Math.min(1, (now - startTime) / ANIMATION_DURATION)
      const eased = easeOutCubic(progress)
      const nextHeight = Math.round(fromHeight + (toHeight - fromHeight) * eased)
      element.style.transition = 'none'
      element.style.height = `${nextHeight}px`
      if (progress < 1) {
        animationFrameRef.current = window.requestAnimationFrame(tick)
      } else {
        animationFrameRef.current = null
        element.style.height = `${toHeight}px`
      }
    }

    element.style.transition = 'none'
    animationFrameRef.current = window.requestAnimationFrame(tick)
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
      className="no-scrollbar w-full resize-none overflow-y-auto rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs leading-4 wrap-break-word text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-500"
    />
  )
}
