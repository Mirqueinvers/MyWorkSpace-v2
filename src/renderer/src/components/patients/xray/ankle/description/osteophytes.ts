export const ANKLE_OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Массивные (3-5 мм)'
] as const

export type AnkleOsteophyteSize = (typeof ANKLE_OSTEOPHYTE_SIZES)[number]

export type AnkleOsteophyteJoint = 'right' | 'left'

export type AnkleOsteophyteSide = 'lateral' | 'medial'

export interface AnkleOsteophytePointPlace {
  joint: AnkleOsteophyteJoint
  side: AnkleOsteophyteSide
}

export interface AnkleOsteophyteNote extends AnkleOsteophytePointPlace {
  description: AnkleOsteophyteSize
}

export type AnkleOsteophytePointId = 'rightLateral' | 'rightMedial' | 'leftMedial' | 'leftLateral'

export type AnkleOsteophyteMarks = Record<AnkleOsteophytePointId, AnkleOsteophyteSize | null>

export const ANKLE_OSTEOPHYTE_POINT_PLACES: Record<
  AnkleOsteophytePointId,
  AnkleOsteophytePointPlace
> = {
  rightLateral: { joint: 'right', side: 'lateral' },
  rightMedial: { joint: 'right', side: 'medial' },
  leftMedial: { joint: 'left', side: 'medial' },
  leftLateral: { joint: 'left', side: 'lateral' }
}

export const ANKLE_OSTEOPHYTE_POINT_IDS: readonly AnkleOsteophytePointId[] = [
  'rightLateral',
  'rightMedial',
  'leftMedial',
  'leftLateral'
]

const ANKLE_OSTEOPHYTE_JOINTS: readonly AnkleOsteophyteJoint[] = ['right', 'left']

const ANKLE_OSTEOPHYTE_SIDES: readonly AnkleOsteophyteSide[] = ['medial', 'lateral']

const ANKLE_OSTEOPHYTE_SIDE_ADJECTIVES: Record<AnkleOsteophyteSide, { one: string; many: string }> =
  {
    medial: { one: 'медиальной', many: 'медиальных' },
    lateral: { one: 'латеральной', many: 'латеральных' }
  }

const ANKLE_OSTEOPHYTE_MALLEOLI = { one: 'лодыжки', many: 'лодыжек' }

const ANKLE_OSTEOPHYTE_JOINT_ADVERBS: Record<AnkleOsteophyteJoint, string> = {
  right: 'справа',
  left: 'слева'
}

// A size label is already the plural phrase the sentence inserts; only a lone osteophyte needs the
// singular form of it.
const ANKLE_OSTEOPHYTE_ONE_SIZE_ADJECTIVES: Record<AnkleOsteophyteSize, string> = {
  'Начальные (до 1 мм)': 'начальный (до 1 мм)',
  'Мелкие (1-2 мм)': 'мелкий (1-2 мм)',
  'Умеренные (2-3 мм)': 'умеренный (2-3 мм)',
  'Массивные (3-5 мм)': 'массивный (3-5 мм)'
}

const lowerFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleLowerCase('ru') + text.slice(1)

const sizeAdjective = (size: AnkleOsteophyteSize, many: boolean): string =>
  many ? lowerFirstLetter(size) : ANKLE_OSTEOPHYTE_ONE_SIZE_ADJECTIVES[size]

const sideAdjectives = (sides: readonly AnkleOsteophyteSide[], many: boolean): string =>
  sides.map((side) => ANKLE_OSTEOPHYTE_SIDE_ADJECTIVES[side][many ? 'many' : 'one']).join(' и ')

const ankleSurfaceName = (
  sides: readonly AnkleOsteophyteSide[],
  joint: AnkleOsteophyteJoint
): string =>
  sides.length > 1
    ? `суставных поверхностей ${sideAdjectives(sides, false)} ` +
      `${ANKLE_OSTEOPHYTE_MALLEOLI.many} ${ANKLE_OSTEOPHYTE_JOINT_ADVERBS[joint]}`
    : `суставной поверхности ${sideAdjectives(sides, false)} ` +
      `${ANKLE_OSTEOPHYTE_MALLEOLI.one} ${ANKLE_OSTEOPHYTE_JOINT_ADVERBS[joint]}`

interface AnkleOsteophyteClause {
  size: AnkleOsteophyteSize
  /** The noun the sentence hangs on: the first clause spells it out, the next ones ellipses it. */
  head: string
  location: string
}

/**
 * One size is one clause. A malleolus marked on both ankles is named once, in the plural — «по краям
 * суставных поверхностей медиальных лодыжек»; a mark of one ankle is named with its side and joint —
 * «суставной поверхности латеральной лодыжки справа».
 */
const ankleOsteophyteClause = (
  size: AnkleOsteophyteSize,
  notes: readonly AnkleOsteophyteNote[]
): AnkleOsteophyteClause => {
  const sidesOf = (joint: AnkleOsteophyteJoint): AnkleOsteophyteSide[] =>
    ANKLE_OSTEOPHYTE_SIDES.filter((side) =>
      notes.some((note) => note.joint === joint && note.side === side)
    )

  const mirrored = ANKLE_OSTEOPHYTE_SIDES.filter(
    (side) => sidesOf('right').includes(side) && sidesOf('left').includes(side)
  )
  const own = (joint: AnkleOsteophyteJoint): AnkleOsteophyteSide[] =>
    sidesOf(joint).filter((side) => !mirrored.includes(side))

  if (mirrored.length > 0 && ANKLE_OSTEOPHYTE_JOINTS.every((joint) => own(joint).length === 0)) {
    return {
      size,
      head: 'остеофиты',
      location:
        `по краям суставных поверхностей ${sideAdjectives(mirrored, true)} ` +
        ANKLE_OSTEOPHYTE_MALLEOLI.many
    }
  }

  const locations: string[] = []
  if (mirrored.length > 0) {
    locations.push(
      `суставных поверхностей ${sideAdjectives(mirrored, true)} ${ANKLE_OSTEOPHYTE_MALLEOLI.many}`
    )
  }

  for (const joint of ANKLE_OSTEOPHYTE_JOINTS) {
    const sides = own(joint)
    if (sides.length > 0) locations.push(ankleSurfaceName(sides, joint))
  }

  return { size, head: 'краевые остеофиты', location: locations.join(', ') }
}

export function ankleOsteophyteDescription(notes: readonly AnkleOsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const [only] = notes
  if (notes.length === 1) {
    return (
      `Определяется ${sizeAdjective(only.description, false)} краевой остеофит ` +
      `${ankleSurfaceName([only.side], only.joint)}.`
    )
  }

  const clauses = ANKLE_OSTEOPHYTE_SIZES.flatMap((size) => {
    const described = notes.filter((note) => note.description === size)
    return described.length === 0 ? [] : [ankleOsteophyteClause(size, described)]
  })

  const parts = clauses.map(
    ({ size, head, location }, index) =>
      `${sizeAdjective(size, true)} ${index === 0 ? `${head} ${location}` : location}`
  )

  return `Определяются ${parts.join(', ')}.`
}
