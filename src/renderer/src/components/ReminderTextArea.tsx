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

  // Подгоняем высоту под содержимое. Изменение высоты анимируется через CSS-переход.
  useEffect(() => {
    const element = textareaRef.current
    if (element === null) return

    const previousHeight = element.offsetHeight
    const previousTransition = element.style.transition

    // Меряем реальную высоту контента: временно сжимаем поле без анимации.
    element.style.transition = 'none'
    element.style.height = `${PADDING_Y + BORDER_Y}px`
    const contentRows = clampRows(
      Math.max(1, Math.round((element.scrollHeight - PADDING_Y) / ROW_HEIGHT))
    )
    element.style.height = `${previousHeight}px`
    element.style.transition = previousTransition

    const targetRows = focused ? Math.max(FOCUSED_ROWS, contentRows) : contentRows
    const targetHeight = heightForRows(targetRows)
    if (Math.abs(previousHeight - targetHeight) < 0.5) return

    // Меняем высоту в следующем кадре — тогда CSS-переход успевает «поймать» анимацию.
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
      className="no-scrollbar w-full resize-none overflow-y-auto rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs leading-4 break-words text-neutral-900 outline-none transition-[height] duration-200 ease-out placeholder:text-neutral-400 focus:border-neutral-500"
    />
  )
}
