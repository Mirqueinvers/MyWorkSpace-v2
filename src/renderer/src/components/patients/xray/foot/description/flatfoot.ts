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

export const FLATFOOT_DEGREE_SENTENCES: Record<FlatfootDegree, string> = {
  normal: 'Соответствует норме.',
  first: 'Соответствует I степени плоскостопия.',
  second: 'Соответствует II степени плоскостопия.',
  third: 'Соответствует III степени плоскостопия.'
}

export interface FlatfootDegreeRow {
  degree: FlatfootDegree
  angleRange: string
  heightRange: string
}

// The radiology reference table: the arch angle (УСС) and the arch height (ВСС) are rated separately,
// so every row carries the range of both.
export const FLATFOOT_DEGREE_ROWS: readonly FlatfootDegreeRow[] = [
  { degree: 'normal', angleRange: '125–130°', heightRange: '> 35 мм (36–39 мм)' },
  { degree: 'first', angleRange: '131–140°', heightRange: '25–35 мм' },
  { degree: 'second', angleRange: '141–155°', heightRange: '17–24 мм' },
  { degree: 'third', angleRange: '> 155°', heightRange: '< 17 мм' }
]

const NORMAL_MAX_ANGLE = 130
const FIRST_MAX_ANGLE = 140
const SECOND_MAX_ANGLE = 155

const NORMAL_MIN_HEIGHT = 35
const FIRST_MIN_HEIGHT = 25
const SECOND_MIN_HEIGHT = 17

export function flatfootDegreeByAngle(angle: number | null): FlatfootDegree | null {
  if (angle === null) return null
  if (angle <= NORMAL_MAX_ANGLE) return 'normal'
  if (angle <= FIRST_MAX_ANGLE) return 'first'
  if (angle <= SECOND_MAX_ANGLE) return 'second'
  return 'third'
}

export function flatfootDegreeByHeight(height: number | null): FlatfootDegree | null {
  if (height === null) return null
  if (height > NORMAL_MIN_HEIGHT) return 'normal'
  if (height >= FIRST_MIN_HEIGHT) return 'first'
  if (height >= SECOND_MIN_HEIGHT) return 'second'
  return 'third'
}
