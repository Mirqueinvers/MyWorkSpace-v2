import { createPortal } from 'react-dom'
import type { ToastMessage, ToastTone } from '../../lib/toast'

/**
 * Где встаёт плашка: по центру контентной колонки (окно минус правая панель —
 * `w-1/6` в ClockBlock) и чуть ниже навигатора. Числа повторяют чужую разметку,
 * поэтому при её правке их надо пересчитать: 84px = высота titlebar (h-9 в TitleBar,
 * border-b входит в неё) вместе с высотой навигатора (h-12 в Navigator), pt-4 —
 * зазор под навигатором, 16.6667% — ширина правой панели. Центр даёт flex:
 * контейнер растянут по окну, а правый отступ уводит его центр в контентную часть.
 * z-[60] — выше оверлея модального окна (z-50 в PatientEditModal).
 */
const ANCHOR_CLASS =
  'pointer-events-none fixed inset-x-0 top-[84px] z-[60] flex justify-center pt-4 pr-[16.6667%]'

/** Мягкие оттенки: подтверждение — зелёное, ошибка — красная. */
const TONE_CLASSES: Record<ToastTone, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error: 'border-red-200 bg-red-50 text-red-700'
}

/** Иконка чуть насыщеннее текста, чтобы читалась с первого взгляда. */
const ICON_CLASSES: Record<ToastTone, string> = {
  success: 'text-emerald-600',
  error: 'text-red-500'
}

/** Галочка в круге — подтверждение, восклицательный знак — ошибка. */
function ToastIcon({ tone }: { tone: ToastTone }): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className={`h-4 w-4 shrink-0 ${ICON_CLASSES[tone]}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      {tone === 'success' ? (
        <path d="m8.4 12.3 2.5 2.5 4.7-5.2" />
      ) : (
        <>
          <path d="M12 7.6v5.1" />
          <path d="M12 16.4h.01" />
        </>
      )}
    </svg>
  )
}

interface ToastProps {
  /** Сообщение для показа; null — плашка не рендерится. */
  toast: ToastMessage | null
}

/**
 * Всплывающая плашка: короткое подтверждение действия или ошибка. Рисуется порталом
 * в body, чтобы её не обрезали прокручиваемые области родителя: она встаёт по центру
 * рабочей области, чуть ниже навигатора. Клики пропускает насквозь — плашка ничего
 * не перекрывает, а только показывает, что действие прошло.
 */
export default function Toast({ toast }: ToastProps): React.JSX.Element | null {
  if (toast === null) return null

  return createPortal(
    <div className={ANCHOR_CLASS}>
      <div
        role="status"
        aria-live="polite"
        className={
          'toast-in flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium ' +
          'shadow-lg shadow-neutral-900/5 ' +
          TONE_CLASSES[toast.tone]
        }
      >
        <ToastIcon tone={toast.tone} />
        {toast.text}
      </div>
    </div>,
    document.body
  )
}
