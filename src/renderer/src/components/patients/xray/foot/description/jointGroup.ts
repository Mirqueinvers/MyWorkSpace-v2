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

/** Where a note sits: one joint of one foot. */
export interface FootJointPlace {
  side: FootFirstMtpSide
  joint: FootJointNumber
}

/**
 * How a finding names the joint it speaks about: the toes of a metatarsophalangeal group, the
 * tarsometatarsal joints of the Lisfranc one. The rest of the wording is the same for both.
 */
export interface FootJointNoun {
  /** The joints the group covers, ascending — a group may start above the first ray. */
  joints: readonly FootJointNumber[]
  numerals: Record<FootJointNumber, string>
  /** One joint of one foot, as a finding opens with it: `пальца`, `предплюсне-плюсневого сустава`. */
  genitiveOne: string
  genitiveMany: string
  /** The same pair after `в`: `в пальце`, `в предплюсне-плюсневом суставе`. */
  prepositionalOne: string
  prepositionalMany: string
}

export const FOOT_TOE_NOUN: FootJointNoun = {
  joints: [2, 3, 4, 5],
  numerals: { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' },
  genitiveOne: 'пальца',
  genitiveMany: 'пальцев',
  prepositionalOne: 'пальце',
  prepositionalMany: 'пальцах'
}

export const FOOT_TARSOMETATARSAL_NOUN: FootJointNoun = {
  joints: [1, 2, 3, 4, 5],
  numerals: { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' },
  genitiveOne: 'предплюсне-плюсневого сустава',
  genitiveMany: 'предплюсне-плюсневых суставов',
  prepositionalOne: 'предплюсне-плюсневом суставе',
  prepositionalMany: 'предплюсне-плюсневых суставах'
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

/** `II–IV`, then `V`: neighbouring joints read as one interval. */
const jointRanges = (
  noun: FootJointNoun,
  joints: readonly FootJointNumber[],
  separator?: string
): string => {
  const ranges: string[] = []
  let firstInRange = 0

  for (let index = 0; index < joints.length; index += 1) {
    const next = joints[index + 1]
    if (next !== undefined && next === joints[index] + 1) continue

    const firstLabel = noun.numerals[joints[firstInRange]]
    const lastLabel = noun.numerals[joints[index]]
    ranges.push(firstLabel === lastLabel ? firstLabel : `${firstLabel}–${lastLabel}`)
    firstInRange = index + 1
  }

  return separator === undefined ? joinParts(ranges) : ranges.join(separator)
}

/** The joints sharing one value, merged: the same toes of both feet read as one place. */
export interface FootJointGroup {
  sides: FootFirstMtpSide[]
  joints: FootJointNumber[]
}

export const mergePlaces = <Note extends FootJointPlace, Value>(
  noun: FootJointNoun,
  notes: readonly Note[],
  valueOf: (note: Note) => Value,
  value: Value
): FootJointGroup[] => {
  const places: FootJointGroup[] = []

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

const isSingleJoint = (place: FootJointGroup): boolean =>
  place.joints.length === 1 && place.sides.length === 1

/** One joint of one foot is spoken about in the singular: `суставная щель I … сустава левой стопы`. */
const allNotesOnOneJoint = (places: readonly FootJointGroup[]): boolean =>
  places.length === 1 && isSingleJoint(places[0])

const sidesGenitive = (sides: readonly FootFirstMtpSide[]): string =>
  sides.length === FOOT_FIRST_MTP_SIDES.length ? 'обеих стоп' : `${SIDE_GENITIVES[sides[0]]} стопы`

/** `во II`, `в III`: the numeral «второй» opens with the sound that takes the longer preposition. */
const prepositionBefore = (numeral: string): string => (numeral === 'II' ? 'во ' : 'в ')

/** `во II–III пальцах правой стопы`; `separator` replaces the «и» between the intervals of a place. */
const placeText = (
  noun: FootJointNoun,
  place: FootJointGroup,
  index: number,
  separator?: string
): string =>
  `${index === 0 ? prepositionBefore(noun.numerals[place.joints[0]]) : ''}` +
  `${jointRanges(noun, place.joints, separator)} ` +
  `${isSingleJoint(place) ? noun.prepositionalOne : noun.prepositionalMany} ` +
  `${sidesGenitive(place.sides)}`

export const placesText = (noun: FootJointNoun, places: readonly FootJointGroup[]): string =>
  joinParts(
    places.map((place, index) =>
      placeText(noun, place, index, places.length > 1 ? ', ' : undefined)
    )
  )

/** `II–IV пальцев обеих стоп`, `II пальца правой и III пальца левой стоп`. */
export const placesGenitive = (noun: FootJointNoun, places: readonly FootJointGroup[]): string =>
  places.length === 1
    ? `${jointRanges(noun, places[0].joints)} ` +
      `${isSingleJoint(places[0]) ? noun.genitiveOne : noun.genitiveMany} ` +
      `${sidesGenitive(places[0].sides)}`
    : joinParts(
        places.map(
          (place) =>
            `${jointRanges(noun, place.joints, ', ')} ` +
            `${isSingleJoint(place) ? noun.genitiveOne : noun.genitiveMany} ` +
            `${SIDE_GENITIVES[place.sides[0]]}`
        )
      ) + ' стоп'

export interface FootJointSpaceNote extends FootJointPlace {
  grade: FootFirstMtpJointSpaceGrade
}

export interface FootJointSurfaceNote extends FootJointPlace {
  grade: FootFirstMtpJointSurfaceGrade
}

export interface FootJointOsteophyteNote extends FootJointPlace {
  size: FootFirstMtpOsteophyteSize
}

export interface FootJointCystNote extends FootJointPlace {
  size: FootFirstMtpCystSize
}

export const jointSpaceDescription = (
  noun: FootJointNoun,
  notes: readonly FootJointSpaceNote[]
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

const sclerosisGrades = (notes: readonly FootJointSurfaceNote[]): SclerosisGrade[] =>
  FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS.filter(
    (grade): grade is SclerosisGrade =>
      grade !== 'Эрозии' && notes.some((note) => note.grade === grade)
  )

export const surfacesDescription = (
  noun: FootJointNoun,
  notes: readonly FootJointSurfaceNote[]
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

export const osteophytesDescription = (
  noun: FootJointNoun,
  notes: readonly FootJointOsteophyteNote[]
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

/** A cyst sits in the bone the joint belongs to, one per ray of its foot. */
export const cystsDescription = (
  noun: FootJointNoun,
  notes: readonly FootJointCystNote[],
  bone: FootCystPlace
): string => {
  const places = mergePlaces(noun, notes, () => true, true)
  const [place] = places

  if (places.length === 1 && isSingleJoint(place)) {
    return (
      `В ${bone.one} ${noun.numerals[place.joints[0]]} плюсневой кости ` +
      `${SIDE_GENITIVES[place.sides[0]]} стопы визуализируются ${CYSTS_TEXT}.`
    )
  }

  return `В ${bone.many} ${placesGenitive(noun, places)} визуализируются ${CYSTS_TEXT}.`
}

/** The same cysts written by the joint they belong to, for a group that names joints rather than bones. */
export const jointCystsDescription = (
  noun: FootJointNoun,
  notes: readonly FootJointCystNote[]
): string => {
  const places = mergePlaces(noun, notes, () => true, true)

  return `В области ${placesGenitive(noun, places)} визуализируются ${CYSTS_TEXT}.`
}
