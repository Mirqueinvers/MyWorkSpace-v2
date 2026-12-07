export const WRIST_JOINT_SPACE_DESCRIPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Резко'
] as const

export type WristJointSpaceDescription = (typeof WRIST_JOINT_SPACE_DESCRIPTIONS)[number]

export const WRIST_JOINT_SPACE_NORMAL_DESCRIPTION = 'Суставные щели равномерной высоты, не сужены.'

export type WristJointSpaceJoint = 'right' | 'left'

/** The parts of the carpal joint the window marks on every wrist. */
export type WristJointSpaceArea = 'radiolunate' | 'radioscaphoid' | 'intercarpal'

export interface WristJointSpacePointPlace {
  joint: WristJointSpaceJoint
  area: WristJointSpaceArea
}

export interface WristJointSpacePointNote extends WristJointSpacePointPlace {
  description: WristJointSpaceDescription
}

export type WristJointSpacePointId =
  | 'rightRadiolunate'
  | 'rightRadioscaphoid'
  | 'rightIntercarpal'
  | 'leftRadiolunate'
  | 'leftRadioscaphoid'
  | 'leftIntercarpal'

export type WristJointSpaceMarks = Record<WristJointSpacePointId, WristJointSpaceDescription | null>

export const WRIST_JOINT_SPACE_POINT_PLACES: Record<
  WristJointSpacePointId,
  WristJointSpacePointPlace
> = {
  rightRadiolunate: { joint: 'right', area: 'radiolunate' },
  rightRadioscaphoid: { joint: 'right', area: 'radioscaphoid' },
  rightIntercarpal: { joint: 'right', area: 'intercarpal' },
  leftRadiolunate: { joint: 'left', area: 'radiolunate' },
  leftRadioscaphoid: { joint: 'left', area: 'radioscaphoid' },
  leftIntercarpal: { joint: 'left', area: 'intercarpal' }
}

export const WRIST_JOINT_SPACE_POINT_IDS: readonly WristJointSpacePointId[] = [
  'rightRadiolunate',
  'rightRadioscaphoid',
  'rightIntercarpal',
  'leftRadiolunate',
  'leftRadioscaphoid',
  'leftIntercarpal'
]

const WRIST_JOINT_SPACE_JOINTS: readonly WristJointSpaceJoint[] = ['right', 'left']
const WRIST_JOINT_SPACE_AREAS: readonly WristJointSpaceArea[] = [
  'radiolunate',
  'radioscaphoid',
  'intercarpal'
]

const WRIST_JOINT_SPACE_DEGREES: Record<WristJointSpaceDescription, string> = {
  Незначительно: 'незначительно',
  Умеренно: 'умеренно',
  Выраженно: 'выраженно',
  Резко: 'резко'
}

const WRIST_JOINT_SPACE_AREA_ADJECTIVES: Record<WristJointSpaceArea, string> = {
  radiolunate: 'луче-полулунном',
  radioscaphoid: 'луче-ладьевидном',
  intercarpal: 'межзапястном'
}

const WRIST_JOINT_SPACE_AREA_PLURAL_ADJECTIVES: Record<WristJointSpaceArea, string> = {
  radiolunate: 'луче-полулунных',
  radioscaphoid: 'луче-ладьевидных',
  intercarpal: 'межзапястных'
}

const WRIST_JOINT_SPACE_JOINT_ADVERBS: Record<WristJointSpaceJoint, string> = {
  right: 'справа',
  left: 'слева'
}

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** `в луче-полулунном суставе`, `в луче-полулунных и межзапястных суставах`: the plural words name both wrists. */
const areasLabel = (areas: readonly WristJointSpaceArea[], bothJoints: boolean): string => {
  // The intercarpal joints come as a group, so one mark on one wrist still reads in the plural.
  const plural = bothJoints || areas.length > 1 || areas.includes('intercarpal')

  const adjectives = joinParts(
    areas.map(
      (area) =>
        (plural ? WRIST_JOINT_SPACE_AREA_PLURAL_ADJECTIVES : WRIST_JOINT_SPACE_AREA_ADJECTIVES)[
          area
        ]
    )
  )

  return `в ${adjectives} ${plural ? 'суставах' : 'суставе'}`
}

export function wristJointSpaceDescription(notes: readonly WristJointSpacePointNote[]): string {
  if (notes.length === 0) return WRIST_JOINT_SPACE_NORMAL_DESCRIPTION

  const descriptionOf = (
    joint: WristJointSpaceJoint,
    area: WristJointSpaceArea
  ): WristJointSpaceDescription | null =>
    notes.find((note) => note.joint === joint && note.area === area)?.description ?? null

  // Symmetry is read off the marks: the wrists are worded together only when their areas match.
  const symmetric = WRIST_JOINT_SPACE_AREAS.every(
    (area) => descriptionOf('right', area) === descriptionOf('left', area)
  )

  if (symmetric) {
    const narrowedAreas = new Map<WristJointSpaceDescription, WristJointSpaceArea[]>()
    for (const area of WRIST_JOINT_SPACE_AREAS) {
      const description = descriptionOf('right', area)
      if (description === null) continue
      narrowedAreas.set(description, [...(narrowedAreas.get(description) ?? []), area])
    }

    if (narrowedAreas.size === 1) {
      const [[description, areas]] = [...narrowedAreas]
      const degree = WRIST_JOINT_SPACE_DEGREES[description]

      return areas.length === WRIST_JOINT_SPACE_AREAS.length
        ? `Суставные щели ${degree} сужены ${areasLabel(areas, true)}.`
        : `Суставные щели ${degree} неравномерно сужены, преимущественно ${areasLabel(areas, true)}.`
    }

    const parts = [...narrowedAreas].map(
      ([description, areas]) =>
        `${WRIST_JOINT_SPACE_DEGREES[description]} ${areasLabel(areas, true)}`
    )

    return `Суставные щели неравномерно сужены: ${parts.join(', ')}.`
  }

  const parts = WRIST_JOINT_SPACE_JOINTS.flatMap((joint) =>
    WRIST_JOINT_SPACE_AREAS.flatMap((area): string[] => {
      const description = descriptionOf(joint, area)
      if (description === null) return []

      return [
        `${WRIST_JOINT_SPACE_DEGREES[description]} ${areasLabel([area], false)} ` +
          `${WRIST_JOINT_SPACE_JOINT_ADVERBS[joint]}`
      ]
    })
  )

  return `Суставные щели неравномерно сужены: ${parts.join(', ')}.`
}
