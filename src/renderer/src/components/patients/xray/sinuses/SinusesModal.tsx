import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  MAXILLARY_SINUS_SIDES,
  maxillarySinusDescription,
  type MaxillarySinusMark,
  type MaxillarySinusMarks,
  type MaxillarySinusSide
} from './description/maxillary'
import MaxillarySinusMarker from './MaxillarySinusMarker'
import sinusesImage from '../../../../assets/sinuses/ppn.jpg'

interface SinusesModalProps {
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
  'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-sky-700'

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

const EMPTY_MAXILLARY_SINUS_MARKS: MaxillarySinusMarks = { right: null, left: null }

// 2 cm below the centre of the frame and 3 cm outwards from it. A direct view shows the patient's
// right sinus on the left of the picture, hence the mirrored anchors; the list grows outwards, away
// from the centre, so the two panels never meet.
const rightMaxillarySinusPosition = 'top-[calc(50%_+_2cm)] left-[calc(50%_-_3cm)]'
const leftMaxillarySinusPosition = 'top-[calc(50%_+_2cm)] left-[calc(50%_+_3cm)]'

export default function SinusesModal({ onAddText, onClose }: SinusesModalProps): React.JSX.Element {
  const [maxillarySinuses, setMaxillarySinuses] = useState(EMPTY_MAXILLARY_SINUS_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setMaxillarySinus = (side: MaxillarySinusSide, mark: MaxillarySinusMark | null): void => {
    setMaxillarySinuses((current) => ({ ...current, [side]: mark }))
  }

  const description = maxillarySinusDescription(maxillarySinuses)

  const hasAnyMark = MAXILLARY_SINUS_SIDES.some((side) => maxillarySinuses[side] !== null)

  const addDescription = (): void => {
    if (description === '') return
    onAddText(description)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Пазухи"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание пазух в текстовое поле"
            title={
              description !== ''
                ? undefined
                : hasAnyMark
                  ? 'Описание этой отметки пока не составлено'
                  : 'Отметьте пазухи, чтобы добавить описание'
            }
            onClick={addDescription}
            disabled={description === ''}
            className={`mr-auto ${addButtonClassName}`}
          >
            Добавить
          </button>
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

        {/* The frame is wider than the picture (≈1.59 against 1.5), so the picture is covered instead
            of contained: it fills the frame edge to edge and is cropped a little at the top and
            bottom. */}
        <div className="relative min-h-0 flex-1">
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>
          <div
            role="img"
            aria-label="Рентгенограмма придаточных пазух носа в прямой проекции"
            className="h-full w-full bg-neutral-100 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${sinusesImage})` }}
          />
          <MaxillarySinusMarker
            label="Верхнечелюстная пазуха справа"
            value={maxillarySinuses.right}
            onChange={(mark) => setMaxillarySinus('right', mark)}
            className={rightMaxillarySinusPosition}
            align="end"
          />
          <MaxillarySinusMarker
            label="Верхнечелюстная пазуха слева"
            value={maxillarySinuses.left}
            onChange={(mark) => setMaxillarySinus('left', mark)}
            className={leftMaxillarySinusPosition}
            align="start"
          />
        </div>
      </div>
    </div>,
    document.body
  )
}
