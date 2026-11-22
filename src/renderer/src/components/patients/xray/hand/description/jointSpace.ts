export type HandJointSpaceGrade = 'Незначительно' | 'Умеренно' | 'Выраженно' | 'Резко'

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

const HANDS: readonly HandSide[] = ['right', 'left']

const FINGERS: readonly HandFinger[] = [2, 3, 4, 5]

const FINGER_NUMERALS: Record<HandFinger, string> = { 2: 'II', 3: 'III', 4: 'IV', 5: 'V' }

const HAND_GENITIVES: Record<HandSide, string> = { right: 'правой', left: 'левой' }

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

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** Neighbouring fingers read as one interval: `II–IV`, then `V`. */
const fingerLevels = (fingers: readonly HandFinger[]): string => {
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

interface NarrowedPlace {
  hands: HandSide[]
  fingers: HandFinger[]
}

// «Оба» agrees with the following noun: «пальцев обоих кистей», but «щелей обеих кистей».
const handsGenitive = (hands: readonly HandSide[], bothHands: string): string =>
  hands.length === HANDS.length ? bothHands : `${HAND_GENITIVES[hands[0]]} кисти`

const fingersPrepositional = (fingers: readonly HandFinger[]): string =>
  fingers.length === 1 ? 'пальце' : 'пальцах'

const placeText = (place: NarrowedPlace, index: number): string =>
  `${index === 0 ? 'в ' : ''}${fingerLevels(place.fingers)} ` +
  `${fingersPrepositional(place.fingers)} ${handsGenitive(place.hands, 'обоих кистей')}`

export function handJointSpaceDescription(notes: readonly HandJointSpacePointNote[]): string {
  if (notes.length === 0) return HAND_JOINT_SPACE_NORMAL_DESCRIPTION

  const grades = [...new Set(notes.map((note) => note.grade))]
  const marksEverySite = notes.length === HANDS.length * FINGERS.length

  if (grades.length === 1 && marksEverySite) {
    return (
      'ДМФС: суставные щели II–V пальцев обоих кистей ' +
      `${GRADE_ADVERBS[grades[0]]} неравномерно сужены.`
    )
  }

  const notesHands = HANDS.filter((hand) => notes.some((note) => note.hand === hand))

  const gradeParts = grades.map((grade) => {
    const places: NarrowedPlace[] = []

    for (const hand of HANDS) {
      const fingers = FINGERS.filter((finger) =>
        notes.some((note) => note.hand === hand && note.finger === finger && note.grade === grade)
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

    return `${GRADE_ADVERBS[grade]} ${joinParts(places.map(placeText))}`
  })

  const sentence =
    `ДМФС: суставные щели ${handsGenitive(notesHands, 'обеих кистей')} ` +
    `неравномерно сужены — ${gradeParts.join(', ')}`

  return marksEverySite
    ? `${sentence}.`
    : `${sentence}; в остальных суставах высота суставных щелей сохранена.`
}
