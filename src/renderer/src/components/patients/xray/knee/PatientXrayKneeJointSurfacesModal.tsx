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
  /**
   * Phrase of the described points: the window reports the text and nothing else — the field it lands
   * in belongs to the detail window (PatientXrayStudyDetailModal), which appends it to its own state.
   */
  onAddText: (text: string) => void
  /** Close the window: Escape and its own «✕». The backdrop is dimming only. */
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/** «Добавить» in the bar: the primary colour of a commit, kept at the height of the «✕» next to it. */
const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

/** A lateralisation mark: the plain letter in the corner of the picture area, as a radiograph has it. */
const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

/**
 * Anchor of the points: the joint line, a little below the middle of the picture (56 %), raised by
 * 0.8 cm — the same place the joint space window marks, so both windows point at the same line.
 */
const jointSurfacePointTop = 'top-[calc(56%_-_0.8cm)]'

/**
 * The two range markers of a point are half its size, 5 mm off its edge: their centres sit half a
 * marker + 5 mm + half a point away from the point's centre — 1.25 cm above and below it, folded into
 * the anchor of the point itself (56 % − 0.8 cm). Spelled out because Tailwind has to see the class
 * itself; `cm` keeps the distance physical, as the offset of the point is.
 */
const jointSurfaceRangeAboveTop = 'top-[calc(56%_-_2.05cm)]'
const jointSurfaceRangeBelowTop = 'top-[calc(56%_+_0.45cm)]'

/**
 * Degrees of sclerosis offered for one point of the surfaces. The strings are user-facing and
 * therefore Russian; the flow hands a pick over as text, so the phrase builder (jointSurfaceDescription
 * in description/jointSurfaces.ts) works from these very strings.
 */
const SURFACE_SCLEROSIS_DESCRIPTIONS = [
  'Незначительный склероз',
  'Умеренный склероз',
  'Выраженный склероз',
  'Резко выраженный склероз'
] as const

type SurfaceSclerosisDescription = (typeof SURFACE_SCLEROSIS_DESCRIPTIONS)[number]

/**
 * The two groups of the card over the pictures: which joints the osteoporosis covers and how it looks.
 * The strings are user-facing, therefore Russian, and the phrase builder (jointSurfaceDescription in
 * description/jointSurfaces.ts) works from these very strings.
 */
const OSTEOPOROSIS_SIDES = ['Справа', 'Двухсторонний', 'Слева'] as const
const OSTEOPOROSIS_PATTERNS = ['Диффузный', 'Пятнистый'] as const

type OsteoporosisSide = (typeof OSTEOPOROSIS_SIDES)[number]
type OsteoporosisPattern = (typeof OSTEOPOROSIS_PATTERNS)[number]

/** The four points of the window, two per joint — the same places the joint space window marks. */
type JointSurfacePointId = 'leftLateral' | 'leftMedial' | 'rightMedial' | 'rightLateral'

type JointSurfacePoints = Record<JointSurfacePointId, SurfaceSclerosisDescription | null>

/** Nothing described yet: a fresh window starts with four unmarked points. */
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

/** The right joint first, because it is the one drawn on the left half of the picture. */
const JOINT_SURFACE_POINT_IDS: readonly JointSurfacePointId[] = [
  'rightLateral',
  'rightMedial',
  'leftMedial',
  'leftLateral'
]

/**
 * Numbers the range markers offer. Two picks make a range — «3–7» — which the phrase reads in three
 * groups: 1–3 mm are small foci, 4–6 medium, 7–10 large (jointSurfaceFocusSize in description/jointSurfaces.ts), so the
 * two lists have to change together.
 */
const RANGE_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

type RangeOption = (typeof RANGE_OPTIONS)[number]

/** What one marker holds: its two ends in the order of RANGE_OPTIONS, or nothing while half picked. */
type JointSurfaceRangeValue = readonly [RangeOption, RangeOption] | null

/** The two markers of one point, keyed by the side of the joint line they sit on. */
type JointSurfaceRanges = Record<
  JointSurfacePointId,
  Record<JointSurfaceRangeSide, JointSurfaceRangeValue>
>

/** The two markers of a point: above the joint line and below it. */
const JOINT_SURFACE_RANGE_SIDES: readonly JointSurfaceRangeSide[] = ['above', 'below']

/** Nothing picked: a fresh window starts with two empty ranges at every point. */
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
  /** Caption of the group, user-facing: «Остеопороз», «Характер остеопороза». */
  caption: string
  options: readonly T[]
  /** Nothing picked yet: the card opens with both groups empty. */
  value: T | null
  onChange: (value: T) => void
}

/**
 * One group of the card of the window: the caption, and under it the options in one row with the picked
 * one filled. Toggle buttons with `aria-pressed` rather than a dropdown, as in the joint space window.
 */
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
  /** Which of the four points these three markers describe. */
  point: JointSurfacePointId
  /** «Правая латеральная» — the name the three markers of one point share. */
  caption: string
  /** Column of the point on its half of the picture: `left-1/3` or `left-2/3`. */
  horizontal: string
  /** Which way the lists of this point grow, so none of them is clipped by the window. */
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

/**
 * One point of the surfaces together with its two range markers: the point itself at a centimetre, the
 * ranges at half that, 5 mm off its edge, one above and one below. The picked ranges close the phrase
 * with one sentence about cystic changes (jointSurfaceDescription in description/jointSurfaces.ts).
 */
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

/**
 * Window of the articular surfaces of the knee joints: the second window opened from the fourth
 * quarter of the detail window (PatientXrayStudyDetailModal), next to «Суставная щель», and built the
 * same way — it stacks on top of the detail window (z-[60] over its z-50), repeats its size and hands
 * the phrase it has built up through onAddText.
 *
 * The points mark the degree of sclerosis of a surface, so an unmarked point is a surface without
 * sclerosis: the phrase reads it as «не изменены». Each point also carries two half-size range markers
 * (1–10), one above and one below it, which close the phrase with one sentence about cystic changes. The
 * card over the pictures picks the osteoporosis, which a surface cannot show: the pick closes the phrase
 * and needs no mark of its own.
 */
export default function PatientXrayKneeJointSurfacesModal({
  onAddText,
  onClose
}: PatientXrayKneeJointSurfacesModalProps): React.JSX.Element {
  // Escape closes the window; the detail window under it steps aside while this one is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [surfaces, setSurfaces] = useState<JointSurfacePoints>(EMPTY_JOINT_SURFACE_POINTS)

  // Not marks of their own: every picked range closes the phrase with a sentence (description/jointSurfaces.ts).
  const [ranges, setRanges] = useState<JointSurfaceRanges>(EMPTY_JOINT_SURFACE_RANGES)

  // Both halves of the osteoporosis start unpicked: the sentence names the joints and the pattern
  // together, and a card the user never touched must not claim osteoporosis.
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

  /** A mark or the osteoporosis: only then is there anything to add to the field underneath. */
  const canAddDescription =
    osteoporosis !== null || JOINT_SURFACE_POINT_IDS.some((point) => surfaces[point] !== null)

  /**
   * «Добавить»: the described points, the picked osteoporosis and the picked ranges become the phrase of
   * the description (jointSurfaceDescription) and go to the detail window, after which this window
   * closes — the text it has just produced is in the field underneath.
   */
  const addDescription = (): void => {
    const notes = JOINT_SURFACE_POINT_IDS.flatMap((point): JointSpacePointNote[] => {
      const description = surfaces[point]
      return description === null ? [] : [{ ...JOINT_SURFACE_POINT_PLACES[point], description }]
    })

    // A range alone would open with «на этом фоне» and point at nothing, so the phrase needs a mark or
    // the osteoporosis — it is a statement about the bone and stands on its own.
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
      {/* The backdrop is dimming only: under this window lies a window whose fields may already be
          filled in, and a stray click must not take the step away. */}
      {/* The size repeats the detail window: a step of the same flow must not read as a hint. */}
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        {/* «Добавить» takes the left edge of the bar, mr-auto pushes the «✕» to the right one. It is
            disabled while nothing is picked: an empty phrase would only leave a blank line. */}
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
          {/* The card sits over the pictures because its answer describes both joints at once and
              belongs to none of the points. */}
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

          {/* A front view puts the patient's right side on the viewer's left, so R marks the left
              corner and L the right one. Both are decorative: each half is named by its picture. */}
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Each half carries the points of its joint at 1/3 and 2/3 of its width, and every point
              brings its two range markers. Every list opens inwards, because the window's
              overflow-hidden would clip one growing outwards. */}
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
          {/* The line marks the border between the joints: without it two pictures of the same tone
              blend into one. */}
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
