import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  SHOULDER_OSTEOPHYTE_POINT_IDS,
  SHOULDER_OSTEOPHYTE_POINT_PLACES,
  SHOULDER_OSTEOPHYTE_SIZES,
  shoulderOsteophyteDescription,
  type ShoulderOsteophyteMarks,
  type ShoulderOsteophyteNote,
  type ShoulderOsteophytePointId,
  type ShoulderOsteophyteSize
} from './description/osteophytes'
import MarkerSelect from '../../../ui/MarkerSelect'
import shoulderImage from '../../../../assets/shoulder/plech.jpg'

interface ShoulderOsteophytesModalProps {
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

interface ShoulderOsteophyteMarker {
  point: ShoulderOsteophytePointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /** The glenoid list opens outwards and the head list inwards, as in the joint surfaces window. */
  align: 'start' | 'end'
}

const EMPTY_MARKS: ShoulderOsteophyteMarks = {
  rightGlenoidLowerEdge: null,
  rightHumeralHeadLowerMedial: null,
  leftGlenoidLowerEdge: null,
  leftHumeralHeadLowerMedial: null
}

// The glenoid marker is the lower-medial point of the joint surfaces window, kept where it is; the head
// edge sits one centimetre lateral to it, on its height. The left half is the same shot mirrored, so its
// anchors are the right ones flipped.
const RIGHT_SHOULDER_MARKERS: readonly ShoulderOsteophyteMarker[] = [
  {
    point: 'rightGlenoidLowerEdge',
    label: 'Нижний край суставной впадины лопатки правого плечевого сустава',
    position: 'top-[calc(50%_+_1cm)] left-[calc(50%_-_0.45cm)]',
    align: 'end'
  },
  {
    point: 'rightHumeralHeadLowerMedial',
    label: 'Нижне-медиальный край головки правой плечевой кости',
    position: 'top-[calc(50%_+_0.6cm)] left-[calc(50%_-_1.75cm)]',
    align: 'start'
  }
]

const LEFT_SHOULDER_MARKERS: readonly ShoulderOsteophyteMarker[] = [
  {
    point: 'leftGlenoidLowerEdge',
    label: 'Нижний край суставной впадины лопатки левого плечевого сустава',
    position: 'top-[calc(50%_+_1cm)] left-[calc(50%_+_0.45cm)]',
    align: 'start'
  },
  {
    point: 'leftHumeralHeadLowerMedial',
    label: 'Нижне-медиальный край головки левой плечевой кости',
    position: 'top-[calc(50%_+_0.6cm)] left-[calc(50%_+_1.75cm)]',
    align: 'end'
  }
]

export default function ShoulderOsteophytesModal({
  onAddText,
  onClose
}: ShoulderOsteophytesModalProps): React.JSX.Element {
  const [marks, setMarks] = useState<ShoulderOsteophyteMarks>(EMPTY_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setMark = (point: ShoulderOsteophytePointId, size: ShoulderOsteophyteSize | null): void => {
    setMarks((current) => ({ ...current, [point]: size }))
  }

  const hasDescribedPoints = SHOULDER_OSTEOPHYTE_POINT_IDS.some((point) => marks[point] !== null)

  const addDescription = (): void => {
    const notes = SHOULDER_OSTEOPHYTE_POINT_IDS.flatMap((point): ShoulderOsteophyteNote[] => {
      const size = marks[point]
      return size === null ? [] : [{ ...SHOULDER_OSTEOPHYTE_POINT_PLACES[point], size }]
    })

    const text = shoulderOsteophyteDescription(notes)
    if (text.length === 0) return

    onAddText(text)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Остеофиты плечевых суставов"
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

          {/* The left half is the same shot mirrored, so the right shoulder stands next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого плечевого сустава"
              className={`${imageClassName} -scale-x-100 border-r border-neutral-200`}
              style={{ backgroundImage: `url(${shoulderImage})` }}
            />
            {RIGHT_SHOULDER_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={SHOULDER_OSTEOPHYTE_SIZES}
                value={marks[point]}
                onChange={(size) => setMark(point, size)}
                className={position}
                align={align}
              />
            ))}
          </div>

          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого плечевого сустава"
              className={imageClassName}
              style={{ backgroundImage: `url(${shoulderImage})` }}
            />
            {LEFT_SHOULDER_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={SHOULDER_OSTEOPHYTE_SIZES}
                value={marks[point]}
                onChange={(size) => setMark(point, size)}
                className={position}
                align={align}
              />
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
