export const WRIST_JOINT_SURFACE_DESCRIPTIONS = ['Незначительно', 'Умеренно', 'Выраженно'] as const

export type WristJointSurfaceDescription = (typeof WRIST_JOINT_SURFACE_DESCRIPTIONS)[number]

export const WRIST_JOINT_SURFACE_NORMAL_DESCRIPTION =
  'Суставные поверхности четкие, ровные, субхондральный склероз не выражен.'

export type WristJointSurfaceJoint = 'right' | 'left'

/** The parts of the carpal joint the window marks on every wrist. */
export type WristJointSurfaceArea = 'radiolunate' | 'radioscaphoid' | 'intercarpal'

export interface WristJointSurfacePointPlace {
  joint: WristJointSurfaceJoint
  area: WristJointSurfaceArea
}

export interface WristJointSurfacePointNote extends WristJointSurfacePointPlace {
  description: WristJointSurfaceDescription
}

export type WristJointSurfacePointId =
  | 'rightRadiolunate'
  | 'rightRadioscaphoid'
  | 'rightIntercarpal'
  | 'leftRadiolunate'
  | 'leftRadioscaphoid'
  | 'leftIntercarpal'

export type WristJointSurfaceMarks = Record<
  WristJointSurfacePointId,
  WristJointSurfaceDescription | null
>

export const WRIST_JOINT_SURFACE_POINT_PLACES: Record<
  WristJointSurfacePointId,
  WristJointSurfacePointPlace
> = {
  rightRadiolunate: { joint: 'right', area: 'radiolunate' },
  rightRadioscaphoid: { joint: 'right', area: 'radioscaphoid' },
  rightIntercarpal: { joint: 'right', area: 'intercarpal' },
  leftRadiolunate: { joint: 'left', area: 'radiolunate' },
  leftRadioscaphoid: { joint: 'left', area: 'radioscaphoid' },
  leftIntercarpal: { joint: 'left', area: 'intercarpal' }
}

export const WRIST_JOINT_SURFACE_POINT_IDS: readonly WristJointSurfacePointId[] = [
  'rightRadiolunate',
  'rightRadioscaphoid',
  'rightIntercarpal',
  'leftRadiolunate',
  'leftRadioscaphoid',
  'leftIntercarpal'
]

const WRIST_JOINT_SURFACE_JOINTS: readonly WristJointSurfaceJoint[] = ['right', 'left']
const WRIST_JOINT_SURFACE_AREAS: readonly WristJointSurfaceArea[] = [
  'radiolunate',
  'radioscaphoid',
  'intercarpal'
]

/** Joint groups that can be worded as a whole once every area in them carries the same grade. */
type WristJointSurfaceGroup = 'radiocarpal' | 'intercarpal'

interface WristJointSurfaceGroupNote {
  group: WristJointSurfaceGroup
  description: WristJointSurfaceDescription
}

const WRIST_JOINT_SURFACE_GROUPS: readonly WristJointSurfaceGroup[] = ['radiocarpal', 'intercarpal']

const WRIST_JOINT_SURFACE_GROUP_AREAS: Record<
  WristJointSurfaceGroup,
  readonly WristJointSurfaceArea[]
> = {
  radiocarpal: ['radiolunate', 'radioscaphoid'],
  intercarpal: ['intercarpal']
}

const WRIST_JOINT_SURFACE_GROUP_ADJECTIVES: Record<WristJointSurfaceGroup, string> = {
  radiocarpal: 'лучезапястных',
  intercarpal: 'межзапястных'
}

/** The pick is a degree word, the phrase needs the adjective that agrees with «склероз». */
const WRIST_JOINT_SURFACE_DEGREES: Record<WristJointSurfaceDescription, string> = {
  Незначительно: 'незначительный',
  Умеренно: 'умеренный',
  Выраженно: 'выраженный'
}

const WRIST_JOINT_SURFACE_AREA_ADJECTIVES: Record<WristJointSurfaceArea, string> = {
  radiolunate: 'луче-полулунном',
  radioscaphoid: 'луче-ладьевидном',
  intercarpal: 'межзапястном'
}

const WRIST_JOINT_SURFACE_AREA_PLURAL_ADJECTIVES: Record<WristJointSurfaceArea, string> = {
  radiolunate: 'луче-полулунных',
  radioscaphoid: 'луче-ладьевидных',
  intercarpal: 'межзапястных'
}

const WRIST_JOINT_SURFACE_AREA_GENITIVES: Record<WristJointSurfaceArea, string> = {
  radiolunate: 'луче-полулунного',
  radioscaphoid: 'луче-ладьевидного',
  intercarpal: 'межзапястного'
}

const WRIST_JOINT_SURFACE_AREA_PLURAL_GENITIVES: Record<WristJointSurfaceArea, string> = {
  radiolunate: 'луче-полулунных',
  radioscaphoid: 'луче-ладьевидных',
  intercarpal: 'межзапястных'
}

/** The intercarpal joints come as a group, so even a single mark reads in the plural. */
const isPluralArea = (area: WristJointSurfaceArea): boolean => area === 'intercarpal'

const areaAdjective = (area: WristJointSurfaceArea): string =>
  (isPluralArea(area)
    ? WRIST_JOINT_SURFACE_AREA_PLURAL_ADJECTIVES
    : WRIST_JOINT_SURFACE_AREA_ADJECTIVES)[area]

const WRIST_JOINT_SURFACE_JOINT_ADVERBS: Record<WristJointSurfaceJoint, string> = {
  right: 'справа',
  left: 'слева'
}

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** `в луче-полулунном сочленении`, `в луче-полулунных и межзапястных сочленениях`: the plural words name both wrists. */
const areasLabel = (areas: readonly WristJointSurfaceArea[], bothJoints: boolean): string => {
  const plural = bothJoints || areas.length > 1 || areas.some(isPluralArea)

  const adjectives = joinParts(
    areas.map(
      (area) =>
        (plural ? WRIST_JOINT_SURFACE_AREA_PLURAL_ADJECTIVES : WRIST_JOINT_SURFACE_AREA_ADJECTIVES)[
          area
        ]
    )
  )

  return `в ${adjectives} ${plural ? 'сочленениях' : 'сочленении'}`
}

/** The same label in the genitive the sclerosis phrase needs: `луче-полулунных суставов обеих кистей`. */
const areasGenitiveLabel = (
  areas: readonly WristJointSurfaceArea[],
  bothJoints: boolean
): string => {
  const plural = bothJoints || areas.length > 1 || areas.some(isPluralArea)

  const adjectives = joinParts(
    areas.map(
      (area) =>
        (plural ? WRIST_JOINT_SURFACE_AREA_PLURAL_GENITIVES : WRIST_JOINT_SURFACE_AREA_GENITIVES)[
          area
        ]
    )
  )

  return `${adjectives} ${plural ? 'суставов' : 'сустава'}${bothJoints ? ' обеих кистей' : ''}`
}

export function wristJointSurfaceDescription(notes: readonly WristJointSurfacePointNote[]): string {
  if (notes.length === 0) return WRIST_JOINT_SURFACE_NORMAL_DESCRIPTION

  const descriptionOf = (
    joint: WristJointSurfaceJoint,
    area: WristJointSurfaceArea
  ): WristJointSurfaceDescription | null =>
    notes.find((note) => note.joint === joint && note.area === area)?.description ?? null

  // Symmetry is read off the marks: the wrists are worded together only when their areas match.
  const symmetric = WRIST_JOINT_SURFACE_AREAS.every(
    (area) => descriptionOf('right', area) === descriptionOf('left', area)
  )

  if (symmetric) {
    // A group whose every area carries one grade is named as a whole: «лучезапястных суставов».
    const uniformGroups = WRIST_JOINT_SURFACE_GROUPS.flatMap(
      (group): WristJointSurfaceGroupNote[] => {
        const descriptions = WRIST_JOINT_SURFACE_GROUP_AREAS[group].map((area) =>
          descriptionOf('right', area)
        )
        const [first] = descriptions

        return first !== null && descriptions.every((description) => description === first)
          ? [{ group, description: first }]
          : []
      }
    )

    const markedAreas = WRIST_JOINT_SURFACE_AREAS.filter(
      (area) => descriptionOf('right', area) !== null
    )
    const coveredAreas = uniformGroups.flatMap(
      ({ group }) => WRIST_JOINT_SURFACE_GROUP_AREAS[group]
    )

    if (uniformGroups.length > 0 && markedAreas.every((area) => coveredAreas.includes(area))) {
      const groupDescriptions = [...new Set(uniformGroups.map(({ description }) => description))]

      if (groupDescriptions.length === 1) {
        const [description] = groupDescriptions
        const adjectives = joinParts(
          uniformGroups.map(({ group }) => WRIST_JOINT_SURFACE_GROUP_ADJECTIVES[group])
        )

        return (
          `Определяется ${WRIST_JOINT_SURFACE_DEGREES[description]} субхондральный склероз ` +
          `суставных поверхностей ${adjectives} суставов.`
        )
      }

      const parts = uniformGroups.map(
        ({ group, description }) =>
          `${WRIST_JOINT_SURFACE_DEGREES[description]} в ` +
          `${WRIST_JOINT_SURFACE_GROUP_ADJECTIVES[group]} суставах`
      )

      return (
        `Отмечается неравномерный субхондральный склероз суставных поверхностей: ` +
        `${parts.join(', ')}.`
      )
    }

    const sclerosedAreas = new Map<WristJointSurfaceDescription, WristJointSurfaceArea[]>()
    for (const area of WRIST_JOINT_SURFACE_AREAS) {
      const description = descriptionOf('right', area)
      if (description === null) continue
      sclerosedAreas.set(description, [...(sclerosedAreas.get(description) ?? []), area])
    }

    if (sclerosedAreas.size === 1) {
      const [[description, areas]] = [...sclerosedAreas]
      const degree = WRIST_JOINT_SURFACE_DEGREES[description]

      return areas.length === WRIST_JOINT_SURFACE_AREAS.length
        ? `Определяется ${degree} субхондральный склероз суставных поверхностей ` +
            `${areasGenitiveLabel(areas, true)}.`
        : `Определяется ${degree} субхондральный склероз суставных поверхностей, ` +
            `преимущественно ${areasLabel(areas, true)}.`
    }

    const parts = [...sclerosedAreas].map(
      ([description, areas]) =>
        `${WRIST_JOINT_SURFACE_DEGREES[description]} в ${joinParts(
          areas.map((area) => WRIST_JOINT_SURFACE_AREA_PLURAL_ADJECTIVES[area])
        )} сочленениях обеих кистей`
    )

    return (
      `Отмечается неравномерный субхондральный склероз суставных поверхностей: ` +
      `${parts.join(', ')}.`
    )
  }

  // Wrists differ here, so the sentence goes side by side: a side names its first joint in full, the
  // next radiocarpal one drops the noun, and the intercarpal one always keeps it.
  const parts = WRIST_JOINT_SURFACE_JOINTS.flatMap((joint): string[] => {
    let named = false

    const mentions = WRIST_JOINT_SURFACE_AREAS.flatMap((area): string[] => {
      const description = descriptionOf(joint, area)
      if (description === null) return []

      const adjective = areaAdjective(area)
      const degree = WRIST_JOINT_SURFACE_DEGREES[description]
      const mention = isPluralArea(area)
        ? `${degree} в ${adjective} суставах`
        : named
          ? `${degree} в ${adjective}`
          : `${degree} в ${adjective} сочленении`
      named = true

      return [mention]
    })

    return mentions.length === 0
      ? []
      : [`${WRIST_JOINT_SURFACE_JOINT_ADVERBS[joint]} - ${mentions.join(', ')}`]
  })

  return (
    `Отмечается неравномерный субхондральный склероз суставных поверхностей: ` +
    `${parts.join('; ')}.`
  )
}
