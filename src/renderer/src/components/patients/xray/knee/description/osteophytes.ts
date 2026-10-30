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

/** Where an osteophyte sits: the knee, the margin of that knee and the bone under it. */
export interface OsteophytePointPlace extends JointSpacePointPlace {
  /** Above the joint line lies the femur, below it the tibia. */
  level: JointSurfaceRangeSide
}

/** A described osteophyte: its place and the size written on it, e.g. «Умеренные (2-3 мм)». */
export interface OsteophyteNote extends OsteophytePointPlace {
  description: OsteophyteSize
}

/** The sizes the window offers, smallest first — its list and the phrase read in this order. */
export const OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Крупные (3-5 мм)',
  'Массивные (5+ мм)'
] as const

export type OsteophyteSize = (typeof OSTEOPHYTE_SIZES)[number]

/** How one size is worded: a single margin reads in the singular, two or more of them in the plural. */
interface OsteophyteSizePhrase {
  /** «мелкий краевой остеофит линейной формы размером 1–2 мм». */
  singular: string
  /** «мелкие краевые остеофиты линейной формы размером 1–2 мм». */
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

/** The millimetres of a size, the only part the summary sentence keeps: «(3–5 мм)». */
export const OSTEOPHYTE_SIZE_EXTENTS: Record<OsteophyteSize, string> = {
  'Начальные (до 1 мм)': 'до 1 мм',
  'Мелкие (1-2 мм)': '1–2 мм',
  'Умеренные (2-3 мм)': '2–3 мм',
  'Крупные (3-5 мм)': '3–5 мм',
  'Массивные (5+ мм)': 'более 5 мм'
}

/** One case of a condyle name: the side adjectives and the noun, in the singular and in the plural. */
interface OsteophyteCondyleCase {
  sides: Record<JointSpaceSide, string>
  sidesPlural: Record<JointSpaceSide, string>
  one: string
  many: string
}

/**
 * The two cases the phrase names a condyle in: the genitive after «по краю суставной поверхности» and the
 * prepositional after «наиболее выраженные в». The bone keeps the same forms in both, so only the sides
 * and the noun are listed here.
 */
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

/** The bones in the plural, for the mirror condyles of both knees: «мыщелков большеберцовых костей». */
const OSTEOPHYTE_BONES_PLURAL: Record<JointSurfaceRangeSide, string> = {
  above: 'бедренных',
  below: 'большеберцовых'
}

/** The marked margins under one name: the bones, the sides and the knees they belong to. */
interface OsteophyteCondyleGroup {
  levels: JointSurfaceRangeSide[]
  sides: JointSpaceSide[]
  joints: JointSpacePointPlace['joint'][]
}

/**
 * The marked margins gathered under one name per side, in the order the picture is read: the lateral side
 * before the medial one, the femur above the joint line before the tibia below it.
 */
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

    // A side marked on both knees is the mirror image of itself, so it is named once and in the plural.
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
      // Both knees marked on both bones in the same places read as one name, so the tibia joins the
      // femur already listed: «… мыщелков бедренных костей и большеберцовых костей».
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

/**
 * One name: «латерального мыщелка правой бедренной кости», «латерального и медиального мыщелков правой
 * бедренной кости», «медиальных мыщелков большеберцовых костей» for the mirror condyles of both knees.
 */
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

/** The names of the marked condyles of one size, in the order the picture is read. */
const osteophyteCondyleNames = (
  margins: readonly OsteophytePointPlace[],
  condyleCase: keyof typeof OSTEOPHYTE_CONDYLE_CASES
): string[] => {
  const forms = OSTEOPHYTE_CONDYLE_CASES[condyleCase]
  return osteophyteCondyleGroups(margins).map((group) => osteophyteCondyleName(group, forms))
}

/** The names as the phrase lists them: «…, … и …», the last one joined by «и». */
const osteophyteCondyleList = (
  margins: readonly OsteophytePointPlace[],
  condyleCase: keyof typeof OSTEOPHYTE_CONDYLE_CASES
): string => joinRussianList(osteophyteCondyleNames(margins, condyleCase))

/**
 * The same names after «наиболее выраженные в». An «и» between two of them would drown in the «и» a name
 * merges its own sides with, so a list that has one of those switches to commas.
 */
const osteophyteCondylePlaces = (margins: readonly OsteophytePointPlace[]): string => {
  const names = osteophyteCondyleNames(margins, 'prepositional')
  return names.some((name) => name.includes(' и ')) ? names.join(', ') : joinRussianList(names)
}

/** The same names for the summary sentence: commas only, so a name carrying an «и» of its own stays whole. */
const osteophyteCondyleEnumeration = (margins: readonly OsteophytePointPlace[]): string =>
  osteophyteCondyleNames(margins, 'genitive').join(', ')

/**
 * The phrase of the osteophytes window: one sentence per size, the smallest first, speaking only about the
 * marked margins. Three sizes and more collapse into one summary sentence that lists every margin and
 * names its worst size. No mark gives ''.
 */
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

/**
 * The states offered for the intercondylar tubercles of one knee — the marker's list and the wording of its
 * sentence, so a renamed option is renamed once. A side left unchosen reads as «Не изменены».
 */
export const OSTEOPHYTE_TUBERCLE_STATES = [
  'Не изменены',
  'Заострены',
  'Вытянуты',
  'Деформированы',
  'Уплощены'
] as const

export type OsteophyteTubercleState = (typeof OSTEOPHYTE_TUBERCLE_STATES)[number]

/** A described pair of tubercles: the knee it belongs to and the state written on it. */
export interface OsteophyteTubercleNote {
  joint: JointSpacePointPlace['joint']
  description: OsteophyteTubercleState
}

/** How a state is worded after «Бугорки межмыщелковых возвышений», the subject of the sentence. */
const OSTEOPHYTE_TUBERCLE_PREDICATES: Record<OsteophyteTubercleState, string> = {
  'Не изменены': 'не изменены',
  Заострены: 'заострены',
  Вытянуты: 'вытянуты',
  Деформированы: 'деформированы',
  Уплощены: 'уплощены'
}

/**
 * The sentence about the intercondylar tubercles: a state both knees share stays one sentence, two
 * different ones are named per knee. The sentence is always written, the norm included.
 */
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
