import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import MarkerSelect from '../../../ui/MarkerSelect'
import handImage from '../../../../assets/hand/hand.jpg'

interface HandDistalMcpModalProps {
  onClose: () => void
}

const HAND_MODES = ['Суставные щели', 'Суставные поверхности', 'Остеофиты', 'Кисты'] as const

type HandMode = (typeof HAND_MODES)[number]

const JOINT_SPACE_GRADES = ['Незначительно', 'Умеренно', 'Выраженно', 'Резко'] as const

type JointSpaceGrade = (typeof JOINT_SPACE_GRADES)[number]

type JointSpacePointId =
  | 'rightSecond'
  | 'rightThird'
  | 'rightFourth'
  | 'rightFifth'
  | 'leftSecond'
  | 'leftThird'
  | 'leftFourth'
  | 'leftFifth'

type JointSpaceMarks = Record<JointSpacePointId, JointSpaceGrade | null>

const EMPTY_JOINT_SPACE_MARKS: JointSpaceMarks = {
  rightSecond: null,
  rightThird: null,
  rightFourth: null,
  rightFifth: null,
  leftSecond: null,
  leftThird: null,
  leftFourth: null,
  leftFifth: null
}

interface JointSpacePoint {
  point: JointSpacePointId
  label: string
  position: string
  align?: 'start' | 'end'
}

// Anchors are offsets from the middle of each half of the picture, one per joint: the II distal
// interphalangeal joint sits 5.5 cm down and 2.2 cm inward, the III 6.3 cm down and 8 mm outward, the IV
// 5.3 cm down and 3.15 cm outward, the V 3.3 cm down and 4.95 cm outward. Literal classes on purpose:
// Tailwind cannot resolve a class name built at runtime.
const JOINT_SPACE_POINTS: readonly JointSpacePoint[] = [
  {
    point: 'rightSecond',
    label: 'Суставная щель II дистального межфалангового сустава правой кисти',
    position: 'top-[calc(50%_+_5.5cm)] left-[calc(25%_+_1.8cm)]'
  },
  {
    point: 'rightThird',
    label: 'Суставная щель III дистального межфалангового сустава правой кисти',
    position: 'top-[calc(50%_+_6.3cm)] left-[calc(25%_-_8mm)]'
  },
  {
    point: 'rightFourth',
    label: 'Суставная щель IV дистального межфалангового сустава правой кисти',
    position: 'top-[calc(50%_+_5.3cm)] left-[calc(25%_-_3.15cm)]'
  },
  {
    point: 'rightFifth',
    label: 'Суставная щель V дистального межфалангового сустава правой кисти',
    position: 'top-[calc(50%_+_3.3cm)] left-[calc(25%_-_4.95cm)]'
  },
  {
    point: 'leftSecond',
    label: 'Суставная щель II дистального межфалангового сустава левой кисти',
    position: 'top-[calc(50%_+_5.5cm)] left-[calc(75%_-_1.8cm)]',
    align: 'end'
  },
  {
    point: 'leftThird',
    label: 'Суставная щель III дистального межфалангового сустава левой кисти',
    position: 'top-[calc(50%_+_6.3cm)] left-[calc(75%_+_8mm)]'
  },
  {
    point: 'leftFourth',
    label: 'Суставная щель IV дистального межфалангового сустава левой кисти',
    position: 'top-[calc(50%_+_5.3cm)] left-[calc(75%_+_3.15cm)]',
    align: 'end'
  },
  {
    point: 'leftFifth',
    label: 'Суставная щель V дистального межфалангового сустава левой кисти',
    position: 'top-[calc(50%_+_3.3cm)] left-[calc(75%_+_4.95cm)]',
    align: 'end'
  }
]

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

export default function HandDistalMcpModal({
  onClose
}: HandDistalMcpModalProps): React.JSX.Element {
  const [mode, setMode] = useState<HandMode>(HAND_MODES[0])
  const [jointSpaceMarks, setJointSpaceMarks] = useState<JointSpaceMarks>(EMPTY_JOINT_SPACE_MARKS)

  const setJointSpaceMark = (point: JointSpacePointId, grade: JointSpaceGrade | null): void => {
    setJointSpaceMarks((current) => ({ ...current, [point]: grade }))
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Дистальные МФС"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            onClick={onClose}
            className={`ml-auto ${closeButtonClassName}`}
          >
            ✕
          </button>
        </header>

        <div className="relative flex min-h-0 flex-1">
          <div
            role="group"
            aria-label="Раздел описания кистей"
            className="absolute top-6 left-1/2 z-20 flex w-full max-w-xl -translate-x-1/2 gap-1 rounded-lg border border-neutral-200 bg-white p-2 shadow-lg shadow-neutral-900/10"
          >
            {HAND_MODES.map((option) => {
              const isPicked = option === mode
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isPicked}
                  onClick={() => setMode(option)}
                  className={choiceButtonClassName(isPicked)}
                >
                  {option}
                </button>
              )
            })}
          </div>

          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Mirrored copy of the same shot: the right hand next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правой кисти"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${handImage})` }}
            />
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левой кисти"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${handImage})` }}
            />
          </div>

          {mode === 'Суставные щели' &&
            JOINT_SPACE_POINTS.map(({ point, label, position, align = 'start' }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={JOINT_SPACE_GRADES}
                value={jointSpaceMarks[point]}
                onChange={(grade) => setJointSpaceMark(point, grade)}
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
