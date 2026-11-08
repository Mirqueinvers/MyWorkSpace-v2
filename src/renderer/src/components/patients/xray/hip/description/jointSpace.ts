export const HIP_JOINT_SPACE_NARROWING_OPTIONS = [
  'Незначительно сужен',
  'Умеренно сужен',
  'Выраженно сужен',
  'Резко сужен'
] as const

export type HipJointSpaceNarrowing = (typeof HIP_JOINT_SPACE_NARROWING_OPTIONS)[number]

export type HipJointSpaceSide = 'right' | 'left'

export type HipJointSpaceSection = 'upperLateral' | 'lowerMedial'

export type HipJointSpacePointId =
  'rightUpperLateral' | 'rightLowerMedial' | 'leftUpperLateral' | 'leftLowerMedial'

export type HipJointSpaceMarks = Record<HipJointSpacePointId, HipJointSpaceNarrowing | null>

export const HIP_JOINT_SPACE_NORMAL_DESCRIPTION =
  'Рентгенологические суставные щели симметричны, равномерной высоты, не сужены.'

interface HipJointSpacePointPlace {
  joint: HipJointSpaceSide
  section: HipJointSpaceSection
}

const HIP_JOINT_SPACE_POINT_IDS: readonly HipJointSpacePointId[] = [
  'rightUpperLateral',
  'rightLowerMedial',
  'leftUpperLateral',
  'leftLowerMedial'
]

const HIP_JOINT_SPACE_POINT_PLACES: Record<HipJointSpacePointId, HipJointSpacePointPlace> = {
  rightUpperLateral: { joint: 'right', section: 'upperLateral' },
  rightLowerMedial: { joint: 'right', section: 'lowerMedial' },
  leftUpperLateral: { joint: 'left', section: 'upperLateral' },
  leftLowerMedial: { joint: 'left', section: 'lowerMedial' }
}

const HIP_JOINT_SPACE_SECTION_LABELS: Record<HipJointSpaceSection, string> = {
  upperLateral: 'Верхне-латеральный отдел',
  lowerMedial: 'Нижне-медиальный отдел'
}

const HIP_JOINT_SPACE_NARROWING_ADVERBS: Record<HipJointSpaceNarrowing, string> = {
  'Незначительно сужен': 'незначительно',
  'Умеренно сужен': 'умеренно',
  'Выраженно сужен': 'выраженно',
  'Резко сужен': 'резко'
}

const HIP_JOINT_SPACE_JOINT_GENITIVES: Record<HipJointSpaceSide, string> = {
  right: 'правого тазобедренного сустава',
  left: 'левого тазобедренного сустава'
}

export function hipJointSpaceDescription(marks: HipJointSpaceMarks): string {
  if (HIP_JOINT_SPACE_POINT_IDS.every((point) => marks[point] === null)) {
    return HIP_JOINT_SPACE_NORMAL_DESCRIPTION
  }

  return HIP_JOINT_SPACE_POINT_IDS.map((point) => {
    const { joint, section } = HIP_JOINT_SPACE_POINT_PLACES[point]
    const headline = `${HIP_JOINT_SPACE_SECTION_LABELS[section]} суставной щели ${HIP_JOINT_SPACE_JOINT_GENITIVES[joint]}`
    const narrowing = marks[point]
    return narrowing === null
      ? `${headline} не сужен.`
      : `${headline} сужен ${HIP_JOINT_SPACE_NARROWING_ADVERBS[narrowing]}.`
  }).join(' ')
}
