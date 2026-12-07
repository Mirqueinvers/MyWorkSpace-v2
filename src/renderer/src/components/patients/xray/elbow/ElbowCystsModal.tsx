import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ELBOW_CYST_POINT_IDS,
  ELBOW_CYST_POINT_PLACES,
  ELBOW_CYST_SIZES,
  elbowCystDescription,
  type ElbowCystMarks,
  type ElbowCystNote,
  type ElbowCystPointId,
  type ElbowCystSize
} from './description/cysts'
import MarkerSelect from '../../../ui/MarkerSelect'
import elbowImage from '../../../../assets/elbow/lokt.jpg'

interface ElbowCystsModalProps {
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

interface ElbowCystMarker {
  point: ElbowCystPointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /** The list opens away from the partner markers, which sit a couple of centimetres around. */
  align: 'start' | 'end'
}

const EMPTY_ELBOW_CYST_MARKS: ElbowCystMarks = {
  rightDistalHumeralEpiphysis: null,
  rightProximalUlnarEpiphysis: null,
  rightProximalRadialEpiphysis: null,
  leftDistalHumeralEpiphysis: null,
  leftProximalUlnarEpiphysis: null,
  leftProximalRadialEpiphysis: null
}

/**
 * The two lower anchors are the ones of the joint space window moved a centimetre down, since the
 * cysts sit in the epiphyses just below the joint line: the ulnar one medially, the radial one
 * laterally. The humeral epiphysis is marked on the midpoint between them, two centimetres higher.
 * The left half is the mirrored shot, so its anchors are the right ones flipped.
 */
const RIGHT_ELBOW_CYST_MARKERS: readonly ElbowCystMarker[] = [
  {
    point: 'rightDistalHumeralEpiphysis',
    label: 'Правая точка кисты дистального эпифиза плечевой кости',
    position: `top-[calc(50%_+_1.7cm)] left-[calc(50%_-_0.35cm)]`,
    align: 'start'
  },
  {
    point: 'rightProximalUlnarEpiphysis',
    label: 'Правая точка кисты проксимального эпифиза локтевой кости',
    position: `top-[calc(50%_+_3.5cm)] left-[calc(50%_+_1cm)]`,
    align: 'start'
  },
  {
    point: 'rightProximalRadialEpiphysis',
    label: 'Правая точка кисты проксимального эпифиза лучевой кости',
    position: `top-[calc(50%_+_3.95cm)] left-[calc(50%_-_1.7cm)]`,
    align: 'end'
  }
]

const LEFT_ELBOW_CYST_MARKERS: readonly ElbowCystMarker[] = [
  {
    point: 'leftDistalHumeralEpiphysis',
    label: 'Левая точка кисты дистального эпифиза плечевой кости',
    position: `top-[calc(50%_+_1.7cm)] left-[calc(50%_+_0.35cm)]`,
    align: 'end'
  },
  {
    point: 'leftProximalUlnarEpiphysis',
    label: 'Левая точка кисты проксимального эпифиза локтевой кости',
    position: `top-[calc(50%_+_3.5cm)] left-[calc(50%_-_1cm)]`,
    align: 'end'
  },
  {
    point: 'leftProximalRadialEpiphysis',
    label: 'Левая точка кисты проксимального эпифиза лучевой кости',
    position: `top-[calc(50%_+_3.95cm)] left-[calc(50%_+_1.7cm)]`,
    align: 'start'
  }
]

export default function ElbowCystsModal({
  onAddText,
  onClose
}: ElbowCystsModalProps): React.JSX.Element {
  const [cysts, setCysts] = useState<ElbowCystMarks>(EMPTY_ELBOW_CYST_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setPointDescription = (point: ElbowCystPointId, size: ElbowCystSize | null): void => {
    setCysts((current) => ({ ...current, [point]: size }))
  }

  const hasDescribedPoints = ELBOW_CYST_POINT_IDS.some((point) => cysts[point] !== null)

  const addDescription = (): void => {
    const notes = ELBOW_CYST_POINT_IDS.flatMap((point): ElbowCystNote[] => {
      const size = cysts[point]
      return size === null ? [] : [{ ...ELBOW_CYST_POINT_PLACES[point], size }]
    })

    const text = elbowCystDescription(notes)
    if (text.length === 0) return

    onAddText(text)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Кисты локтевых суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание кист в текстовое поле"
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
            {RIGHT_ELBOW_CYST_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ELBOW_CYST_SIZES}
                value={cysts[point]}
                onChange={(size) => setPointDescription(point, size)}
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
            {LEFT_ELBOW_CYST_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ELBOW_CYST_SIZES}
                value={cysts[point]}
                onChange={(size) => setPointDescription(point, size)}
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
