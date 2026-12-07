import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ELBOW_JOINT_SPACE_DESCRIPTIONS,
  ELBOW_JOINT_SPACE_POINT_IDS,
  ELBOW_JOINT_SPACE_POINT_PLACES,
  elbowJointSpaceDescription,
  type ElbowJointSpaceDescription,
  type ElbowJointSpaceMarks,
  type ElbowJointSpacePointId,
  type ElbowJointSpacePointNote
} from './description/jointSpace'
import MarkerSelect from '../../../ui/MarkerSelect'
import elbowImage from '../../../../assets/elbow/lokt.jpg'

interface ElbowJointSpaceModalProps {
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

interface ElbowJointSpaceMarker {
  point: ElbowJointSpacePointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /** The list opens away from the partner marker, a couple of centimetres aside. */
  align: 'start' | 'end'
}

const EMPTY_ELBOW_JOINT_SPACE_MARKS: ElbowJointSpaceMarks = {
  rightHumeroradial: null,
  rightHumeroulnar: null,
  leftHumeroradial: null,
  leftHumeroulnar: null
}

/**
 * Anchors tuned by hand against the picture: the joint line lies a little below the middle of the
 * shot, and the two articulations straddle the centre, a centimetre to either side of it.
 */

const RIGHT_ELBOW_MARKERS: readonly ElbowJointSpaceMarker[] = [
  {
    point: 'rightHumeroradial',
    label: 'Правая точка суставной щели плече-лучевого сочленения',
    position: `top-[calc(50%_+_2.95cm)] left-[calc(50%_-_1.7cm)]`,
    align: 'end'
  },
  {
    point: 'rightHumeroulnar',
    label: 'Правая точка суставной щели плече-локтевого сочленения',
    position: `top-[calc(50%_+_2.5cm)] left-[calc(50%_+_1cm)]`,
    align: 'start'
  }
]

const LEFT_ELBOW_MARKERS: readonly ElbowJointSpaceMarker[] = [
  {
    point: 'leftHumeroulnar',
    label: 'Левая точка суставной щели плече-локтевого сочленения',
    position: `top-[calc(50%_+_2.5cm)] left-[calc(50%_-_1cm)]`,
    align: 'end'
  },
  {
    point: 'leftHumeroradial',
    label: 'Левая точка суставной щели плече-лучевого сочленения',
    position: `top-[calc(50%_+_2.95cm)] left-[calc(50%_+_1.7cm)]`,
    align: 'start'
  }
]

export default function ElbowJointSpaceModal({
  onAddText,
  onClose
}: ElbowJointSpaceModalProps): React.JSX.Element {
  const [jointSpace, setJointSpace] = useState<ElbowJointSpaceMarks>(EMPTY_ELBOW_JOINT_SPACE_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setPointDescription = (
    point: ElbowJointSpacePointId,
    description: ElbowJointSpaceDescription | null
  ): void => {
    setJointSpace((current) => ({ ...current, [point]: description }))
  }

  const addDescription = (): void => {
    const notes = ELBOW_JOINT_SPACE_POINT_IDS.flatMap((point): ElbowJointSpacePointNote[] => {
      const description = jointSpace[point]
      return description === null ? [] : [{ ...ELBOW_JOINT_SPACE_POINT_PLACES[point], description }]
    })

    onAddText(elbowJointSpaceDescription(notes))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставные щели локтевых суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание суставных щелей в текстовое поле"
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
            {RIGHT_ELBOW_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ELBOW_JOINT_SPACE_DESCRIPTIONS}
                value={jointSpace[point]}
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
            {LEFT_ELBOW_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={ELBOW_JOINT_SPACE_DESCRIPTIONS}
                value={jointSpace[point]}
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
