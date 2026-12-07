import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ELBOW_OSTEOPHYTE_POINT_IDS,
  ELBOW_OSTEOPHYTE_POINT_PLACES,
  ELBOW_OSTEOPHYTE_SIZES,
  elbowOsteophyteDescription,
  type ElbowOsteophyteMarks,
  type ElbowOsteophyteNote,
  type ElbowOsteophytePointId,
  type ElbowOsteophyteSize
} from './description/osteophytes'
import MarkerSelect from '../../../ui/MarkerSelect'
import elbowImage from '../../../../assets/elbow/lokt.jpg'

interface ElbowOsteophytesModalProps {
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

interface ElbowOsteophyteMarker {
  point: ElbowOsteophytePointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /** The list opens away from the partner marker, which sits a centimetre above or below. */
  align: 'start' | 'end'
}

const EMPTY_ELBOW_OSTEOPHYTE_MARKS: ElbowOsteophyteMarks = {
  rightHumeralMedial: null,
  rightHumeralLateral: null,
  rightUlnarMedial: null,
  rightRadialLateral: null,
  leftHumeralMedial: null,
  leftHumeralLateral: null,
  leftUlnarMedial: null,
  leftRadialLateral: null
}

/**
 * The anchors are the ones of the joint surfaces window moved a centimetre away from the joint line:
 * the humeral edge sits a centimetre above its articulation point, the ulnar and the radial edges one
 * centimetre below it. The left half is the mirrored shot, so its anchors are the right ones flipped.
 */
const RIGHT_ELBOW_OSTEOPHYTE_MARKERS: readonly ElbowOsteophyteMarker[] = [
  {
    point: 'rightHumeralMedial',
    label: 'Правая точка остеофита медиального края суставной поверхности плечевой кости',
    position: `top-[calc(50%_+_1.5cm)] left-[calc(50%_+_1cm)]`,
    align: 'start'
  },
  {
    point: 'rightHumeralLateral',
    label: 'Правая точка остеофита латерального края суставной поверхности плечевой кости',
    position: `top-[calc(50%_+_1.95cm)] left-[calc(50%_-_1.7cm)]`,
    align: 'end'
  },
  {
    point: 'rightUlnarMedial',
    label: 'Правая точка остеофита медиального края суставной поверхности локтевой кости',
    position: `top-[calc(50%_+_3.5cm)] left-[calc(50%_+_1cm)]`,
    align: 'start'
  },
  {
    point: 'rightRadialLateral',
    label: 'Правая точка остеофита латерального края суставной поверхности лучевой кости',
    position: `top-[calc(50%_+_3.95cm)] left-[calc(50%_-_1.7cm)]`,
    align: 'end'
  }
]

const LEFT_ELBOW_OSTEOPHYTE_MARKERS: readonly ElbowOsteophyteMarker[] = [
  {
    point: 'leftHumeralMedial',
    label: 'Левая точка остеофита медиального края суставной поверхности плечевой кости',
    position: `top-[calc(50%_+_1.5cm)] left-[calc(50%_-_1cm)]`,
    align: 'end'
  },
  {
    point: 'leftHumeralLateral',
    label: 'Левая точка остеофита латерального края суставной поверхности плечевой кости',
    position: `top-[calc(50%_+_1.95cm)] left-[calc(50%_+_1.7cm)]`,
    align: 'start'
  },
  {
    point: 'leftUlnarMedial',
    label: 'Левая точка остеофита медиального края суставной поверхности локтевой кости',
    position: `top-[calc(50%_+_3.5cm)] left-[calc(50%_-_1cm)]`,
    align: 'end'
  },
  {
    point: 'leftRadialLateral',
    label: 'Левая точка остеофита латерального края суставной поверхности лучевой кости',
    position: `top-[calc(50%_+_3.95cm)] left-[calc(50%_+_1.7cm)]`,
    align: 'start'
  }
]

export default function ElbowOsteophytesModal({
  onAddText,
  onClose
}: ElbowOsteophytesModalProps): React.JSX.Element {
  const [osteophytes, setOsteophytes] = useState<ElbowOsteophyteMarks>(EMPTY_ELBOW_OSTEOPHYTE_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setPointDescription = (
    point: ElbowOsteophytePointId,
    description: ElbowOsteophyteSize | null
  ): void => {
    setOsteophytes((current) => ({ ...current, [point]: description }))
  }

  const hasDescribedPoints = ELBOW_OSTEOPHYTE_POINT_IDS.some((point) => osteophytes[point] !== null)

  const addDescription = (): void => {
    const notes = ELBOW_OSTEOPHYTE_POINT_IDS.flatMap((point): ElbowOsteophyteNote[] => {
      const description = osteophytes[point]
      return description === null ? [] : [{ ...ELBOW_OSTEOPHYTE_POINT_PLACES[point], description }]
    })

    const text = elbowOsteophyteDescription(notes)
    if (text.length === 0) return

    onAddText(text)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Остеофиты локтевых суставов"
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

          {/* The two halves show the same shot; the first one is mirrored, so the elbows face each other. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого локтевого сустава"
              className={`${imageClassName} -scale-x-100`}
              style={{ backgroundImage: `url(${elbowImage})` }}
            />
            {RIGHT_ELBOW_OSTEOPHYTE_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ELBOW_OSTEOPHYTE_SIZES}
                value={osteophytes[point]}
                onChange={(description) => setPointDescription(point, description)}
                className={position}
                align={align}
              />
            ))}
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого локтевого сустава"
              className={`${imageClassName} border-l border-neutral-200`}
              style={{ backgroundImage: `url(${elbowImage})` }}
            />
            {LEFT_ELBOW_OSTEOPHYTE_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ELBOW_OSTEOPHYTE_SIZES}
                value={osteophytes[point]}
                onChange={(description) => setPointDescription(point, description)}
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
