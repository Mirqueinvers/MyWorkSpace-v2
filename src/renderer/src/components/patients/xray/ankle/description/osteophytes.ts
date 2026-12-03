export const ANKLE_OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Крупные (3-5 мм)',
  'Массивные (5+ мм)'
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
const ANKLE_OSTEOPHYTE_SIDES: readonly AnkleOsteophyteSide[] = ['lateral', 'medial']

interface AnkleOsteophyteSizePhrase {
  singular: string
  plural: string
}

const ANKLE_OSTEOPHYTE_SIZE_PHRASES: Record<AnkleOsteophyteSize, AnkleOsteophyteSizePhrase> = {
  'Начальные (до 1 мм)': {
    singular: 'начальное краевое костное разрастание в виде мелкого заострения (до 1 мм)',
    plural: 'начальные краевые костные разрастания в виде мелких заострений краев (до 1 мм)'
  },
  'Мелкие (1-2 мм)': {
    singular: 'мелкий краевой остеофит линейной формы размером 1–2 мм',
    plural: 'мелкие краевые остеофиты линейной формы размером 1–2 мм'
  },
  'Умеренные (2-3 мм)': {
    singular: 'умеренно выраженный краевой остеофит размером 2–3 мм',
    plural: 'умеренно выраженные краевые остеофиты размером 2–3 мм'
  },
  'Крупные (3-5 мм)': {
    singular: 'крупный деформирующий краевой остеофит клювовидной формы размером 3–5 мм',
    plural: 'крупные деформирующие краевые остеофиты клювовидной формы размером 3–5 мм'
  },
  'Массивные (5+ мм)': {
    singular:
      'массивное грубое костное разрастание размером более 5 мм, ' +
      'значительно деформирующее контур сустава',
    plural:
      'массивные грубые костные разрастания размером более 5 мм, ' +
      'значительно деформирующие контуры сустава'
  }
}

const ANKLE_OSTEOPHYTE_SIZE_EXTENTS: Record<AnkleOsteophyteSize, string> = {
  'Начальные (до 1 мм)': 'до 1 мм',
  'Мелкие (1-2 мм)': '1–2 мм',
  'Умеренные (2-3 мм)': '2–3 мм',
  'Крупные (3-5 мм)': '3–5 мм',
  'Массивные (5+ мм)': 'более 5 мм'
}

type AnkleOsteophyteNameForm = 'genitive' | 'prepositional'

interface AnkleOsteophyteWordForms {
  one: string
  many: string
}

const ANKLE_OSTEOPHYTE_SIDE_ADJECTIVES: Record<
  AnkleOsteophyteNameForm,
  Record<AnkleOsteophyteSide, AnkleOsteophyteWordForms>
> = {
  genitive: {
    lateral: { one: 'латеральной', many: 'латеральных' },
    medial: { one: 'медиальной', many: 'медиальных' }
  },
  prepositional: {
    lateral: { one: 'латеральной', many: 'латеральных' },
    medial: { one: 'медиальной', many: 'медиальных' }
  }
}

const ANKLE_OSTEOPHYTE_MALLEOLUS_NOUNS: Record<AnkleOsteophyteNameForm, AnkleOsteophyteWordForms> =
  {
    genitive: { one: 'лодыжки', many: 'лодыжек' },
    prepositional: { one: 'лодыжке', many: 'лодыжках' }
  }

const ANKLE_OSTEOPHYTE_JOINT_GENITIVES: Record<AnkleOsteophyteJoint, string> = {
  right: 'правого голеностопного сустава',
  left: 'левого голеностопного сустава'
}

const ANKLE_OSTEOPHYTE_BOTH_JOINTS_GENITIVE = 'обоих голеностопных суставов'

const joinRussianList = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

const upperFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleUpperCase('ru') + text.slice(1)

/** `латеральной лодыжки`, `латеральной и медиальной лодыжек`, `латеральных лодыжек`. */
const ankleOsteophyteSidesLabel = (
  sides: readonly AnkleOsteophyteSide[],
  bothJoints: boolean,
  form: AnkleOsteophyteNameForm
): string => {
  const adjectives = ANKLE_OSTEOPHYTE_SIDE_ADJECTIVES[form]
  const nouns = ANKLE_OSTEOPHYTE_MALLEOLUS_NOUNS[form]
  const adjectiveForm = bothJoints ? 'many' : 'one'
  const nounForm = bothJoints || sides.length > 1 ? 'many' : 'one'

  return `${sides.map((side) => adjectives[side][adjectiveForm]).join(' и ')} ${nouns[nounForm]}`
}

/**
 * The malleoli of both ankles marked with one size are named once, in the plural; the ones that only
 * one ankle carries are named per joint.
 */
const ankleOsteophyteNames = (
  notes: readonly AnkleOsteophyteNote[],
  form: AnkleOsteophyteNameForm
): string[] => {
  const describes = (joint: AnkleOsteophyteJoint, side: AnkleOsteophyteSide): boolean =>
    notes.some((note) => note.joint === joint && note.side === side)

  const names: string[] = []
  const mirrored = ANKLE_OSTEOPHYTE_SIDES.filter((side) =>
    ANKLE_OSTEOPHYTE_JOINTS.every((joint) => describes(joint, side))
  )

  if (mirrored.length > 0) {
    names.push(
      `${ankleOsteophyteSidesLabel(mirrored, true, form)} ${ANKLE_OSTEOPHYTE_BOTH_JOINTS_GENITIVE}`
    )
  }

  for (const joint of ANKLE_OSTEOPHYTE_JOINTS) {
    const own = ANKLE_OSTEOPHYTE_SIDES.filter(
      (side) => describes(joint, side) && !mirrored.includes(side)
    )
    if (own.length === 0) continue

    names.push(
      `${ankleOsteophyteSidesLabel(own, false, form)} ${ANKLE_OSTEOPHYTE_JOINT_GENITIVES[joint]}`
    )
  }

  return names
}

export function ankleOsteophyteDescription(notes: readonly AnkleOsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const sentences: string[] = []
  const sizes = ANKLE_OSTEOPHYTE_SIZES.filter((size) =>
    notes.some((note) => note.description === size)
  )

  // Three sizes and more collapse into one summary sentence naming only the worst places.
  if (sizes.length > 2) {
    const worst = sizes[sizes.length - 1]
    const places = joinRussianList(
      ankleOsteophyteNames(
        notes.filter((note) => note.description === worst),
        'prepositional'
      )
    )

    sentences.push(
      `По краям суставных поверхностей ${ankleOsteophyteNames(notes, 'genitive').join(', ')} ` +
        `определяются множественные остеофиты различного размера, наиболее выраженные в ${places} ` +
        `(${ANKLE_OSTEOPHYTE_SIZE_EXTENTS[worst]}).`
    )
  } else {
    for (const size of sizes) {
      const described = notes.filter((note) => note.description === size)
      const phrase = ANKLE_OSTEOPHYTE_SIZE_PHRASES[size]
      const names = joinRussianList(ankleOsteophyteNames(described, 'genitive'))

      sentences.push(
        `${upperFirstLetter(
          described.length === 1
            ? `по краю суставной поверхности ${names} определяется ${phrase.singular}`
            : `по краям суставных поверхностей ${names} визуализируются ${phrase.plural}`
        )}.`
      )
    }
  }

  return sentences.join(' ')
}
