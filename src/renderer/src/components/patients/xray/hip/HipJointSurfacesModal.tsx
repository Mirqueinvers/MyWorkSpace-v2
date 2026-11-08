import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  HIP_JOINT_SURFACE_SCLEROSIS_OPTIONS,
  hipJointSurfacesDescription,
  type HipJointSurfaceMarks,
  type HipJointSurfaceNote,
  type HipJointSurfaceOsteoporosisPattern,
  type HipJointSurfaceOsteoporosisSide,
  type HipJointSurfaceSclerosis
} from './description/jointSurfaces'
import {
  HIP_JOINT_SPACE_POINT_IDS,
  HIP_JOINT_SPACE_POINT_PLACES,
  type HipJointSpacePointId
} from './description/jointSpace'
import MarkerSelect from '../../../ui/MarkerSelect'
import hipJointSpaceImage from '../../../../assets/hip/tbs.webp'

interface HipJointSurfacesModalProps {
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

interface JointSurfacePoint {
  point: HipJointSpacePointId
  label: string
  position: string
  align?: 'start' | 'end'
}

// The same four points as the joint space window: both joints are read at their upper-lateral and
// their lower-medial part, so the markers keep exactly the same positions.
const JOINT_SURFACE_POINTS: readonly JointSurfacePoint[] = [
  {
    point: 'rightUpperLateral',
    label: 'Правая верхне-латеральная точка суставной поверхности',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(25%_-_2cm)]'
  },
  {
    point: 'rightLowerMedial',
    label: 'Правая нижне-медиальная точка суставной поверхности',
    position: 'top-[calc(50%_+_2.8cm)] left-[calc(25%_+_0.7cm)]'
  },
  {
    point: 'leftUpperLateral',
    label: 'Левая верхне-латеральная точка суставной поверхности',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(75%_+_2cm)]'
  },
  {
    point: 'leftLowerMedial',
    label: 'Левая нижне-медиальная точка суставной поверхности',
    position: 'top-[calc(50%_+_2.8cm)] left-[calc(75%_-_0.7cm)]',
    align: 'end'
  }
]

const EMPTY_MARKS: HipJointSurfaceMarks = {
  rightUpperLateral: null,
  rightLowerMedial: null,
  leftUpperLateral: null,
  leftLowerMedial: null
}

const OSTEOPOROSIS_SIDES: readonly HipJointSurfaceOsteoporosisSide[] = [
  'Справа',
  'Двухсторонний',
  'Слева'
]
const OSTEOPOROSIS_PATTERNS: readonly HipJointSurfaceOsteoporosisPattern[] = [
  'Диффузный',
  'Пятнистый'
]

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

interface CharacterChoiceProps<T extends string> {
  caption: string
  options: readonly T[]
  value: T | null
  onChange: (value: T) => void
}

function CharacterChoice<T extends string>({
  caption,
  options,
  value,
  onChange
}: CharacterChoiceProps<T>): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1">
      <span id={captionId} className="text-[0.62rem] leading-none text-neutral-500">
        {caption}
      </span>
      <div className="flex gap-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={choiceButtonClassName(option === value)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function HipJointSurfacesModal({
  onAddText,
  onClose
}: HipJointSurfacesModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [marks, setMarks] = useState<HipJointSurfaceMarks>(EMPTY_MARKS)

  const [osteoporosisSide, setOsteoporosisSide] = useState<HipJointSurfaceOsteoporosisSide | null>(
    null
  )
  const [osteoporosisPattern, setOsteoporosisPattern] =
    useState<HipJointSurfaceOsteoporosisPattern | null>(null)

  const osteoporosis =
    osteoporosisSide === null || osteoporosisPattern === null
      ? null
      : { side: osteoporosisSide, pattern: osteoporosisPattern }

  const setMark = (
    point: HipJointSpacePointId,
    sclerosis: HipJointSurfaceSclerosis | null
  ): void => {
    setMarks((current) => ({ ...current, [point]: sclerosis }))
  }

  const addDescription = (): void => {
    const notes = HIP_JOINT_SPACE_POINT_IDS.flatMap((point): HipJointSurfaceNote[] => {
      const description = marks[point]
      return description === null ? [] : [{ ...HIP_JOINT_SPACE_POINT_PLACES[point], description }]
    })

    onAddText(hipJointSurfacesDescription(notes, osteoporosis))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставные поверхности тазобедренных суставов"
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
          <div className="absolute top-6 left-1/2 z-20 flex w-full max-w-xs -translate-x-1/2 flex-col gap-2.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg shadow-neutral-900/10">
            <CharacterChoice
              caption="Остеопороз"
              options={OSTEOPOROSIS_SIDES}
              value={osteoporosisSide}
              onChange={setOsteoporosisSide}
            />
            <CharacterChoice
              caption="Характер остеопороза"
              options={OSTEOPOROSIS_PATTERNS}
              value={osteoporosisPattern}
              onChange={setOsteoporosisPattern}
            />
          </div>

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

          {JOINT_SURFACE_POINTS.map(({ point, label, position, align = 'start' }) => (
            <MarkerSelect
              key={point}
              label={label}
              options={HIP_JOINT_SURFACE_SCLEROSIS_OPTIONS}
              value={marks[point]}
              onChange={(sclerosis) => setMark(point, sclerosis)}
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
