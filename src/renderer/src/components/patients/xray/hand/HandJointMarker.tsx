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

/** Which way the panel unfolds out of the marker (see panelClassName). */
export type HandMarkerPlacement = 'up' | 'down'

interface HandMarkerSection {
  caption: string
  mode: HandMarkerMode
  grades: readonly HandMarkerGrade[]
}

const JOINT_SPACE_SECTION: HandMarkerSection = {
  caption: 'Суставные щели',
  mode: 'Суставные щели',
  grades: HAND_JOINT_SPACE_GRADE_OPTIONS
}

const JOINT_SURFACES_SECTION: HandMarkerSection = {
  caption: 'Суставные поверхности',
  mode: 'Суставные поверхности',
  grades: HAND_JOINT_SURFACE_GRADE_OPTIONS
}

const OSTEOPHYTES_SECTION: HandMarkerSection = {
  caption: 'Остеофиты',
  mode: 'Остеофиты',
  grades: HAND_OSTEOPHYTE_OPTIONS
}

const CYSTS_SECTION: HandMarkerSection = {
  caption: 'Кисты',
  mode: 'Кисты',
  grades: HAND_CYST_OPTIONS
}

const DEVIATION_SECTION: HandMarkerSection = {
  caption: 'Девиация',
  mode: 'Девиация',
  grades: HAND_DEVIATION_DIRECTIONS
}

const DEVIATION_DEGREE_SECTION: HandMarkerSection = {
  caption: 'Степень девиации',
  mode: 'Степень девиации',
  grades: HAND_DEVIATION_DEGREES
}

/** All six sections in the order the added description lists them; the panel arranges them itself. */
const HAND_MARKER_SECTIONS: readonly HandMarkerSection[] = [
  JOINT_SPACE_SECTION,
  JOINT_SURFACES_SECTION,
  OSTEOPHYTES_SECTION,
  CYSTS_SECTION,
  DEVIATION_SECTION,
  DEVIATION_DEGREE_SECTION
]

/**
 * The grid is three columns wide. The widest chip of a single section is «Крупные (более 3 мм)»
 * (≈ 131 px at the chips' 12 px) plus the chip's `px-1` and border, so 29 rem leaves each of the
 * three columns ≈ 143 px; «Остеофиты» spans two columns for its ≈ 260 px chip.
 */
const PANEL_WIDTH = '29rem'

// The panel's height is computed because it animates from the marker's circle to the whole grid,
// and CSS cannot interpolate towards `auto`: these numbers are the classes below — the caption's
// single line `h-3`, the chips' `h-5` with `gap-1`, `gap-y-2` and `p-2`. A mismatch clips.
const SECTION_CAPTION_HEIGHT = '0.75rem'
const SECTION_CAPTION_GAP = '0.25rem'
const CHIP_HEIGHT = '1.25rem'
const CHIP_GAP = '0.25rem'
const SECTION_ROW_GAP = '0.5rem'
const PANEL_PADDING = '0.5rem'
const PANEL_CHROME = '0.125rem'

const chipsHeight = (count: number): string =>
  `calc(${count} * ${CHIP_HEIGHT} + ${count - 1} * ${CHIP_GAP})`

const sectionHeight = (chips: number): string =>
  `calc(${SECTION_CAPTION_HEIGHT} + ${SECTION_CAPTION_GAP} + ${chipsHeight(chips)})`

/** The first row is as tall as its tallest section: the joint space, the surfaces or the cysts. */
const FIRST_ROW_CHIPS = Math.max(
  HAND_JOINT_SPACE_GRADE_OPTIONS.length,
  HAND_JOINT_SURFACE_GRADE_OPTIONS.length,
  HAND_CYST_OPTIONS.length
)

/** «Девиация» stacked over «Степень девиации» in the column the osteophytes leave free. */
const DEVIATION_COLUMN_HEIGHT =
  `calc(${sectionHeight(HAND_DEVIATION_DIRECTIONS.length)} + ${SECTION_ROW_GAP} + ` +
  `${sectionHeight(HAND_DEVIATION_DEGREES.length)})`

// Two rows: the joint space, the surfaces and the cysts, then the osteophytes beside the stacked
// deviation pair, which is the taller of the two — hence the `max`.
const PANEL_HEIGHT =
  `calc(${sectionHeight(FIRST_ROW_CHIPS)} + ${SECTION_ROW_GAP} + ` +
  `max(${sectionHeight(HAND_OSTEOPHYTE_OPTIONS.length)}, ${DEVIATION_COLUMN_HEIGHT}) + ` +
  `2 * ${PANEL_PADDING} + ${PANEL_CHROME})`

/** A joint asking for fewer sections keeps one row, the tallest of them setting the height. */
const singleRowHeight = (sections: readonly HandMarkerSection[]): string =>
  `calc(${sectionHeight(Math.max(...sections.map(({ grades }) => grades.length)))} + ` +
  `2 * ${PANEL_PADDING} + ${PANEL_CHROME})`

const panelClassName = (
  open: boolean,
  align: 'start' | 'end',
  placement: HandMarkerPlacement
): string =>
  // `up` by default: every joint of the picture but the first metacarpal one sits below its middle,
  // and a panel this tall would run out of the window above them.
  'absolute z-10 grid grid-cols-3 gap-x-2 gap-y-2 overflow-hidden border ' +
  'transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ' +
  (placement === 'up' ? 'bottom-0 ' : 'top-0 ') +
  (align === 'start' ? 'left-0 ' : 'right-0 ') +
  // Closed, the panel is the marker's own circle, so its padding and content have to go with it:
  // otherwise the clipped chips are painted inside that circle as white fragments.
  (open
    ? 'rounded-md border-neutral-200 bg-white p-2 opacity-100 shadow-lg shadow-neutral-900/5'
    : `pointer-events-none p-0 opacity-0 ${closedRadiusClassName('default')} border-transparent bg-transparent shadow-none`)

const chipClassName = (isPicked: boolean): string =>
  'flex h-5 w-full min-w-0 items-center justify-center rounded border px-1 text-xs leading-none ' +
  'whitespace-nowrap outline-none transition-colors duration-100 focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

interface HandMarkerSectionCellProps {
  section: HandMarkerSection
  marks: HandMarkerSectionMarks
  onChange: (section: HandMarkerMode, grade: HandMarkerGrade | null) => void
  className?: string
}

function HandMarkerSectionCell({
  section: { caption, mode, grades },
  marks,
  onChange,
  className = ''
}: HandMarkerSectionCellProps): React.JSX.Element {
  const captionId = useId()

  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      {/* One line, cut rather than wrapped: the caption box is exactly `SECTION_CAPTION_HEIGHT`
          tall, so a caption that wrapped would make the row taller than PANEL_HEIGHT and clip. */}
      <span
        id={captionId}
        className={
          'block h-3 overflow-hidden text-[0.62rem] leading-[0.75rem] whitespace-nowrap ' +
          'text-neutral-500'
        }
      >
        {caption}
      </span>

      <div role="listbox" aria-labelledby={captionId} className="flex flex-col gap-1">
        {grades.map((grade) => {
          const isPicked = marks[mode] === grade

          return (
            <button
              key={grade}
              type="button"
              role="option"
              aria-selected={isPicked}
              // A pick is a toggle, as in the other markers: the picked chip clears the mark.
              onClick={() => onChange(mode, isPicked ? null : grade)}
              className={chipClassName(isPicked)}
            >
              {grade}
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface HandJointMarkerProps {
  /** Russian name of the joint, the only thing that identifies the marker to a screen reader. */
  label: string
  marks: HandMarkerSectionMarks
  onChange: (section: HandMarkerMode, grade: HandMarkerGrade | null) => void
  className?: string
  align?: 'start' | 'end'
  /** Which way the panel unfolds; `up` unless the joint sits above the middle of the picture. */
  placement?: HandMarkerPlacement
  /** All six sections unless the joint holds fewer: the radiocarpal pair offers two. */
  sections?: readonly HandMarkerMode[]
}

/**
 * One marker over a joint that unfolds all six section groups at once, so the sections are picked
 * where the joint is instead of in a switcher above the picture: the captions «Суставные щели»,
 * «Суставные поверхности», «Остеофиты», «Кисты», «Девиация», «Степень девиации» head the groups.
 * They share a grid of two rows, which keeps the panel short enough to unfold inside the picture
 * even in a window of the default height; a joint holding fewer sections keeps a single row.
 */
export default function HandJointMarker({
  label,
  marks,
  onChange,
  className = '',
  align = 'start',
  placement = 'up',
  sections: requestedModes
}: HandJointMarkerProps): React.JSX.Element {
  const sections =
    requestedModes === undefined
      ? HAND_MARKER_SECTIONS
      : HAND_MARKER_SECTIONS.filter(({ mode }) => requestedModes.includes(mode))

  const pickedSummary = sections
    .flatMap(({ caption, mode }) => {
      const grade = marks[mode]
      return grade === null ? [] : [`${caption}: ${grade}`]
    })
    .join('; ')

  const isPicked = sections.some(({ mode }) => marks[mode] !== null)

  const panelHeight =
    sections.length === HAND_MARKER_SECTIONS.length ? PANEL_HEIGHT : singleRowHeight(sections)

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
          className={panelClassName(open, align, placement)}
          style={{
            width: open ? PANEL_WIDTH : MARKER_SIZE.default.width,
            height: open ? panelHeight : MARKER_SIZE.default.height
          }}
        >
          {sections.length === HAND_MARKER_SECTIONS.length ? (
            <>
              <HandMarkerSectionCell
                section={JOINT_SPACE_SECTION}
                marks={marks}
                onChange={onChange}
              />
              <HandMarkerSectionCell
                section={JOINT_SURFACES_SECTION}
                marks={marks}
                onChange={onChange}
              />
              <HandMarkerSectionCell section={CYSTS_SECTION} marks={marks} onChange={onChange} />
              <HandMarkerSectionCell
                section={OSTEOPHYTES_SECTION}
                marks={marks}
                onChange={onChange}
                className="col-span-2"
              />
              <div className="flex min-w-0 flex-col gap-2">
                <HandMarkerSectionCell
                  section={DEVIATION_SECTION}
                  marks={marks}
                  onChange={onChange}
                />
                <HandMarkerSectionCell
                  section={DEVIATION_DEGREE_SECTION}
                  marks={marks}
                  onChange={onChange}
                />
              </div>
            </>
          ) : (
            sections.map((section) => (
              <HandMarkerSectionCell
                key={section.mode}
                section={section}
                marks={marks}
                onChange={onChange}
              />
            ))
          )}
        </div>
      )}
    </MarkerFrame>
  )
}
