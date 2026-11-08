import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  HIP_JOINT_SPACE_NARROWING_OPTIONS,
  hipJointSpaceDescription,
  type HipJointSpaceMarks,
  type HipJointSpaceNarrowing,
  type HipJointSpacePointId
} from './description/jointSpace'
import MarkerSelect from '../../../ui/MarkerSelect'
import hipJointSpaceImage from '../../../../assets/hip/tbs.webp'

interface HipJointSpaceModalProps {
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

interface JointSpacePoint {
  point: HipJointSpacePointId
  label: string
  position: string
  align?: 'start' | 'end'
}

// The plate holds both joints, so it is read as two halves: each upper-lateral point sits 2 cm
// lateral of its half's centre, and its lower-medial partner 2.3 cm lower and 2.7 cm medial to it.
const JOINT_SPACE_POINTS: readonly JointSpacePoint[] = [
  {
    point: 'rightUpperLateral',
    label: 'Правая верхне-латеральная точка суставной щели',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(25%_-_2cm)]'
  },
  {
    point: 'rightLowerMedial',
    label: 'Правая нижне-медиальная точка суставной щели',
    position: 'top-[calc(50%_+_2.8cm)] left-[calc(25%_+_0.7cm)]'
  },
  {
    point: 'leftUpperLateral',
    label: 'Левая верхне-латеральная точка суставной щели',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(75%_+_2cm)]'
  },
  {
    point: 'leftLowerMedial',
    label: 'Левая нижне-медиальная точка суставной щели',
    position: 'top-[calc(50%_+_2.8cm)] left-[calc(75%_-_0.7cm)]',
    align: 'end'
  }
]

const EMPTY_MARKS: HipJointSpaceMarks = {
  rightUpperLateral: null,
  rightLowerMedial: null,
  leftUpperLateral: null,
  leftLowerMedial: null
}

export default function HipJointSpaceModal({
  onAddText,
  onClose
}: HipJointSpaceModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [marks, setMarks] = useState<HipJointSpaceMarks>(EMPTY_MARKS)

  const setMark = (point: HipJointSpacePointId, narrowing: HipJointSpaceNarrowing | null): void => {
    setMarks((current) => ({ ...current, [point]: narrowing }))
  }

  const addDescription = (): void => {
    onAddText(hipJointSpaceDescription(marks))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставная щель тазобедренных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание суставной щели в текстовое поле"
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

          <div
            role="img"
            aria-label="Рентгенограмма тазобедренных суставов"
            className="h-full w-full bg-neutral-100 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${hipJointSpaceImage})` }}
          />

          {JOINT_SPACE_POINTS.map(({ point, label, position, align = 'start' }) => (
            <MarkerSelect
              key={point}
              label={label}
              options={HIP_JOINT_SPACE_NARROWING_OPTIONS}
              value={marks[point]}
              onChange={(narrowing) => setMark(point, narrowing)}
              className={position}
              align={align}
            />
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
