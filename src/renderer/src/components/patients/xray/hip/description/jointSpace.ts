export const HIP_JOINT_SPACE_NARROWING_OPTIONS = [
  'Незначительно сужен',
  'Умеренно сужен',
  'Выраженно сужен',
  'Резко сужен'
] as const

export type HipJointSpaceNarrowing = (typeof HIP_JOINT_SPACE_NARROWING_OPTIONS)[number]

export type HipJointSpaceSide = 'right' | 'left'

export type HipJointSpaceMarks = Record<HipJointSpaceSide, HipJointSpaceNarrowing | null>

export const HIP_JOINT_SPACE_NORMAL_DESCRIPTION =
  'Рентгенологические суставные щели симметричны, равномерной высоты, не сужены.'

const HIP_JOINT_SPACE_SIDES: readonly HipJointSpaceSide[] = ['right', 'left']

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
  const markedSides = HIP_JOINT_SPACE_SIDES.filter((side) => marks[side] !== null)
  if (markedSides.length === 0) return HIP_JOINT_SPACE_NORMAL_DESCRIPTION

  return HIP_JOINT_SPACE_SIDES.map((side) => {
    const headline = `Верхне-латеральный отдел суставной щели ${HIP_JOINT_SPACE_JOINT_GENITIVES[side]}`
    const narrowing = marks[side]
    return narrowing === null
      ? `${headline} не сужен.`
      : `${headline} сужен ${HIP_JOINT_SPACE_NARROWING_ADVERBS[narrowing]}.`
  }).join(' ')
}
