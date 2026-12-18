import { useId, useState, type ReactNode } from 'react'
import { MARKER_SIZE, closedRadiusClassName, type MarkerSize } from './markerGeometry'

const markerButtonClassName = (isPicked: boolean): string =>
  'h-full w-full rounded-full outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'bg-sky-500/50 ring-1 ring-sky-600/50 hover:bg-sky-500/60'
    : 'bg-sky-400/30 hover:bg-sky-400/50')

/**
 * Height of one option row — it is the row's `h-7` class: fixed instead of grown by its text, because
 * the panel animates its own height from the circle to the list and CSS cannot interpolate towards
 * `auto`. Keep the two in step; a mismatch clips the last row.
 */
const OPTION_ROW_HEIGHT = '1.75rem'

/** A caption row of a grouped list — its `h-5` class (see MarkerGroupSelect). */
const GROUP_CAPTION_HEIGHT = '1.25rem'

/** The `border-t` that separates the groups of a grouped list. */
const GROUP_SEPARATOR_HEIGHT = '1px'

/** The panel's `py-1` twice plus its two 1 px borders: the height it adds around the option rows. */
const PANEL_CHROME = '0.625rem'

const panelHeight = (optionCount: number, captionCount = 0, separatorCount = 0): string =>
  `calc(${optionCount} * ${OPTION_ROW_HEIGHT} + ${captionCount} * ${GROUP_CAPTION_HEIGHT} + ` +
  `${separatorCount} * ${GROUP_SEPARATOR_HEIGHT} + ${PANEL_CHROME})`

/**
 * The panel is the marker: closed, it is a transparent circle of the marker's size lying exactly over
 * the button; open, it is the list. Nothing pops up next to the circle — the circle itself stretches
 * into the panel, with the corner it is anchored by staying where the marker is. `transition-all`
 * because the shape changes width, height, radius, background and shadow at once, and a transition
 * (unlike a keyframe on mount) plays on the way back as well: the panel stays mounted and only
 * changes classes.
 *
 * `z-10` keeps the open panel above its own marker and above the neighbours of the same picture;
 * the wrapper is lifted as well while the panel is open (see its comment), which is what puts it
 * above the other panels.
 */
const panelClassName = (
  open: boolean,
  align: 'start' | 'end',
  verticalAlign: 'start' | 'end',
  size: MarkerSize
): string =>
  'absolute z-10 overflow-hidden border py-1 ' +
  (verticalAlign === 'start' ? 'top-0 ' : 'bottom-0 ') +
  // Not `ease-out`: it front-loads the motion, and across ~170 px of growth the first frames would
  // jump 20–30 px at a time, which is exactly what reads as a stutter. This curve starts calmly and
  // keeps the peak speed in the middle. 200 ms is the shortest duration where the steps of a layout
  // animation stop being visible.
  'transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ' +
  (align === 'start' ? 'left-0 ' : 'right-0 ') +
  (open
    ? 'w-52 rounded-md border-neutral-200 bg-white shadow-lg shadow-neutral-900/5'
    : `pointer-events-none ${closedRadiusClassName(size)} border-transparent bg-transparent shadow-none`)

const optionRowClassName = (isSelected: boolean, open: boolean): string =>
  'flex h-7 w-full items-center justify-between gap-2 px-2.5 text-left text-xs outline-none ' +
  'transition-opacity ' +
  // Only opacity is animated, so the highlight follows the pointer without any delay. The delay is
  // declared by the open state, where opacity changes once, on the way in; on the way back there is no
  // delay and the text is gone before the shape has collapsed. The text fades in while the shape is
  // finishing, which keeps the reveal one gesture instead of two stages.
  (open ? 'opacity-100 delay-100 duration-100 ' : 'opacity-0 duration-100 ') +
  (isSelected
    ? 'bg-sky-50 text-sky-900'
    : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:bg-neutral-100')

interface MarkerFrameProps {
  /** Russian name of the place the marker sits on; see MarkerSelectProps.label. */
  label: string
  /**
   * What is picked, appended to the name for screen readers — the value of a single marker, «3–7» of
   * a range — or null while nothing is picked: the circle itself has no room for text.
   */
  pickedSummary: string | null
  /** Whether anything is picked: the circle is filled then. */
  isPicked: boolean
  size: MarkerSize
  /**
   * What is drawn inside the closed marker. Only the `general` capsule has room for a caption — a
   * circle is a centimetre wide and carries none.
   */
  caption?: ReactNode
  /** Where the marker sits: the frame adds its own size and the translation centring it on the anchor. */
  className: string
  /** The panel that stretches out of the circle; it is told its id and whether it is open. */
  children: (panel: { open: boolean; panelId: string }) => ReactNode
}

/**
 * The marker itself: a translucent circle over a picture that unfolds a panel on hover. Both markers
 * of this module — the single one and the range one — are built on this frame, so the morph, the
 * hover handling and the keyboard behaviour are written once. Exported for the markers whose panel
 * holds more than one list (see `hand/HandJointMarker`).
 */
export function MarkerFrame({
  label,
  pickedSummary,
  isPicked,
  size,
  caption,
  className,
  children
}: MarkerFrameProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  /** id of the panel: written by useId, so several markers on one picture do not share it. */
  const panelId = useId()

  return (
    <div
      // The marker's box is also the panel's starting shape: the panel lies over it, so the pointer
      // never has a gap to cross and the panel is a child, which keeps the hover alive on its cells.
      // The box is pulled back by half of its own size, so its centre — not its corner — sits on the
      // anchor point. Negative margins rather than `-translate-x-1/2 -translate-y-1/2`: a transform
      // would turn this wrapper into a stacking context of its own, and then the panel (`z-10` inside)
      // could not rise above the neighbouring markers of the same picture — the marker that comes
      // later in the markup would paint over the open panel. Being lifted while open is deliberate:
      // the panels of one picture overlap (the hand window's «Общее» capsule sits at `z-20`), and the
      // panel being read has to be the one on top.
      className={`absolute ${className}`}
      style={{
        width: MARKER_SIZE[size].width,
        height: MARKER_SIZE[size].height,
        marginLeft: `calc(${MARKER_SIZE[size].width} * -0.5)`,
        marginTop: `calc(${MARKER_SIZE[size].height} * -0.5)`,
        zIndex: open ? 30 : undefined
      }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        // Tabbing between the options stays inside; only a focus that left the wrapper closes the panel.
        const next = event.relatedTarget
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        event.stopPropagation()
        setOpen(false)
      }}
    >
      <button
        type="button"
        aria-label={pickedSummary === null ? label : `${label}: ${pickedSummary}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(true)}
        className={`${markerButtonClassName(isPicked)} flex items-center justify-center`}
      >
        {caption}
      </button>

      {children({ open, panelId })}
    </div>
  )
}

interface MarkerOptionRowProps {
  /** Russian text of the row. */
  label: string
  isSelected: boolean
  open: boolean
  onPick: () => void
}

/** One row of a list: the text, and the tick that marks it as picked. */
function MarkerOptionRow({
  label,
  isSelected,
  open,
  onPick
}: MarkerOptionRowProps): React.JSX.Element {
  return (
    <button
      type="button"
      role="option"
      aria-selected={isSelected}
      onClick={onPick}
      className={optionRowClassName(isSelected, open)}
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

interface MarkerSelectProps<T extends string> {
  /**
   * Russian name of the place the marker sits on, e.g. «Правая медиальная точка суставной щели». It
   * names both the marker and its list for screen readers: the marker is a centimetre wide and has no
   * room for text, and on a picture the name is the only thing that tells two markers apart.
   */
  label: string
  /** Values to offer; their labels are what the list shows, so they are written in Russian too. */
  options: readonly T[]
  /** The picked value, or null while nothing is picked. The caller owns it, the marker only shows it. */
  value: T | null
  /**
   * Reports the pick; the option that is already picked reports null instead — that is how a mark is
   * taken off. A nullable value needs a nullable report: otherwise a point could be marked but never
   * cleared, and the window has no other way to unmark it.
   */
  onChange: (value: T | null) => void
  /**
   * Where the marker sits. The marker brings its own size and the translations that centre it on its
   * anchor; the caller only says which anchor that is (`top-[56%] left-1/3` and the like).
   */
  className?: string
  /**
   * Which way the panel grows: `start` keeps its left edge on the marker's left edge and stretches to
   * the right, `end` does the same mirrored. A host that clips its content (a modal panel does) needs
   * the list to open inwards, and one direction cannot serve every marker: the outer ones would run
   * off the edge of a narrow window.
   */
  align?: 'start' | 'end'
  /**
   * Which way the panel grows vertically: `start` keeps its top edge on the marker's top edge and
   * stretches down, `end` anchors by the bottom edge and stretches up. A marker close to the bottom
   * of a clipping window has to open upwards or its list is cut off.
   */
  verticalAlign?: 'start' | 'end'
}

/**
 * A marker over a picture that unfolds a short list of values on hover. It is drawn as a centimetre
 * wide (CSS `cm`, ≈ 38 px at 96 dpi) translucent circle of the `sky` palette: a physical size rather
 * than a share of the picture, because that is how the eye compares it to what lies underneath, and
 * translucent so that the picture stays visible through it.
 *
 * The marker is deliberately unaware of what it marks: the values come from `options`, the picked one
 * from `value`, so the same component serves a joint space, a tooth or anything else drawn on an image
 * — the wording stays in the caller (a joint space window keeps its own four descriptions).
 *
 * The list grows out of the marker itself rather than popping up beside it: the panel is the circle,
 * transparent and exactly over the button while closed, and it stretches into the list on hover (see
 * panelClassName). It is a child of the marker and not a portal: the host window already fits it, and a
 * portal would have to track the marker on every scroll and resize. While hidden it is closed to the
 * accessibility tree and to the focus order (`aria-hidden` and `inert`), so the mounted list does not
 * turn into extra tab stops under the picture.
 *
 * Hover is not the only way in: focusing the marker opens the list as well, the options are ordinary
 * buttons, and an open list swallows Escape — otherwise a window that closes on the same key would go
 * away together with the list (the same reason as in PatientXrayReferredByPicker). A pick is a toggle:
 * clicking the option that is already picked clears the mark (see onChange).
 */
export default function MarkerSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  className = '',
  align = 'start',
  verticalAlign = 'start'
}: MarkerSelectProps<T>): React.JSX.Element {
  return (
    <MarkerFrame
      label={label}
      pickedSummary={value}
      isPicked={value !== null}
      size="default"
      className={className}
    >
      {/* The list is the marker grown: it starts as a transparent circle lying exactly over the
          button (same size, same corner) and stretches into the panel, so there is no gap for the
          pointer to cross and no separate popover to position. `overflow-hidden` is what makes the
          growing shape clip its own rows. */}
      {({ open, panelId }) => (
        <div
          id={panelId}
          role="listbox"
          aria-label={label}
          aria-hidden={!open}
          inert={!open}
          className={panelClassName(open, align, verticalAlign, 'default')}
          style={{
            width: open ? undefined : MARKER_SIZE.default.width,
            height: open ? panelHeight(options.length) : MARKER_SIZE.default.height
          }}
        >
          {options.map((option) => {
            const isSelected = option === value
            return (
              <MarkerOptionRow
                key={option}
                label={option}
                isSelected={isSelected}
                open={open}
                // A pick is a toggle: the option that is already picked clears the mark, so an
                // accidental pick has a way back without reopening the window. The click does not
                // close the list: the pointer is still over it, and closing would also take the focus
                // away from the option that has just been chosen.
                onPick={() => onChange(isSelected ? null : option)}
              />
            )
          })}
        </div>
      )}
    </MarkerFrame>
  )
}

/** One row of a grouped list: the Russian text it shows and the pick it reports. */
interface MarkerSelectOption<T> {
  value: T
  label: string
}

/** A section of a grouped list: rows under a small caption that tells them apart from the neighbours. */
interface MarkerSelectGroup<T> {
  /** Russian heading over the rows; a group without one is a plain run of rows. */
  caption?: string
  options: readonly MarkerSelectOption<T>[]
}

interface MarkerGroupSelectProps<T> {
  /** Russian name of the place the marker sits on; see MarkerSelectProps.label. */
  label: string
  groups: readonly MarkerSelectGroup<T>[]
  /** Reports the picked row; there is no picked state to show, the caller acts on the pick at once. */
  onPick: (option: MarkerSelectOption<T>) => void
  className?: string
  align?: 'start' | 'end'
  verticalAlign?: 'start' | 'end'
}

/**
 * The caption is one line at a fixed height, as in HandJointMarker — a wrapped one would clip. It
 * sits on a band darker than the rows' hover, so the heading stands apart from the list at a glance.
 * Hidden while the panel is a closed circle: the panel stays mounted then, and without the fade the
 * band would show through the marker.
 */
const groupCaptionClassName = (open: boolean): string =>
  'block h-5 truncate bg-neutral-200 px-2.5 text-[0.62rem] leading-[1.25rem] font-semibold ' +
  'tracking-wide text-neutral-700 uppercase transition-opacity ' +
  (open ? 'opacity-100 delay-100 duration-100' : 'opacity-0 duration-100')

/**
 * The same marker over a picture as MarkerSelect, but its panel holds several captioned lists — the
 * thoracic marker carries the thoracolumbar projections under a caption of their own, the foot marker
 * the heel bones. A row reports its pick through onPick instead of a value owned by the caller: a
 * pick opens another window, so there is nothing to keep marked here.
 */
export function MarkerGroupSelect<T>({
  label,
  groups,
  onPick,
  className = '',
  align = 'start',
  verticalAlign = 'start'
}: MarkerGroupSelectProps<T>): React.JSX.Element {
  const optionCount = groups.reduce((count, group) => count + group.options.length, 0)
  const captionCount = groups.filter(({ caption }) => caption !== undefined).length

  return (
    <MarkerFrame
      label={label}
      pickedSummary={null}
      isPicked={false}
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
          className={panelClassName(open, align, verticalAlign, 'default')}
          style={{
            width: open ? undefined : MARKER_SIZE.default.width,
            height: open
              ? panelHeight(optionCount, captionCount, groups.length - 1)
              : MARKER_SIZE.default.height
          }}
        >
          {groups.map((group, index) => (
            <div
              key={group.caption ?? index}
              role="group"
              aria-label={group.caption}
              // The rule sits on the group rather than on the caption, so the caption keeps its full
              // `h-5`; GROUP_SEPARATOR_HEIGHT counts one per group after the first.
              className={index === 0 ? undefined : 'border-t border-neutral-100'}
            >
              {group.caption !== undefined && (
                <span aria-hidden="true" className={groupCaptionClassName(open)}>
                  {group.caption}
                </span>
              )}
              {group.options.map((option) => (
                <MarkerOptionRow
                  key={option.label}
                  label={option.label}
                  isSelected={false}
                  open={open}
                  onPick={() => onPick(option)}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </MarkerFrame>
  )
}

/**
 * One cell of the range grid — its own `h-7 w-7`: the panel's height and width are computed from it,
 * so the two have to stay in step.
 */
const RANGE_CELL_SIZE = '1.75rem'

/** The grid's `gap-1`. */
const RANGE_GAP = '0.25rem'

/** The open panel's `p-1.5`. */
const RANGE_PADDING = '0.375rem'

/** Two 1 px borders, as in PANEL_CHROME. */
const RANGE_CHROME = '0.125rem'

/** The grid's `grid-cols-5`: ten numbers become two rows, which keeps the panel short. */
const RANGE_COLUMNS = 5

const rangePanelWidth = `calc(${RANGE_COLUMNS} * ${RANGE_CELL_SIZE} + ${RANGE_COLUMNS - 1} * ${RANGE_GAP} + 2 * ${RANGE_PADDING} + ${RANGE_CHROME})`

const rangePanelHeight = (optionCount: number): string => {
  const rows = Math.ceil(optionCount / RANGE_COLUMNS)
  return `calc(${rows} * ${RANGE_CELL_SIZE} + ${rows - 1} * ${RANGE_GAP} + 2 * ${RANGE_PADDING} + ${RANGE_CHROME})`
}

/**
 * The range panel is the same circle stretching out, but into a grid instead of a column of rows: the
 * closed shape is the small marker itself, the open one is wide enough for five cells (see
 * rangePanelWidth), so `transition-all` has a length to interpolate at both ends.
 */
const rangePanelClassName = (open: boolean, align: 'start' | 'end'): string =>
  'absolute top-0 z-10 grid grid-cols-5 gap-1 overflow-hidden border ' +
  'transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ' +
  (align === 'start' ? 'left-0 ' : 'right-0 ') +
  (open
    ? 'rounded-md border-neutral-200 bg-white p-1.5 shadow-lg shadow-neutral-900/5'
    : `pointer-events-none ${closedRadiusClassName('small')} border-transparent bg-transparent p-0 shadow-none`)

/** What a cell shows: an end of the picked range, a number inside it, the half-pick, or nothing. */
type RangeCellState = 'end' | 'inner' | 'anchor' | 'none'

const rangeCellClassName = (state: RangeCellState, open: boolean): string =>
  'flex h-7 w-7 items-center justify-center rounded text-xs ' +
  'transition ' +
  (open ? 'opacity-100 delay-100 duration-100 ' : 'opacity-0 duration-100 ') +
  (state === 'end'
    ? 'bg-sky-700 font-medium text-white'
    : state === 'inner'
      ? 'bg-sky-50 text-sky-900'
      : state === 'anchor'
        ? 'bg-sky-200 font-medium text-sky-900'
        : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:bg-neutral-100')

interface MarkerRangeSelectProps<T extends string | number> {
  /** Russian name of the place the marker sits on, as in MarkerSelectProps.label. */
  label: string
  /** Values to offer; the range reads them in this order, so `[3, 7]` is the span «3–7». */
  options: readonly T[]
  /**
   * The picked range: its two ends in the order of `options`. Null while no range is picked — a
   * half-picked range is never reported, because one number is not a range.
   */
  value: readonly [T, T] | null
  /** Reports a finished range, or null as soon as its first end is picked again. */
  onChange: (value: readonly [T, T] | null) => void
  /** Where the marker sits; the frame brings its own size and centring (see MarkerSelectProps). */
  className?: string
  /** Which way the panel grows (see MarkerSelectProps.align). */
  align?: 'start' | 'end'
}

/**
 * The secondary marker: the same circle at half the size (see MARKER_SIZE), which unfolds a grid of
 * values and takes two picks — the ends of a range, e.g. «3–7». It shares the frame with MarkerSelect,
 * so hover, focus, Escape and the morph behave the same way.
 *
 * The first pick only anchors the range and is kept here, inside the marker: the caller owns a
 * finished range and never a half one. A second click on the anchor takes the half-pick back, and a
 * click after a finished range starts a new one from that number, so a mis-picked range is replaced
 * rather than extended.
 */
export function MarkerRangeSelect<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className = '',
  align = 'start'
}: MarkerRangeSelectProps<T>): React.JSX.Element {
  /** The first end of a range that is still being picked: not a value of the caller's yet. */
  const [anchor, setAnchor] = useState<T | null>(null)

  const isPicked = (option: T): boolean => {
    if (value === null) return anchor === option
    const index = options.indexOf(option)
    return index >= options.indexOf(value[0]) && index <= options.indexOf(value[1])
  }

  const cellState = (option: T): RangeCellState => {
    if (anchor === option) return 'anchor'
    if (value === null) return 'none'
    if (option === value[0] || option === value[1]) return 'end'
    return isPicked(option) ? 'inner' : 'none'
  }

  const pick = (option: T): void => {
    if (anchor === null) {
      setAnchor(option)
      // The range on screen is being replaced: until its second end is picked there is none.
      if (value !== null) onChange(null)
      return
    }

    if (anchor === option) {
      setAnchor(null)
      return
    }

    const range: readonly [T, T] =
      options.indexOf(anchor) <= options.indexOf(option) ? [anchor, option] : [option, anchor]
    onChange(range)
    setAnchor(null)
  }

  const pickedSummary =
    value !== null ? `${value[0]}–${value[1]}` : anchor !== null ? String(anchor) : null

  return (
    <MarkerFrame
      label={label}
      pickedSummary={pickedSummary}
      isPicked={pickedSummary !== null}
      size="small"
      className={className}
    >
      {({ open, panelId }) => (
        <div
          id={panelId}
          role="listbox"
          aria-label={label}
          aria-multiselectable="true"
          aria-hidden={!open}
          inert={!open}
          className={rangePanelClassName(open, align)}
          style={{
            width: open ? rangePanelWidth : MARKER_SIZE.small.width,
            height: open ? rangePanelHeight(options.length) : MARKER_SIZE.small.height
          }}
        >
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={isPicked(option)}
              // The panel stays open between the two clicks: the pointer is still over it, and
              // closing would also take the focus away from the number that has just been chosen.
              onClick={() => pick(option)}
              className={rangeCellClassName(cellState(option), open)}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </MarkerFrame>
  )
}
