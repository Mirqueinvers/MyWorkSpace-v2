import { useId, useState } from 'react'

const markerButtonClassName = (isPicked: boolean): string =>
  'h-full w-full rounded-full outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'bg-sky-500/50 ring-1 ring-sky-600/50 hover:bg-sky-500/60'
    : 'bg-sky-400/30 hover:bg-sky-400/50')

/**
 * The transition is what animates the list: a fade with a small scale from the edge the panel is
 * anchored to, the way it grows out of the marker. A transition, unlike a keyframe on mount, plays on
 * the way out too — the list stays mounted and only changes classes.
 */
const panelClassName = (open: boolean, align: 'start' | 'end'): string =>
  'w-52 rounded-md border border-neutral-200 bg-white py-1 ' +
  'shadow-lg shadow-neutral-900/5 transition duration-150 ease-out motion-reduce:transition-none ' +
  (align === 'start' ? 'origin-top-left ' : 'origin-top-right ') +
  (open ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-1 scale-95 opacity-0')

const optionRowClassName = (isSelected: boolean): string =>
  'flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs outline-none ' +
  'transition-colors duration-75 ' +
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
  onChange: (value: T) => void
  /**
   * Where the marker sits. The marker brings its own size and the translations that centre it on its
   * anchor; the caller only says which anchor that is (`top-[56%] left-1/3` and the like).
   */
  className?: string
  /**
   * Which way the list grows: `start` puts its left edge under the marker, `end` its right edge. A
   * host that clips its content (a modal panel does) needs the list to open inwards, and one direction
   * cannot serve every marker: the outer ones would run off the edge of a narrow window.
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
 * The list is anchored to the marker and is not a portal: the host window already fits it, and a portal
 * would have to track the marker on every scroll and resize. It is closed to the accessibility tree and
 * to the focus order while hidden (`aria-hidden` and `inert`), so the mounted list does not turn into
 * extra tab stops under the picture.
 *
 * Hover is not the only way in: focusing the marker opens the list as well, the options are ordinary
 * buttons, and an open list swallows Escape — otherwise a window that closes on the same key would go
 * away together with the list (the same reason as in PatientXrayReferredByPicker).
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
      // The wrapper is both the marker and the bridge to the list: the list is its child, so moving the
      // pointer from the marker onto the options never leaves the wrapper and never closes it.
      className={`absolute h-[1cm] w-[1cm] -translate-x-1/2 -translate-y-1/2 ${className}`}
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

      {/* pt-1 is the gap between the marker and the panel: as padding of the holder it belongs to the
          hover area, whereas a margin would leave a dead strip that closes the list on the way down. */}
      <div
        className={
          'absolute top-full z-10 pt-1 ' +
          (align === 'start' ? 'left-0 ' : 'right-0 ') +
          (open ? '' : 'pointer-events-none')
        }
      >
        <div
          id={listId}
          role="listbox"
          aria-label={label}
          aria-hidden={!open}
          inert={!open}
          className={panelClassName(open, align)}
        >
          {options.map((option) => {
            const isSelected = option === value
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={isSelected}
                // The pick does not close the list: the pointer is still over it, and closing would
                // also take the focus away from the option that has just been chosen.
                onClick={() => onChange(option)}
                className={optionRowClassName(isSelected)}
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
    </div>
  )
}
