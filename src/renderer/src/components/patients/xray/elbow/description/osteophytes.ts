export const ELBOW_OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Массивные (3-5 мм)'
] as const

export type ElbowOsteophyteSize = (typeof ELBOW_OSTEOPHYTE_SIZES)[number]

export type ElbowOsteophyteJoint = 'right' | 'left'

/** The four margins the window marks on every elbow: the humeral edge above the joint, the ulnar and the radial one below it. */
export type ElbowOsteophyteArea =
  'humeralMedial' | 'humeralLateral' | 'ulnarMedial' | 'radialLateral'

export interface ElbowOsteophytePointPlace {
  joint: ElbowOsteophyteJoint
  area: ElbowOsteophyteArea
}

export interface ElbowOsteophyteNote extends ElbowOsteophytePointPlace {
  description: ElbowOsteophyteSize
}

export type ElbowOsteophytePointId =
  | 'rightHumeralMedial'
  | 'rightHumeralLateral'
  | 'rightUlnarMedial'
  | 'rightRadialLateral'
  | 'leftHumeralMedial'
  | 'leftHumeralLateral'
  | 'leftUlnarMedial'
  | 'leftRadialLateral'

export type ElbowOsteophyteMarks = Record<ElbowOsteophytePointId, ElbowOsteophyteSize | null>

export const ELBOW_OSTEOPHYTE_POINT_PLACES: Record<
  ElbowOsteophytePointId,
  ElbowOsteophytePointPlace
> = {
  rightHumeralMedial: { joint: 'right', area: 'humeralMedial' },
  rightHumeralLateral: { joint: 'right', area: 'humeralLateral' },
  rightUlnarMedial: { joint: 'right', area: 'ulnarMedial' },
  rightRadialLateral: { joint: 'right', area: 'radialLateral' },
  leftHumeralMedial: { joint: 'left', area: 'humeralMedial' },
  leftHumeralLateral: { joint: 'left', area: 'humeralLateral' },
  leftUlnarMedial: { joint: 'left', area: 'ulnarMedial' },
  leftRadialLateral: { joint: 'left', area: 'radialLateral' }
}

export const ELBOW_OSTEOPHYTE_POINT_IDS: readonly ElbowOsteophytePointId[] = [
  'rightHumeralMedial',
  'rightHumeralLateral',
  'rightUlnarMedial',
  'rightRadialLateral',
  'leftHumeralMedial',
  'leftHumeralLateral',
  'leftUlnarMedial',
  'leftRadialLateral'
]

const ELBOW_OSTEOPHYTE_AREA_ORDER: readonly ElbowOsteophyteArea[] = [
  'humeralMedial',
  'humeralLateral',
  'ulnarMedial',
  'radialLateral'
]

const ELBOW_OSTEOPHYTE_JOINTS: readonly ElbowOsteophyteJoint[] = ['right', 'left']

/** The same place on one elbow and on both, in the genitive the phrase needs. */
const ELBOW_OSTEOPHYTE_AREA_NAMES: Record<ElbowOsteophyteArea, { one: string; many: string }> = {
  humeralMedial: {
    one: 'медиального края суставной поверхности плечевой кости',
    many: 'медиальных краев суставных поверхностей плечевых костей'
  },
  humeralLateral: {
    one: 'латерального края суставной поверхности плечевой кости',
    many: 'латеральных краев суставных поверхностей плечевых костей'
  },
  ulnarMedial: {
    one: 'медиального края суставной поверхности локтевой кости',
    many: 'медиальных краев суставных поверхностей локтевых костей'
  },
  radialLateral: {
    one: 'латерального края суставной поверхности лучевой кости',
    many: 'латеральных краев суставных поверхностей лучевых костей'
  }
}

const ELBOW_OSTEOPHYTE_JOINT_ADVERBS: Record<ElbowOsteophyteJoint, string> = {
  right: 'справа',
  left: 'слева'
}

// A size label is already the plural phrase the sentence inserts; only a lone osteophyte needs the
// singular form of it.
const ELBOW_OSTEOPHYTE_ONE_SIZE_ADJECTIVES: Record<ElbowOsteophyteSize, string> = {
  'Начальные (до 1 мм)': 'начальный (до 1 мм)',
  'Мелкие (1-2 мм)': 'мелкий (1-2 мм)',
  'Умеренные (2-3 мм)': 'умеренный (2-3 мм)',
  'Массивные (3-5 мм)': 'массивный (3-5 мм)'
}

const lowerFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleLowerCase('ru') + text.slice(1)

const sizeAdjective = (size: ElbowOsteophyteSize, many: boolean): string =>
  many ? lowerFirstLetter(size) : ELBOW_OSTEOPHYTE_ONE_SIZE_ADJECTIVES[size]

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** A margin marked on both elbows is named once, in the plural; a lone mark carries its side. */
const osteophytePlaces = (notes: readonly ElbowOsteophyteNote[]): string[] =>
  ELBOW_OSTEOPHYTE_AREA_ORDER.flatMap((area): string[] => {
    const joints = ELBOW_OSTEOPHYTE_JOINTS.filter((joint) =>
      notes.some((note) => note.joint === joint && note.area === area)
    )
    const names = ELBOW_OSTEOPHYTE_AREA_NAMES[area]

    return joints.length === ELBOW_OSTEOPHYTE_JOINTS.length
      ? [names.many]
      : joints.map((joint) => `${names.one} ${ELBOW_OSTEOPHYTE_JOINT_ADVERBS[joint]}`)
  })

export function elbowOsteophyteDescription(notes: readonly ElbowOsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const [only] = notes
  if (notes.length === 1) {
    return (
      `Определяется ${sizeAdjective(only.description, false)} краевой остеофит ` +
      `${ELBOW_OSTEOPHYTE_AREA_NAMES[only.area].one} ${ELBOW_OSTEOPHYTE_JOINT_ADVERBS[only.joint]}.`
    )
  }

  const clauses = ELBOW_OSTEOPHYTE_SIZES.flatMap(
    (size): { size: ElbowOsteophyteSize; places: string }[] => {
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
