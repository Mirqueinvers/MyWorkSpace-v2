export const FLATFOOT_SIDES = ['right', 'left'] as const

export type FlatfootSide = (typeof FLATFOOT_SIDES)[number]

export const FLATFOOT_SIDE_LABELS: Record<FlatfootSide, string> = {
  right: 'Правая стопа',
  left: 'Левая стопа'
}

export const FLATFOOT_DEGREES = ['normal', 'first', 'second', 'third'] as const

export type FlatfootDegree = (typeof FLATFOOT_DEGREES)[number]

export const FLATFOOT_DEGREE_LABELS: Record<FlatfootDegree, string> = {
  normal: 'Норма',
  first: 'I степень',
  second: 'II степень',
  third: 'III степень'
}

export interface FlatfootDegreeRow {
  degree: FlatfootDegree
  angleRange: string
  heightRange: string
}

// The radiology reference table: the degree follows the angle of the arch, while the height of the
// arch is listed next to it for completeness and takes no part in the rating.
export const FLATFOOT_DEGREE_ROWS: readonly FlatfootDegreeRow[] = [
  { degree: 'normal', angleRange: '120–130°', heightRange: '39–40 мм' },
  { degree: 'first', angleRange: '131–140°', heightRange: '35–25 мм' },
  { degree: 'second', angleRange: '141–155°', heightRange: '24–17 мм' },
  { degree: 'third', angleRange: '156–170°', heightRange: 'менее 17 мм' }
]

const numericRange = (from: number, to: number): readonly string[] =>
  Array.from({ length: to - from + 1 }, (_, index) => String(from + index))

export const FLATFOOT_ANGLE_VALUES = numericRange(110, 180)

export const FLATFOOT_HEIGHT_VALUES = numericRange(10, 45)

const NORMAL_MAX_ANGLE = 130
const FIRST_MAX_ANGLE = 140
const SECOND_MAX_ANGLE = 155

export function flatfootDegreeByAngle(angle: number | null): FlatfootDegree | null {
  if (angle === null) return null
  if (angle <= NORMAL_MAX_ANGLE) return 'normal'
  if (angle <= FIRST_MAX_ANGLE) return 'first'
  if (angle <= SECOND_MAX_ANGLE) return 'second'
  return 'third'
}
