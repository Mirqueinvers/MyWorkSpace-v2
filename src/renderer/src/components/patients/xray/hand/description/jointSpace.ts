export const HAND_JOINT_SPACE_GRADE_OPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Резко'
] as const

export type HandJointSpaceGrade = (typeof HAND_JOINT_SPACE_GRADE_OPTIONS)[number]

export type HandJointLevel = 'ДМФС' | 'ПМФС' | 'ПФС' | 'МФС I' | 'ЗПС I'

/** The radiocarpal joints: one per hand, so no finger of a level's own. */
export type HandWristLevel = 'ЛЗС'

/** Every level the hand window marks on the picture. */
export type HandMarkedLevel = HandJointLevel | HandWristLevel

/**
 * The fingers a level covers: the interphalangeal joints start at the II finger, while the thumb's
 * interphalangeal and carpometacarpal joints get a level of their own each — and the radiocarpal one
 * covers none, a hand holding a single such joint.
 */
const LEVEL_FINGERS: Record<HandMarkedLevel, readonly HandFinger[]> = {
  ДМФС: [2, 3, 4, 5],
  ПМФС: [2, 3, 4, 5],
  ПФС: [1, 2, 3, 4, 5],
  'МФС I': [1],
  'ЗПС I': [1],
  ЛЗС: []
}

/** The heading a level's sentence opens with; the thumb's levels spell their joints out in full. */
const LEVEL_LABELS: Record<HandMarkedLevel, string> = {
  ДМФС: 'ДМФС',
  ПМФС: 'ПМФС',
  ПФС: 'ПФС',
  'МФС I': 'Межфаланговые суставы первых пальцев',
  'ЗПС I': 'Запястно-пястные суставы первых пальцев',
  ЛЗС: 'Луче-запястные суставы'
}

export const handJointLevelLabel = (level: HandMarkedLevel): string => LEVEL_LABELS[level]

/** `II–V` for ДМФС and ПМФС, `I–V` for ПФС: the fingers a level covers. */
export const handLevelFingersText = (level: HandMarkedLevel): string =>
  fingerLevels(LEVEL_FINGERS[level])

/**
 * `II–V пальцев ` in front of «обеих кистей» — empty for the thumb's levels and the radiocarpal one,
 * one joint per hand and a heading that already names it.
 */
export const handLevelFingersPrefix = (level: HandMarkedLevel): string =>
  LEVEL_FINGERS[level].length > 1 ? `${handLevelFingersText(level)} пальцев ` : ''

/** The level's full name: the norm names the joints themselves, with no finger list to lean on. */
const LEVEL_NAMES: Record<HandMarkedLevel, string> = {
  ДМФС: 'Дистальные межфаланговые суставы',
  ПМФС: 'Проксимальные межфаланговые суставы',
  ПФС: 'Пястно-фаланговые суставы',
  'МФС I': 'Межфаланговые суставы первых пальцев',
  'ЗПС I': 'Запястно-пястные суставы первых пальцев',
  ЛЗС: 'Луче-запястные суставы'
}

export const handJointSpaceNormalDescription = (level: HandMarkedLevel): string =>
  `${LEVEL_NAMES[level]}: суставные щели равномерной высоты, не сужены.`

const GRADE_ADVERBS: Record<HandJointSpaceGrade, string> = {
  Незначительно: 'незначительно',
  Умеренно: 'умеренно',
  Выраженно: 'выраженно',
  Резко: 'резко'
}

/** A single-joint level names one joint: `суставная щель умеренно неравномерно сужена`. */
export const handJointSpaceSingularPhrase = (grade: HandJointSpaceGrade): string =>
  `суставная щель ${GRADE_ADVERBS[grade]} неравномерно сужена`

export type HandSide = 'right' | 'left'

export type HandFinger = 1 | 2 | 3 | 4 | 5

export const HAND_SIDES: readonly HandSide[] = ['right', 'left']

export const HAND_FINGERS: readonly HandFinger[] = [1, 2, 3, 4, 5]

/** 8 joints on ДМФС and ПМФС, 10 on ПФС, 2 on each thumb level: notes that mark every joint. */
export const handLevelSiteCount = (level: HandMarkedLevel): number =>
  HAND_SIDES.length * LEVEL_FINGERS[level].length

const FINGER_NUMERALS: Record<HandFinger, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V'
}

export const HAND_GENITIVES: Record<HandSide, string> = { right: 'правой', left: 'левой' }

export interface HandJointSpacePointPlace {
  hand: HandSide
  finger: HandFinger
}

export interface HandJointSpacePointNote extends HandJointSpacePointPlace {
  grade: HandJointSpaceGrade
}

export type HandJointSpacePointId =
  | 'rightFirst'
  | 'rightSecond'
  | 'rightThird'
  | 'rightFourth'
  | 'rightFifth'
  | 'leftFirst'
  | 'leftSecond'
  | 'leftThird'
  | 'leftFourth'
  | 'leftFifth'

export const HAND_JOINT_SPACE_POINT_PLACES: Record<
  HandJointSpacePointId,
  HandJointSpacePointPlace
> = {
  rightFirst: { hand: 'right', finger: 1 },
  rightSecond: { hand: 'right', finger: 2 },
  rightThird: { hand: 'right', finger: 3 },
  rightFourth: { hand: 'right', finger: 4 },
  rightFifth: { hand: 'right', finger: 5 },
  leftFirst: { hand: 'left', finger: 1 },
  leftSecond: { hand: 'left', finger: 2 },
  leftThird: { hand: 'left', finger: 3 },
  leftFourth: { hand: 'left', finger: 4 },
  leftFifth: { hand: 'left', finger: 5 }
}

export const HAND_JOINT_SPACE_POINT_IDS: readonly HandJointSpacePointId[] = [
  'rightFirst',
  'rightSecond',
  'rightThird',
  'rightFourth',
  'rightFifth',
  'leftFirst',
  'leftSecond',
  'leftThird',
  'leftFourth',
  'leftFifth'
]

export const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** Neighbouring fingers read as one interval: `II–IV`, then `V`; `separator` replaces the «и». */
export const fingerLevels = (fingers: readonly HandFinger[], separator?: string): string => {
  const levels: string[] = []
  let firstInInterval = 0

  for (let index = 0; index < fingers.length; index += 1) {
    const next = fingers[index + 1]
    if (next !== undefined && next === fingers[index] + 1) continue

    const firstLabel = FINGER_NUMERALS[fingers[firstInInterval]]
    const lastLabel = FINGER_NUMERALS[fingers[index]]
    levels.push(firstLabel === lastLabel ? firstLabel : `${firstLabel}–${lastLabel}`)
    firstInInterval = index + 1
  }

  return separator === undefined ? joinParts(levels) : levels.join(separator)
}

export interface HandPlace {
  hands: HandSide[]
  fingers: HandFinger[]
}

// «Оба» agrees with the following noun: «пальцев обоих кистей», but «щелей обеих кистей».
const handsGenitive = (hands: readonly HandSide[], bothHands: string): string =>
  hands.length === HAND_SIDES.length ? bothHands : `${HAND_GENITIVES[hands[0]]} кисти`

const fingersGenitive = (place: HandPlace): string =>
  place.fingers.length === 1 && place.hands.length === 1 ? 'пальца' : 'пальцев'

const fingersPrepositional = (place: HandPlace): string =>
  place.fingers.length === 1 && place.hands.length === 1 ? 'пальце' : 'пальцах'

/** `в III–V пальцах правой кисти`; `bothHands` lets the caller word the two-hand case. */
export const handPlaceText = (
  place: HandPlace,
  index: number,
  bothHands = 'обоих кистей',
  fingerSeparator?: string
): string =>
  `${index === 0 ? 'в ' : ''}${fingerLevels(place.fingers, fingerSeparator)} ` +
  `${fingersPrepositional(place)} ${handsGenitive(place.hands, bothHands)}`

/**
 * A whole place list of one grade or size: `в II–V пальцах правой кисти`; two places read
 * `в II–III пальцах правой и II, V пальцах левой кисти`, commas inside a place keeping the
 * single «и» for the places themselves.
 */
export const placesText = (places: readonly HandPlace[], bothHands = 'обеих кистей'): string =>
  joinParts(
    places.map((place, index) =>
      handPlaceText(place, index, bothHands, places.length > 1 ? ', ' : undefined)
    )
  )

/** `II–V пальцев обеих кистей`, `II–III пальцев правой и IV–V пальцев левой кистей` */
export const placesGenitive = (places: readonly HandPlace[], bothHands: string): string =>
  places.length > 1
    ? `${joinParts(
        places.map(
          (place) =>
            `${fingerLevels(place.fingers, ', ')} ${fingersGenitive(place)} ` +
            `${HAND_GENITIVES[place.hands[0]]}`
        )
      )} кистей`
    : `${fingerLevels(places[0].fingers)} ${fingersGenitive(places[0])} ` +
      `${handsGenitive(places[0].hands, bothHands)}`

/** `в II–V пальцах обоих кистей`, `в II–III пальцах правой и IV–V пальцах левой кистей` */
export const placesPrepositional = (places: readonly HandPlace[], bothHands: string): string =>
  places.length === 1
    ? handPlaceText(places[0], 0, bothHands)
    : `в ${joinParts(
        places.map(
          (place) =>
            `${fingerLevels(place.fingers, ', ')} ${fingersPrepositional(place)} ` +
            `${HAND_GENITIVES[place.hands[0]]}`
        )
      )} кистей`

/**
 * Reads the notes that carry `value` as places, both hands with the same fingers being one place
 * (`в IV пальцах обеих кистей`).
 */
export const mergePlaces = <Note extends HandJointSpacePointPlace, Value>(
  notes: readonly Note[],
  valueOf: (note: Note) => Value,
  value: Value
): HandPlace[] => {
  const places: HandPlace[] = []

  for (const hand of HAND_SIDES) {
    const fingers = HAND_FINGERS.filter((finger) =>
      notes.some((note) => note.hand === hand && note.finger === finger && valueOf(note) === value)
    )
    if (fingers.length === 0) continue

    const sameFingers = places.find(
      (place) =>
        place.hands.length === 1 &&
        place.fingers.length === fingers.length &&
        place.fingers.every((finger, index) => finger === fingers[index])
    )

    if (sameFingers === undefined) {
      places.push({ hands: [hand], fingers })
    } else {
      sameFingers.hands.push(hand)
    }
  }

  return places
}

/**
 * No place at all: `Луче-запястные суставы: суставные щели незначительно неравномерно сужены.`
 */
const handWristJointSpaceDescription = (notes: readonly HandJointSpacePointNote[]): string => {
  const grades = HAND_JOINT_SPACE_GRADE_OPTIONS.filter((grade) =>
    notes.some((note) => note.grade === grade)
  )
  const adverbs = grades.map((grade) => GRADE_ADVERBS[grade])

  return `${handJointLevelLabel('ЛЗС')}: суставные щели ${joinParts(adverbs)} неравномерно сужены.`
}

export function handJointSpaceDescription(
  notes: readonly HandJointSpacePointNote[],
  level: HandMarkedLevel
): string {
  if (notes.length === 0) return handJointSpaceNormalDescription(level)
  if (level === 'ЛЗС') return handWristJointSpaceDescription(notes)

  const grades = [...new Set(notes.map((note) => note.grade))]
  const marksEverySite = notes.length === handLevelSiteCount(level)

  if (grades.length === 1 && marksEverySite) {
    return (
      `${handJointLevelLabel(level)}: суставные щели ${handLevelFingersPrefix(level)}обеих кистей ` +
      `${GRADE_ADVERBS[grades[0]]} неравномерно сужены.`
    )
  }

  const notesHands = HAND_SIDES.filter((hand) => notes.some((note) => note.hand === hand))

  const gradeParts = grades.map((grade) => {
    const places = mergePlaces(notes, (note) => note.grade, grade)

    return `${GRADE_ADVERBS[grade]} ${placesText(places)}`
  })

  const sentence =
    `${handJointLevelLabel(level)}: суставные щели ${handsGenitive(notesHands, 'обеих кистей')} ` +
    `неравномерно сужены — ${gradeParts.join(', ')}`

  return `${sentence}.`
}
