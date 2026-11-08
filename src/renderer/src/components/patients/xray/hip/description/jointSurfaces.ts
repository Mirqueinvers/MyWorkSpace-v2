import {
  joinRussianList,
  upperFirstLetter,
  type HipJointSpacePointId,
  type HipJointSpacePointPlace,
  type HipJointSpaceSection,
  type HipJointSpaceSide
} from './jointSpace'

export type HipJointSurfaceOsteoporosisSide = 'Справа' | 'Двухсторонний' | 'Слева'
export type HipJointSurfaceOsteoporosisPattern = 'Диффузный' | 'Пятнистый'

export interface HipJointSurfaceOsteoporosis {
  side: HipJointSurfaceOsteoporosisSide
  pattern: HipJointSurfaceOsteoporosisPattern
}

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

const hipJointSurfaceOsteoporosisSentence = (osteoporosis: HipJointSurfaceOsteoporosis): string =>
  `Определяется ${HIP_JOINT_SURFACE_OSTEOPOROSIS_PATTERNS[osteoporosis.pattern]} снижение плотности ` +
  `костной ткани костей составляющих ${HIP_JOINT_SURFACE_OSTEOPOROSIS_SIDES[osteoporosis.side]}.`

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

export interface HipJointSurfaceNote extends HipJointSpacePointPlace {
  description: HipJointSurfaceSclerosis
}

export type HipJointSurfaceMarks = Record<HipJointSpacePointId, HipJointSurfaceSclerosis | null>

const HIP_JOINT_SURFACE_JOINTS: readonly HipJointSpaceSide[] = ['right', 'left']

const HIP_JOINT_SURFACE_SECTIONS: readonly HipJointSpaceSection[] = ['upperLateral', 'lowerMedial']

const HIP_JOINT_SURFACE_JOINT_ADVERBS: Record<HipJointSpaceSide, string> = {
  right: 'справа',
  left: 'слева'
}

// The upper-lateral point of the joint surface lies on the acetabular roof, so the description names
// the roof instead of the section; the lower-medial point keeps the section wording.
const HIP_JOINT_SURFACE_BOTH_JOINTS_LABELS: Record<HipJointSpaceSection, string> = {
  upperLateral: 'в области крыш вертлужных впадин',
  lowerMedial: 'в нижне-медиальных отделах'
}

const HIP_JOINT_SURFACE_ONE_JOINT_LABELS: Record<HipJointSpaceSection, string> = {
  upperLateral: 'в области крыши вертлужной впадины',
  lowerMedial: 'в нижне-медиальном отделе'
}

const hipJointSurfaceSectionsLabel = (sections: readonly HipJointSpaceSection[]): string =>
  sections.map((section) => HIP_JOINT_SURFACE_BOTH_JOINTS_LABELS[section]).join(' и ')

const hipJointSurfaceJointSectionsLabel = (sections: readonly HipJointSpaceSection[]): string =>
  sections.map((section) => HIP_JOINT_SURFACE_ONE_JOINT_LABELS[section]).join(' и ')

export function hipJointSurfacesDescription(
  notes: readonly HipJointSurfaceNote[],
  osteoporosis: HipJointSurfaceOsteoporosis | null
): string {
  if (notes.length === 0) {
    return osteoporosis === null
      ? HIP_JOINT_SURFACE_NORMAL_DESCRIPTION
      : hipJointSurfaceOsteoporosisSentence(osteoporosis)
  }

  const descriptionOf = (
    joint: HipJointSpaceSide,
    section: HipJointSpaceSection
  ): HipJointSurfaceSclerosis | null =>
    notes.find((note) => note.joint === joint && note.section === section)?.description ?? null

  const degreeOf = (description: HipJointSurfaceSclerosis): string =>
    HIP_JOINT_SURFACE_SCLEROSIS_DEGREES[description]

  const sharedSections = HIP_JOINT_SURFACE_SECTIONS.filter(
    (section) => descriptionOf('left', section) === descriptionOf('right', section)
  )

  const sharedSclerosedSections = new Map<HipJointSurfaceSclerosis, HipJointSpaceSection[]>()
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
      const label = hipJointSurfaceSectionsLabel(sections)
      return index === 0
        ? `Отмечается ${degreeOf(description)} субхондральный склероз замыкательных пластинок ` +
            label
        : `${degreeOf(description)} ${label}`
    })
    sentences.push(`${parts.join(', ')}.`)
  }

  if (sharedSections.length !== HIP_JOINT_SURFACE_SECTIONS.length) {
    const asymmetricSections = HIP_JOINT_SURFACE_SECTIONS.filter(
      (section) => !sharedSections.includes(section)
    )
    const jointParts = HIP_JOINT_SURFACE_JOINTS.map((joint): string => {
      const sclerosedSections = new Map<HipJointSurfaceSclerosis, HipJointSpaceSection[]>()
      for (const section of asymmetricSections) {
        const description = descriptionOf(joint, section)
        if (description === null) continue
        sclerosedSections.set(description, [...(sclerosedSections.get(description) ?? []), section])
      }

      return [...sclerosedSections]
        .map(
          ([description, sections]) =>
            `${degreeOf(description)} ${hipJointSurfaceJointSectionsLabel(sections)} ` +
            HIP_JOINT_SURFACE_JOINT_ADVERBS[joint]
        )
        .join(', ')
    }).filter((part) => part.length > 0)

    if (jointParts.length > 0) {
      sentences.push(
        'Отмечается асимметричный субхондральный склероз замыкательных пластинок ' +
          `(${jointParts.join(', ')}).`
      )
    }
  }

  const untouchedSections = HIP_JOINT_SURFACE_SECTIONS.filter(
    (section) => descriptionOf('left', section) === null && descriptionOf('right', section) === null
  )
  const untouchedParts =
    untouchedSections.length > 0 ? [hipJointSurfaceSectionsLabel(untouchedSections)] : []
  for (const joint of HIP_JOINT_SURFACE_JOINTS) {
    const untouched = HIP_JOINT_SURFACE_SECTIONS.filter(
      (section) => descriptionOf(joint, section) === null && !untouchedSections.includes(section)
    )
    if (untouched.length === 0) continue
    untouchedParts.push(
      `${hipJointSurfaceJointSectionsLabel(untouched)} ${HIP_JOINT_SURFACE_JOINT_ADVERBS[joint]}`
    )
  }

  if (untouchedParts.length > 0) {
    sentences.push(
      `${upperFirstLetter(joinRussianList(untouchedParts))} замыкательные пластинки не изменены.`
    )
  }

  if (osteoporosis !== null) sentences.push(hipJointSurfaceOsteoporosisSentence(osteoporosis))

  return sentences.join(' ')
}
