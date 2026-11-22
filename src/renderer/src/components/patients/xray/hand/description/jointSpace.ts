export const HAND_JOINT_SPACE_GRADE_OPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Резко'
] as const

export type HandJointSpaceGrade = (typeof HAND_JOINT_SPACE_GRADE_OPTIONS)[number]

export const HAND_JOINT_SPACE_NORMAL_DESCRIPTION =
  'ДМФС: суставные щели II–V пальцев обеих кистей не сужены.'

const GRADE_ADVERBS: Record<HandJointSpaceGrade, string> = {
  Незначительно: 'незначительно',
  Умеренно: 'умеренно',
  Выраженно: 'выраженно',
  Резко: 'резко'
}

export type HandSide = 'right' | 'left'

export type HandFinger = 2 | 3 | 4 | 5

export const HAND_SIDES: readonly HandSide[] = ['right', 'left']

export const HAND_FINGERS: readonly HandFinger[] = [2, 3, 4, 5]

const FINGER_NUMERALS: Record<HandFinger, string> = { 2: 'II', 3: 'III', 4: 'IV', 5: 'V' }

export const HAND_GENITIVES: Record<HandSide, string> = { right: 'правой', left: 'левой' }

export interface HandJointSpacePointPlace {
  hand: HandSide
  finger: HandFinger
}

export interface HandJointSpacePointNote extends HandJointSpacePointPlace {
  grade: HandJointSpaceGrade
}

export type HandJointSpacePointId =
  | 'rightSecond'
  | 'rightThird'
  | 'rightFourth'
  | 'rightFifth'
  | 'leftSecond'
  | 'leftThird'
  | 'leftFourth'
  | 'leftFifth'

export const HAND_JOINT_SPACE_POINT_PLACES: Record<
  HandJointSpacePointId,
  HandJointSpacePointPlace
> = {
  rightSecond: { hand: 'right', finger: 2 },
  rightThird: { hand: 'right', finger: 3 },
  rightFourth: { hand: 'right', finger: 4 },
  rightFifth: { hand: 'right', finger: 5 },
  leftSecond: { hand: 'left', finger: 2 },
  leftThird: { hand: 'left', finger: 3 },
  leftFourth: { hand: 'left', finger: 4 },
  leftFifth: { hand: 'left', finger: 5 }
}

export const HAND_JOINT_SPACE_POINT_IDS: readonly HandJointSpacePointId[] = [
  'rightSecond',
  'rightThird',
  'rightFourth',
  'rightFifth',
  'leftSecond',
  'leftThird',
  'leftFourth',
  'leftFifth'
]

export const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** Neighbouring fingers read as one interval: `II–IV`, then `V`. */
export const fingerLevels = (fingers: readonly HandFinger[]): string => {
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

  return joinParts(levels)
}

export interface HandPlace {
  hands: HandSide[]
  fingers: HandFinger[]
}

// «Оба» agrees with the following noun: «пальцев обоих кистей», but «щелей обеих кистей».
const handsGenitive = (hands: readonly HandSide[], bothHands: string): string =>
  hands.length === HAND_SIDES.length ? bothHands : `${HAND_GENITIVES[hands[0]]} кисти`

const fingersPrepositional = (fingers: readonly HandFinger[]): string =>
  fingers.length === 1 ? 'пальце' : 'пальцах'

/** `в III–V пальцах правой кисти`; `bothHands` lets the caller word the two-hand case. */
export const handPlaceText = (
  place: HandPlace,
  index: number,
  bothHands = 'обоих кистей'
): string =>
  `${index === 0 ? 'в ' : ''}${fingerLevels(place.fingers)} ` +
  `${fingersPrepositional(place.fingers)} ${handsGenitive(place.hands, bothHands)}`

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

export function handJointSpaceDescription(notes: readonly HandJointSpacePointNote[]): string {
  if (notes.length === 0) return HAND_JOINT_SPACE_NORMAL_DESCRIPTION

  const grades = [...new Set(notes.map((note) => note.grade))]
  const marksEverySite = notes.length === HAND_SIDES.length * HAND_FINGERS.length

  if (grades.length === 1 && marksEverySite) {
    return (
      'ДМФС: суставные щели II–V пальцев обоих кистей ' +
      `${GRADE_ADVERBS[grades[0]]} неравномерно сужены.`
    )
  }

  const notesHands = HAND_SIDES.filter((hand) => notes.some((note) => note.hand === hand))

  const gradeParts = grades.map((grade) => {
    const places = mergePlaces(notes, (note) => note.grade, grade)

    return `${GRADE_ADVERBS[grade]} ${joinParts(
      places.map((place, index) => handPlaceText(place, index))
    )}`
  })

  const sentence =
    `ДМФС: суставные щели ${handsGenitive(notesHands, 'обеих кистей')} ` +
    `неравномерно сужены — ${gradeParts.join(', ')}`

  return marksEverySite
    ? `${sentence}.`
    : `${sentence}; в остальных суставах высота суставных щелей сохранена.`
}
