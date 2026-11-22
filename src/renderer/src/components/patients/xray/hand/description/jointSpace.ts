export type HandJointSpaceGrade = 'Незначительно' | 'Умеренно' | 'Выраженно' | 'Резко'

export const HAND_JOINT_SPACE_NORMAL_DESCRIPTION =
  'Суставные щели ДМФС II–V пальцев обеих кистей не сужены.'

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

interface NarrowedGroup {
  hands: HandSide[]
  fingers: HandFinger[]
  grade: HandJointSpaceGrade
}

// The wording of the examples dictates two different genitives: «пальцев обоих кистей» and
// «ДМФС обеих кистей».
const handsGenitive = (hands: readonly HandSide[], bothHands: string): string =>
  hands.length === HANDS.length ? bothHands : `${HAND_GENITIVES[hands[0]]} кисти`

const fingersGenitive = (fingers: readonly HandFinger[]): string =>
  fingers.length === 1 ? 'пальца' : 'пальцев'

export function handJointSpaceDescription(notes: readonly HandJointSpacePointNote[]): string {
  if (notes.length === 0) return HAND_JOINT_SPACE_NORMAL_DESCRIPTION

  const gradeOf = (hand: HandSide, finger: HandFinger): HandJointSpaceGrade | null =>
    notes.find((note) => note.hand === hand && note.finger === finger)?.grade ?? null

  const grades = [...new Set(notes.map((note) => note.grade))]

  if (grades.length === 1 && notes.length === HANDS.length * FINGERS.length) {
    return (
      'Суставные щели ДМФС II–V пальцев обоих кистей ' +
      `${GRADE_ADVERBS[grades[0]]} неравномерно сужены.`
    )
  }

  const groups: NarrowedGroup[] = []

  for (const hand of HANDS) {
    for (const grade of grades) {
      const fingers = FINGERS.filter((finger) => gradeOf(hand, finger) === grade)
      if (fingers.length === 0) continue

      const sameGroup = groups.find(
        (group) =>
          group.grade === grade &&
          group.fingers.length === fingers.length &&
          group.fingers.every((finger, index) => finger === fingers[index])
      )

      if (sameGroup === undefined) {
        groups.push({ hands: [hand], fingers, grade })
      } else if (!sameGroup.hands.includes(hand)) {
        sameGroup.hands.push(hand)
      }
    }
  }

  const notesHands = HANDS.filter((hand) => notes.some((note) => note.hand === hand))

  const narrowed = groups
    .map(
      (group) =>
        `в ДМФС ${fingerLevels(group.fingers)} ${fingersGenitive(group.fingers)} ` +
        `${handsGenitive(group.hands, 'обоих кистей')} — ${GRADE_ADVERBS[group.grade]}`
    )
    .join(', ')

  const sentence =
    `Суставные щели ДМФС ${handsGenitive(notesHands, 'обеих кистей')} ` +
    `неравномерно сужены: ${narrowed}`

  return notes.length === HANDS.length * FINGERS.length
    ? `${sentence}.`
    : `${sentence}; в остальных ДМФС высота суставных щелей сохранена.`
}
