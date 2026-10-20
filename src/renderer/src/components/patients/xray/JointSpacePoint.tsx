import { useId, useState } from 'react'

/**
 * Descriptions offered by a joint space point: the narrowing of the gap is described by degree, and
 * the four are the same for every joint — which is why the vocabulary lives here and not in the caller.
 * The strings are user-facing and therefore Russian, as everywhere in the UI.
 */
const JOINT_SPACE_DESCRIPTIONS = [
  'Не сужена',
  'Сужена незначительно',
  'Сужена',
  'Сужена значительно'
] as const

type JointSpaceDescription = (typeof JOINT_SPACE_DESCRIPTIONS)[number]

const pointButtonClassName = (isDescribed: boolean): string =>
  'h-full w-full rounded-full outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isDescribed
    ? 'bg-sky-500/50 ring-1 ring-sky-600/50 hover:bg-sky-500/60'
    : 'bg-sky-400/30 hover:bg-sky-400/50')

/**
 * The transition is what animates the list: a fade with a small scale from the top edge, the way the
 * panel grows out of the circle. A transition, unlike a keyframe on mount, plays on the way out too —
 * the list stays mounted and only changes classes.
 */
const panelClassName = (open: boolean, align: 'start' | 'end'): string =>
  'w-52 rounded-md border border-neutral-200 bg-white py-1 ' +
  'shadow-lg shadow-neutral-900/5 transition duration-150 ease-out motion-reduce:transition-none ' +
  // The scale grows out of the edge the list is anchored to, so it reads as unfolding from the circle.
  (align === 'start' ? 'origin-top-left ' : 'origin-top-right ') +
  (open ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-1 scale-95 opacity-0')

const optionRowClassName = (isSelected: boolean): string =>
  'flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs outline-none ' +
  'transition-colors duration-75 ' +
  (isSelected
    ? 'bg-sky-50 text-sky-900'
    : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:bg-neutral-100')

interface JointSpacePointProps {
  /**
   * Russian name of the point, e.g. «Правая медиальная точка суставной щели». It names both the circle
   * and the list for screen readers: the circle is a centimetre wide and has no room for text.
   */
  label: string
  /**
   * Where the point sits on the picture. The component is a marker, so it brings its own size and the
   * translations that centre it on its anchor; the caller only says which anchor that is
   * (`top-[56%] left-1/3` and the like).
   */
  className?: string
  /**
   * Which way the list grows: `start` puts its left edge under the circle, `end` its right edge. The
   * window clips its content, and the list is wider than the distance between neighbouring points, so
   * the caller opens it inwards — towards the middle of the picture. Not every marker can use one
   * direction: the outer ones would run off the edge of a narrow window.
   */
  align?: 'start' | 'end'
}

/**
 * A point of the joint space: a one-centimetre translucent circle over the radiograph that unfolds a
 * list of descriptions on hover. A component of its own because the knee joints are only the first
 * joint drawn this way — the hips, the wrists and the rest will carry the same four points, and the
 * marker has to behave identically there.
 *
 * The list is anchored to the circle and is not a portal: it opens inside the window that hosts the
 * pictures, is small, and a portal would have to track the circle on every scroll and resize. It is
 * closed to the accessibility tree and to the focus order while hidden (`aria-hidden` and `inert`), so
 * the mounted list does not turn into four extra tab stops under the picture.
 *
 * The picked description is the component's own state: the study does not store the joint space yet,
 * so there is nothing to report upwards. Once it does, `value` / `onChange` will move into the props.
 *
 * Hover is not the only way in: focusing the circle opens the list as well, the options are ordinary
 * buttons, and an open list swallows Escape — otherwise the window under it, which closes on the same
 * key, would go away together with the list (the same reason as in PatientXrayReferredByPicker).
 */
export default function JointSpacePoint({
  label,
  className = '',
  align = 'start'
}: JointSpacePointProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [description, setDescription] = useState<JointSpaceDescription | null>(null)
  /** id of the list: written by useId, so the four points on one picture do not share it. */
  const listId = useId()

  return (
    <div
      // The wrapper is both the circle and the bridge to the list: the list is its child, so moving the
      // pointer from the circle onto the options never leaves the wrapper and never closes it.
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
        aria-label={description === null ? label : `${label}: ${description}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(true)}
        className={pointButtonClassName(description !== null)}
      />

      {/* pt-1 is the gap between the circle and the panel: as padding of the holder it belongs to the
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
          {JOINT_SPACE_DESCRIPTIONS.map((option) => {
            const isSelected = option === description
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={isSelected}
                // The pick does not close the list: the pointer is still over it, and closing would
                // also take the focus away from the option that has just been chosen.
                onClick={() => setDescription(option)}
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
