export const WRIST_CYST_SIZES = [
  'Мелкие (до 2 мм)',
  'Средние (2-3 мм)',
  'Крупные (более 3 мм)'
] as const

export type WristCystSize = (typeof WRIST_CYST_SIZES)[number]

export type WristCystJoint = 'right' | 'left'

/** The three bones the window marks on every wrist: the radius above the joint, two carpals below it. */
export type WristCystArea = 'distalRadiusEpiphysis' | 'scaphoid' | 'lunate'

export interface WristCystPointPlace {
  joint: WristCystJoint
  area: WristCystArea
}

export interface WristCystNote extends WristCystPointPlace {
  size: WristCystSize
}

export type WristCystPointId =
  | 'rightDistalRadiusEpiphysis'
  | 'rightScaphoid'
  | 'rightLunate'
  | 'leftDistalRadiusEpiphysis'
  | 'leftScaphoid'
  | 'leftLunate'

export type WristCystMarks = Record<WristCystPointId, WristCystSize | null>

export const WRIST_CYST_POINT_PLACES: Record<WristCystPointId, WristCystPointPlace> = {
  rightDistalRadiusEpiphysis: { joint: 'right', area: 'distalRadiusEpiphysis' },
  rightScaphoid: { joint: 'right', area: 'scaphoid' },
  rightLunate: { joint: 'right', area: 'lunate' },
  leftDistalRadiusEpiphysis: { joint: 'left', area: 'distalRadiusEpiphysis' },
  leftScaphoid: { joint: 'left', area: 'scaphoid' },
  leftLunate: { joint: 'left', area: 'lunate' }
}

export const WRIST_CYST_POINT_IDS: readonly WristCystPointId[] = [
  'rightDistalRadiusEpiphysis',
  'rightScaphoid',
  'rightLunate',
  'leftDistalRadiusEpiphysis',
  'leftScaphoid',
  'leftLunate'
]

const WRIST_CYST_AREA_ORDER: readonly WristCystArea[] = [
  'distalRadiusEpiphysis',
  'scaphoid',
  'lunate'
]

const WRIST_CYST_JOINTS: readonly WristCystJoint[] = ['right', 'left']

const WRIST_CYST_SIZE_LABELS: Record<WristCystSize, string> = {
  'Мелкие (до 2 мм)': 'мелкие (до 2 мм)',
  'Средние (2-3 мм)': 'средние (2–3 мм)',
  'Крупные (более 3 мм)': 'крупные (более 3 мм)'
}

/** The same bone on one wrist and on both, in the prepositional case the phrase needs. */
const WRIST_CYST_AREA_NAMES: Record<WristCystArea, { one: string; many: string }> = {
  distalRadiusEpiphysis: {
    one: 'в дистальном эпифизе лучевой кости',
    many: 'в дистальных эпифизах лучевых костей'
  },
  scaphoid: { one: 'в ладьевидной кости', many: 'в ладьевидных костях' },
  lunate: { one: 'в полулунной кости', many: 'в полулунных костях' }
}

const WRIST_CYST_JOINT_ADVERBS: Record<WristCystJoint, string> = {
  right: 'справа',
  left: 'слева'
}

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

interface WristCystPlace {
  text: string
  /** Both wrists carry the mark, so the phrase has to say «обеих кистей». */
  both: boolean
}

/** A bone marked on both wrists is named once, in the plural; a lone mark carries its side. */
const cystPlaces = (notes: readonly WristCystNote[]): WristCystPlace[] =>
  WRIST_CYST_AREA_ORDER.flatMap((area): WristCystPlace[] => {
    const joints = WRIST_CYST_JOINTS.filter((joint) =>
      notes.some((note) => note.joint === joint && note.area === area)
    )
    const names = WRIST_CYST_AREA_NAMES[area]

    return joints.length === WRIST_CYST_JOINTS.length
      ? [{ text: names.many, both: true }]
      : joints.map((joint) => ({
          text: `${names.one} ${WRIST_CYST_JOINT_ADVERBS[joint]}`,
          both: false
        }))
  })

/**
 * Names the bones of one size. «обеих кистей» is written once when every bone spans both wrists,
 * and inline on the bones that do when the two wrists differ.
 */
const placesLabel = (places: readonly WristCystPlace[]): string => {
  if (places.every((place) => place.both)) {
    return `${joinParts(places.map((place) => place.text))} обеих кистей`
  }

  return joinParts(places.map((place) => (place.both ? `${place.text} обеих кистей` : place.text)))
}

export function wristCystDescription(notes: readonly WristCystNote[]): string {
  if (notes.length === 0) return ''

  const sizes = WRIST_CYST_SIZES.filter((size) => notes.some((note) => note.size === size))

  if (sizes.length === 1) {
    const [size] = sizes
    const places = placesLabel(cystPlaces(notes.filter((note) => note.size === size)))

    return (
      `Определяются ${WRIST_CYST_SIZE_LABELS[size]} субхондральные очаги ` +
      `кистовидной перестройки ${places}.`
    )
  }

  const parts = sizes.map((size) => {
    const places = placesLabel(cystPlaces(notes.filter((note) => note.size === size)))

    return `${WRIST_CYST_SIZE_LABELS[size]} — ${places}`
  })

  return (
    'Определяются субхондральные очаги кистовидной перестройки различного размера: ' +
    `${parts.join('; ')}.`
  )
}
