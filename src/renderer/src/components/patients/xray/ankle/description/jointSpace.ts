export const ANKLE_JOINT_SPACE_DESCRIPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Резко'
] as const

export type AnkleJointSpaceDescription = (typeof ANKLE_JOINT_SPACE_DESCRIPTIONS)[number]
