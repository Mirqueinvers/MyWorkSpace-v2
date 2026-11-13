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

// Cervical vertebrae and the sacrum are not used as scoliosis levels.
export const THORACOLUMBAR_VERTEBRAE: readonly Vertebra[] = buildVertebrae(
  VERTEBRA_GROUPS.slice(1, 3)
)

// The lumbar part of the spine is imaged without the cervical vertebrae.
export const THORACOLUMBOSACRAL_VERTEBRAE: readonly Vertebra[] = buildVertebrae(
  VERTEBRA_GROUPS.slice(1)
)

/** `normal` is the spine-section colour, `dimmed` a vertebra outside the described level. */
export type VertebraState = 'normal' | 'picked' | 'apex' | 'dimmed'

const VERTEBRA_CLASS_NAME =
  'rounded-md border py-1 text-sm font-medium outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300'

const STATE_CLASS_NAMES: Record<Exclude<VertebraState, 'normal'>, string> = {
  picked: 'border-sky-700 bg-sky-700 text-white',
  apex: 'border-sky-700 bg-sky-200 text-sky-950',
  dimmed: 'border-neutral-200 bg-neutral-100 text-neutral-300'
}

const vertebraLayoutClassName = (vertebra: Vertebra): string =>
  `${VERTEBRA_CLASS_NAME} ${vertebra.startsGroup ? 'mt-2' : ''}`

export function vertebraClassName(vertebra: Vertebra, state: VertebraState): string {
  return `${vertebraLayoutClassName(vertebra)} ${
    state === 'normal' ? vertebra.groupClassName : STATE_CLASS_NAMES[state]
  }`
}

/** The same plaque look for a spine scheme that is shown but not picked. */
export function vertebraDisplayClassName(
  vertebra: Vertebra,
  state: 'normal' | 'dimmed' = 'normal'
): string {
  // `text-center` stands in for the default centring of the button the plaques are usually made of.
  return `${vertebraLayoutClassName(vertebra)} text-center ${
    state === 'normal' ? vertebra.groupClassName : STATE_CLASS_NAMES.dimmed
  }`
}
