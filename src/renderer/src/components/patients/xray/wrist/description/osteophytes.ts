export const WRIST_OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Массивные (3-5 мм)'
] as const

export type WristOsteophyteSize = (typeof WRIST_OSTEOPHYTE_SIZES)[number]

export type WristOsteophyteJoint = 'right' | 'left'

/** The four margins the window marks on every wrist: the radius above the joint, the two bones below it. */
export type WristOsteophyteArea = 'radiusMedial' | 'radiusStyloid' | 'scaphoid' | 'lunate'

export interface WristOsteophytePointPlace {
  joint: WristOsteophyteJoint
  area: WristOsteophyteArea
}

export interface WristOsteophyteNote extends WristOsteophytePointPlace {
  description: WristOsteophyteSize
}

export type WristOsteophytePointId =
  | 'rightRadiusMedial'
  | 'rightRadiusStyloid'
  | 'rightScaphoid'
  | 'rightLunate'
  | 'leftRadiusMedial'
  | 'leftRadiusStyloid'
  | 'leftScaphoid'
  | 'leftLunate'

export type WristOsteophyteMarks = Record<WristOsteophytePointId, WristOsteophyteSize | null>

export const WRIST_OSTEOPHYTE_POINT_PLACES: Record<
  WristOsteophytePointId,
  WristOsteophytePointPlace
> = {
  rightRadiusMedial: { joint: 'right', area: 'radiusMedial' },
  rightRadiusStyloid: { joint: 'right', area: 'radiusStyloid' },
  rightScaphoid: { joint: 'right', area: 'scaphoid' },
  rightLunate: { joint: 'right', area: 'lunate' },
  leftRadiusMedial: { joint: 'left', area: 'radiusMedial' },
  leftRadiusStyloid: { joint: 'left', area: 'radiusStyloid' },
  leftScaphoid: { joint: 'left', area: 'scaphoid' },
  leftLunate: { joint: 'left', area: 'lunate' }
}

export const WRIST_OSTEOPHYTE_POINT_IDS: readonly WristOsteophytePointId[] = [
  'rightRadiusMedial',
  'rightRadiusStyloid',
  'rightScaphoid',
  'rightLunate',
  'leftRadiusMedial',
  'leftRadiusStyloid',
  'leftScaphoid',
  'leftLunate'
]

const WRIST_OSTEOPHYTE_AREA_ORDER: readonly WristOsteophyteArea[] = [
  'radiusMedial',
  'radiusStyloid',
  'scaphoid',
  'lunate'
]

const WRIST_OSTEOPHYTE_JOINTS: readonly WristOsteophyteJoint[] = ['right', 'left']

/** The same place on one wrist and on both, in the genitive the phrase needs. */
const WRIST_OSTEOPHYTE_AREA_NAMES: Record<WristOsteophyteArea, { one: string; many: string }> = {
  radiusMedial: {
    one: 'медиальной суставной поверхности лучевой кости',
    many: 'медиальных суставных поверхностей лучевых костей'
  },
  radiusStyloid: {
    one: 'шиловидного отростка лучевой кости',
    many: 'шиловидных отростков лучевых костей'
  },
  scaphoid: { one: 'ладьевидной кости', many: 'ладьевидных костей' },
  lunate: { one: 'полулунной кости', many: 'полулунных костей' }
}

const WRIST_OSTEOPHYTE_JOINT_ADVERBS: Record<WristOsteophyteJoint, string> = {
  right: 'справа',
  left: 'слева'
}

// A size label is already the plural phrase the sentence inserts; only a lone osteophyte needs the
// singular form of it.
const WRIST_OSTEOPHYTE_ONE_SIZE_ADJECTIVES: Record<WristOsteophyteSize, string> = {
  'Начальные (до 1 мм)': 'начальный (до 1 мм)',
  'Мелкие (1-2 мм)': 'мелкий (1-2 мм)',
  'Умеренные (2-3 мм)': 'умеренный (2-3 мм)',
  'Массивные (3-5 мм)': 'массивный (3-5 мм)'
}

const lowerFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleLowerCase('ru') + text.slice(1)

const sizeAdjective = (size: WristOsteophyteSize, many: boolean): string =>
  many ? lowerFirstLetter(size) : WRIST_OSTEOPHYTE_ONE_SIZE_ADJECTIVES[size]

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** A margin marked on both wrists is named once, in the plural; a lone mark carries its side. */
const osteophytePlaces = (notes: readonly WristOsteophyteNote[]): string[] =>
  WRIST_OSTEOPHYTE_AREA_ORDER.flatMap((area): string[] => {
    const joints = WRIST_OSTEOPHYTE_JOINTS.filter((joint) =>
      notes.some((note) => note.joint === joint && note.area === area)
    )
    const names = WRIST_OSTEOPHYTE_AREA_NAMES[area]

    return joints.length === WRIST_OSTEOPHYTE_JOINTS.length
      ? [names.many]
      : joints.map((joint) => `${names.one} ${WRIST_OSTEOPHYTE_JOINT_ADVERBS[joint]}`)
  })

export function wristOsteophyteDescription(notes: readonly WristOsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const [only] = notes
  if (notes.length === 1) {
    return (
      `Определяется ${sizeAdjective(only.description, false)} краевой остеофит ` +
      `${WRIST_OSTEOPHYTE_AREA_NAMES[only.area].one} ${WRIST_OSTEOPHYTE_JOINT_ADVERBS[only.joint]}.`
    )
  }

  const clauses = WRIST_OSTEOPHYTE_SIZES.flatMap(
    (size): { size: WristOsteophyteSize; places: string }[] => {
      const described = notes.filter((note) => note.description === size)
      return described.length === 0
        ? []
        : [{ size, places: joinParts(osteophytePlaces(described)) }]
    }
  )

  // The first clause spells the head noun out, the next ones ellipsis it.
  const parts = clauses.map(
    ({ size, places }, index) =>
      `${sizeAdjective(size, true)} ${index === 0 ? `краевые остеофиты ${places}` : places}`
  )

  return `Определяются ${parts.join(', ')}.`
}
