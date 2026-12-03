import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ANKLE_JOINT_SURFACE_DESCRIPTIONS,
  ANKLE_JOINT_SURFACE_JOINTS,
  ankleJointSurfaceDescription,
  type AnkleJointSurfaceDescription,
  type AnkleJointSurfaceJoint,
  type AnkleJointSurfaceMarks,
  type AnkleJointSurfaceNote
} from './description/jointSurfaces'
import MarkerSelect from '../../../ui/MarkerSelect'
import ankleImage from '../../../../assets/ankle/gst.jpg'

interface AnkleJointSurfacesModalProps {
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

const EMPTY_ANKLE_JOINT_SURFACE_MARKS: AnkleJointSurfaceMarks = {
  right: null,
  left: null
}

// One marker per ankle, sitting midway between that ankle's two joint space points and level with
// them, so the two windows put their markers on the same ankle line.
const ANKLE_JOINT_SURFACE_MARKER_TOP = 'top-[calc(50%_-_0.2cm)]'

export default function AnkleJointSurfacesModal({
  onAddText,
  onClose
}: AnkleJointSurfacesModalProps): React.JSX.Element {
  const [surfaces, setSurfaces] = useState<AnkleJointSurfaceMarks>(EMPTY_ANKLE_JOINT_SURFACE_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setJointDescription = (
    joint: AnkleJointSurfaceJoint,
    description: AnkleJointSurfaceDescription | null
  ): void => {
    setSurfaces((current) => ({ ...current, [joint]: description }))
  }

  const addDescription = (): void => {
    const notes = ANKLE_JOINT_SURFACE_JOINTS.flatMap((joint): AnkleJointSurfaceNote[] => {
      const description = surfaces[joint]
      return description === null ? [] : [{ joint, description }]
    })

    onAddText(ankleJointSurfaceDescription(notes))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставные поверхности голеностопных суставов"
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

          {/* Mirrored copy of the same shot: the right ankle next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого голеностопного сустава"
              className={`${imageClassName} -scale-x-100`}
              style={{ backgroundImage: `url(${ankleImage})` }}
            />
            <MarkerSelect
              label="Точка суставной поверхности правого голеностопного сустава"
              options={ANKLE_JOINT_SURFACE_DESCRIPTIONS}
              value={surfaces.right}
              onChange={(description) => setJointDescription('right', description)}
              className={`${ANKLE_JOINT_SURFACE_MARKER_TOP} left-[calc(50%_+_0.35cm)]`}
            />
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого голеностопного сустава"
              className={`${imageClassName} border-l border-neutral-200`}
              style={{ backgroundImage: `url(${ankleImage})` }}
            />
            <MarkerSelect
              label="Точка суставной поверхности левого голеностопного сустава"
              options={ANKLE_JOINT_SURFACE_DESCRIPTIONS}
              value={surfaces.left}
              onChange={(description) => setJointDescription('left', description)}
              className={`${ANKLE_JOINT_SURFACE_MARKER_TOP} left-[calc(50%_-_0.35cm)]`}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
