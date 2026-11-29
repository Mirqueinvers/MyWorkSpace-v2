import { handJointSpaceNormalDescription, type HandMarkedLevel } from './jointSpace'
import { HAND_JOINT_SURFACES_NORMAL_DESCRIPTION } from './jointSurfaces'

export const handLevelNormalDescription = (level: HandMarkedLevel): string =>
  `${handJointSpaceNormalDescription(level)} ${HAND_JOINT_SURFACES_NORMAL_DESCRIPTION}`

const HAND_NORMAL_PHRASE = [
  'Костно-деструктивных и костно-травматических изменений не выявлено. Параартикулярные ' +
    'мягкие ткани не имеют рентген-позитивных признаков изменений.',
  'Суставные щели мелких суставов кистей сохранены, равномерные.',
  'Суставные поверхности ровные, чёткие, без признаков деформации.',
  'Конгруэнтность суставных поверхностей не нарушена.'
].join('\n')

// The norm is a whole conclusion, so the block starts one blank line below the text above it.
export const HAND_NORMAL_DESCRIPTION = `\n${HAND_NORMAL_PHRASE}`
