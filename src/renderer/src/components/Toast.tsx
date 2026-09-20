import { createPortal } from 'react-dom'
import type { ToastMessage, ToastTone } from '../lib/toast'

const TONE_CLASSES: Record<ToastTone, string> = {
  success: 'bg-neutral-900 text-white',
  error: 'bg-red-600 text-white'
}

interface ToastProps {
  /** Сообщение для показа; null — плашка не рендерится. */
  toast: ToastMessage | null
}

/**
 * Всплывающая плашка сверху по центру окна: короткое подтверждение действия или ошибка.
 * Рисуется порталом в body, чтобы её не обрезали прокручиваемые области родителя, и
 * смещена ниже кастомного заголовка окна (app-region-drag, h-9 + border в TitleBar).
 * Клики пропускает насквозь: плашка не мешает работе с тем, что под ней.
 */
export default function Toast({ toast }: ToastProps): React.JSX.Element | null {
  if (toast === null) return null

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={
        'pointer-events-none fixed left-1/2 top-12 z-50 -translate-x-1/2 rounded-lg px-3.5 py-2 ' +
        'text-sm font-medium shadow-lg ' +
        TONE_CLASSES[toast.tone]
      }
    >
      {toast.text}
    </div>,
    document.body
  )
}
