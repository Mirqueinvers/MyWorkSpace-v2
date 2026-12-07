import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  WRIST_CYST_POINT_IDS,
  WRIST_CYST_POINT_PLACES,
  WRIST_CYST_SIZES,
  wristCystDescription,
  type WristCystMarks,
  type WristCystNote,
  type WristCystPointId,
  type WristCystSize
} from './description/cysts'
import MarkerSelect from '../../../ui/MarkerSelect'
import wristImage from '../../../../assets/wrist/lzs.jpg'

interface WristCystsModalProps {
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

interface WristCystMarker {
  point: WristCystPointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /** The list opens away from the partner marker, which sits a centimetre to the other side. */
  align: 'start' | 'end'
}

const EMPTY_WRIST_CYST_MARKS: WristCystMarks = {
  rightDistalRadiusEpiphysis: null,
  rightScaphoid: null,
  rightLunate: null,
  leftDistalRadiusEpiphysis: null,
  leftScaphoid: null,
  leftLunate: null
}

/**
 * The two carpal anchors are the ones of the osteophytes window, since the cysts sit in the same
 * bones. The radius is one point instead of two, placed between the osteophyte radius anchors: the
 * distal radial epiphysis is a single surface above the joint. The left half is the mirrored shot,
 * so its anchors are the right ones flipped.
 */
const RIGHT_WRIST_CYST_MARKERS: readonly WristCystMarker[] = [
  {
    point: 'rightDistalRadiusEpiphysis',
    label: 'Правая точка кисты дистального эпифиза лучевой кости',
    position: 'top-[calc(50%_-_0.25cm)] left-[calc(50%_+_1.2cm)]',
    align: 'start'
  },
  {
    point: 'rightLunate',
    label: 'Правая точка кисты полулунной кости',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(50%_-_0.8cm)]',
    align: 'start'
  },
  {
    point: 'rightScaphoid',
    label: 'Правая точка кисты ладьевидной кости',
    position: 'top-[calc(50%_+_1.5cm)] left-[calc(50%_+_2.1cm)]',
    align: 'end'
  }
]

const LEFT_WRIST_CYST_MARKERS: readonly WristCystMarker[] = [
  {
    point: 'leftDistalRadiusEpiphysis',
    label: 'Левая точка кисты дистального эпифиза лучевой кости',
    position: 'top-[calc(50%_-_0.25cm)] left-[calc(50%_-_1.2cm)]',
    align: 'end'
  },
  {
    point: 'leftLunate',
    label: 'Левая точка кисты полулунной кости',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(50%_+_0.8cm)]',
    align: 'end'
  },
  {
    point: 'leftScaphoid',
    label: 'Левая точка кисты ладьевидной кости',
    position: 'top-[calc(50%_+_1.5cm)] left-[calc(50%_-_2.1cm)]',
    align: 'start'
  }
]

export default function WristCystsModal({
  onAddText,
  onClose
}: WristCystsModalProps): React.JSX.Element {
  const [cysts, setCysts] = useState<WristCystMarks>(EMPTY_WRIST_CYST_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setPointDescription = (
    point: WristCystPointId,
    description: WristCystSize | null
  ): void => {
    setCysts((current) => ({ ...current, [point]: description }))
  }

  const hasDescribedPoints = WRIST_CYST_POINT_IDS.some((point) => cysts[point] !== null)

  const addDescription = (): void => {
    const notes = WRIST_CYST_POINT_IDS.flatMap((point): WristCystNote[] => {
      const size = cysts[point]
      return size === null ? [] : [{ ...WRIST_CYST_POINT_PLACES[point], size }]
    })

    const text = wristCystDescription(notes)
    if (text.length === 0) return

    onAddText(text)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Кисты лучезапястных суставов"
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

          {/* The second half is the same shot mirrored, so the right wrist stands next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого лучезапястного сустава"
              className={imageClassName}
              style={{ backgroundImage: `url(${wristImage})` }}
            />
            {RIGHT_WRIST_CYST_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={WRIST_CYST_SIZES}
                value={cysts[point]}
                onChange={(description) => setPointDescription(point, description)}
                className={position}
                align={align}
              />
            ))}
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого лучезапястного сустава"
              className={`${imageClassName} -scale-x-100 border-l border-neutral-200`}
              style={{ backgroundImage: `url(${wristImage})` }}
            />
            {LEFT_WRIST_CYST_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={WRIST_CYST_SIZES}
                value={cysts[point]}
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
