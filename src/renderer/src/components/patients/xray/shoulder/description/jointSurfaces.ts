import {
  SHOULDER_JOINT_SPACE_POINT_IDS,
  SHOULDER_JOINT_SPACE_POINT_PLACES,
  jointSectionsLabel,
  sectionsLabel,
  upperFirstLetter,
  type ShoulderJointSpacePointId,
  type ShoulderJointSpaceSection,
  type ShoulderJointSpaceSide
} from './jointSpace'

export const SHOULDER_JOINT_SURFACE_SCLEROSIS_OPTIONS = [
  'Незначительный склероз',
  'Умеренный склероз',
  'Выраженный склероз'
] as const

export type ShoulderJointSurfaceSclerosis =
  (typeof SHOULDER_JOINT_SURFACE_SCLEROSIS_OPTIONS)[number]

export const SHOULDER_JOINT_SURFACE_NORMAL_DESCRIPTION =
  'Суставные поверхности ровные, чёткие, без признаков деформации.'

/** The pick is a degree word, the phrase needs the adjective that agrees with «склероз». */
const SHOULDER_JOINT_SURFACE_SCLEROSIS_DEGREES: Record<ShoulderJointSurfaceSclerosis, string> = {
  'Незначительный склероз': 'незначительный',
  'Умеренный склероз': 'умеренный',
  'Выраженный склероз': 'выраженный'
}

export type ShoulderJointSurfaceSection = ShoulderJointSpaceSection | 'greaterTubercle'

export interface ShoulderJointSurfacePlace {
  joint: ShoulderJointSpaceSide
  section: ShoulderJointSurfaceSection
}

export type ShoulderJointSurfacePointId =
  ShoulderJointSpacePointId | 'rightGreaterTubercle' | 'leftGreaterTubercle'

export interface ShoulderJointSurfaceNote extends ShoulderJointSurfacePlace {
  description: ShoulderJointSurfaceSclerosis
}

export type ShoulderJointSurfaceMarks = Record<
  ShoulderJointSurfacePointId,
  ShoulderJointSurfaceSclerosis | null
>

export const SHOULDER_JOINT_SURFACE_POINT_PLACES: Record<
  ShoulderJointSurfacePointId,
  ShoulderJointSurfacePlace
> = {
  ...SHOULDER_JOINT_SPACE_POINT_PLACES,
  rightGreaterTubercle: { joint: 'right', section: 'greaterTubercle' },
  leftGreaterTubercle: { joint: 'left', section: 'greaterTubercle' }
}

export const SHOULDER_JOINT_SURFACE_POINT_IDS: readonly ShoulderJointSurfacePointId[] = [
  ...SHOULDER_JOINT_SPACE_POINT_IDS,
  'rightGreaterTubercle',
  'leftGreaterTubercle'
]

const SHOULDER_JOINT_SURFACE_JOINTS: readonly ShoulderJointSpaceSide[] = ['right', 'left']
const SHOULDER_JOINT_SURFACE_SECTIONS: readonly ShoulderJointSpaceSection[] = [
  'upperLateral',
  'lowerMedial'
]

const SHOULDER_JOINT_SURFACE_JOINT_ADVERBS: Record<ShoulderJointSpaceSide, string> = {
  right: 'справа',
  left: 'слева'
}

const SHOULDER_GREATER_TUBERCLE_BOTH_JOINTS_LABEL = 'В области больших бугорков плечевых костей'

const SHOULDER_GREATER_TUBERCLE_ONE_JOINT_LABELS: Record<ShoulderJointSpaceSide, string> = {
  right: 'В области большого бугорка правой плечевой кости',
  left: 'В области большого бугорка левой плечевой кости'
}

// The tubercles are not joint surfaces: they are described on their own, with the cortical contour
// that goes with them.
const greaterTubercleSentence = (
  label: string,
  description: ShoulderJointSurfaceSclerosis
): string =>
  `${label} определяется ${SHOULDER_JOINT_SURFACE_SCLEROSIS_DEGREES[description]} ` +
  'субкортикальный склероз, кортикальный контур не ровный.'

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

export function shoulderJointSurfacesDescription(
  notes: readonly ShoulderJointSurfaceNote[]
): string {
  if (notes.length === 0) return SHOULDER_JOINT_SURFACE_NORMAL_DESCRIPTION

  const descriptionOf = (
    joint: ShoulderJointSpaceSide,
    section: ShoulderJointSpaceSection
  ): ShoulderJointSurfaceSclerosis | null =>
    notes.find((note) => note.joint === joint && note.section === section)?.description ?? null

  const tubercleOf = (joint: ShoulderJointSpaceSide): ShoulderJointSurfaceSclerosis | null =>
    notes.find((note) => note.joint === joint && note.section === 'greaterTubercle')?.description ??
    null

  const degreeOf = (description: ShoulderJointSurfaceSclerosis): string =>
    SHOULDER_JOINT_SURFACE_SCLEROSIS_DEGREES[description]

  const sharedSections = SHOULDER_JOINT_SURFACE_SECTIONS.filter(
    (section) => descriptionOf('left', section) === descriptionOf('right', section)
  )

  const sharedSclerosedSections = new Map<
    ShoulderJointSurfaceSclerosis,
    ShoulderJointSpaceSection[]
  >()
  for (const section of sharedSections) {
    const description = descriptionOf('left', section)
    if (description === null) continue
    sharedSclerosedSections.set(description, [
      ...(sharedSclerosedSections.get(description) ?? []),
      section
    ])
  }

  const sentences: string[] = []

  if (sharedSclerosedSections.size > 0) {
    const parts = [...sharedSclerosedSections].map(([description, sections], index) => {
      const label = sectionsLabel(sections)
      return index === 0
        ? `Отмечается ${degreeOf(description)} субхондральный склероз суставных поверхностей ` +
            label
        : `${degreeOf(description)} ${label}`
    })
    sentences.push(`${parts.join(', ')}.`)
  }

  if (sharedSections.length !== SHOULDER_JOINT_SURFACE_SECTIONS.length) {
    const asymmetricSections = SHOULDER_JOINT_SURFACE_SECTIONS.filter(
      (section) => !sharedSections.includes(section)
    )
    const jointParts = SHOULDER_JOINT_SURFACE_JOINTS.map((joint): string => {
      const sclerosedSections = new Map<
        ShoulderJointSurfaceSclerosis,
        ShoulderJointSpaceSection[]
      >()
      for (const section of asymmetricSections) {
        const description = descriptionOf(joint, section)
        if (description === null) continue
        sclerosedSections.set(description, [...(sclerosedSections.get(description) ?? []), section])
      }

      return [...sclerosedSections]
        .map(
          ([description, sections]) =>
            `${degreeOf(description)} ${jointSectionsLabel(sections)} ` +
            SHOULDER_JOINT_SURFACE_JOINT_ADVERBS[joint]
        )
        .join(', ')
    }).filter((part) => part.length > 0)

    if (jointParts.length > 0) {
      sentences.push(
        'Отмечается асимметричный субхондральный склероз суставных поверхностей ' +
          `(${jointParts.join(', ')}).`
      )
    }
  }

  const untouchedSections = SHOULDER_JOINT_SURFACE_SECTIONS.filter(
    (section) => descriptionOf('left', section) === null && descriptionOf('right', section) === null
  )
  const untouchedParts = untouchedSections.length > 0 ? [sectionsLabel(untouchedSections)] : []
  for (const joint of SHOULDER_JOINT_SURFACE_JOINTS) {
    const untouched = SHOULDER_JOINT_SURFACE_SECTIONS.filter(
      (section) => descriptionOf(joint, section) === null && !untouchedSections.includes(section)
    )
    if (untouched.length === 0) continue
    untouchedParts.push(
      `${jointSectionsLabel(untouched)} ${SHOULDER_JOINT_SURFACE_JOINT_ADVERBS[joint]}`
    )
  }

  if (untouchedParts.length > 0) {
    sentences.push(
      `${upperFirstLetter(joinParts(untouchedParts))} суставные поверхности не изменены.`
    )
  }

  const rightTubercle = tubercleOf('right')
  const leftTubercle = tubercleOf('left')
  if (rightTubercle !== null && rightTubercle === leftTubercle) {
    sentences.push(
      greaterTubercleSentence(SHOULDER_GREATER_TUBERCLE_BOTH_JOINTS_LABEL, rightTubercle)
    )
  } else {
    for (const joint of SHOULDER_JOINT_SURFACE_JOINTS) {
      const description = tubercleOf(joint)
      if (description === null) continue
      sentences.push(
        greaterTubercleSentence(SHOULDER_GREATER_TUBERCLE_ONE_JOINT_LABELS[joint], description)
      )
    }
  }

  return sentences.join(' ')
}
