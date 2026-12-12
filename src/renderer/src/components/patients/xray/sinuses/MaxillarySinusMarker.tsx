import { useId, type ReactNode } from 'react'
import { MarkerFrame } from '../../../ui/MarkerSelect'
import { MARKER_SIZE, closedRadiusClassName } from '../../../ui/markerGeometry'
import {
  MAXILLARY_SINUS_CATARRHAL_FORMS,
  MAXILLARY_SINUS_EXUDATIVE_LEVELS,
  maxillarySinusMarkLabel,
  type MaxillarySinusCatarrhalForm,
  type MaxillarySinusExudativeLevel,
  type MaxillarySinusMark
} from './description/maxillary'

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

const groupHeight = (rows: number): string =>
  `calc(${CAPTION_HEIGHT} + ${CAPTION_GAP} + ${rows} * ${ROW_HEIGHT} + ${CONTOUR_CHROME})`

const PANEL_HEIGHT =
  `calc(${groupHeight(MAXILLARY_SINUS_CATARRHAL_FORMS.length)} + ${GROUP_GAP} + ` +
  `${groupHeight(MAXILLARY_SINUS_EXUDATIVE_LEVELS.length)} + ${GROUP_GAP} + ${ROW_HEIGHT} + ` +
  `2 * ${PANEL_PADDING} + ${PANEL_CHROME})`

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

interface MaxillarySinusMarkerProps {
  /** Russian name of the sinus, the only thing that identifies the marker to a screen reader. */
  label: string
  value: MaxillarySinusMark | null
  onChange: (value: MaxillarySinusMark | null) => void
  className?: string
  align?: 'start' | 'end'
}

/**
 * A marker whose list is three parts rather than a flat set of values: the forms of a catarrh and the
 * levels of an exudate are each drawn inside their own contour under the caption naming the
 * diagnosis, and the cyst stands alone. `MarkerFrame` is shared with MarkerSelect, so hover, focus,
 * Escape and the morph behave the same way; only the panel is this marker's own.
 */
export default function MaxillarySinusMarker({
  label,
  value,
  onChange,
  className = '',
  align = 'start'
}: MaxillarySinusMarkerProps): React.JSX.Element {
  const pick = (mark: MaxillarySinusMark, isSelected: boolean): void =>
    onChange(isSelected ? null : mark)

  const isCatarrhal = (form: MaxillarySinusCatarrhalForm): boolean =>
    value?.kind === 'Катаральный' && value.form === form

  const isExudative = (level: MaxillarySinusExudativeLevel): boolean =>
    value?.kind === 'Экссудативный' && value.level === level

  return (
    <MarkerFrame
      label={label}
      pickedSummary={value === null ? null : maxillarySinusMarkLabel(value)}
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
            height: open ? PANEL_HEIGHT : MARKER_SIZE.default.height
          }}
        >
          <SinusGroup caption="Катаральный">
            {MAXILLARY_SINUS_CATARRHAL_FORMS.map((form) => {
              const isSelected = isCatarrhal(form)
              return (
                <SinusOptionRow
                  key={form}
                  label={form}
                  isSelected={isSelected}
                  onPick={() => pick({ kind: 'Катаральный', form }, isSelected)}
                />
              )
            })}
          </SinusGroup>

          <SinusGroup caption="Экссудативный">
            {MAXILLARY_SINUS_EXUDATIVE_LEVELS.map((level) => {
              const isSelected = isExudative(level)
              return (
                <SinusOptionRow
                  key={level}
                  label={level}
                  isSelected={isSelected}
                  onPick={() => pick({ kind: 'Экссудативный', level }, isSelected)}
                />
              )
            })}
          </SinusGroup>

          <SinusOptionRow
            label="Киста"
            isSelected={value?.kind === 'Киста'}
            onPick={() => pick({ kind: 'Киста' }, value?.kind === 'Киста')}
          />
        </div>
      )}
    </MarkerFrame>
  )
}
