import { useId } from 'react'
import { MarkerFrame } from '../../../ui/MarkerSelect'
import { MARKER_SIZE, closedRadiusClassName } from '../../../ui/markerGeometry'
import { HAND_JOINT_SPACE_GRADE_OPTIONS, type HandJointSpaceGrade } from './description/jointSpace'
import {
  HAND_JOINT_SURFACE_GRADE_OPTIONS,
  type HandJointSurfaceGrade
} from './description/jointSurfaces'
import { HAND_OSTEOPHYTE_OPTIONS, type HandOsteophyteSize } from './description/osteophytes'
import { HAND_CYST_OPTIONS, type HandCystSize } from './description/cysts'
import {
  HAND_DEVIATION_DEGREES,
  HAND_DEVIATION_DIRECTIONS,
  type HandDeviationDegree,
  type HandDeviationDirection
} from './description/deviations'

export type HandMarkerMode =
  | 'Суставные щели'
  | 'Суставные поверхности'
  | 'Остеофиты'
  | 'Кисты'
  | 'Девиация'
  | 'Степень девиации'

export type HandMarkerGrade =
  | HandJointSpaceGrade
  | HandJointSurfaceGrade
  | HandOsteophyteSize
  | HandCystSize
  | HandDeviationDirection
  | HandDeviationDegree

/** What one joint holds: the picked grade of every section, or null while that section is unmarked. */
export type HandMarkerSectionMarks = Record<HandMarkerMode, HandMarkerGrade | null>

interface HandMarkerSection {
  caption: string
  mode: HandMarkerMode
  grades: readonly HandMarkerGrade[]
  /** The section takes a whole row: its chips are too long for a half-width column. */
  fullWidth?: boolean
}

const HAND_MARKER_SECTIONS: readonly HandMarkerSection[] = [
  { caption: 'Суставные щели', mode: 'Суставные щели', grades: HAND_JOINT_SPACE_GRADE_OPTIONS },
  {
    caption: 'Суставные поверхности',
    mode: 'Суставные поверхности',
    grades: HAND_JOINT_SURFACE_GRADE_OPTIONS
  },
  {
    caption: 'Остеофиты',
    mode: 'Остеофиты',
    grades: HAND_OSTEOPHYTE_OPTIONS,
    fullWidth: true
  },
  { caption: 'Кисты', mode: 'Кисты', grades: HAND_CYST_OPTIONS, fullWidth: true },
  { caption: 'Девиация', mode: 'Девиация', grades: HAND_DEVIATION_DIRECTIONS },
  {
    caption: 'Степень девиации',
    mode: 'Степень девиации',
    grades: HAND_DEVIATION_DEGREES
  }
]

/** Wide enough for the longest chip, «Массивные, деформирующие (3 мм и более)», on one line. */
const PANEL_WIDTH = '18rem'

// The panel's height is computed because it animates from the marker's circle to the whole grid,
// and CSS cannot interpolate towards `auto`: these numbers are the classes below — the chips' `h-6`
// with `gap-1`, the caption's two-line box `h-[1.24rem]`, `gap-y-2` and `p-2`. A mismatch clips.
const CHIP_HEIGHT = '1.5rem'
const CHIP_GAP = '0.25rem'
const SECTION_TITLE_HEIGHT = '1.24rem'
const SECTION_TITLE_GAP = '0.25rem'
const SECTION_ROW_GAP = '0.5rem'
const PANEL_PADDING = '0.5rem'
const PANEL_CHROME = '0.125rem'

const chipsHeight = (count: number): string =>
  `calc(${count} * ${CHIP_HEIGHT} + ${count - 1} * ${CHIP_GAP})`

const sectionHeight = (chips: number): string =>
  `calc(${SECTION_TITLE_HEIGHT} + ${SECTION_TITLE_GAP} + ${chipsHeight(chips)})`

// Four rows: the four-grade joint-space and joint-surface pair, «Остеофиты», «Кисты», then
// «Девиация» beside «Степень девиации» — a row is as tall as its taller section, three chips.
const PANEL_HEIGHT =
  `calc(${sectionHeight(HAND_JOINT_SPACE_GRADE_OPTIONS.length)} + ` +
  `${sectionHeight(HAND_OSTEOPHYTE_OPTIONS.length)} + ` +
  `${sectionHeight(HAND_CYST_OPTIONS.length)} + ` +
  `${sectionHeight(HAND_DEVIATION_DEGREES.length)} + 3 * ${SECTION_ROW_GAP} + ` +
  `2 * ${PANEL_PADDING} + ${PANEL_CHROME})`

const panelClassName = (open: boolean, align: 'start' | 'end'): string =>
  // `bottom-0`: every joint of the picture sits below its middle, so the panel can only unfold
  // upwards without running out of the window.
  'absolute bottom-0 z-10 grid grid-cols-2 gap-x-2 gap-y-2 overflow-hidden border ' +
  'transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ' +
  (align === 'start' ? 'left-0 ' : 'right-0 ') +
  // Closed, the panel is the marker's own circle, so its padding and content have to go with it:
  // otherwise the clipped chips are painted inside that circle as white fragments.
  (open
    ? 'rounded-md border-neutral-200 bg-white p-2 opacity-100 shadow-lg shadow-neutral-900/5'
    : `pointer-events-none p-0 opacity-0 ${closedRadiusClassName('default')} border-transparent bg-transparent shadow-none`)

const chipClassName = (isPicked: boolean): string =>
  'flex h-6 w-full min-w-0 items-center justify-center rounded border px-1 text-xs leading-none ' +
  'whitespace-nowrap outline-none transition-colors duration-100 focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

interface HandJointMarkerProps {
  /** Russian name of the joint, the only thing that identifies the marker to a screen reader. */
  label: string
  marks: HandMarkerSectionMarks
  onChange: (section: HandMarkerMode, grade: HandMarkerGrade | null) => void
  className?: string
  align?: 'start' | 'end'
}

/**
 * One marker over a joint that unfolds all six section groups at once, so the sections are picked
 * where the joint is instead of in a switcher above the picture: the captions «Суставные щели»,
 * «Суставные поверхности», «Остеофиты», «Кисты», «Девиация», «Степень девиации» head the groups.
 */
export default function HandJointMarker({
  label,
  marks,
  onChange,
  className = '',
  align = 'start'
}: HandJointMarkerProps): React.JSX.Element {
  const panelBaseId = useId()

  const pickedSummary = HAND_MARKER_SECTIONS.flatMap(({ caption, mode }) => {
    const grade = marks[mode]
    return grade === null ? [] : [`${caption}: ${grade}`]
  }).join('; ')

  const isPicked = HAND_MARKER_SECTIONS.some(({ mode }) => marks[mode] !== null)

  return (
    <MarkerFrame
      label={label}
      pickedSummary={pickedSummary === '' ? null : pickedSummary}
      isPicked={isPicked}
      size="default"
      className={className}
    >
      {({ open, panelId }) => (
        <div
          id={panelId}
          aria-hidden={!open}
          inert={!open}
          className={panelClassName(open, align)}
          style={{
            width: open ? PANEL_WIDTH : MARKER_SIZE.default.width,
            height: open ? PANEL_HEIGHT : MARKER_SIZE.default.height
          }}
        >
          {HAND_MARKER_SECTIONS.map(({ caption, mode, grades, fullWidth = false }, index) => {
            const captionId = `${panelBaseId}-${index}`

            return (
              <div
                key={caption}
                className={`flex min-w-0 flex-col gap-1${fullWidth ? ' col-span-2' : ''}`}
              >
                <span
                  id={captionId}
                  className={
                    'block h-[1.24rem] overflow-hidden text-[0.62rem] leading-[0.62rem] ' +
                    'text-neutral-500'
                  }
                >
                  {caption}
                </span>

                <div role="listbox" aria-labelledby={captionId} className="flex flex-col gap-1">
                  {grades.map((grade) => {
                    const isGradePicked = marks[mode] === grade

                    return (
                      <button
                        key={grade}
                        type="button"
                        role="option"
                        aria-selected={isGradePicked}
                        // A pick is a toggle, as in the other markers: the picked chip clears the mark.
                        onClick={() => onChange(mode, isGradePicked ? null : grade)}
                        className={chipClassName(isGradePicked)}
                      >
                        {grade}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </MarkerFrame>
  )
}
