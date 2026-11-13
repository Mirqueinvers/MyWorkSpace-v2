interface VertebraGroup {
  labels: readonly string[]
  className: string
}

const VERTEBRA_GROUPS: readonly VertebraGroup[] = [
  {
    labels: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7'],
    className: 'border-rose-200 bg-rose-100 text-rose-900'
  },
  {
    labels: ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'],
    className: 'border-sky-200 bg-sky-100 text-sky-900'
  },
  {
    labels: ['L1', 'L2', 'L3', 'L4', 'L5'],
    className: 'border-amber-200 bg-amber-100 text-amber-900'
  },
  {
    labels: ['S1'],
    className: 'border-emerald-200 bg-emerald-100 text-emerald-900'
  }
]

export interface Vertebra {
  label: string
  groupClassName: string
  startsGroup: boolean
}

const buildVertebrae = (groups: readonly VertebraGroup[]): readonly Vertebra[] =>
  groups.flatMap((group, groupIndex) =>
    group.labels.map((label, labelIndex) => ({
      label,
      groupClassName: group.className,
      startsGroup: groupIndex > 0 && labelIndex === 0
    }))
  )

export const VERTEBRAE: readonly Vertebra[] = buildVertebrae(VERTEBRA_GROUPS)

// The thoracic part of the spine is imaged without the lumbar vertebrae and the sacrum.
export const THORACIC_VERTEBRAE: readonly Vertebra[] = buildVertebrae(VERTEBRA_GROUPS.slice(1, 2))

// Cervical vertebrae and the sacrum are not used as scoliosis levels.
export const THORACOLUMBAR_VERTEBRAE: readonly Vertebra[] = buildVertebrae(
  VERTEBRA_GROUPS.slice(1, 3)
)

// The lumbar part of the spine is imaged without the cervical vertebrae.
export const THORACOLUMBOSACRAL_VERTEBRAE: readonly Vertebra[] = buildVertebrae(
  VERTEBRA_GROUPS.slice(1)
)

/** Neighbouring picked vertebrae read as one interval: `Th5–Th10`, then `L2`. */
export function vertebraLevels(picked: readonly number[]): string[] {
  const sorted = [...new Set(picked)].sort((left, right) => left - right)
  const levels: string[] = []
  let firstInInterval = 0

  for (let index = 0; index < sorted.length; index += 1) {
    const next = sorted[index + 1]
    if (next !== undefined && next === sorted[index] + 1) continue

    const firstLabel = THORACOLUMBOSACRAL_VERTEBRAE[sorted[firstInInterval]].label
    const lastLabel = THORACOLUMBOSACRAL_VERTEBRAE[sorted[index]].label
    levels.push(firstLabel === lastLabel ? firstLabel : `${firstLabel}–${lastLabel}`)
    firstInInterval = index + 1
  }

  return levels
}

/**
 * `normal` is the spine-section colour, `dimmed` a vertebra outside the described level,
 * `linked` one that already belongs to another group of the same window.
 */
export type VertebraState = 'normal' | 'picked' | 'apex' | 'dimmed' | 'linked'

const VERTEBRA_CLASS_NAME =
  'rounded-md border text-sm font-medium outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300'

/** A compact plaque saves the height a window needs to list the whole spine at once. */
const VERTEBRA_PADDING_CLASS_NAMES = {
  default: 'py-1',
  compact: 'py-0.5'
} as const

export type VertebraSize = keyof typeof VERTEBRA_PADDING_CLASS_NAMES

const STATE_CLASS_NAMES: Record<Exclude<VertebraState, 'normal'>, string> = {
  picked: 'border-sky-700 bg-sky-700 text-white',
  apex: 'border-sky-700 bg-sky-200 text-sky-950',
  dimmed: 'border-neutral-200 bg-neutral-100 text-neutral-300',
  linked: 'border-sky-500 bg-sky-100 text-sky-700'
}

const vertebraLayoutClassName = (vertebra: Vertebra, size: VertebraSize): string =>
  `${VERTEBRA_CLASS_NAME} ${VERTEBRA_PADDING_CLASS_NAMES[size]} ${
    vertebra.startsGroup ? (size === 'compact' ? 'mt-1.5' : 'mt-2') : ''
  }`

export function vertebraClassName(
  vertebra: Vertebra,
  state: VertebraState,
  size: VertebraSize = 'default'
): string {
  return `${vertebraLayoutClassName(vertebra, size)} ${
    state === 'normal' ? vertebra.groupClassName : STATE_CLASS_NAMES[state]
  }`
}
