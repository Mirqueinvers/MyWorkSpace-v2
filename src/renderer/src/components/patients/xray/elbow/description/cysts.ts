export const ELBOW_CYST_SIZES = [
  'Мелкие (до 2 мм)',
  'Средние (2-3 мм)',
  'Крупные (более 3 мм)'
] as const

export type ElbowCystSize = (typeof ELBOW_CYST_SIZES)[number]

export type ElbowCystJoint = 'right' | 'left'

/** The three epiphyses the window marks on every elbow: two below the joint, the humerus above them. */
export type ElbowCystArea =
  'distalHumeralEpiphysis' | 'proximalUlnarEpiphysis' | 'proximalRadialEpiphysis'

export interface ElbowCystPointPlace {
  joint: ElbowCystJoint
  area: ElbowCystArea
}

export interface ElbowCystNote extends ElbowCystPointPlace {
  size: ElbowCystSize
}

export type ElbowCystPointId =
  | 'rightDistalHumeralEpiphysis'
  | 'rightProximalUlnarEpiphysis'
  | 'rightProximalRadialEpiphysis'
  | 'leftDistalHumeralEpiphysis'
  | 'leftProximalUlnarEpiphysis'
  | 'leftProximalRadialEpiphysis'

export type ElbowCystMarks = Record<ElbowCystPointId, ElbowCystSize | null>

export const ELBOW_CYST_POINT_PLACES: Record<ElbowCystPointId, ElbowCystPointPlace> = {
  rightDistalHumeralEpiphysis: { joint: 'right', area: 'distalHumeralEpiphysis' },
  rightProximalUlnarEpiphysis: { joint: 'right', area: 'proximalUlnarEpiphysis' },
  rightProximalRadialEpiphysis: { joint: 'right', area: 'proximalRadialEpiphysis' },
  leftDistalHumeralEpiphysis: { joint: 'left', area: 'distalHumeralEpiphysis' },
  leftProximalUlnarEpiphysis: { joint: 'left', area: 'proximalUlnarEpiphysis' },
  leftProximalRadialEpiphysis: { joint: 'left', area: 'proximalRadialEpiphysis' }
}

export const ELBOW_CYST_POINT_IDS: readonly ElbowCystPointId[] = [
  'rightDistalHumeralEpiphysis',
  'rightProximalUlnarEpiphysis',
  'rightProximalRadialEpiphysis',
  'leftDistalHumeralEpiphysis',
  'leftProximalUlnarEpiphysis',
  'leftProximalRadialEpiphysis'
]

const ELBOW_CYST_AREA_ORDER: readonly ElbowCystArea[] = [
  'distalHumeralEpiphysis',
  'proximalUlnarEpiphysis',
  'proximalRadialEpiphysis'
]

const ELBOW_CYST_JOINTS: readonly ElbowCystJoint[] = ['right', 'left']

const ELBOW_CYST_SIZE_LABELS: Record<ElbowCystSize, string> = {
  'Мелкие (до 2 мм)': 'мелкие (до 2 мм)',
  'Средние (2-3 мм)': 'средние (2–3 мм)',
  'Крупные (более 3 мм)': 'крупные (более 3 мм)'
}

/** The same epiphysis on one elbow and on both, in the prepositional case the phrase needs. */
const ELBOW_CYST_AREA_NAMES: Record<ElbowCystArea, { one: string; many: string }> = {
  distalHumeralEpiphysis: {
    one: 'в дистальном эпифизе плечевой кости',
    many: 'в дистальных эпифизах плечевых костей'
  },
  proximalUlnarEpiphysis: {
    one: 'в проксимальном эпифизе локтевой кости',
    many: 'в проксимальных эпифизах локтевых костей'
  },
  proximalRadialEpiphysis: {
    one: 'в проксимальном эпифизе лучевой кости',
    many: 'в проксимальных эпифизах лучевых костей'
  }
}

const ELBOW_CYST_JOINT_ADVERBS: Record<ElbowCystJoint, string> = {
  right: 'справа',
  left: 'слева'
}

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

interface ElbowCystPlace {
  text: string
  /** Both elbows carry the mark, so the phrase has to say «с обеих сторон». */
  both: boolean
}

/** An epiphysis marked on both elbows is named once, in the plural; a lone mark carries its side. */
const cystPlaces = (notes: readonly ElbowCystNote[]): ElbowCystPlace[] =>
  ELBOW_CYST_AREA_ORDER.flatMap((area): ElbowCystPlace[] => {
    const joints = ELBOW_CYST_JOINTS.filter((joint) =>
      notes.some((note) => note.joint === joint && note.area === area)
    )
    const names = ELBOW_CYST_AREA_NAMES[area]

    return joints.length === ELBOW_CYST_JOINTS.length
      ? [{ text: names.many, both: true }]
      : joints.map((joint) => ({
          text: `${names.one} ${ELBOW_CYST_JOINT_ADVERBS[joint]}`,
          both: false
        }))
  })

/**
 * Names the epiphyses of one size. «с обеих сторон» is written once when every epiphysis spans both
 * elbows, and inline on the epiphyses that do when the two elbows differ.
 */
const placesLabel = (places: readonly ElbowCystPlace[]): string => {
  if (places.every((place) => place.both)) {
    return `${joinParts(places.map((place) => place.text))} с обеих сторон`
  }

  return joinParts(
    places.map((place) => (place.both ? `${place.text} с обеих сторон` : place.text))
  )
}

export function elbowCystDescription(notes: readonly ElbowCystNote[]): string {
  if (notes.length === 0) return ''

  const sizes = ELBOW_CYST_SIZES.filter((size) => notes.some((note) => note.size === size))

  if (sizes.length === 1) {
    const [size] = sizes
    const places = placesLabel(cystPlaces(notes.filter((note) => note.size === size)))

    return (
      `Определяются ${ELBOW_CYST_SIZE_LABELS[size]} субхондральные очаги ` +
      `кистовидной перестройки ${places}.`
    )
  }

  const parts = sizes.map((size) => {
    const places = placesLabel(cystPlaces(notes.filter((note) => note.size === size)))

    return `${ELBOW_CYST_SIZE_LABELS[size]} — ${places}`
  })

  return (
    'Определяются субхондральные очаги кистовидной перестройки различного размера: ' +
    `${parts.join('; ')}.`
  )
}
