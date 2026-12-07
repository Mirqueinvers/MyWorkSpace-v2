import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  SHOULDER_JOINT_SURFACE_POINT_IDS,
  SHOULDER_JOINT_SURFACE_POINT_PLACES,
  SHOULDER_JOINT_SURFACE_SCLEROSIS_OPTIONS,
  shoulderJointSurfacesDescription,
  type ShoulderJointSurfaceMarks,
  type ShoulderJointSurfaceNote,
  type ShoulderJointSurfacePointId,
  type ShoulderJointSurfaceSclerosis
} from './description/jointSurfaces'
import MarkerSelect from '../../../ui/MarkerSelect'
import shoulderImage from '../../../../assets/shoulder/plech.jpg'

interface ShoulderJointSurfacesModalProps {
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

interface ShoulderJointSurfaceMarker {
  point: ShoulderJointSurfacePointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /**
   * Which way the list grows: away from the point next to it, and towards the middle of the window
   * when the marker itself sits near the outer edge, where the half would clip it.
   */
  align: 'start' | 'end'
}

// The anchors of the joint space window, kept as they are: each shoulder is read at the same two
// points, only the sclerosis is described instead of the narrowing. The greater tubercle is the
// third point — five centimetres lateral to the upper one, on its height.
const RIGHT_SHOULDER_MARKERS: readonly ShoulderJointSurfaceMarker[] = [
  {
    point: 'rightUpperLateral',
    label: 'Правая верхне-латеральная точка суставной поверхности',
    position: 'top-[calc(50%_-_2.6cm)] left-[calc(50%_-_0.7cm)]',
    align: 'start'
  },
  {
    point: 'rightLowerMedial',
    label: 'Правая нижне-медиальная точка суставной поверхности',
    position: 'top-[calc(50%_+_0.4cm)] left-[calc(50%_-_0.45cm)]',
    align: 'end'
  },
  {
    point: 'rightGreaterTubercle',
    label: 'Правый большой бугорок плечевой кости',
    position: 'top-[calc(50%_-_2.2cm)] left-[calc(50%_-_5.7cm)]',
    align: 'start'
  }
]

const LEFT_SHOULDER_MARKERS: readonly ShoulderJointSurfaceMarker[] = [
  {
    point: 'leftUpperLateral',
    label: 'Левая верхне-латеральная точка суставной поверхности',
    position: 'top-[calc(50%_-_2.6cm)] left-[calc(50%_+_0.7cm)]',
    align: 'end'
  },
  {
    point: 'leftLowerMedial',
    label: 'Левая нижне-медиальная точка суставной поверхности',
    position: 'top-[calc(50%_+_0.4cm)] left-[calc(50%_+_0.45cm)]',
    align: 'start'
  },
  {
    point: 'leftGreaterTubercle',
    label: 'Левый большой бугорок плечевой кости',
    position: 'top-[calc(50%_-_2.2cm)] left-[calc(50%_+_5.7cm)]',
    align: 'end'
  }
]

const EMPTY_MARKS: ShoulderJointSurfaceMarks = {
  rightUpperLateral: null,
  rightLowerMedial: null,
  leftUpperLateral: null,
  leftLowerMedial: null,
  rightGreaterTubercle: null,
  leftGreaterTubercle: null
}

export default function ShoulderJointSurfacesModal({
  onAddText,
  onClose
}: ShoulderJointSurfacesModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [marks, setMarks] = useState<ShoulderJointSurfaceMarks>(EMPTY_MARKS)

  const setMark = (
    point: ShoulderJointSurfacePointId,
    sclerosis: ShoulderJointSurfaceSclerosis | null
  ): void => {
    setMarks((current) => ({ ...current, [point]: sclerosis }))
  }

  const addDescription = (): void => {
    const notes = SHOULDER_JOINT_SURFACE_POINT_IDS.flatMap((point): ShoulderJointSurfaceNote[] => {
      const description = marks[point]
      return description === null
        ? []
        : [{ ...SHOULDER_JOINT_SURFACE_POINT_PLACES[point], description }]
    })

    onAddText(shoulderJointSurfacesDescription(notes))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставные поверхности плечевых суставов"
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
                options={SHOULDER_JOINT_SURFACE_SCLEROSIS_OPTIONS}
                value={marks[point]}
                onChange={(sclerosis) => setMark(point, sclerosis)}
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
                options={SHOULDER_JOINT_SURFACE_SCLEROSIS_OPTIONS}
                value={marks[point]}
                onChange={(sclerosis) => setMark(point, sclerosis)}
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
