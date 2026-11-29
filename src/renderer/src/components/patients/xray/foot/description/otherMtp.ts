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
  deviationPhrase,
  osteophytePhrase,
  sclerosisPhrase,
  type FootFirstMtpCystSize,
  type FootFirstMtpDeviationDegree,
  type FootFirstMtpDeviationDirection,
  type FootFirstMtpJointSpaceGrade,
  type FootFirstMtpJointSurfaceGrade,
  type FootFirstMtpOsteophyteSize,
  type FootFirstMtpSide,
  type SclerosisGrade
} from './firstMtp'

/** The toes the group covers: the big toe has a block of its own. */
export const FOOT_MTP_FINGERS = [2, 3, 4, 5] as const

export type FootMtpFinger = (typeof FOOT_MTP_FINGERS)[number]

const FINGER_NUMERALS: Record<FootMtpFinger, string> = { 2: 'II', 3: 'III', 4: 'IV', 5: 'V' }

const SIDE_GENITIVES: Record<FootFirstMtpSide, string> = { right: 'правой', left: 'левой' }

/** One block for the eight joints, so the heading names the group and every finding its place. */
const LEVEL_LABEL = 'II–V плюснефаланговые и межфаланговые суставы'

const JOINT_SPACE_NORMAL = 'суставные щели равномерной высоты, не сужены.'

const SURFACES_NORMAL = 'Замыкательные пластинки не изменены.'

/** The interphalangeal joints are not marked yet, so the group always closes with the norm. */
const INTERPHALANGEAL_NORMAL = 'Межфаланговые суставы без патологии.'

const CYSTS_TEXT = 'единичные субхондральные кисты'

/** Where a note sits: one joint of one foot. */
export interface FootMtpNotePlace {
  side: FootFirstMtpSide
  finger: FootMtpFinger
}

export interface FootOtherMtpJointSpaceNote extends FootMtpNotePlace {
  grade: FootFirstMtpJointSpaceGrade
}

export interface FootOtherMtpJointSurfaceNote extends FootMtpNotePlace {
  grade: FootFirstMtpJointSurfaceGrade
}

export interface FootOtherMtpOsteophyteNote extends FootMtpNotePlace {
  size: FootFirstMtpOsteophyteSize
}

export interface FootOtherMtpCystNote extends FootMtpNotePlace {
  size: FootFirstMtpCystSize
}

export interface FootOtherMtpDeviationNote extends FootMtpNotePlace {
  direction: FootFirstMtpDeviationDirection | null
  degree: FootFirstMtpDeviationDegree | null
}

export interface FootOtherMtpNotes {
  jointSpace: readonly FootOtherMtpJointSpaceNote[]
  jointSurfaces: readonly FootOtherMtpJointSurfaceNote[]
  osteophytes: readonly FootOtherMtpOsteophyteNote[]
  cysts: readonly FootOtherMtpCystNote[]
  deviations: readonly FootOtherMtpDeviationNote[]
}

export type FootOtherMtpPointId =
  | 'rightSecond'
  | 'rightThird'
  | 'rightFourth'
  | 'rightFifth'
  | 'leftSecond'
  | 'leftThird'
  | 'leftFourth'
  | 'leftFifth'

export const FOOT_OTHER_MTP_POINT_PLACES: Record<FootOtherMtpPointId, FootMtpNotePlace> = {
  rightSecond: { side: 'right', finger: 2 },
  rightThird: { side: 'right', finger: 3 },
  rightFourth: { side: 'right', finger: 4 },
  rightFifth: { side: 'right', finger: 5 },
  leftSecond: { side: 'left', finger: 2 },
  leftThird: { side: 'left', finger: 3 },
  leftFourth: { side: 'left', finger: 4 },
  leftFifth: { side: 'left', finger: 5 }
}

export const FOOT_OTHER_MTP_POINT_IDS: readonly FootOtherMtpPointId[] = [
  'rightSecond',
  'rightThird',
  'rightFourth',
  'rightFifth',
  'leftSecond',
  'leftThird',
  'leftFourth',
  'leftFifth'
]

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** `II–IV`, then `V`: neighbouring toes read as one interval. */
const fingerRanges = (fingers: readonly FootMtpFinger[], separator?: string): string => {
  const ranges: string[] = []
  let firstInRange = 0

  for (let index = 0; index < fingers.length; index += 1) {
    const next = fingers[index + 1]
    if (next !== undefined && next === fingers[index] + 1) continue

    const firstLabel = FINGER_NUMERALS[fingers[firstInRange]]
    const lastLabel = FINGER_NUMERALS[fingers[index]]
    ranges.push(firstLabel === lastLabel ? firstLabel : `${firstLabel}–${lastLabel}`)
    firstInRange = index + 1
  }

  return separator === undefined ? joinParts(ranges) : ranges.join(separator)
}

/** The joints sharing one value, merged: the same toes of both feet read as one place. */
interface FootMtpPlace {
  sides: FootFirstMtpSide[]
  fingers: FootMtpFinger[]
}

const mergePlaces = <Note extends FootMtpNotePlace, Value>(
  notes: readonly Note[],
  valueOf: (note: Note) => Value,
  value: Value
): FootMtpPlace[] => {
  const places: FootMtpPlace[] = []

  for (const side of FOOT_FIRST_MTP_SIDES) {
    const fingers = FOOT_MTP_FINGERS.filter((finger) =>
      notes.some((note) => note.side === side && note.finger === finger && valueOf(note) === value)
    )
    if (fingers.length === 0) continue

    const sameFingers = places.find(
      (place) =>
        place.sides.length === 1 &&
        place.fingers.length === fingers.length &&
        place.fingers.every((finger, index) => finger === fingers[index])
    )

    if (sameFingers === undefined) places.push({ sides: [side], fingers: [...fingers] })
    else sameFingers.sides.push(side)
  }

  return places
}

const fingersGenitive = (place: FootMtpPlace): string =>
  place.fingers.length === 1 && place.sides.length === 1 ? 'пальца' : 'пальцев'

const fingersPrepositional = (place: FootMtpPlace): string =>
  place.fingers.length === 1 && place.sides.length === 1 ? 'пальце' : 'пальцах'

const sidesGenitive = (sides: readonly FootFirstMtpSide[], bothSides: string): string =>
  sides.length === FOOT_FIRST_MTP_SIDES.length ? bothSides : `${SIDE_GENITIVES[sides[0]]} стопы`

/** `в II–III пальцах правой стопы`; `separator` replaces the «и» between the intervals of a place. */
const placeText = (
  place: FootMtpPlace,
  index: number,
  bothSides: string,
  separator?: string
): string =>
  `${index === 0 ? 'в ' : ''}${fingerRanges(place.fingers, separator)} ` +
  `${fingersPrepositional(place)} ${sidesGenitive(place.sides, bothSides)}`

const placesText = (places: readonly FootMtpPlace[], bothSides = 'обеих стоп'): string =>
  joinParts(
    places.map((place, index) =>
      placeText(place, index, bothSides, places.length > 1 ? ', ' : undefined)
    )
  )

/** `II–IV пальцев обеих стоп`, `II пальца правой и III пальца левой стоп`. */
const placesGenitive = (places: readonly FootMtpPlace[], bothSides = 'обеих стоп'): string =>
  places.length === 1
    ? `${fingerRanges(places[0].fingers)} ${fingersGenitive(places[0])} ` +
      `${sidesGenitive(places[0].sides, bothSides)}`
    : `${joinParts(
        places.map(
          (place) =>
            `${fingerRanges(place.fingers, ', ')} ${fingersGenitive(place)} ` +
            `${SIDE_GENITIVES[place.sides[0]]}`
        )
      )} стоп`

const jointSpaceDescription = (notes: readonly FootOtherMtpJointSpaceNote[]): string => {
  if (notes.length === 0) return JOINT_SPACE_NORMAL

  const grades = FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS.filter((grade) =>
    notes.some((note) => note.grade === grade)
  )

  if (grades.length === 1) {
    const places = mergePlaces(notes, (note) => note.grade, grades[0])

    return (
      `суставные щели ${placesGenitive(places)} неравномерно ${JOINT_SPACE_ADVERBS[grades[0]]} ` +
      'сужены.'
    )
  }

  const gradeParts = grades.map((grade) => {
    const places = mergePlaces(notes, (note) => note.grade, grade)

    return `${JOINT_SPACE_ADVERBS[grade]} ${placesText(places)}`
  })

  return `суставные щели неравномерно сужены — ${gradeParts.join(', ')}.`
}

const sclerosisGrades = (notes: readonly FootOtherMtpJointSurfaceNote[]): SclerosisGrade[] =>
  FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS.filter(
    (grade): grade is SclerosisGrade =>
      grade !== 'Эрозии' && notes.some((note) => note.grade === grade)
  )

const surfacesDescription = (notes: readonly FootOtherMtpJointSurfaceNote[]): string => {
  if (notes.length === 0) return SURFACES_NORMAL

  const grades = sclerosisGrades(notes)
  const sentences: string[] = []

  if (grades.length === 1) {
    const places = mergePlaces(notes, (note) => note.grade, grades[0])

    sentences.push(`Определяется ${sclerosisPhrase(grades[0])} ${placesText(places)}`)
  } else if (grades.length > 1) {
    const gradeParts = grades.map((grade) => {
      const places = mergePlaces(notes, (note) => note.grade, grade)

      return `${SCLEROSIS_ADJECTIVES[grade]} ${placesText(places)}`
    })

    sentences.push(
      'Определяется субхондральный склероз замыкательных пластинок различной степени — ' +
        gradeParts.join(', ')
    )
  }

  if (notes.some((note) => note.grade === 'Эрозии')) {
    const places = mergePlaces(notes, (note) => note.grade, 'Эрозии')
    const oneJoint =
      places.length === 1 && places[0].fingers.length === 1 && places[0].sides.length === 1

    sentences.push(
      `${oneJoint ? `Определяется ${EROSION_SINGULAR}` : `Определяются ${EROSION_PLURAL}`} ` +
        placesText(places)
    )
  }

  return `${sentences.join('. ')}.`
}

const osteophytesDescription = (notes: readonly FootOtherMtpOsteophyteNote[]): string => {
  const sizes = FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS.filter((size) =>
    notes.some((note) => note.size === size)
  )

  if (sizes.length === 1) {
    const places = mergePlaces(notes, (note) => note.size, sizes[0])

    return (
      `По краям суставных поверхностей ${placesGenitive(places)} ` +
      `определяются ${osteophytePhrase(sizes[0])}.`
    )
  }

  const sizeParts = sizes.map((size) => {
    const places = mergePlaces(notes, (note) => note.size, size)

    return `${OSTEOPHYTE_ADJECTIVES[size]} — ${placesText(places)}`
  })

  return (
    'По краям суставных поверхностей определяются краевые остеофиты различной величины: ' +
    `${sizeParts.join('; ')}.`
  )
}

/** A cyst sits in the head of the metatarsal bone below the joint, one per toe of its foot. */
const cystsDescription = (notes: readonly FootOtherMtpCystNote[]): string => {
  const places = mergePlaces(notes, () => true, true)
  const [place] = places

  if (places.length === 1 && place.fingers.length === 1 && place.sides.length === 1) {
    return (
      `В головке ${FINGER_NUMERALS[place.fingers[0]]} плюсневой кости ` +
      `${SIDE_GENITIVES[place.sides[0]]} стопы визуализируются ${CYSTS_TEXT}.`
    )
  }

  return `В головках плюсневых костей ${placesGenitive(places)} визуализируются ${CYSTS_TEXT}.`
}

/** Direction and degree are two separate picks of the panel, so a note is described by the pair. */
const pairKey = (note: FootOtherMtpDeviationNote): string =>
  `${note.degree ?? ''}|${note.direction ?? ''}`

interface DeviationGroup {
  sample: FootOtherMtpDeviationNote
  notes: FootOtherMtpDeviationNote[]
}

/** Pairs keep the order they are met in, which is the order of the joints on the picture. */
const groupByPair = (notes: readonly FootOtherMtpDeviationNote[]): DeviationGroup[] => {
  const groups: DeviationGroup[] = []

  for (const note of notes) {
    const key = pairKey(note)
    const group = groups.find((candidate) => pairKey(candidate.sample) === key)

    if (group === undefined) groups.push({ sample: note, notes: [note] })
    else group.notes.push(note)
  }

  return groups
}

const deviationDescription = (notes: readonly FootOtherMtpDeviationNote[]): string => {
  const picked = notes.filter((note) => note.direction !== null || note.degree !== null)
  if (picked.length === 0) return ''

  const groups = groupByPair(picked)
  const pairText = ({ sample }: DeviationGroup): string =>
    `${deviationPhrase(sample.direction, sample.degree)} девиация основных фаланг`

  if (groups.length === 1) {
    const places = mergePlaces(picked, pairKey, pairKey(groups[0].sample))

    return `Определяется ${pairText(groups[0])} ${placesGenitive(places)}.`
  }

  const parts = groups.map((group) => {
    const places = mergePlaces(group.notes, pairKey, pairKey(group.sample))

    return `${pairText(group)} ${placesGenitive(places)}`
  })

  return `Оси пальцев нарушены: ${joinParts(parts)}.`
}

/**
 * The II–V metatarsophalangeal joints and the interphalangeal ones: one block for the eight joints,
 * worded as the hand window words a level — a finding names the toes it sits in, and the toes read as
 * intervals. The block always closes with the interphalangeal norm, those joints having no markers.
 */
export function footOtherMtpDescription(notes: FootOtherMtpNotes): string {
  const parts = [
    `${LEVEL_LABEL}: ${jointSpaceDescription(notes.jointSpace)}`,
    surfacesDescription(notes.jointSurfaces)
  ]

  if (notes.osteophytes.length > 0) parts.push(osteophytesDescription(notes.osteophytes))
  if (notes.cysts.length > 0) parts.push(cystsDescription(notes.cysts))

  const deviation = deviationDescription(notes.deviations)
  if (deviation !== '') parts.push(deviation)

  parts.push(INTERPHALANGEAL_NORMAL)

  return parts.join(' ')
}
