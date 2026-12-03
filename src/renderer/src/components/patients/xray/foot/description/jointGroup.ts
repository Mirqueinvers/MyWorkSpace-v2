import {
  EROSION_PLURAL,
  EROSION_SINGULAR,
  FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS,
  FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS,
  FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS,
  FOOT_FIRST_MTP_SIDES,
  JOINT_SPACE_ADVERBS,
  OSTEOPHYTE_ADJECTIVES,
  SCLEROSIS_ADJECTIVES,
  osteophytePhrase,
  sclerosisPhrase,
  type FootFirstMtpCystSize,
  type FootFirstMtpJointSpaceGrade,
  type FootFirstMtpJointSurfaceGrade,
  type FootFirstMtpOsteophyteSize,
  type FootFirstMtpSide,
  type SclerosisGrade
} from './firstMtp'

export const JOINT_SPACE_NORMAL = 'суставные щели равномерной высоты, не сужены.'

export const SURFACES_NORMAL = 'Замыкательные пластинки не изменены.'

const CYSTS_TEXT = 'единичные субхондральные кисты'

const SIDE_GENITIVES: Record<FootFirstMtpSide, string> = { right: 'правой', left: 'левой' }

/** Number of a ray: the toe it ends in numbers the metatarsal below it. */
export type FootJointNumber = 1 | 2 | 3 | 4 | 5

/** The two named joints of the hindfoot — the Chopart pair the window marks above the tarsometatarsal ones. */
export type FootTarsalJoint = 'talonavicular' | 'calcaneocuboid'

const FOOT_JOINT_NUMERALS: Record<FootJointNumber, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V'
}

const TARSAL_GENITIVE_NAMES: Record<FootTarsalJoint, string> = {
  talonavicular: 'таранно-ладьевидного',
  calcaneocuboid: 'пяточно-кубовидного'
}

const TARSAL_PREPOSITIONAL_NAMES: Record<FootTarsalJoint, string> = {
  talonavicular: 'таранно-ладьевидном',
  calcaneocuboid: 'пяточно-кубовидном'
}

/** Plural genitive and prepositional agree with the head noun in the same way: `в таранно-ладьевидных суставах`. */
const TARSAL_PLURAL_NAMES: Record<FootTarsalJoint, string> = {
  talonavicular: 'таранно-ладьевидных',
  calcaneocuboid: 'пяточно-кубовидных'
}

/** Where a note sits: one joint of one foot. */
export interface FootJointPlace<Joint = FootJointNumber> {
  side: FootFirstMtpSide
  joint: Joint
}

/**
 * How a stem names its joints: the head noun a place ends with is plural whenever the place holds
 * several joints or the same joint of both feet, and a named joint has to follow it.
 */
export interface FootJointStemOptions {
  many: boolean
  /** Replaces the «и» between the joints of one place when the sentence lists several places. */
  separator?: string
}

/**
 * How a finding names the joint it speaks about: the toes of a metatarsophalangeal group, the
 * tarsometatarsal joints of the Lisfranc one, the two named ones of the tarsal group. Only the way the
 * joints are called differs — the rest of the wording is shared by all three.
 */
export interface FootJointNoun<Joint = FootJointNumber> {
  /** The joints the group covers, in the order they are read — a group may start above the first ray. */
  joints: readonly Joint[]
  /** The joints a place opens with, genitive: `II–III`, `таранно-ладьевидного и пяточно-кубовидного`. */
  genitiveStem: (joints: readonly Joint[], options: FootJointStemOptions) => string
  /** The same after `в`: `II–III`, `таранно-ладьевидном и пяточно-кубовидном`. */
  prepositionalStem: (joints: readonly Joint[], options: FootJointStemOptions) => string
  /** The head noun a place ends with, singular when it is one joint of one foot: `пальца`. */
  genitiveOne: string
  genitiveMany: string
  /** The same after `в`: `пальце`, `предплюсне-плюсневом суставе`. */
  prepositionalOne: string
  prepositionalMany: string
}

/** Where a cyst sits inside the bone the joint belongs to: the heads of the metatarsals. */
export interface FootCystPlace {
  /** Opens the sentence for one joint of one foot: `головке … плюсневой кости`, `основании … плюсневой кости`. */
  one: string
  /** The same for several. The toes are named after their metatarsals, so their form spells those out. */
  many: string
}

export const METATARSAL_HEADS: FootCystPlace = {
  one: 'головке',
  many: 'головках плюсневых костей'
}

export const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** `II–IV`, then `V`: neighbouring joints read as one interval. A numeral keeps its form in the plural. */
const jointRanges = (
  joints: readonly FootJointNumber[],
  { separator }: FootJointStemOptions
): string => {
  const ranges: string[] = []
  let firstInRange = 0

  for (let index = 0; index < joints.length; index += 1) {
    const next = joints[index + 1]
    if (next !== undefined && next === joints[index] + 1) continue

    const firstLabel = FOOT_JOINT_NUMERALS[joints[firstInRange]]
    const lastLabel = FOOT_JOINT_NUMERALS[joints[index]]
    ranges.push(firstLabel === lastLabel ? firstLabel : `${firstLabel}–${lastLabel}`)
    firstInRange = index + 1
  }

  return separator === undefined ? joinParts(ranges) : ranges.join(separator)
}

/**
 * `таранно-ладьевидного и пяточно-кубовидного`: named joints in a row, with no intervals to build. The
 * name follows the head noun, so one joint of both feet turns plural: `таранно-ладьевидных суставов
 * обеих стоп`.
 */
const namedStem = <Joint extends string>(
  one: Record<Joint, string>,
  many: Record<Joint, string>,
  joints: readonly Joint[],
  { many: isMany, separator }: FootJointStemOptions
): string => {
  const names = isMany ? many : one
  const parts = joints.map((joint) => names[joint])

  return separator === undefined ? joinParts(parts) : parts.join(separator)
}

export const FOOT_TOE_NOUN: FootJointNoun = {
  joints: [2, 3, 4, 5],
  genitiveStem: jointRanges,
  prepositionalStem: jointRanges,
  genitiveOne: 'пальца',
  genitiveMany: 'пальцев',
  prepositionalOne: 'пальце',
  prepositionalMany: 'пальцах'
}

export const FOOT_TARSOMETATARSAL_NOUN: FootJointNoun = {
  joints: [1, 2, 3, 4, 5],
  genitiveStem: jointRanges,
  prepositionalStem: jointRanges,
  genitiveOne: 'предплюсне-плюсневого сустава',
  genitiveMany: 'предплюсне-плюсневых суставов',
  prepositionalOne: 'предплюсне-плюсневом суставе',
  prepositionalMany: 'предплюсне-плюсневых суставах'
}

export const FOOT_TARSAL_NOUN: FootJointNoun<FootTarsalJoint> = {
  joints: ['talonavicular', 'calcaneocuboid'],
  genitiveStem: (joints, options) =>
    namedStem(TARSAL_GENITIVE_NAMES, TARSAL_PLURAL_NAMES, joints, options),
  prepositionalStem: (joints, options) =>
    namedStem(TARSAL_PREPOSITIONAL_NAMES, TARSAL_PLURAL_NAMES, joints, options),
  genitiveOne: 'сустава',
  genitiveMany: 'суставов',
  prepositionalOne: 'суставе',
  prepositionalMany: 'суставах'
}

/** The joints sharing one value, merged: the same joints of both feet read as one place. */
export interface FootJointGroup<Joint = FootJointNumber> {
  sides: FootFirstMtpSide[]
  joints: Joint[]
}

export const mergePlaces = <Joint, Note extends FootJointPlace<Joint>, Value>(
  noun: FootJointNoun<Joint>,
  notes: readonly Note[],
  valueOf: (note: Note) => Value,
  value: Value
): FootJointGroup<Joint>[] => {
  const places: FootJointGroup<Joint>[] = []

  for (const side of FOOT_FIRST_MTP_SIDES) {
    const joints = noun.joints.filter((joint) =>
      notes.some((note) => note.side === side && note.joint === joint && valueOf(note) === value)
    )
    if (joints.length === 0) continue

    const sameJoints = places.find(
      (place) =>
        place.sides.length === 1 &&
        place.joints.length === joints.length &&
        place.joints.every((joint, index) => joint === joints[index])
    )

    if (sameJoints === undefined) places.push({ sides: [side], joints: [...joints] })
    else sameJoints.sides.push(side)
  }

  return places
}

const isSingleJoint = <Joint>(place: FootJointGroup<Joint>): boolean =>
  place.joints.length === 1 && place.sides.length === 1

/** One joint of one foot is spoken about in the singular: `суставная щель I … сустава левой стопы`. */
const allNotesOnOneJoint = <Joint>(places: readonly FootJointGroup<Joint>[]): boolean =>
  places.length === 1 && isSingleJoint(places[0])

const sidesGenitive = (sides: readonly FootFirstMtpSide[]): string =>
  sides.length === FOOT_FIRST_MTP_SIDES.length ? 'обеих стоп' : `${SIDE_GENITIVES[sides[0]]} стопы`

/** `во II`, `в III`, `в таранно-ладьевидном`: the numeral «второй» is the one that takes the longer preposition. */
const prepositionBefore = (stem: string): string => (stem.startsWith('II') ? 'во ' : 'в ')

/** `во II–III пальцах правой стопы`; `separator` replaces the «и» between the joints of a place. */
const placeText = <Joint>(
  noun: FootJointNoun<Joint>,
  place: FootJointGroup<Joint>,
  index: number,
  separator?: string
): string => {
  const oneJoint = isSingleJoint(place)
  const stem = noun.prepositionalStem(place.joints, { many: !oneJoint, separator })

  return (
    `${index === 0 ? prepositionBefore(stem) : ''}${stem} ` +
    `${oneJoint ? noun.prepositionalOne : noun.prepositionalMany} ` +
    `${sidesGenitive(place.sides)}`
  )
}

export const placesText = <Joint>(
  noun: FootJointNoun<Joint>,
  places: readonly FootJointGroup<Joint>[]
): string =>
  joinParts(
    places.map((place, index) =>
      placeText(noun, place, index, places.length > 1 ? ', ' : undefined)
    )
  )

/** `II–IV пальцев обеих стоп`, `II пальца правой и III пальца левой стоп`. */
export const placesGenitive = <Joint>(
  noun: FootJointNoun<Joint>,
  places: readonly FootJointGroup<Joint>[]
): string => {
  if (places.length === 1) {
    const [place] = places
    const oneJoint = isSingleJoint(place)
    const stem = noun.genitiveStem(place.joints, { many: !oneJoint })

    return `${stem} ${oneJoint ? noun.genitiveOne : noun.genitiveMany} ${sidesGenitive(place.sides)}`
  }

  const parts = places.map((place) => {
    const oneJoint = isSingleJoint(place)
    const stem = noun.genitiveStem(place.joints, { many: !oneJoint, separator: ', ' })

    return `${stem} ${oneJoint ? noun.genitiveOne : noun.genitiveMany} ${SIDE_GENITIVES[place.sides[0]]}`
  })

  return `${joinParts(parts)} стоп`
}

export interface FootJointSpaceNote<Joint = FootJointNumber> extends FootJointPlace<Joint> {
  grade: FootFirstMtpJointSpaceGrade
}

export interface FootJointSurfaceNote<Joint = FootJointNumber> extends FootJointPlace<Joint> {
  grade: FootFirstMtpJointSurfaceGrade
}

export interface FootJointOsteophyteNote<Joint = FootJointNumber> extends FootJointPlace<Joint> {
  size: FootFirstMtpOsteophyteSize
}

export interface FootJointCystNote<Joint = FootJointNumber> extends FootJointPlace<Joint> {
  size: FootFirstMtpCystSize
}

export const jointSpaceDescription = <Joint>(
  noun: FootJointNoun<Joint>,
  notes: readonly FootJointSpaceNote<Joint>[]
): string => {
  if (notes.length === 0) return JOINT_SPACE_NORMAL

  const grades = FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS.filter((grade) =>
    notes.some((note) => note.grade === grade)
  )

  if (grades.length === 1) {
    const places = mergePlaces(noun, notes, (note) => note.grade, grades[0])
    const oneJoint = allNotesOnOneJoint(places)

    return (
      `${oneJoint ? 'суставная щель' : 'суставные щели'} ${placesGenitive(noun, places)} ` +
      `неравномерно ${JOINT_SPACE_ADVERBS[grades[0]]} ${oneJoint ? 'сужена' : 'сужены'}.`
    )
  }

  const gradeParts = grades.map((grade) => {
    const places = mergePlaces(noun, notes, (note) => note.grade, grade)

    return `${JOINT_SPACE_ADVERBS[grade]} ${placesText(noun, places)}`
  })

  return `суставные щели неравномерно сужены — ${gradeParts.join(', ')}.`
}

const sclerosisGrades = <Joint>(notes: readonly FootJointSurfaceNote<Joint>[]): SclerosisGrade[] =>
  FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS.filter(
    (grade): grade is SclerosisGrade =>
      grade !== 'Эрозии' && notes.some((note) => note.grade === grade)
  )

export const surfacesDescription = <Joint>(
  noun: FootJointNoun<Joint>,
  notes: readonly FootJointSurfaceNote<Joint>[]
): string => {
  if (notes.length === 0) return SURFACES_NORMAL

  const grades = sclerosisGrades(notes)
  const sentences: string[] = []

  if (grades.length === 1) {
    const places = mergePlaces(noun, notes, (note) => note.grade, grades[0])

    sentences.push(`Определяется ${sclerosisPhrase(grades[0])} ${placesGenitive(noun, places)}`)
  } else if (grades.length > 1) {
    const gradeParts = grades.map((grade) => {
      const places = mergePlaces(noun, notes, (note) => note.grade, grade)

      return `${SCLEROSIS_ADJECTIVES[grade]} ${placesText(noun, places)}`
    })

    sentences.push(
      'Определяется субхондральный склероз замыкательных пластинок различной степени — ' +
        gradeParts.join(', ')
    )
  }

  if (notes.some((note) => note.grade === 'Эрозии')) {
    const places = mergePlaces(noun, notes, (note) => note.grade, 'Эрозии')
    const oneJoint = places.length === 1 && isSingleJoint(places[0])

    sentences.push(
      `${oneJoint ? `Определяется ${EROSION_SINGULAR}` : `Определяются ${EROSION_PLURAL}`} ` +
        placesText(noun, places)
    )
  }

  return `${sentences.join('. ')}.`
}

export const osteophytesDescription = <Joint>(
  noun: FootJointNoun<Joint>,
  notes: readonly FootJointOsteophyteNote<Joint>[]
): string => {
  const sizes = FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS.filter((size) =>
    notes.some((note) => note.size === size)
  )

  if (sizes.length === 1) {
    const places = mergePlaces(noun, notes, (note) => note.size, sizes[0])

    return (
      `По краям суставных поверхностей ${placesGenitive(noun, places)} ` +
      `определяются ${osteophytePhrase(sizes[0])}.`
    )
  }

  const sizeParts = sizes.map((size) => {
    const places = mergePlaces(noun, notes, (note) => note.size, size)

    return `${OSTEOPHYTE_ADJECTIVES[size]} — ${placesText(noun, places)}`
  })

  return (
    'По краям суставных поверхностей определяются краевые остеофиты различной величины: ' +
    `${sizeParts.join('; ')}.`
  )
}

/** A cyst sits in the bone the joint belongs to, one per ray of its foot — the toe names its metatarsal. */
export const cystsDescription = (
  noun: FootJointNoun<FootJointNumber>,
  notes: readonly FootJointCystNote[],
  bone: FootCystPlace
): string => {
  const places = mergePlaces(noun, notes, () => true, true)
  const [place] = places

  if (places.length === 1 && isSingleJoint(place)) {
    return (
      `В ${bone.one} ${FOOT_JOINT_NUMERALS[place.joints[0]]} плюсневой кости ` +
      `${SIDE_GENITIVES[place.sides[0]]} стопы визуализируются ${CYSTS_TEXT}.`
    )
  }

  return `В ${bone.many} ${placesGenitive(noun, places)} визуализируются ${CYSTS_TEXT}.`
}

/** The same cysts written by the joint they belong to, for a group that names joints rather than bones. */
export const jointCystsDescription = <Joint>(
  noun: FootJointNoun<Joint>,
  notes: readonly FootJointCystNote<Joint>[]
): string => {
  const places = mergePlaces(noun, notes, () => true, true)

  return `В области ${placesGenitive(noun, places)} визуализируются ${CYSTS_TEXT}.`
}
