import { useId, useState } from 'react'

const markerButtonClassName = (isPicked: boolean): string =>
  'h-full w-full rounded-full outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'bg-sky-500/50 ring-1 ring-sky-600/50 hover:bg-sky-500/60'
    : 'bg-sky-400/30 hover:bg-sky-400/50')

/**
 * Size of the marker — and therefore the closed size of the panel, because the panel starts as the
 * marker's own circle. A physical centimetre rather than a share of the picture: that is how the eye
 * compares the marker to what lies underneath, and it does not drift when the window is resized.
 */
const MARKER_SIZE = '1cm'

/**
 * Height of one option row — it is the row's `h-7` class: fixed instead of grown by its text, because
 * the panel animates its own height from the circle to the list and CSS cannot interpolate towards
 * `auto`. Keep the two in step; a mismatch clips the last row.
 */
const OPTION_ROW_HEIGHT = '1.75rem'

/** The panel's `py-1` twice plus its two 1 px borders: the height it adds around the option rows. */
const PANEL_CHROME = '0.625rem'

const panelHeight = (optionCount: number): string =>
  `calc(${optionCount} * ${OPTION_ROW_HEIGHT} + ${PANEL_CHROME})`

/**
 * The panel is the marker: closed, it is a transparent circle of the marker's size lying exactly over
 * the button; open, it is the list. Nothing pops up next to the circle — the circle itself stretches
 * into the list, with the corner it is anchored by staying where the marker is. `transition-all`
 * because the shape changes width, height, radius, background and shadow at once, and a transition
 * (unlike a keyframe on mount) plays on the way back as well: the list stays mounted and only changes
 * classes.
 *
 * The closed radius is half a centimetre — exactly the marker's circle — and deliberately not
 * `rounded-full`: a huge radius is clamped to half of the shorter side for as long as it stays large,
 * so the shape would keep an oval cap through the whole morph and snap to a rectangle in the last
 * frames. A radius that is *equal* to the circle's own interpolates evenly with the growing box.
 *
 * `z-10` is what keeps the open list above the other markers of the same picture: the wrapper below is
 * deliberately not a stacking context (see its comment), so the list competes with those markers
 * directly and wins on z-index instead of on markup order.
 */
const panelClassName = (open: boolean, align: 'start' | 'end'): string =>
  'absolute top-0 z-10 overflow-hidden border py-1 ' +
  // Not `ease-out`: it front-loads the motion, and across ~170 px of growth the first frames would
  // jump 20–30 px at a time, which is exactly what reads as a stutter. This curve starts calmly and
  // keeps the peak speed in the middle. 200 ms is the shortest duration where the steps of a layout
  // animation stop being visible.
  'transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ' +
  (align === 'start' ? 'left-0 ' : 'right-0 ') +
  (open
    ? 'w-52 rounded-md border-neutral-200 bg-white shadow-lg shadow-neutral-900/5'
    : 'pointer-events-none rounded-[0.5cm] border-transparent bg-transparent shadow-none')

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
  align = 'start'
}: MarkerSelectProps<T>): React.JSX.Element {
  const [open, setOpen] = useState(false)
  /** id of the list: written by useId, so several markers on one picture do not share it. */
  const listId = useId()

  return (
    <div
      // The marker's box is also the panel's starting shape: the panel lies over it, so the pointer
      // never has a gap to cross and the panel is a child, which keeps the hover alive on the options.
      // The box is pulled back by half of its own size, so its centre — not its corner — sits on the
      // anchor point. Negative margins rather than `-translate-x-1/2 -translate-y-1/2`: a transform
      // would turn this wrapper into a stacking context of its own, and then the list (`z-10` inside)
      // could not rise above the neighbouring markers of the same picture — the marker that comes
      // later in the markup would paint over the open list.
      className={`absolute ${className}`}
      style={{
        width: MARKER_SIZE,
        height: MARKER_SIZE,
        marginLeft: `calc(${MARKER_SIZE} * -0.5)`,
        marginTop: `calc(${MARKER_SIZE} * -0.5)`
      }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        // Tabbing between the options stays inside; only a focus that left the wrapper closes the list.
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
        aria-label={value === null ? label : `${label}: ${value}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(true)}
        className={markerButtonClassName(value !== null)}
      />

      {/* The list is the marker grown: it starts as a transparent circle lying exactly over the
          button (same size, same corner) and stretches into the panel, so there is no gap for the
          pointer to cross and no separate popover to position. `overflow-hidden` is what makes the
          growing shape clip its own rows. */}
      <div
        id={listId}
        role="listbox"
        aria-label={label}
        aria-hidden={!open}
        inert={!open}
        className={panelClassName(open, align)}
        style={{
          width: open ? undefined : MARKER_SIZE,
          height: open ? panelHeight(options.length) : MARKER_SIZE
        }}
      >
        {options.map((option) => {
          const isSelected = option === value
          return (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={isSelected}
              // A pick is a toggle: the option that is already picked clears the mark, so an
              // accidental pick has a way back without reopening the window. The click does not
              // close the list: the pointer is still over it, and closing would also take the focus
              // away from the option that has just been chosen.
              onClick={() => onChange(isSelected ? null : option)}
              className={optionRowClassName(isSelected, open)}
            >
              <span className="min-w-0 truncate">{option}</span>
              <span
                aria-hidden="true"
                className="flex h-3.5 w-3.5 shrink-0 items-center justify-center"
              >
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
        })}
      </div>
    </div>
  )
}
