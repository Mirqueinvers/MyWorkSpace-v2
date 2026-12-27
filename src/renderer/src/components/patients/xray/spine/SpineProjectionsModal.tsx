import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  SPINE_SECTION_PROJECTIONS,
  spineProjectionPreamble,
  type SpineProjection
} from './description/projection'
import type { SpineSection } from './section'

interface SpineProjectionsModalProps {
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
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

const groupCaptionClassName = 'text-xs font-medium text-neutral-600'

const choiceButtonClassName = (isPicked: boolean): string =>
  'max-w-full cursor-pointer rounded-md border px-3 py-1.5 text-sm leading-tight ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

export default function SpineProjectionsModal({
  section,
  onAddText,
  onClose
}: SpineProjectionsModalProps): React.JSX.Element {
  const projections = SPINE_SECTION_PROJECTIONS[section]
  const [projection, setProjection] = useState<SpineProjection>(projections[0])
  const captionId = useId()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const addDescription = (): void => {
    // The shot opens a new part of the protocol, so its sentence starts one blank line below the text.
    onAddText(`\n${spineProjectionPreamble(section, projection)}`)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Проекции"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-sm flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание проекций в текстовое поле"
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <span className="mx-auto text-sm font-medium text-neutral-700">Проекции</span>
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

        <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
          <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1.5">
            <span id={captionId} className={groupCaptionClassName}>
              Проекции
            </span>
            <div className="flex flex-wrap gap-1.5">
              {projections.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === projection}
                  onClick={() => setProjection(option)}
                  className={choiceButtonClassName(option === projection)}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
