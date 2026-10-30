import {
  JOINT_SURFACE_BONES,
  JOINT_SURFACE_JOINT_ADVERBS,
  JOINT_SURFACE_JOINT_GENITIVES,
  JOINT_SURFACE_RANGE_SIDES,
  JOINT_SURFACE_SIDE_GENITIVES,
  JOINT_SPACE_JOINTS,
  JOINT_SPACE_SIDE_ADJECTIVES,
  JOINT_SPACE_SIDE_PLURAL_ADJECTIVES,
  JOINT_SPACE_SIDES,
  joinRussianList,
  upperFirstLetter,
  type JointSpacePointPlace,
  type JointSpaceSide,
  type JointSurfaceRangeSide
} from './common'

export interface OsteophytePointPlace extends JointSpacePointPlace {
  level: JointSurfaceRangeSide
}

export interface OsteophyteNote extends OsteophytePointPlace {
  description: OsteophyteSize
}

export const OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Крупные (3-5 мм)',
  'Массивные (5+ мм)'
] as const

export type OsteophyteSize = (typeof OSTEOPHYTE_SIZES)[number]

interface OsteophyteSizePhrase {
  singular: string
  plural: string
}

const OSTEOPHYTE_SIZE_PHRASES: Record<OsteophyteSize, OsteophyteSizePhrase> = {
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

export const OSTEOPHYTE_SIZE_EXTENTS: Record<OsteophyteSize, string> = {
  'Начальные (до 1 мм)': 'до 1 мм',
  'Мелкие (1-2 мм)': '1–2 мм',
  'Умеренные (2-3 мм)': '2–3 мм',
  'Крупные (3-5 мм)': '3–5 мм',
  'Массивные (5+ мм)': 'более 5 мм'
}

interface OsteophyteCondyleCase {
  sides: Record<JointSpaceSide, string>
  sidesPlural: Record<JointSpaceSide, string>
  one: string
  many: string
}

const OSTEOPHYTE_CONDYLE_CASES: Record<'genitive' | 'prepositional', OsteophyteCondyleCase> = {
  genitive: {
    sides: JOINT_SURFACE_SIDE_GENITIVES,
    sidesPlural: JOINT_SPACE_SIDE_PLURAL_ADJECTIVES,
    one: 'мыщелка',
    many: 'мыщелков'
  },
  prepositional: {
    sides: JOINT_SPACE_SIDE_ADJECTIVES,
    sidesPlural: JOINT_SPACE_SIDE_PLURAL_ADJECTIVES,
    one: 'мыщелке',
    many: 'мыщелках'
  }
}

const OSTEOPHYTE_BONES_PLURAL: Record<JointSurfaceRangeSide, string> = {
  above: 'бедренных',
  below: 'большеберцовых'
}

interface OsteophyteCondyleGroup {
  levels: JointSurfaceRangeSide[]
  sides: JointSpaceSide[]
  joints: JointSpacePointPlace['joint'][]
}

const osteophyteCondyleGroups = (
  margins: readonly OsteophytePointPlace[]
): OsteophyteCondyleGroup[] => {
  const groups: OsteophyteCondyleGroup[] = []

  for (const level of JOINT_SURFACE_RANGE_SIDES) {
    const sidesOf = (joint: JointSpacePointPlace['joint']): JointSpaceSide[] =>
      JOINT_SPACE_SIDES.filter((side) =>
        margins.some(
          (margin) => margin.joint === joint && margin.level === level && margin.side === side
        )
      )

    const mirrored = JOINT_SPACE_SIDES.filter(
      (side) => sidesOf('left').includes(side) && sidesOf('right').includes(side)
    )
    const bones: OsteophyteCondyleGroup[] = []
    if (mirrored.length > 0)
      bones.push({ levels: [level], sides: mirrored, joints: ['left', 'right'] })
    for (const joint of JOINT_SPACE_JOINTS) {
      const own = sidesOf(joint).filter((side) => !mirrored.includes(side))
      if (own.length > 0) bones.push({ levels: [level], sides: own, joints: [joint] })
    }

    for (const bone of bones) {
      const shared = groups.find(
        (group) =>
          group.joints.length === 2 &&
          bone.joints.length === 2 &&
          group.sides.every((side, index) => side === bone.sides[index])
      )
      if (shared) shared.levels.push(level)
      else groups.push(bone)
    }
  }

  return groups
}

const osteophyteCondyleName = (
  group: OsteophyteCondyleGroup,
  forms: OsteophyteCondyleCase
): string => {
  const mirrored = group.joints.length === 2
  const sides = group.sides.map((side) => (mirrored ? forms.sidesPlural[side] : forms.sides[side]))
  const condyles = mirrored || sides.length === 2 ? forms.many : forms.one
  const bones = group.levels.map((level) =>
    mirrored
      ? `${OSTEOPHYTE_BONES_PLURAL[level]} костей`
      : `${JOINT_SURFACE_JOINT_GENITIVES[group.joints[0]]} ${JOINT_SURFACE_BONES[level]} кости`
  )

  return `${sides.join(' и ')} ${condyles} ${joinRussianList(bones)}`
}

const osteophyteCondyleNames = (
  margins: readonly OsteophytePointPlace[],
  condyleCase: keyof typeof OSTEOPHYTE_CONDYLE_CASES
): string[] => {
  const forms = OSTEOPHYTE_CONDYLE_CASES[condyleCase]
  return osteophyteCondyleGroups(margins).map((group) => osteophyteCondyleName(group, forms))
}

const osteophyteCondyleList = (
  margins: readonly OsteophytePointPlace[],
  condyleCase: keyof typeof OSTEOPHYTE_CONDYLE_CASES
): string => joinRussianList(osteophyteCondyleNames(margins, condyleCase))

const osteophyteCondylePlaces = (margins: readonly OsteophytePointPlace[]): string => {
  const names = osteophyteCondyleNames(margins, 'prepositional')
  return names.some((name) => name.includes(' и ')) ? names.join(', ') : joinRussianList(names)
}

const osteophyteCondyleEnumeration = (margins: readonly OsteophytePointPlace[]): string =>
  osteophyteCondyleNames(margins, 'genitive').join(', ')

export function osteophyteDescription(notes: readonly OsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const sentences: string[] = []
  const sizes = OSTEOPHYTE_SIZES.filter((size) => notes.some((note) => note.description === size))

  if (sizes.length > 2) {
    const worst = sizes[sizes.length - 1]
    const places = osteophyteCondylePlaces(notes.filter((note) => note.description === worst))
    sentences.push(
      `По краям ${osteophyteCondyleEnumeration(notes)} определяются множественные остеофиты ` +
        `различного размера, наиболее выраженные в ${places} (${OSTEOPHYTE_SIZE_EXTENTS[worst]}).`
    )
  } else {
    for (const size of sizes) {
      const described = notes.filter((note) => note.description === size)
      const phrase = OSTEOPHYTE_SIZE_PHRASES[size]
      const names = osteophyteCondyleList(described, 'genitive')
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

export const OSTEOPHYTE_TUBERCLE_STATES = [
  'Не изменены',
  'Заострены',
  'Вытянуты',
  'Деформированы',
  'Уплощены'
] as const

export type OsteophyteTubercleState = (typeof OSTEOPHYTE_TUBERCLE_STATES)[number]

export interface OsteophyteTubercleNote {
  joint: JointSpacePointPlace['joint']
  description: OsteophyteTubercleState
}

const OSTEOPHYTE_TUBERCLE_PREDICATES: Record<OsteophyteTubercleState, string> = {
  'Не изменены': 'не изменены',
  Заострены: 'заострены',
  Вытянуты: 'вытянуты',
  Деформированы: 'деформированы',
  Уплощены: 'уплощены'
}

export function osteophyteTubercleDescription(notes: readonly OsteophyteTubercleNote[]): string {
  const stateOf = (joint: OsteophyteTubercleNote['joint']): OsteophyteTubercleState =>
    notes.find((note) => note.joint === joint)?.description ?? 'Не изменены'

  const right = stateOf('right')
  const left = stateOf('left')

  if (right === left) {
    return `Бугорки межмыщелковых возвышений ${OSTEOPHYTE_TUBERCLE_PREDICATES[right]}.`
  }

  return (
    `Бугорки межмыщелковых возвышений ${JOINT_SURFACE_JOINT_ADVERBS.right} ` +
    `${OSTEOPHYTE_TUBERCLE_PREDICATES[right]}, ${JOINT_SURFACE_JOINT_ADVERBS.left} ` +
    `${OSTEOPHYTE_TUBERCLE_PREDICATES[left]}.`
  )
}
