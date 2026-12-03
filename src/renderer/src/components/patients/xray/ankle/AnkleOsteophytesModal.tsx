import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ANKLE_OSTEOPHYTE_POINT_IDS,
  ANKLE_OSTEOPHYTE_POINT_PLACES,
  ANKLE_OSTEOPHYTE_SIZES,
  ankleOsteophyteDescription,
  type AnkleOsteophyteMarks,
  type AnkleOsteophyteNote,
  type AnkleOsteophytePointId,
  type AnkleOsteophyteSize
} from './description/osteophytes'
import MarkerSelect from '../../../ui/MarkerSelect'
import ankleImage from '../../../../assets/ankle/gst.jpg'

interface AnkleOsteophytesModalProps {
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

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

const imageClassName = 'h-full bg-neutral-100 bg-cover bg-center bg-no-repeat'

interface AnkleOsteophyteMarker {
  point: AnkleOsteophytePointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
}

const EMPTY_ANKLE_OSTEOPHYTE_MARKS: AnkleOsteophyteMarks = {
  rightLateral: null,
  rightMedial: null,
  leftMedial: null,
  leftLateral: null
}

// The markers sit exactly where the joint space window puts its points, so the same malleolus carries
// both marks.
const RIGHT_ANKLE_MARKERS: readonly AnkleOsteophyteMarker[] = [
  {
    point: 'rightLateral',
    label: 'Краевой остеофит латеральной лодыжки правого голеностопного сустава',
    position: 'top-[calc(50%_-_0.3cm)] left-[calc(50%_-_1.5cm)]'
  },
  {
    point: 'rightMedial',
    label: 'Краевой остеофит медиальной лодыжки правого голеностопного сустава',
    position: 'top-[calc(50%_-_0.1cm)] left-[calc(50%_+_2.2cm)]'
  }
]

const LEFT_ANKLE_MARKERS: readonly AnkleOsteophyteMarker[] = [
  {
    point: 'leftMedial',
    label: 'Краевой остеофит медиальной лодыжки левого голеностопного сустава',
    position: 'top-[calc(50%_-_0.1cm)] left-[calc(50%_-_2.2cm)]'
  },
  {
    point: 'leftLateral',
    label: 'Краевой остеофит латеральной лодыжки левого голеностопного сустава',
    position: 'top-[calc(50%_-_0.3cm)] left-[calc(50%_+_1.5cm)]'
  }
]

export default function AnkleOsteophytesModal({
  onAddText,
  onClose
}: AnkleOsteophytesModalProps): React.JSX.Element {
  const [osteophytes, setOsteophytes] = useState<AnkleOsteophyteMarks>(EMPTY_ANKLE_OSTEOPHYTE_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setPointDescription = (
    point: AnkleOsteophytePointId,
    description: AnkleOsteophyteSize | null
  ): void => {
    setOsteophytes((current) => ({ ...current, [point]: description }))
  }

  const hasDescribedPoints = ANKLE_OSTEOPHYTE_POINT_IDS.some((point) => osteophytes[point] !== null)

  const addDescription = (): void => {
    const notes = ANKLE_OSTEOPHYTE_POINT_IDS.flatMap((point): AnkleOsteophyteNote[] => {
      const description = osteophytes[point]
      return description === null ? [] : [{ ...ANKLE_OSTEOPHYTE_POINT_PLACES[point], description }]
    })

    const text = ankleOsteophyteDescription(notes)
    if (text.length === 0) return

    onAddText(text)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Остеофиты голеностопных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание остеофитов в текстовое поле"
            disabled={!hasDescribedPoints}
            onClick={addDescription}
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

        <div className="relative flex min-h-0 flex-1">
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Mirrored copy of the same shot: the right ankle next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого голеностопного сустава"
              className={`${imageClassName} -scale-x-100`}
              style={{ backgroundImage: `url(${ankleImage})` }}
            />
            {RIGHT_ANKLE_MARKERS.map(({ point, label, position }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ANKLE_OSTEOPHYTE_SIZES}
                value={osteophytes[point]}
                onChange={(description) => setPointDescription(point, description)}
                className={position}
              />
            ))}
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого голеностопного сустава"
              className={`${imageClassName} border-l border-neutral-200`}
              style={{ backgroundImage: `url(${ankleImage})` }}
            />
            {LEFT_ANKLE_MARKERS.map(({ point, label, position }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ANKLE_OSTEOPHYTE_SIZES}
                value={osteophytes[point]}
                onChange={(description) => setPointDescription(point, description)}
                className={position}
              />
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
