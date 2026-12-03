export const ANKLE_JOINT_SPACE_DESCRIPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Резко'
] as const

export type AnkleJointSpaceDescription = (typeof ANKLE_JOINT_SPACE_DESCRIPTIONS)[number]

export const ANKLE_JOINT_SPACE_NORMAL_DESCRIPTION = 'Суставные щели равномерной высоты, не сужены.'

export type AnkleJointSpaceJoint = 'right' | 'left'

export type AnkleJointSpaceSide = 'medial' | 'lateral'

export interface AnkleJointSpacePointPlace {
  joint: AnkleJointSpaceJoint
  side: AnkleJointSpaceSide
}

export interface AnkleJointSpacePointNote extends AnkleJointSpacePointPlace {
  description: AnkleJointSpaceDescription
}

export type AnkleJointSpacePointId = 'rightLateral' | 'rightMedial' | 'leftMedial' | 'leftLateral'

export type AnkleJointSpaceMarks = Record<AnkleJointSpacePointId, AnkleJointSpaceDescription | null>

export const ANKLE_JOINT_SPACE_POINT_PLACES: Record<
  AnkleJointSpacePointId,
  AnkleJointSpacePointPlace
> = {
  rightLateral: { joint: 'right', side: 'lateral' },
  rightMedial: { joint: 'right', side: 'medial' },
  leftMedial: { joint: 'left', side: 'medial' },
  leftLateral: { joint: 'left', side: 'lateral' }
}

export const ANKLE_JOINT_SPACE_POINT_IDS: readonly AnkleJointSpacePointId[] = [
  'rightLateral',
  'rightMedial',
  'leftMedial',
  'leftLateral'
]

const ANKLE_JOINT_SPACE_JOINTS: readonly AnkleJointSpaceJoint[] = ['right', 'left']
const ANKLE_JOINT_SPACE_SIDES: readonly AnkleJointSpaceSide[] = ['medial', 'lateral']

const ANKLE_JOINT_SPACE_DEGREES: Record<AnkleJointSpaceDescription, string> = {
  Незначительно: 'незначительно',
  Умеренно: 'умеренно',
  Выраженно: 'выраженно',
  Резко: 'резко'
}

const ANKLE_JOINT_SPACE_SIDE_ADJECTIVES: Record<AnkleJointSpaceSide, string> = {
  medial: 'медиальном',
  lateral: 'латеральном'
}

const ANKLE_JOINT_SPACE_SIDE_PLURAL_ADJECTIVES: Record<AnkleJointSpaceSide, string> = {
  medial: 'медиальных',
  lateral: 'латеральных'
}

const ANKLE_JOINT_SPACE_JOINT_ADVERBS: Record<AnkleJointSpaceJoint, string> = {
  right: 'справа',
  left: 'слева'
}

/** `в медиальном отделе справа`, `в медиальных отделах`: the plural words name the same area of both ankles. */
const areasLabel = (sides: readonly AnkleJointSpaceSide[], bothJoints: boolean): string => {
  const adjectives = sides
    .map(
      (side) =>
        (bothJoints ? ANKLE_JOINT_SPACE_SIDE_PLURAL_ADJECTIVES : ANKLE_JOINT_SPACE_SIDE_ADJECTIVES)[
          side
        ]
    )
    .join(' и ')

  return `в ${adjectives} ${bothJoints || sides.length > 1 ? 'отделах' : 'отделе'}`
}

export function ankleJointSpaceDescription(notes: readonly AnkleJointSpacePointNote[]): string {
  if (notes.length === 0) return ANKLE_JOINT_SPACE_NORMAL_DESCRIPTION

  const descriptionOf = (
    joint: AnkleJointSpaceJoint,
    side: AnkleJointSpaceSide
  ): AnkleJointSpaceDescription | null =>
    notes.find((note) => note.joint === joint && note.side === side)?.description ?? null

  // Symmetry is read off the marks: the ankles are worded together only when their areas match.
  const symmetric = ANKLE_JOINT_SPACE_SIDES.every(
    (side) => descriptionOf('right', side) === descriptionOf('left', side)
  )

  if (symmetric) {
    const narrowedAreas = new Map<AnkleJointSpaceDescription, AnkleJointSpaceSide[]>()
    for (const side of ANKLE_JOINT_SPACE_SIDES) {
      const description = descriptionOf('right', side)
      if (description === null) continue
      narrowedAreas.set(description, [...(narrowedAreas.get(description) ?? []), side])
    }

    if (narrowedAreas.size === 1) {
      const [[description, sides]] = [...narrowedAreas]
      const degree = ANKLE_JOINT_SPACE_DEGREES[description]

      return sides.length === ANKLE_JOINT_SPACE_SIDES.length
        ? `Суставные щели ${degree} сужены ${areasLabel(sides, true)}.`
        : `Суставные щели ${degree} неравномерно сужены, преимущественно ${areasLabel(sides, true)}.`
    }

    const parts = [...narrowedAreas].map(
      ([description, sides]) =>
        `${ANKLE_JOINT_SPACE_DEGREES[description]} ${areasLabel(sides, true)}`
    )

    return `Суставные щели неравномерно сужены: ${parts.join(', ')}.`
  }

  const parts = ANKLE_JOINT_SPACE_JOINTS.flatMap((joint) =>
    ANKLE_JOINT_SPACE_SIDES.flatMap((side): string[] => {
      const description = descriptionOf(joint, side)
      if (description === null) return []

      return [
        `${ANKLE_JOINT_SPACE_DEGREES[description]} ${areasLabel([side], false)} ` +
          `${ANKLE_JOINT_SPACE_JOINT_ADVERBS[joint]}`
      ]
    })
  )

  return `Суставные щели неравномерно сужены: ${parts.join(', ')}.`
}
