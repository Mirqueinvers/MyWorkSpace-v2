import { useId } from 'react'
import { MarkerFrame } from '../../../ui/MarkerSelect'
import { MARKER_SIZE, closedRadiusClassName } from '../../../ui/markerGeometry'
import {
  FOOT_FIRST_MTP_CYST_OPTIONS,
  FOOT_FIRST_MTP_DEVIATION_DEGREES,
  FOOT_FIRST_MTP_DEVIATION_DIRECTIONS,
  FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS,
  FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS,
  FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS,
  type FootFirstMtpCystSize,
  type FootFirstMtpDeviationDegree,
  type FootFirstMtpDeviationDirection,
  type FootFirstMtpJointSurfaceGrade,
  type FootFirstMtpJointSpaceGrade,
  type FootFirstMtpOsteophyteSize
} from './description/firstMtp'

export type FootFirstMtpMarkerMode =
  | 'Суставные щели'
  | 'Суставные поверхности'
  | 'Остеофиты'
  | 'Кисты'
  | 'Девиация'
  | 'Степень девиации'

export type FootFirstMtpMarkerGrade =
  | FootFirstMtpJointSpaceGrade
  | FootFirstMtpJointSurfaceGrade
  | FootFirstMtpOsteophyteSize
  | FootFirstMtpCystSize
  | FootFirstMtpDeviationDirection
  | FootFirstMtpDeviationDegree

/** What one joint holds: the picked grade of every section, or null while that section is unmarked. */
export type FootFirstMtpSectionMarks = Record<
  FootFirstMtpMarkerMode,
  FootFirstMtpMarkerGrade | null
>

interface FootFirstMtpMarkerSection {
  caption: string
  mode: FootFirstMtpMarkerMode
  grades: readonly FootFirstMtpMarkerGrade[]
}

const JOINT_SPACE_SECTION: FootFirstMtpMarkerSection = {
  caption: 'Суставные щели',
  mode: 'Суставные щели',
  grades: FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS
}

const JOINT_SURFACES_SECTION: FootFirstMtpMarkerSection = {
  caption: 'Суставные поверхности',
  mode: 'Суставные поверхности',
  grades: FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS
}

const OSTEOPHYTES_SECTION: FootFirstMtpMarkerSection = {
  caption: 'Остеофиты',
  mode: 'Остеофиты',
  grades: FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS
}

const CYSTS_SECTION: FootFirstMtpMarkerSection = {
  caption: 'Кисты',
  mode: 'Кисты',
  grades: FOOT_FIRST_MTP_CYST_OPTIONS
}

const DEVIATION_SECTION: FootFirstMtpMarkerSection = {
  caption: 'Девиация',
  mode: 'Девиация',
  grades: FOOT_FIRST_MTP_DEVIATION_DIRECTIONS
}

const DEVIATION_DEGREE_SECTION: FootFirstMtpMarkerSection = {
  caption: 'Степень девиации',
  mode: 'Степень девиации',
  grades: FOOT_FIRST_MTP_DEVIATION_DEGREES
}

/** All six sections in the order the added description lists them; the panel arranges them itself. */
const FOOT_FIRST_MTP_SECTIONS: readonly FootFirstMtpMarkerSection[] = [
  JOINT_SPACE_SECTION,
  JOINT_SURFACES_SECTION,
  OSTEOPHYTES_SECTION,
  CYSTS_SECTION,
  DEVIATION_SECTION,
  DEVIATION_DEGREE_SECTION
]

/** The tarsal and tarsometatarsal joints carry no phalanges, so their panel drops the deviation pair. */
const FOOT_TARSOMETATARSAL_SECTIONS: readonly FootFirstMtpMarkerSection[] = [
  JOINT_SPACE_SECTION,
  JOINT_SURFACES_SECTION,
  OSTEOPHYTES_SECTION,
  CYSTS_SECTION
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
  FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS.length,
  FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS.length,
  FOOT_FIRST_MTP_CYST_OPTIONS.length
)

/** «Девиация» stacked over «Степень девиации» in the column the osteophytes leave free. */
const DEVIATION_COLUMN_HEIGHT =
  `calc(${sectionHeight(FOOT_FIRST_MTP_DEVIATION_DIRECTIONS.length)} + ${SECTION_ROW_GAP} + ` +
  `${sectionHeight(FOOT_FIRST_MTP_DEVIATION_DEGREES.length)})`

/** Without the deviation pair the osteophytes span the whole second row instead of sharing it. */
const OSTEOPHYTE_ROW_HEIGHT = sectionHeight(FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS.length)

// Two rows: the joint space, the surfaces and the cysts, then the osteophytes beside the stacked
// deviation pair, which is the taller of the two — hence the `max`.
const PANEL_HEIGHT_WITH_DEVIATION =
  `calc(${sectionHeight(FIRST_ROW_CHIPS)} + ${SECTION_ROW_GAP} + ` +
  `max(${OSTEOPHYTE_ROW_HEIGHT}, ${DEVIATION_COLUMN_HEIGHT}) + ` +
  `2 * ${PANEL_PADDING} + ${PANEL_CHROME})`

const PANEL_HEIGHT_WITHOUT_DEVIATION =
  `calc(${sectionHeight(FIRST_ROW_CHIPS)} + ${SECTION_ROW_GAP} + ${OSTEOPHYTE_ROW_HEIGHT} + ` +
  `2 * ${PANEL_PADDING} + ${PANEL_CHROME})`

const panelClassName = (open: boolean, align: 'start' | 'end', unfold: 'up' | 'down'): string =>
  // The panel grows away from the circle, keeping the edge it is anchored by in place: `up` puts its
  // bottom edge on the joint's, `down` its top edge. The metatarsophalangeal joints sit below the
  // middle of the picture, where a panel this tall would be clipped by the lower edge unfolding down;
  // the tarsometatarsal and tarsal ones sit above the middle, so for them the directions are the other
  // way round.
  'absolute z-10 grid grid-cols-3 gap-x-2 gap-y-2 overflow-hidden border ' +
  'transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ' +
  (unfold === 'up' ? 'bottom-0 ' : 'top-0 ') +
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

interface FootFirstMtpSectionCellProps {
  section: FootFirstMtpMarkerSection
  marks: FootFirstMtpSectionMarks
  onChange: (section: FootFirstMtpMarkerMode, grade: FootFirstMtpMarkerGrade | null) => void
  className?: string
}

function FootFirstMtpSectionCell({
  section: { caption, mode, grades },
  marks,
  onChange,
  className = ''
}: FootFirstMtpSectionCellProps): React.JSX.Element {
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

/** Which sections the panel offers: only the joints that carry phalanges can deviate. */
export type FootFirstMtpMarkerSections = 'withDeviation' | 'withoutDeviation'

interface FootFirstMtpMarkerProps {
  /** Russian name of the joint, the only thing that identifies the marker to a screen reader. */
  label: string
  marks: FootFirstMtpSectionMarks
  onChange: (section: FootFirstMtpMarkerMode, grade: FootFirstMtpMarkerGrade | null) => void
  /** The deviation pair is left out where there are no phalanges to deviate. */
  sections?: FootFirstMtpMarkerSections
  /** Which way the panel grows: see `panelClassName`. */
  unfold?: 'up' | 'down'
  className?: string
  align?: 'start' | 'end'
}

/**
 * One joint of one foot, picked section by section as in the hand window: the groups of
 * `hand/HandJointMarker` over the same two-row grid, the chips being the foot's own. The
 * metatarsophalangeal joints of all five toes, the tarsometatarsal ones and the two tarsal ones share
 * it, their findings gathered into one block per group.
 */
export default function FootFirstMtpMarker({
  label,
  marks,
  onChange,
  sections = 'withDeviation',
  unfold = 'up',
  className = '',
  align = 'start'
}: FootFirstMtpMarkerProps): React.JSX.Element {
  const hasDeviation = sections === 'withDeviation'
  const listedSections = hasDeviation ? FOOT_FIRST_MTP_SECTIONS : FOOT_TARSOMETATARSAL_SECTIONS

  const pickedSummary = listedSections
    .flatMap(({ caption, mode }) => {
      const grade = marks[mode]
      return grade === null ? [] : [`${caption}: ${grade}`]
    })
    .join('; ')

  const isPicked = listedSections.some(({ mode }) => marks[mode] !== null)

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
          className={panelClassName(open, align, unfold)}
          style={{
            width: open ? PANEL_WIDTH : MARKER_SIZE.default.width,
            height: open
              ? hasDeviation
                ? PANEL_HEIGHT_WITH_DEVIATION
                : PANEL_HEIGHT_WITHOUT_DEVIATION
              : MARKER_SIZE.default.height
          }}
        >
          <FootFirstMtpSectionCell
            section={JOINT_SPACE_SECTION}
            marks={marks}
            onChange={onChange}
          />
          <FootFirstMtpSectionCell
            section={JOINT_SURFACES_SECTION}
            marks={marks}
            onChange={onChange}
          />
          <FootFirstMtpSectionCell section={CYSTS_SECTION} marks={marks} onChange={onChange} />

          {hasDeviation ? (
            <>
              <FootFirstMtpSectionCell
                section={OSTEOPHYTES_SECTION}
                marks={marks}
                onChange={onChange}
                className="col-span-2"
              />
              <div className="flex min-w-0 flex-col gap-2">
                <FootFirstMtpSectionCell
                  section={DEVIATION_SECTION}
                  marks={marks}
                  onChange={onChange}
                />
                <FootFirstMtpSectionCell
                  section={DEVIATION_DEGREE_SECTION}
                  marks={marks}
                  onChange={onChange}
                />
              </div>
            </>
          ) : (
            <FootFirstMtpSectionCell
              section={OSTEOPHYTES_SECTION}
              marks={marks}
              onChange={onChange}
              className="col-span-3"
            />
          )}
        </div>
      )}
    </MarkerFrame>
  )
}
