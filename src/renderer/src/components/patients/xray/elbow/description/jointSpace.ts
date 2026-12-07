export const ELBOW_JOINT_SPACE_DESCRIPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Резко'
] as const

export type ElbowJointSpaceDescription = (typeof ELBOW_JOINT_SPACE_DESCRIPTIONS)[number]

export const ELBOW_JOINT_SPACE_NORMAL_DESCRIPTION = 'Суставные щели равномерной высоты, не сужены.'

export type ElbowJointSpaceJoint = 'right' | 'left'

/** The two articulations of the elbow the window marks on each side. */
export type ElbowJointSpaceArea = 'humeroulnar' | 'humeroradial'

export interface ElbowJointSpacePointPlace {
  joint: ElbowJointSpaceJoint
  area: ElbowJointSpaceArea
}

export interface ElbowJointSpacePointNote extends ElbowJointSpacePointPlace {
  description: ElbowJointSpaceDescription
}

export type ElbowJointSpacePointId =
  'rightHumeroradial' | 'rightHumeroulnar' | 'leftHumeroradial' | 'leftHumeroulnar'

export type ElbowJointSpaceMarks = Record<ElbowJointSpacePointId, ElbowJointSpaceDescription | null>

export const ELBOW_JOINT_SPACE_POINT_PLACES: Record<
  ElbowJointSpacePointId,
  ElbowJointSpacePointPlace
> = {
  rightHumeroradial: { joint: 'right', area: 'humeroradial' },
  rightHumeroulnar: { joint: 'right', area: 'humeroulnar' },
  leftHumeroradial: { joint: 'left', area: 'humeroradial' },
  leftHumeroulnar: { joint: 'left', area: 'humeroulnar' }
}

export const ELBOW_JOINT_SPACE_POINT_IDS: readonly ElbowJointSpacePointId[] = [
  'rightHumeroradial',
  'rightHumeroulnar',
  'leftHumeroradial',
  'leftHumeroulnar'
]

const ELBOW_JOINT_SPACE_JOINTS: readonly ElbowJointSpaceJoint[] = ['right', 'left']
const ELBOW_JOINT_SPACE_AREAS: readonly ElbowJointSpaceArea[] = ['humeroulnar', 'humeroradial']

const ELBOW_JOINT_SPACE_DEGREES: Record<ElbowJointSpaceDescription, string> = {
  Незначительно: 'незначительно',
  Умеренно: 'умеренно',
  Выраженно: 'выраженно',
  Резко: 'резко'
}

const ELBOW_JOINT_SPACE_AREA_ADJECTIVES: Record<ElbowJointSpaceArea, string> = {
  humeroulnar: 'плече-локтевом',
  humeroradial: 'плече-лучевом'
}

const ELBOW_JOINT_SPACE_AREA_PLURAL_ADJECTIVES: Record<ElbowJointSpaceArea, string> = {
  humeroulnar: 'плече-локтевых',
  humeroradial: 'плече-лучевых'
}

/** Both articulations together are the elbow joint, so one grade over them names it as a whole. */
const ELBOW_JOINT_SPACE_GROUP_LABEL = 'локтевых суставов'

const ELBOW_JOINT_SPACE_JOINT_ADVERBS: Record<ElbowJointSpaceJoint, string> = {
  right: 'справа',
  left: 'слева'
}

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/**
 * `в плече-локтевом сочленении`, `в плече-локтевых и плече-лучевых сочленениях обоих локтевых
 * суставов`: the plural words name the same area of both elbows.
 */
const areasLabel = (areas: readonly ElbowJointSpaceArea[], bothJoints: boolean): string => {
  const plural = bothJoints || areas.length > 1

  const adjectives = joinParts(
    areas.map(
      (area) =>
        (plural ? ELBOW_JOINT_SPACE_AREA_PLURAL_ADJECTIVES : ELBOW_JOINT_SPACE_AREA_ADJECTIVES)[
          area
        ]
    )
  )
  const jointsLabel = bothJoints ? ' обоих локтевых суставов' : ''

  return `в ${adjectives} ${plural ? 'сочленениях' : 'сочленении'}${jointsLabel}`
}

export function elbowJointSpaceDescription(notes: readonly ElbowJointSpacePointNote[]): string {
  if (notes.length === 0) return ELBOW_JOINT_SPACE_NORMAL_DESCRIPTION

  const descriptionOf = (
    joint: ElbowJointSpaceJoint,
    area: ElbowJointSpaceArea
  ): ElbowJointSpaceDescription | null =>
    notes.find((note) => note.joint === joint && note.area === area)?.description ?? null

  // Symmetry is read off the marks: the elbows are worded together only when their areas match.
  const symmetric = ELBOW_JOINT_SPACE_AREAS.every(
    (area) => descriptionOf('right', area) === descriptionOf('left', area)
  )

  if (symmetric) {
    // One grade over both articulations names the elbow joint as a whole: «локтевых суставов».
    const descriptions = ELBOW_JOINT_SPACE_AREAS.map((area) => descriptionOf('right', area))
    const [first] = descriptions

    if (first !== null && descriptions.every((description) => description === first)) {
      return `Суставные щели ${ELBOW_JOINT_SPACE_GROUP_LABEL} ${ELBOW_JOINT_SPACE_DEGREES[first]} сужены.`
    }

    const narrowedAreas = new Map<ElbowJointSpaceDescription, ElbowJointSpaceArea[]>()
    for (const area of ELBOW_JOINT_SPACE_AREAS) {
      const description = descriptionOf('right', area)
      if (description === null) continue
      narrowedAreas.set(description, [...(narrowedAreas.get(description) ?? []), area])
    }

    if (narrowedAreas.size === 1) {
      const [[description, areas]] = [...narrowedAreas]
      const degree = ELBOW_JOINT_SPACE_DEGREES[description]

      return `Суставные щели ${degree} неравномерно сужены, преимущественно ${areasLabel(areas, true)}.`
    }

    const parts = [...narrowedAreas].map(
      ([description, areas]) =>
        `${ELBOW_JOINT_SPACE_DEGREES[description]} ${areasLabel(areas, true)}`
    )

    return `Суставные щели неравномерно сужены: ${parts.join(', ')}.`
  }

  // Elbows differ here, so the sentence goes side by side: a side names its first articulation in
  // full and drops the noun from the next one.
  const parts = ELBOW_JOINT_SPACE_JOINTS.flatMap((joint): string[] => {
    let named = false

    const mentions = ELBOW_JOINT_SPACE_AREAS.flatMap((area): string[] => {
      const description = descriptionOf(joint, area)
      if (description === null) return []

      const adjective = ELBOW_JOINT_SPACE_AREA_ADJECTIVES[area]
      const degree = ELBOW_JOINT_SPACE_DEGREES[description]
      const mention = named ? `${degree} в ${adjective}` : `${degree} в ${adjective} сочленении`
      named = true

      return [mention]
    })

    return mentions.length === 0
      ? []
      : [`${ELBOW_JOINT_SPACE_JOINT_ADVERBS[joint]} - ${mentions.join(', ')}`]
  })

  return `Суставные щели неравномерно сужены: ${parts.join('; ')}.`
}
