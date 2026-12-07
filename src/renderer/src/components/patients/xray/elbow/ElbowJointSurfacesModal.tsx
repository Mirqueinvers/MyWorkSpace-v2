import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ELBOW_JOINT_SURFACE_DESCRIPTIONS,
  ELBOW_JOINT_SURFACE_POINT_IDS,
  ELBOW_JOINT_SURFACE_POINT_PLACES,
  elbowJointSurfaceDescription,
  type ElbowJointSurfaceDescription,
  type ElbowJointSurfaceMarks,
  type ElbowJointSurfacePointId,
  type ElbowJointSurfacePointNote
} from './description/jointSurfaces'
import MarkerSelect from '../../../ui/MarkerSelect'
import elbowImage from '../../../../assets/elbow/lokt.jpg'

interface ElbowJointSurfacesModalProps {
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

interface ElbowJointSurfaceMarker {
  point: ElbowJointSurfacePointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /** The list opens away from the partner marker, a couple of centimetres aside. */
  align: 'start' | 'end'
}

const EMPTY_ELBOW_JOINT_SURFACE_MARKS: ElbowJointSurfaceMarks = {
  rightHumeroradial: null,
  rightHumeroulnar: null,
  leftHumeroradial: null,
  leftHumeroulnar: null
}

/**
 * The anchors match the joint space window, so both windows mark the same places: the two surface
 * points straddle the centre of their half, the radiale one sitting a little lower than the ulnar.
 */

const RIGHT_ELBOW_SURFACE_MARKERS: readonly ElbowJointSurfaceMarker[] = [
  {
    point: 'rightHumeroradial',
    label: 'Правая точка суставной поверхности плече-лучевого сочленения',
    position: `top-[calc(50%_+_2.95cm)] left-[calc(50%_-_1.7cm)]`,
    align: 'end'
  },
  {
    point: 'rightHumeroulnar',
    label: 'Правая точка суставной поверхности плече-локтевого сочленения',
    position: `top-[calc(50%_+_2.5cm)] left-[calc(50%_+_1cm)]`,
    align: 'start'
  }
]

const LEFT_ELBOW_SURFACE_MARKERS: readonly ElbowJointSurfaceMarker[] = [
  {
    point: 'leftHumeroulnar',
    label: 'Левая точка суставной поверхности плече-локтевого сочленения',
    position: `top-[calc(50%_+_2.5cm)] left-[calc(50%_-_1cm)]`,
    align: 'end'
  },
  {
    point: 'leftHumeroradial',
    label: 'Левая точка суставной поверхности плече-лучевого сочленения',
    position: `top-[calc(50%_+_2.95cm)] left-[calc(50%_+_1.7cm)]`,
    align: 'start'
  }
]

export default function ElbowJointSurfacesModal({
  onAddText,
  onClose
}: ElbowJointSurfacesModalProps): React.JSX.Element {
  const [surfaces, setSurfaces] = useState<ElbowJointSurfaceMarks>(EMPTY_ELBOW_JOINT_SURFACE_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setPointDescription = (
    point: ElbowJointSurfacePointId,
    description: ElbowJointSurfaceDescription | null
  ): void => {
    setSurfaces((current) => ({ ...current, [point]: description }))
  }

  const addDescription = (): void => {
    const notes = ELBOW_JOINT_SURFACE_POINT_IDS.flatMap((point): ElbowJointSurfacePointNote[] => {
      const description = surfaces[point]
      return description === null
        ? []
        : [{ ...ELBOW_JOINT_SURFACE_POINT_PLACES[point], description }]
    })

    onAddText(elbowJointSurfaceDescription(notes))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставные поверхности локтевых суставов"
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

          {/* The two halves show the same shot; the first one is mirrored, so the elbows face each other. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого локтевого сустава"
              className={`${imageClassName} -scale-x-100`}
              style={{ backgroundImage: `url(${elbowImage})` }}
            />
            {RIGHT_ELBOW_SURFACE_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ELBOW_JOINT_SURFACE_DESCRIPTIONS}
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
              aria-label="Рентгенограмма левого локтевого сустава"
              className={`${imageClassName} border-l border-neutral-200`}
              style={{ backgroundImage: `url(${elbowImage})` }}
            />
            {LEFT_ELBOW_SURFACE_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ELBOW_JOINT_SURFACE_DESCRIPTIONS}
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
