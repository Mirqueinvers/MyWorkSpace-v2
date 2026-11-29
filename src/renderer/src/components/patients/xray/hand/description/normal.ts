import { handJointSpaceNormalDescription, type HandMarkedLevel } from './jointSpace'
import { HAND_JOINT_SURFACES_NORMAL_DESCRIPTION } from './jointSurfaces'

export const handLevelNormalDescription = (level: HandMarkedLevel): string =>
  `${handJointSpaceNormalDescription(level)} ${HAND_JOINT_SURFACES_NORMAL_DESCRIPTION}`
