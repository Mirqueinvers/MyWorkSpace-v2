import {
  HIP_JOINT_SPACE_JOINT_HEADLINES,
  hipJointSpaceJointSectionsLabel,
  hipJointSpaceSectionsLabel,
  upperFirstLetter,
  type HipJointSpacePointId,
  type HipJointSpacePointPlace,
  type HipJointSpaceSection,
  type HipJointSpaceSide
} from './jointSpace'

export const HIP_JOINT_SURFACE_SCLEROSIS_OPTIONS = [
  'Незначительный склероз',
  'Умеренный склероз',
  'Выраженный склероз',
  'Резко выраженный склероз'
] as const

export type HipJointSurfaceSclerosis = (typeof HIP_JOINT_SURFACE_SCLEROSIS_OPTIONS)[number]

export const HIP_JOINT_SURFACE_NORMAL_DESCRIPTION =
  'Суставные поверхности ровные, чёткие, без признаков деформации.'

const HIP_JOINT_SURFACE_SCLEROSIS_DEGREES: Record<HipJointSurfaceSclerosis, string> = {
  'Незначительный склероз': 'незначительный',
  'Умеренный склероз': 'умеренный',
  'Выраженный склероз': 'выраженный',
  'Резко выраженный склероз': 'резко выраженный'
}

export type HipJointSurfaceOsteoporosisSide = 'Справа' | 'Двухсторонний' | 'Слева'
export type HipJointSurfaceOsteoporosisPattern = 'Диффузный' | 'Пятнистый'

export interface HipJointSurfaceOsteoporosis {
  side: HipJointSurfaceOsteoporosisSide
  pattern: HipJointSurfaceOsteoporosisPattern
}

export interface HipJointSurfaceNote extends HipJointSpacePointPlace {
  description: HipJointSurfaceSclerosis
}

export type HipJointSurfaceMarks = Record<HipJointSpacePointId, HipJointSurfaceSclerosis | null>

const HIP_JOINT_SURFACE_OSTEOPOROSIS_SIDES: Record<HipJointSurfaceOsteoporosisSide, string> = {
  Справа: 'правый тазобедренный сустав',
  Слева: 'левый тазобедренный сустав',
  Двухсторонний: 'тазобедренные суставы'
}

const HIP_JOINT_SURFACE_OSTEOPOROSIS_PATTERNS: Record<HipJointSurfaceOsteoporosisPattern, string> =
  {
    Диффузный: 'диффузное',
    Пятнистый: 'очаговое'
  }

const HIP_JOINT_SURFACE_JOINTS: readonly HipJointSpaceSide[] = ['left', 'right']

const HIP_JOINT_SURFACE_SECTIONS: readonly HipJointSpaceSection[] = ['upperLateral', 'lowerMedial']

const BOTH_HIP_JOINTS = 'обоих тазобедренных суставов'

const SUBCHONDRAL_SCLEROSIS = 'субхондральный склероз замыкательных пластинок'

interface HipJointSurfaceSectionGroups {
  sclerosed: Map<HipJointSurfaceSclerosis, HipJointSpaceSection[]>
  preserved: HipJointSpaceSection[]
}

const hipJointSurfaceOsteoporosisSentence = (osteoporosis: HipJointSurfaceOsteoporosis): string =>
  `Определяется ${HIP_JOINT_SURFACE_OSTEOPOROSIS_PATTERNS[osteoporosis.pattern]} снижение плотности ` +
  `костной ткани костей составляющих ${HIP_JOINT_SURFACE_OSTEOPOROSIS_SIDES[osteoporosis.side]}.`

export function hipJointSurfacesDescription(
  notes: readonly HipJointSurfaceNote[],
  osteoporosis: HipJointSurfaceOsteoporosis | null
): string {
  const osteoporosisSentence =
    osteoporosis === null ? null : hipJointSurfaceOsteoporosisSentence(osteoporosis)

  if (notes.length === 0) {
    return osteoporosisSentence ?? HIP_JOINT_SURFACE_NORMAL_DESCRIPTION
  }

  const descriptionOf = (
    joint: HipJointSpaceSide,
    section: HipJointSpaceSection
  ): HipJointSurfaceSclerosis | null =>
    notes.find((note) => note.joint === joint && note.section === section)?.description ?? null

  const groupSections = (joint: HipJointSpaceSide): HipJointSurfaceSectionGroups => {
    const sclerosed = new Map<HipJointSurfaceSclerosis, HipJointSpaceSection[]>()
    const preserved: HipJointSpaceSection[] = []
    for (const section of HIP_JOINT_SURFACE_SECTIONS) {
      const description = descriptionOf(joint, section)
      if (description === null) {
        preserved.push(section)
        continue
      }
      sclerosed.set(description, [...(sclerosed.get(description) ?? []), section])
    }
    return { sclerosed, preserved }
  }

  const degreeOf = (description: HipJointSurfaceSclerosis): string =>
    HIP_JOINT_SURFACE_SCLEROSIS_DEGREES[description]

  const sentences: string[] = []

  const sharedSections = HIP_JOINT_SURFACE_SECTIONS.filter(
    (section) => descriptionOf('left', section) === descriptionOf('right', section)
  )

  if (sharedSections.length === HIP_JOINT_SURFACE_SECTIONS.length) {
    const { sclerosed, preserved } = groupSections('left')

    let opening = true
    for (const [description, sections] of sclerosed) {
      const clause =
        `${degreeOf(description)} ${SUBCHONDRAL_SCLEROSIS} ` +
        `${hipJointSpaceSectionsLabel(sections)} ${BOTH_HIP_JOINTS}`
      // Only the opening clause needs a lead-in; the next ones already start with the degree.
      sentences.push(opening ? `Отмечается ${clause}.` : `${upperFirstLetter(clause)}.`)
      opening = false
    }

    if (preserved.length > 0) {
      sentences.push(
        `Замыкательные пластинки ${hipJointSpaceSectionsLabel(preserved)} ${BOTH_HIP_JOINTS} ` +
          'не изменены.'
      )
    }
  } else {
    for (const joint of HIP_JOINT_SURFACE_JOINTS) {
      const { sclerosed, preserved } = groupSections(joint)

      const parts = [...sclerosed].map(
        ([description, sections]) =>
          `${degreeOf(description)} ${SUBCHONDRAL_SCLEROSIS} ` +
          hipJointSpaceJointSectionsLabel(sections)
      )
      if (preserved.length > 0) {
        parts.push(
          `замыкательные пластинки ${hipJointSpaceJointSectionsLabel(preserved)} не изменены`
        )
      }

      sentences.push(`${HIP_JOINT_SPACE_JOINT_HEADLINES[joint]}: ${parts.join(', ')}.`)
    }
  }

  if (osteoporosisSentence !== null) sentences.push(osteoporosisSentence)

  return sentences.join(' ')
}
