import { useId } from 'react'
import { MarkerFrame } from '../../../ui/MarkerSelect'
import { MARKER_SIZE, closedRadiusClassName } from '../../../ui/markerGeometry'
import {
  CALCANEUS_BONE_DESTRUCTION_OPTIONS,
  CALCANEUS_OSTEOPOROSIS_OPTIONS,
  CALCANEUS_PROJECTION_OPTIONS,
  CALCANEUS_SOFT_TISSUES_OPTIONS,
  type CalcaneusBoneDestruction,
  type CalcaneusOsteoporosis,
  type CalcaneusProjection,
  type CalcaneusSoftTissues
} from './description/calcaneus'

interface FootCalcaneusGeneralMarkerProps {
  projection: CalcaneusProjection
  onProjectionChange: (value: CalcaneusProjection) => void
  boneDestruction: CalcaneusBoneDestruction
  onBoneDestructionChange: (value: CalcaneusBoneDestruction) => void
  osteoporosis: CalcaneusOsteoporosis
  onOsteoporosisChange: (value: CalcaneusOsteoporosis) => void
  softTissues: CalcaneusSoftTissues
  onSoftTissuesChange: (value: CalcaneusSoftTissues) => void
  className?: string
  align?: 'start' | 'end'
}

/**
 * Wide enough for the longest chip row, the three osteoporosis options, on one line, and for the two
 * long projection chips side by side.
 */
const PANEL_WIDTH = '22rem'

// The panel's height is computed because it animates from the marker's capsule to the whole card,
// and CSS cannot interpolate towards `auto`: these numbers are the classes below — the caption's
// `0.62rem` line, the group's `gap-1`, the chips' `py-1` with `text-xs` and their two 1 px borders,
// the `gap-2.5` between the four groups, the projections' second chip row in their two-column grid
// with its own `gap-1`, and the panel's `p-3` with its own borders. A mismatch clips.
const GROUP_CAPTION_HEIGHT = '0.62rem'
const GROUP_CAPTION_GAP = '0.25rem'
const CHIP_HEIGHT = '1.25rem'
const CHIP_BORDERS = '2px'
const CHIP_GAP = '0.25rem'
const GROUP_GAP = '0.625rem'
const PANEL_PADDING = '1.5rem'
const PANEL_BORDERS = '2px'
const GROUP_COUNT = 4
/** The three projection chips take two columns, so that group is one chip row taller. */
const EXTRA_CHIP_ROWS = 1

const PANEL_HEIGHT =
  `calc(${GROUP_COUNT} * (${GROUP_CAPTION_HEIGHT} + ${GROUP_CAPTION_GAP} + ${CHIP_HEIGHT} + ` +
  `${CHIP_BORDERS}) + ${EXTRA_CHIP_ROWS} * (${CHIP_HEIGHT} + ${CHIP_BORDERS} + ${CHIP_GAP}) + ` +
  `${GROUP_COUNT - 1} * ${GROUP_GAP} + ${PANEL_PADDING} + ${PANEL_BORDERS})`

const chipClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

const panelClassName = (open: boolean, align: 'start' | 'end'): string =>
  'absolute top-0 z-10 overflow-hidden border p-3 ' +
  'transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ' +
  (align === 'start' ? 'left-0 ' : 'right-0 ') +
  (open
    ? 'rounded-lg border-neutral-200 bg-white shadow-lg shadow-neutral-900/10'
    : `pointer-events-none ${closedRadiusClassName('general')} border-transparent bg-transparent shadow-none`)

// The groups fade out while the capsule collapses, as the option rows of the other markers do.
const groupsClassName = (open: boolean): string =>
  'flex flex-col gap-2.5 transition-opacity ' +
  (open ? 'opacity-100 delay-100 duration-100' : 'opacity-0 duration-100')

interface ChoiceGroupProps<T extends string> {
  caption: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  paired?: boolean
}

function ChoiceGroup<T extends string>({
  caption,
  options,
  value,
  onChange,
  paired = false
}: ChoiceGroupProps<T>): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1">
      <span id={captionId} className="text-[0.62rem] leading-none text-neutral-500">
        {caption}
      </span>
      <div className={paired ? 'grid grid-cols-2 gap-1' : 'flex gap-1'}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={chipClassName(option === value)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * The findings of both heels at once — the projections, bone destruction, the osteoporosis and the
 * soft tissues — under a single marker on the seam between the two pictures, as the feet and the
 * hands have them: those groups describe the whole shot, not a point of it.
 */
export default function FootCalcaneusGeneralMarker({
  projection,
  onProjectionChange,
  boneDestruction,
  onBoneDestructionChange,
  osteoporosis,
  onOsteoporosisChange,
  softTissues,
  onSoftTissuesChange,
  className = '',
  align = 'start'
}: FootCalcaneusGeneralMarkerProps): React.JSX.Element {
  // The first option of every list is the norm, so an untouched marker keeps its plain look.
  const isUnmarked =
    projection === CALCANEUS_PROJECTION_OPTIONS[0] &&
    boneDestruction === CALCANEUS_BONE_DESTRUCTION_OPTIONS[0] &&
    osteoporosis === CALCANEUS_OSTEOPOROSIS_OPTIONS[0] &&
    softTissues === CALCANEUS_SOFT_TISSUES_OPTIONS[0]

  const pickedSummary = [
    `Проекции: ${projection}`,
    `Костно-деструктивные изменения: ${boneDestruction}`,
    `Остеопороз: ${osteoporosis}`,
    `Мягкие ткани: ${softTissues}`
  ].join('; ')

  return (
    <MarkerFrame
      label="Общие изменения пяточных костей"
      pickedSummary={isUnmarked ? null : pickedSummary}
      isPicked={!isUnmarked}
      size="general"
      caption={
        <span className="pointer-events-none text-[0.7rem] leading-none font-medium text-neutral-800">
          Общее
        </span>
      }
      className={className}
    >
      {({ open, panelId }) => (
        <div
          id={panelId}
          aria-hidden={!open}
          inert={!open}
          className={panelClassName(open, align)}
          style={{
            width: open ? PANEL_WIDTH : MARKER_SIZE.general.width,
            height: open ? PANEL_HEIGHT : MARKER_SIZE.general.height
          }}
        >
          <div className={groupsClassName(open)}>
            <ChoiceGroup
              caption="Проекции"
              options={CALCANEUS_PROJECTION_OPTIONS}
              value={projection}
              onChange={onProjectionChange}
              paired
            />
            <ChoiceGroup
              caption="Костно-деструктивные изменения"
              options={CALCANEUS_BONE_DESTRUCTION_OPTIONS}
              value={boneDestruction}
              onChange={onBoneDestructionChange}
            />
            <ChoiceGroup
              caption="Остеопороз"
              options={CALCANEUS_OSTEOPOROSIS_OPTIONS}
              value={osteoporosis}
              onChange={onOsteoporosisChange}
            />
            <ChoiceGroup
              caption="Мягкие ткани"
              options={CALCANEUS_SOFT_TISSUES_OPTIONS}
              value={softTissues}
              onChange={onSoftTissuesChange}
            />
          </div>
        </div>
      )}
    </MarkerFrame>
  )
}
