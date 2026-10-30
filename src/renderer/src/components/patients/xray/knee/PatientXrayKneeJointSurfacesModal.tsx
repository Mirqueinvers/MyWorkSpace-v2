import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { jointSurfaceDescription, type JointSurfaceRangeNote } from './description/jointSurfaces'
import {
  type JointSpacePointNote,
  type JointSpacePointPlace,
  type JointSurfaceRangeSide
} from './description/common'
import MarkerSelect, { MarkerRangeSelect } from '../../../ui/MarkerSelect'
import kneeLeftImage from '../../../../assets/knee/knee-left.jpg'
import kneeRightImage from '../../../../assets/knee/knee-right.jpg'

interface PatientXrayKneeJointSurfacesModalProps {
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

const jointSurfacePointTop = 'top-[calc(56%_-_0.8cm)]'

const jointSurfaceRangeAboveTop = 'top-[calc(56%_-_2.05cm)]'
const jointSurfaceRangeBelowTop = 'top-[calc(56%_+_0.45cm)]'

const SURFACE_SCLEROSIS_DESCRIPTIONS = [
  'Незначительный склероз',
  'Умеренный склероз',
  'Выраженный склероз',
  'Резко выраженный склероз'
] as const

type SurfaceSclerosisDescription = (typeof SURFACE_SCLEROSIS_DESCRIPTIONS)[number]

const OSTEOPOROSIS_SIDES = ['Справа', 'Двухсторонний', 'Слева'] as const
const OSTEOPOROSIS_PATTERNS = ['Диффузный', 'Пятнистый'] as const

type OsteoporosisSide = (typeof OSTEOPOROSIS_SIDES)[number]
type OsteoporosisPattern = (typeof OSTEOPOROSIS_PATTERNS)[number]

type JointSurfacePointId = 'leftLateral' | 'leftMedial' | 'rightMedial' | 'rightLateral'

type JointSurfacePoints = Record<JointSurfacePointId, SurfaceSclerosisDescription | null>

const EMPTY_JOINT_SURFACE_POINTS: JointSurfacePoints = {
  leftLateral: null,
  leftMedial: null,
  rightMedial: null,
  rightLateral: null
}

const JOINT_SURFACE_POINT_PLACES: Record<JointSurfacePointId, JointSpacePointPlace> = {
  leftLateral: { joint: 'left', side: 'lateral' },
  leftMedial: { joint: 'left', side: 'medial' },
  rightMedial: { joint: 'right', side: 'medial' },
  rightLateral: { joint: 'right', side: 'lateral' }
}

const JOINT_SURFACE_POINT_IDS: readonly JointSurfacePointId[] = [
  'rightLateral',
  'rightMedial',
  'leftMedial',
  'leftLateral'
]

const RANGE_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

type RangeOption = (typeof RANGE_OPTIONS)[number]

type JointSurfaceRangeValue = readonly [RangeOption, RangeOption] | null

type JointSurfaceRanges = Record<
  JointSurfacePointId,
  Record<JointSurfaceRangeSide, JointSurfaceRangeValue>
>

const JOINT_SURFACE_RANGE_SIDES: readonly JointSurfaceRangeSide[] = ['above', 'below']

const EMPTY_JOINT_SURFACE_RANGES: JointSurfaceRanges = {
  leftLateral: { above: null, below: null },
  leftMedial: { above: null, below: null },
  rightMedial: { above: null, below: null },
  rightLateral: { above: null, below: null }
}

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

interface JointSurfacePointMarkersProps {
  point: JointSurfacePointId
  caption: string
  horizontal: string
  align: 'start' | 'end'
  description: SurfaceSclerosisDescription | null
  onDescriptionChange: (
    point: JointSurfacePointId,
    description: SurfaceSclerosisDescription | null
  ) => void
  ranges: Record<JointSurfaceRangeSide, JointSurfaceRangeValue>
  onRangeChange: (
    point: JointSurfacePointId,
    side: JointSurfaceRangeSide,
    range: JointSurfaceRangeValue
  ) => void
}

function JointSurfacePointMarkers({
  point,
  caption,
  horizontal,
  align,
  description,
  onDescriptionChange,
  ranges,
  onRangeChange
}: JointSurfacePointMarkersProps): React.JSX.Element {
  return (
    <>
      <MarkerRangeSelect
        label={`${caption} точка суставной поверхности, диапазон сверху`}
        options={RANGE_OPTIONS}
        value={ranges.above}
        onChange={(range) => onRangeChange(point, 'above', range)}
        className={`${jointSurfaceRangeAboveTop} ${horizontal}`}
        align={align}
      />
      <MarkerSelect
        label={`${caption} точка суставной поверхности`}
        options={SURFACE_SCLEROSIS_DESCRIPTIONS}
        value={description}
        onChange={(next) => onDescriptionChange(point, next)}
        className={`${jointSurfacePointTop} ${horizontal}`}
        align={align}
      />
      <MarkerRangeSelect
        label={`${caption} точка суставной поверхности, диапазон снизу`}
        options={RANGE_OPTIONS}
        value={ranges.below}
        onChange={(range) => onRangeChange(point, 'below', range)}
        className={`${jointSurfaceRangeBelowTop} ${horizontal}`}
        align={align}
      />
    </>
  )
}

export default function PatientXrayKneeJointSurfacesModal({
  onAddText,
  onClose
}: PatientXrayKneeJointSurfacesModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [surfaces, setSurfaces] = useState<JointSurfacePoints>(EMPTY_JOINT_SURFACE_POINTS)

  const [ranges, setRanges] = useState<JointSurfaceRanges>(EMPTY_JOINT_SURFACE_RANGES)

  const [osteoporosisSide, setOsteoporosisSide] = useState<OsteoporosisSide | null>(null)
  const [osteoporosisPattern, setOsteoporosisPattern] = useState<OsteoporosisPattern | null>(null)

  const osteoporosis =
    osteoporosisSide === null || osteoporosisPattern === null
      ? null
      : { side: osteoporosisSide, pattern: osteoporosisPattern }

  const setPointDescription = (
    point: JointSurfacePointId,
    description: SurfaceSclerosisDescription | null
  ): void => {
    setSurfaces((current) => ({ ...current, [point]: description }))
  }

  const setPointRange = (
    point: JointSurfacePointId,
    side: JointSurfaceRangeSide,
    range: JointSurfaceRangeValue
  ): void => {
    setRanges((current) => ({ ...current, [point]: { ...current[point], [side]: range } }))
  }

  const canAddDescription =
    osteoporosis !== null || JOINT_SURFACE_POINT_IDS.some((point) => surfaces[point] !== null)

  const addDescription = (): void => {
    const notes = JOINT_SURFACE_POINT_IDS.flatMap((point): JointSpacePointNote[] => {
      const description = surfaces[point]
      return description === null ? [] : [{ ...JOINT_SURFACE_POINT_PLACES[point], description }]
    })

    if (notes.length === 0 && osteoporosis === null) return

    const rangeNotes = JOINT_SURFACE_POINT_IDS.flatMap((point): JointSurfaceRangeNote[] =>
      JOINT_SURFACE_RANGE_SIDES.flatMap((level) => {
        const range = ranges[point][level]
        return range === null ? [] : [{ ...JOINT_SURFACE_POINT_PLACES[point], level, range }]
      })
    )

    onAddText(jointSurfaceDescription(notes, osteoporosis, rangeNotes))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставные поверхности коленных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание суставных поверхностей в текстовое поле"
            disabled={!canAddDescription}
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

          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого коленного сустава"
              className="h-full bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${kneeLeftImage})` }}
            />
            <JointSurfacePointMarkers
              point="rightLateral"
              caption="Правая латеральная"
              horizontal="left-1/3"
              align="start"
              description={surfaces.rightLateral}
              onDescriptionChange={setPointDescription}
              ranges={ranges.rightLateral}
              onRangeChange={setPointRange}
            />
            <JointSurfacePointMarkers
              point="rightMedial"
              caption="Правая медиальная"
              horizontal="left-2/3"
              align="end"
              description={surfaces.rightMedial}
              onDescriptionChange={setPointDescription}
              ranges={ranges.rightMedial}
              onRangeChange={setPointRange}
            />
          </div>

          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого коленного сустава"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${kneeRightImage})` }}
            />
            <JointSurfacePointMarkers
              point="leftMedial"
              caption="Левая медиальная"
              horizontal="left-1/3"
              align="end"
              description={surfaces.leftMedial}
              onDescriptionChange={setPointDescription}
              ranges={ranges.leftMedial}
              onRangeChange={setPointRange}
            />
            <JointSurfacePointMarkers
              point="leftLateral"
              caption="Левая латеральная"
              horizontal="left-2/3"
              align="end"
              description={surfaces.leftLateral}
              onDescriptionChange={setPointDescription}
              ranges={ranges.leftLateral}
              onRangeChange={setPointRange}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
