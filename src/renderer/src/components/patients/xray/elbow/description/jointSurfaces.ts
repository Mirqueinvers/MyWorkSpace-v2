export const ELBOW_JOINT_SURFACE_DESCRIPTIONS = ['Незначительно', 'Умеренно', 'Выраженно'] as const

export type ElbowJointSurfaceDescription = (typeof ELBOW_JOINT_SURFACE_DESCRIPTIONS)[number]

export const ELBOW_JOINT_SURFACE_NORMAL_DESCRIPTION =
  'Суставные поверхности четкие, ровные, субхондральный склероз не выражен.'

export type ElbowJointSurfaceJoint = 'right' | 'left'

/** The two articulations of the elbow the window marks on each side. */
export type ElbowJointSurfaceArea = 'humeroulnar' | 'humeroradial'

export interface ElbowJointSurfacePointPlace {
  joint: ElbowJointSurfaceJoint
  area: ElbowJointSurfaceArea
}

export interface ElbowJointSurfacePointNote extends ElbowJointSurfacePointPlace {
  description: ElbowJointSurfaceDescription
}

export type ElbowJointSurfacePointId =
  'rightHumeroradial' | 'rightHumeroulnar' | 'leftHumeroradial' | 'leftHumeroulnar'

export type ElbowJointSurfaceMarks = Record<
  ElbowJointSurfacePointId,
  ElbowJointSurfaceDescription | null
>

export const ELBOW_JOINT_SURFACE_POINT_PLACES: Record<
  ElbowJointSurfacePointId,
  ElbowJointSurfacePointPlace
> = {
  rightHumeroradial: { joint: 'right', area: 'humeroradial' },
  rightHumeroulnar: { joint: 'right', area: 'humeroulnar' },
  leftHumeroradial: { joint: 'left', area: 'humeroradial' },
  leftHumeroulnar: { joint: 'left', area: 'humeroulnar' }
}

export const ELBOW_JOINT_SURFACE_POINT_IDS: readonly ElbowJointSurfacePointId[] = [
  'rightHumeroradial',
  'rightHumeroulnar',
  'leftHumeroradial',
  'leftHumeroulnar'
]

const ELBOW_JOINT_SURFACE_JOINTS: readonly ElbowJointSurfaceJoint[] = ['right', 'left']
const ELBOW_JOINT_SURFACE_AREAS: readonly ElbowJointSurfaceArea[] = ['humeroulnar', 'humeroradial']

/** The pick is a degree word, the phrase needs the adjective that agrees with «склероз». */
const ELBOW_JOINT_SURFACE_DEGREES: Record<ElbowJointSurfaceDescription, string> = {
  Незначительно: 'незначительный',
  Умеренно: 'умеренный',
  Выраженно: 'выраженный'
}

const ELBOW_JOINT_SURFACE_AREA_ADJECTIVES: Record<ElbowJointSurfaceArea, string> = {
  humeroulnar: 'плече-локтевом',
  humeroradial: 'плече-лучевом'
}

const ELBOW_JOINT_SURFACE_AREA_PLURAL_ADJECTIVES: Record<ElbowJointSurfaceArea, string> = {
  humeroulnar: 'плече-локтевых',
  humeroradial: 'плече-лучевых'
}

/** Both articulations together are the elbow joint, so one grade over them names it as a whole. */
const ELBOW_JOINT_SURFACE_GROUP_LABEL = 'локтевых суставов'

const ELBOW_JOINT_SURFACE_JOINT_ADVERBS: Record<ElbowJointSurfaceJoint, string> = {
  right: 'справа',
  left: 'слева'
}

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/**
 * `в плече-локтевом сочленении`, `в плече-локтевых и плече-лучевых сочленениях обоих локтевых
 * суставов`: the plural words name the same articulation of both elbows.
 */
const areasLabel = (areas: readonly ElbowJointSurfaceArea[], bothJoints: boolean): string => {
  const plural = bothJoints || areas.length > 1

  const adjectives = joinParts(
    areas.map(
      (area) =>
        (plural ? ELBOW_JOINT_SURFACE_AREA_PLURAL_ADJECTIVES : ELBOW_JOINT_SURFACE_AREA_ADJECTIVES)[
          area
        ]
    )
  )
  const jointsLabel = bothJoints ? ' обоих локтевых суставов' : ''

  return `в ${adjectives} ${plural ? 'сочленениях' : 'сочленении'}${jointsLabel}`
}

export function elbowJointSurfaceDescription(notes: readonly ElbowJointSurfacePointNote[]): string {
  if (notes.length === 0) return ELBOW_JOINT_SURFACE_NORMAL_DESCRIPTION

  const descriptionOf = (
    joint: ElbowJointSurfaceJoint,
    area: ElbowJointSurfaceArea
  ): ElbowJointSurfaceDescription | null =>
    notes.find((note) => note.joint === joint && note.area === area)?.description ?? null

  // Symmetry is read off the marks: the elbows are worded together only when their areas match.
  const symmetric = ELBOW_JOINT_SURFACE_AREAS.every(
    (area) => descriptionOf('right', area) === descriptionOf('left', area)
  )

  if (symmetric) {
    // One grade over both articulations names the elbow joint as a whole: «локтевых суставов».
    const descriptions = ELBOW_JOINT_SURFACE_AREAS.map((area) => descriptionOf('right', area))
    const [first] = descriptions

    if (first !== null && descriptions.every((description) => description === first)) {
      return (
        `Определяется ${ELBOW_JOINT_SURFACE_DEGREES[first]} субхондральный склероз ` +
        `суставных поверхностей ${ELBOW_JOINT_SURFACE_GROUP_LABEL}.`
      )
    }

    const sclerosedAreas = new Map<ElbowJointSurfaceDescription, ElbowJointSurfaceArea[]>()
    for (const area of ELBOW_JOINT_SURFACE_AREAS) {
      const description = descriptionOf('right', area)
      if (description === null) continue
      sclerosedAreas.set(description, [...(sclerosedAreas.get(description) ?? []), area])
    }

    if (sclerosedAreas.size === 1) {
      const [[description, areas]] = [...sclerosedAreas]
      const degree = ELBOW_JOINT_SURFACE_DEGREES[description]

      return (
        `Определяется ${degree} субхондральный склероз суставных поверхностей, ` +
        `преимущественно ${areasLabel(areas, true)}.`
      )
    }

    const parts = [...sclerosedAreas].map(
      ([description, areas]) =>
        `${ELBOW_JOINT_SURFACE_DEGREES[description]} ${areasLabel(areas, true)}`
    )

    return (
      `Отмечается неравномерный субхондральный склероз суставных поверхностей: ` +
      `${parts.join(', ')}.`
    )
  }

  // Elbows differ here, so the sentence goes side by side: a side names its first articulation in
  // full and drops the noun from the next one.
  const parts = ELBOW_JOINT_SURFACE_JOINTS.flatMap((joint): string[] => {
    let named = false

    const mentions = ELBOW_JOINT_SURFACE_AREAS.flatMap((area): string[] => {
      const description = descriptionOf(joint, area)
      if (description === null) return []

      const adjective = ELBOW_JOINT_SURFACE_AREA_ADJECTIVES[area]
      const degree = ELBOW_JOINT_SURFACE_DEGREES[description]
      const mention = named ? `${degree} в ${adjective}` : `${degree} в ${adjective} сочленении`
      named = true

      return [mention]
    })

    return mentions.length === 0
      ? []
      : [`${ELBOW_JOINT_SURFACE_JOINT_ADVERBS[joint]} - ${mentions.join(', ')}`]
  })

  return `Отмечается неравномерный субхондральный склероз суставных поверхностей: ${parts.join('; ')}.`
}
