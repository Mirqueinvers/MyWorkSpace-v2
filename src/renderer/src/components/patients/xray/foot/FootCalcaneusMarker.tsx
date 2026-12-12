import { useId } from 'react'
import { MarkerFrame } from '../../../ui/MarkerSelect'
import { MARKER_SIZE, closedRadiusClassName } from '../../../ui/markerGeometry'
import {
  CALCANEUS_ENTHESOPHYTE_OPTIONS,
  type CalcaneusEnthesophyteOption,
  type CalcaneusMark
} from './description/calcaneus'

interface FootCalcaneusMarkerProps {
  label: string
  value: CalcaneusMark | null
  onChange: (value: CalcaneusMark | null) => void
  className?: string
  align?: 'start' | 'end'
}

/** Wide enough for the longer option, «Энтезофит с закругленной верхушкой», on one line. */
const PANEL_WIDTH = '18rem'

// The panel grows out of the circle and CSS cannot interpolate towards `auto`, so its height is
// computed: three `h-7` rows — the two options and the size — the `gap-1` between them, the panel's
// `p-2` and its two 1 px borders. A mismatch clips the size row.
const ROW_HEIGHT = '1.75rem'
const ROW_GAP = '0.25rem'
const PANEL_PADDING = '1rem'
const PANEL_BORDERS = '2px'

const PANEL_HEIGHT = `calc(3 * ${ROW_HEIGHT} + 2 * ${ROW_GAP} + ${PANEL_PADDING} + ${PANEL_BORDERS})`

const panelClassName = (open: boolean, align: 'start' | 'end'): string =>
  'absolute top-0 z-10 overflow-hidden border p-2 ' +
  'transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ' +
  (align === 'start' ? 'left-0 ' : 'right-0 ') +
  (open
    ? 'rounded-lg border-neutral-200 bg-white shadow-lg shadow-neutral-900/10'
    : `pointer-events-none ${closedRadiusClassName('default')} border-transparent bg-transparent shadow-none`)

const contentClassName = (open: boolean): string =>
  'flex flex-col gap-1 transition-opacity ' +
  (open ? 'opacity-100 delay-100 duration-100' : 'opacity-0 duration-100')

const optionRowClassName = (isPicked: boolean): string =>
  'flex h-7 w-full items-center justify-between gap-2 rounded px-2.5 text-left text-xs outline-none ' +
  (isPicked
    ? 'bg-sky-50 text-sky-900'
    : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:bg-neutral-100')

const sizeInputClassName =
  'h-6 w-12 rounded border border-neutral-300 bg-white px-1.5 text-xs text-neutral-900 ' +
  'outline-none transition-colors duration-100 focus:border-neutral-500 ' +
  'disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400'

/** Whole millimetres: the enthesophyte is reported as «до N мм», a fraction is never measured. */
const maskSize = (raw: string): string => raw.replace(/\D/g, '').slice(0, 2)

/**
 * An enthesis of a heel: the two shapes an enthesophyte takes and its size in millimetres, both under
 * one marker, because the protocol names them together in a single phrase.
 *
 * Picking the shape that is already picked takes the mark off, size and all; the size cannot be typed
 * before a shape is picked, as there is nothing to measure yet.
 */
export default function FootCalcaneusMarker({
  label,
  value,
  onChange,
  className = '',
  align = 'start'
}: FootCalcaneusMarkerProps): React.JSX.Element {
  const sizeInputId = useId()

  const pick = (option: CalcaneusEnthesophyteOption): void => {
    const isPicked = value?.enthesophyte === option
    onChange(isPicked ? null : { enthesophyte: option, size: value?.size ?? '' })
  }

  const setSize = (raw: string): void => {
    if (value === null) return

    onChange({ ...value, size: maskSize(raw) })
  }

  const pickedSummary =
    value === null
      ? null
      : value.size === ''
        ? value.enthesophyte
        : `${value.enthesophyte}, до ${value.size} мм`

  return (
    <MarkerFrame
      label={label}
      pickedSummary={pickedSummary}
      isPicked={value !== null}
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
          <div className={contentClassName(open)}>
            {CALCANEUS_ENTHESOPHYTE_OPTIONS.map((option) => {
              const isPicked = value?.enthesophyte === option

              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isPicked}
                  onClick={() => pick(option)}
                  className={optionRowClassName(isPicked)}
                >
                  <span className="min-w-0 truncate">{option}</span>
                  <span
                    aria-hidden="true"
                    className="flex h-3.5 w-3.5 shrink-0 items-center justify-center"
                  >
                    {isPicked && (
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

            <div className="flex h-7 items-center gap-1.5 px-2.5">
              <label htmlFor={sizeInputId} className="shrink-0 text-xs text-neutral-600">
                до
              </label>
              <input
                id={sizeInputId}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                disabled={value === null}
                aria-label="Размер энтезофита в миллиметрах"
                value={value?.size ?? ''}
                onChange={(event) => setSize(event.target.value)}
                className={sizeInputClassName}
              />
              <span className="text-xs text-neutral-600">мм</span>
            </div>
          </div>
        </div>
      )}
    </MarkerFrame>
  )
}
