import { useCallback, useEffect, useRef, useState } from 'react'

/** Сколько плашка висит на экране, если не пришло новое сообщение. */
export const TOAST_DURATION_MS = 2000

export type ToastTone = 'success' | 'error'

export interface ToastMessage {
  tone: ToastTone
  text: string
}

export interface ToastController {
  /** Текущее сообщение или null, если показывать нечего. */
  toast: ToastMessage | null
  /** Показать плашку: повторный вызов перезапускает отсчёт автоскрытия. */
  showToast: (message: ToastMessage) => void
}

/**
 * Состояние всплывающей плашки (см. components/Toast.tsx): одно сообщение на экран,
 * само гаснет через durationMs. Таймер живёт здесь, а не в компоненте, поэтому любое
 * действие (копирование, сохранение) показывает плашку одной строкой и не думает
 * о том, когда её убирать.
 */
export function useToast(durationMs: number = TOAST_DURATION_MS): ToastController {
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const timerRef = useRef<number | null>(null)

  // Уходим со страницы — гасим таймер, чтобы он не дёргал состояние снятого компонента.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const showToast = useCallback(
    (message: ToastMessage): void => {
      setToast(message)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        setToast(null)
      }, durationMs)
    },
    [durationMs]
  )

  return { toast, showToast }
}
