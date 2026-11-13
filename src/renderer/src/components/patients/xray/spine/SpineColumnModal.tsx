import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { spineColumnDescription } from './description/column'
import { SPINE_LEVELS, type SpineSection } from './section'
import { vertebraClassName } from './vertebrae'

interface SpineColumnModalProps {
  section: SpineSection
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

export default function SpineColumnModal({
  section,
  onAddText,
  onClose
}: SpineColumnModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const vertebrae = SPINE_LEVELS[section].column

  const [picked, setPicked] = useState<readonly number[]>([])

  const rangeStart = picked.length === 2 ? Math.min(picked[0], picked[1]) : null
  const rangeEnd = picked.length === 2 ? Math.max(picked[0], picked[1]) : null

  // First click sets one end of the range, second click closes it; a further click starts over.
  const pickVertebra = (index: number): void => {
    setPicked((current) => (current.length === 1 ? [current[0], index] : [index]))
  }

  const addDescription = (): void => {
    if (rangeStart === null || rangeEnd === null) return

    // This modal announces a new section, so its sentence starts one blank line below the text.
    onAddText(
      `\n${spineColumnDescription(section, vertebrae[rangeStart].label, vertebrae[rangeEnd].label)}`
    )
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Позвоночный столб"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-xs flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание уровня визуализации в текстовое поле"
            disabled={rangeStart === null}
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <span className="mx-auto text-sm font-medium text-neutral-700">Позвоночный столб</span>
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

        <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
          {vertebrae.map((vertebra, index) => {
            const isPicked = picked.includes(index)
            const isVisualized =
              rangeStart === null || (rangeEnd !== null && index >= rangeStart && index <= rangeEnd)

            return (
              <button
                key={vertebra.label}
                type="button"
                aria-pressed={isPicked}
                onClick={() => pickVertebra(index)}
                className={vertebraClassName(
                  vertebra,
                  isPicked ? 'picked' : isVisualized ? 'normal' : 'dimmed'
                )}
              >
                {vertebra.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>,
    document.body
  )
}
