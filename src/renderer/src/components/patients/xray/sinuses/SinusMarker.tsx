import { useId, type ReactNode } from 'react'
import { MarkerFrame } from '../../../ui/MarkerSelect'
import { MARKER_SIZE, closedRadiusClassName } from '../../../ui/markerGeometry'

/** The list's `w-52` of MarkerSelect: the rows keep the same paddings, so they keep the same width. */
const PANEL_WIDTH = '13rem'

// A panel this tall cannot interpolate towards `auto`, so its height is computed from the classes
// below: the rows' `h-7`, the captions' `h-3`, the `gap-1` inside a group, the panel's `gap-2` and
// `p-1`, and the 1 px borders of the panel and of each contour. A mismatch clips.
const ROW_HEIGHT = '1.75rem'
const CAPTION_HEIGHT = '0.75rem'
const CAPTION_GAP = '0.25rem'
const GROUP_GAP = '0.5rem'
const PANEL_PADDING = '0.25rem'
const PANEL_CHROME = '0.125rem'
const CONTOUR_CHROME = '0.125rem'

/** One row of the panel and the mark it picks. */
export interface SinusMarkOption<M> {
  label: string
  mark: M
}

/** A caption over the contour holding the options that belong to one diagnosis. */
export interface SinusMarkGroup<M> {
  caption: string
  options: SinusMarkOption<M>[]
}

/** Every caption with its contour, every row, and the `gap-2` between two of the panel's children. */
const panelHeight = (groups: number, groupRows: number, markRows: number): string =>
  'calc(' +
  `${groups} * (${CAPTION_HEIGHT} + ${CAPTION_GAP} + ${CONTOUR_CHROME})` +
  ` + ${groups + markRows - 1} * ${GROUP_GAP}` +
  ` + ${groupRows + markRows} * ${ROW_HEIGHT}` +
  ` + 2 * ${PANEL_PADDING} + ${PANEL_CHROME})`

const panelClassName = (open: boolean, align: 'start' | 'end'): string =>
  'absolute top-0 z-10 flex flex-col gap-2 overflow-hidden border ' +
  'transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ' +
  (align === 'start' ? 'left-0 ' : 'right-0 ') +
  // Closed, the panel is the marker's own circle, so its padding and content go with it — otherwise
  // the clipped rows are painted inside that circle as white fragments.
  (open
    ? 'rounded-md border-neutral-200 bg-white p-1 shadow-lg shadow-neutral-900/5'
    : `pointer-events-none p-0 opacity-0 ${closedRadiusClassName('default')} border-transparent bg-transparent shadow-none`)

interface SinusOptionRowProps {
  label: string
  isSelected: boolean
  onPick: () => void
}

function SinusOptionRow({ label, isSelected, onPick }: SinusOptionRowProps): React.JSX.Element {
  return (
    <button
      type="button"
      role="option"
      aria-selected={isSelected}
      // A pick is a toggle, as in MarkerSelect: the picked row clears the mark.
      onClick={onPick}
      className={
        'flex h-7 w-full items-center justify-between gap-2 px-2.5 text-left text-xs outline-none ' +
        'transition-colors duration-100 ' +
        (isSelected
          ? 'bg-sky-50 text-sky-900'
          : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:bg-neutral-100')
      }
    >
      <span className="min-w-0 truncate">{label}</span>
      <span aria-hidden="true" className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
        {isSelected && (
          <svg viewBox="0 0 12 12" className="h-3 w-3 text-neutral-900">
            <path
              d="M2.5 6.5 5 9l4.5-6"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.4"
            />
          </svg>
        )}
      </span>
    </button>
  )
}

interface SinusGroupProps {
  caption: string
  children: ReactNode
}

/** A caption over a contour: the rows inside it belong to one diagnosis, as the caption says. */
function SinusGroup({ caption, children }: SinusGroupProps): React.JSX.Element {
  const captionId = useId()

  return (
    <div className="flex flex-col gap-1">
      {/* One line, cut rather than wrapped: the caption box is exactly `CAPTION_HEIGHT` tall. */}
      <span
        id={captionId}
        className={
          'block h-3 overflow-hidden text-[0.62rem] leading-[0.75rem] whitespace-nowrap ' +
          'text-neutral-500'
        }
      >
        {caption}
      </span>
      <div
        role="group"
        aria-labelledby={captionId}
        className="overflow-hidden rounded-md border border-neutral-200"
      >
        {children}
      </div>
    </div>
  )
}

interface SinusMarkerProps<M> {
  /** Russian name of the marker's place on the picture, the only thing that identifies it to a screen reader. */
  label: string
  value: M | null
  onChange: (value: M | null) => void
  /** The diagnoses of this sinus, each a caption over the options it holds. */
  groups: SinusMarkGroup<M>[]
  /** Marks that have no variations of their own: one row each, below the groups. */
  marks: SinusMarkOption<M>[]
  /**
   * The name of a mark: the picked summary for screen readers, and what tells the picked row from the
   * rest — so two marks of one sinus must never share it.
   */
  summary: (mark: M) => string
  className?: string
  align?: 'start' | 'end'
}

/**
 * A marker over a sinus whose list is several parts rather than a flat set of values: each diagnosis
 * gets a caption and a contour over the options it offers, and the marks without variations stand
 * alone below them. The frame is shared with MarkerSelect, so hover, focus, Escape and the morph
 * behave the same way; only the panel is this marker's own. Every marker of the picture is built on
 * it — the two sinus pairs and the nasal septum differ in the marks they offer, not in how they are
 * drawn.
 */
export default function SinusMarker<M>({
  label,
  value,
  onChange,
  groups,
  marks,
  summary,
  className = '',
  align = 'start'
}: SinusMarkerProps<M>): React.JSX.Element {
  const rows = groups.reduce((count, group) => count + group.options.length, 0)

  const isPicked = (option: SinusMarkOption<M>): boolean =>
    value !== null && summary(value) === summary(option.mark)

  const renderRow = (option: SinusMarkOption<M>): React.JSX.Element => (
    <SinusOptionRow
      key={option.label}
      label={option.label}
      isSelected={isPicked(option)}
      onPick={() => onChange(isPicked(option) ? null : option.mark)}
    />
  )

  return (
    <MarkerFrame
      label={label}
      pickedSummary={value === null ? null : summary(value)}
      isPicked={value !== null}
      size="default"
      className={className}
    >
      {({ open, panelId }) => (
        <div
          id={panelId}
          role="listbox"
          aria-label={label}
          aria-hidden={!open}
          inert={!open}
          className={panelClassName(open, align)}
          style={{
            width: open ? PANEL_WIDTH : MARKER_SIZE.default.width,
            height: open
              ? panelHeight(groups.length, rows, marks.length)
              : MARKER_SIZE.default.height
          }}
        >
          {groups.map((group) => (
            <SinusGroup key={group.caption} caption={group.caption}>
              {group.options.map(renderRow)}
            </SinusGroup>
          ))}
          {marks.map(renderRow)}
        </div>
      )}
    </MarkerFrame>
  )
}
