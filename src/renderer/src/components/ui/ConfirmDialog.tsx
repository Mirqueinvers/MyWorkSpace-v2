import { useEffect } from 'react'
import { createPortal } from 'react-dom'

/**
 * z-[60] — выше оверлея модального окна, из которого диалог вызывается (z-50
 * в PatientFormModal): подтверждение удаления показывается поверх формы пациента.
 */
const OVERLAY_CLASS = 'fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4'

const cancelButtonClassName =
  'rounded-md px-3 py-1.5 text-sm font-medium text-neutral-600 outline-none transition-colors ' +
  'duration-100 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:opacity-40'

/** Разрушительное действие — красное: его цвет отличает подтверждение отмены от «ОК». */
const confirmButtonClassName =
  'rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-red-300 ' +
  'disabled:cursor-default disabled:opacity-60'

interface ConfirmDialogProps {
  /** Заголовок окна: короткий вопрос, например «Удалить пациента?». */
  title: string
  /** Пояснение под заголовком: что именно произойдёт и можно ли это отменить. */
  text: string
  /** Подпись кнопки подтверждения: называет действие, а не «ОК». */
  confirmLabel: string
  /** Подпись подтверждения, пока действие выполняется. */
  pendingLabel: string
  /** Действие выполняется: кнопки и Escape ждут ответа, чтобы не отправить его дважды. */
  pending: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Окно подтверждения необратимого действия (удаление пациента). Действие выполняет
 * вызывающий код: диалог только спрашивает, а ответ отдаёт через onConfirm/onCancel —
 * поэтому он же подходит и для других «удалить» в приложении.
 *
 * Пока действие выполняется (pending), закрыть окно нельзя: Escape и обе кнопки
 * ждут ответа main, иначе пользователь закрыл бы диалог и не увидел ошибку.
 */
export default function ConfirmDialog({
  title,
  text,
  confirmLabel,
  pendingLabel,
  pending,
  onConfirm,
  onCancel
}: ConfirmDialogProps): React.JSX.Element {
  // Escape отменяет действие — как в остальных модальных окнах приложения.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !pending) onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onCancel, pending])

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      className={OVERLAY_CLASS}
      onClick={() => {
        if (!pending) onCancel()
      }}
    >
      <div
        className="flex max-h-full w-full max-w-sm flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="shrink-0 border-b border-neutral-100 px-4 py-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-neutral-800">{title}</h3>
        </header>

        <p className="px-4 py-3 text-sm leading-relaxed text-neutral-700">{text}</p>

        <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-neutral-100 px-4 py-3">
          {/* Фокус достаётся «Отмене»: необратимое действие не должно срабатывать по
              случайному Enter сразу после открытия окна. */}
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            disabled={pending}
            className={cancelButtonClassName}
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={confirmButtonClassName}
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </footer>
      </div>
    </div>,
    document.body
  )
}
