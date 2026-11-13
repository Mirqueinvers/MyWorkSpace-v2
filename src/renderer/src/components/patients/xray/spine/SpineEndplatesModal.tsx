import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ENDPLATE_DESCRIPTIONS,
  ENDPLATE_SEVERITIES,
  type EndplateSeverity
} from './description/endplates'
import { THORACOLUMBOSACRAL_VERTEBRAE, vertebraClassName } from './vertebrae'

interface SpineEndplatesModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

// The four long labels share one row, so they get a smaller font and a tighter horizontal padding.
const severityButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 rounded-md border px-2 py-2 text-xs leading-tight font-medium outline-none ' +
  'transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

export default function SpineEndplatesModal({
  onAddText,
  onClose
}: SpineEndplatesModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [severity, setSeverity] = useState<EndplateSeverity>('Норма')

  const description = ENDPLATE_DESCRIPTIONS[severity]

  // The norm has no level to point at, so the scheme stays a grey reference.
  const isNorm = severity === 'Норма'

  const addDescription = (): void => {
    if (description === undefined) return

    onAddText(description)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Замыкательные пластинки"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание замыкательных пластинок в текстовое поле"
            disabled={description === undefined}
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <span className="mx-auto text-sm font-medium text-neutral-700">
            Замыкательные пластинки
          </span>
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            onClick={onClose}
            className={closeButtonClassName}
          >
            ✕
          </button>
        </header>

        <div className="flex min-h-0 flex-1">
          <div className="no-scrollbar flex min-h-0 w-2/3 flex-col gap-3 overflow-y-auto border-r border-neutral-100 p-4">
            <div role="group" aria-label="Степень выраженности изменений" className="flex gap-2">
              {ENDPLATE_SEVERITIES.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === severity}
                  onClick={() => setSeverity(option)}
                  className={severityButtonClassName(option === severity)}
                >
                  {option}
                </button>
              ))}
            </div>

            {description === undefined && (
              <p className="text-xs leading-snug text-neutral-500">
                Описание для этой степени пока не добавлено.
              </p>
            )}
          </div>

          <div className="no-scrollbar flex min-h-0 w-1/3 flex-col gap-1 overflow-y-auto p-4">
            {THORACOLUMBOSACRAL_VERTEBRAE.map((vertebra) => (
              <button
                key={vertebra.label}
                type="button"
                disabled={isNorm}
                className={vertebraClassName(vertebra, isNorm ? 'dimmed' : 'normal', 'compact')}
              >
                {vertebra.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
