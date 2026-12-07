import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  WRIST_JOINT_SURFACE_DESCRIPTIONS,
  WRIST_JOINT_SURFACE_POINT_IDS,
  WRIST_JOINT_SURFACE_POINT_PLACES,
  wristJointSurfaceDescription,
  type WristJointSurfaceDescription,
  type WristJointSurfaceMarks,
  type WristJointSurfacePointId,
  type WristJointSurfacePointNote
} from './description/jointSurfaces'
import MarkerSelect from '../../../ui/MarkerSelect'
import wristImage from '../../../../assets/wrist/lzs.jpg'

interface WristJointSurfacesModalProps {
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

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

const imageClassName = 'h-full bg-neutral-100 bg-cover bg-center bg-no-repeat'

interface WristJointSurfaceMarker {
  point: WristJointSurfacePointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /** The list opens away from the partner marker, which sits a centimetre to the other side. */
  align: 'start' | 'end'
}

const EMPTY_WRIST_JOINT_SURFACE_MARKS: WristJointSurfaceMarks = {
  rightRadiolunate: null,
  rightRadioscaphoid: null,
  rightIntercarpal: null,
  leftRadiolunate: null,
  leftRadioscaphoid: null,
  leftIntercarpal: null
}

/**
 * The anchors are the ones of the joint space window, so both windows mark the same places: the two
 * surface markers straddle the centre of their half, the intercarpal one sits two centimetres below
 * the radiolunate and half a centimetre further out. The left half is the mirrored shot, so its
 * anchors are the right ones flipped.
 */
const RIGHT_WRIST_SURFACE_MARKERS: readonly WristJointSurfaceMarker[] = [
  {
    point: 'rightRadioscaphoid',
    label: 'Правая точка суставной поверхности луче-ладьевидного сустава',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(50%_+_2.3cm)]',
    align: 'end'
  },
  {
    point: 'rightRadiolunate',
    label: 'Правая точка суставной поверхности луче-полулунного сустава',
    position: 'top-[calc(50%_-_0.3cm)] left-[calc(50%_-_0.5cm)]',
    align: 'start'
  },
  {
    point: 'rightIntercarpal',
    label: 'Правая точка суставных поверхностей межзапястных суставов',
    position: 'top-[calc(50%_+_2.4cm)] left-[calc(50%_+_0.2cm)]',
    align: 'start'
  }
]

const LEFT_WRIST_SURFACE_MARKERS: readonly WristJointSurfaceMarker[] = [
  {
    point: 'leftRadioscaphoid',
    label: 'Левая точка суставной поверхности луче-ладьевидного сустава',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(50%_-_2.3cm)]',
    align: 'start'
  },
  {
    point: 'leftRadiolunate',
    label: 'Левая точка суставной поверхности луче-полулунного сустава',
    position: 'top-[calc(50%_-_0.3cm)] left-[calc(50%_+_0.5cm)]',
    align: 'end'
  },
  {
    point: 'leftIntercarpal',
    label: 'Левая точка суставных поверхностей межзапястных суставов',
    position: 'top-[calc(50%_+_2.4cm)] left-[calc(50%_-_0.2cm)]',
    align: 'end'
  }
]

export default function WristJointSurfacesModal({
  onAddText,
  onClose
}: WristJointSurfacesModalProps): React.JSX.Element {
  const [surfaces, setSurfaces] = useState<WristJointSurfaceMarks>(EMPTY_WRIST_JOINT_SURFACE_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setPointDescription = (
    point: WristJointSurfacePointId,
    description: WristJointSurfaceDescription | null
  ): void => {
    setSurfaces((current) => ({ ...current, [point]: description }))
  }

  const addDescription = (): void => {
    const notes = WRIST_JOINT_SURFACE_POINT_IDS.flatMap((point): WristJointSurfacePointNote[] => {
      const description = surfaces[point]
      return description === null
        ? []
        : [{ ...WRIST_JOINT_SURFACE_POINT_PLACES[point], description }]
    })

    onAddText(wristJointSurfaceDescription(notes))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставные поверхности лучезапястных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание суставных поверхностей в текстовое поле"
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
            {RIGHT_WRIST_SURFACE_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={WRIST_JOINT_SURFACE_DESCRIPTIONS}
                value={surfaces[point]}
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
            {LEFT_WRIST_SURFACE_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={WRIST_JOINT_SURFACE_DESCRIPTIONS}
                value={surfaces[point]}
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
