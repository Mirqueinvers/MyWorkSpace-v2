import {
  jointSectionsLabel,
  sectionsLabel,
  upperFirstLetter,
  type ShoulderJointSpacePointId,
  type ShoulderJointSpacePointPlace,
  type ShoulderJointSpaceSection,
  type ShoulderJointSpaceSide
} from './jointSpace'

export const SHOULDER_JOINT_SURFACE_SCLEROSIS_OPTIONS = [
  'Незначительный склероз',
  'Умеренный склероз',
  'Выраженный склероз',
  'Резко выраженный склероз'
] as const

export type ShoulderJointSurfaceSclerosis =
  (typeof SHOULDER_JOINT_SURFACE_SCLEROSIS_OPTIONS)[number]

export const SHOULDER_JOINT_SURFACE_NORMAL_DESCRIPTION =
  'Суставные поверхности ровные, чёткие, без признаков деформации.'

/** The pick is a degree word, the phrase needs the adjective that agrees with «склероз». */
const SHOULDER_JOINT_SURFACE_SCLEROSIS_DEGREES: Record<ShoulderJointSurfaceSclerosis, string> = {
  'Незначительный склероз': 'незначительный',
  'Умеренный склероз': 'умеренный',
  'Выраженный склероз': 'выраженный',
  'Резко выраженный склероз': 'резко выраженный'
}

export interface ShoulderJointSurfaceNote extends ShoulderJointSpacePointPlace {
  description: ShoulderJointSurfaceSclerosis
}

export type ShoulderJointSurfaceMarks = Record<
  ShoulderJointSpacePointId,
  ShoulderJointSurfaceSclerosis | null
>

const SHOULDER_JOINT_SURFACE_JOINTS: readonly ShoulderJointSpaceSide[] = ['right', 'left']
const SHOULDER_JOINT_SURFACE_SECTIONS: readonly ShoulderJointSpaceSection[] = [
  'upperLateral',
  'lowerMedial'
]

const SHOULDER_JOINT_SURFACE_JOINT_ADVERBS: Record<ShoulderJointSpaceSide, string> = {
  right: 'справа',
  left: 'слева'
}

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

  return sentences.join(' ')
}
