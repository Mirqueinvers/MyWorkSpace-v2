export const HIP_ARTHROSIS_GRADES = ['0', 'I', 'II', 'III', 'IV'] as const

export type HipArthrosisGrade = (typeof HIP_ARTHROSIS_GRADES)[number]

export interface HipSideGrades {
  right: HipArthrosisGrade
  left: HipArthrosisGrade
}

export interface HipSideFlags {
  right: boolean
  left: boolean
}

export const HIP_OSTEOPOROSIS_OPTIONS = ['Околосуставной', 'Диффузный'] as const

export type HipOsteoporosis = (typeof HIP_OSTEOPOROSIS_OPTIONS)[number]

export interface HipSideOsteoporosis {
  right: HipOsteoporosis | null
  left: HipOsteoporosis | null
}

export interface HipDiagnosis {
  grades: HipSideGrades
  endoprosthesis: HipSideFlags
  osteoporosis: HipSideOsteoporosis
}

export const HIP_DIAGNOSIS_DEFAULT: HipDiagnosis = {
  grades: { right: '0', left: '0' },
  endoprosthesis: { right: false, left: false },
  osteoporosis: { right: null, left: null }
}

export const HIP_ARTHROSIS_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков патологических изменений тазобедренных суставов не выявлено.'

const OSTEOPOROSIS_PHRASES: Record<HipOsteoporosis, string> = {
  Околосуставной: 'околосуставного остеопороза',
  Диффузный: 'диффузного остеопороза'
}

interface HipSideJoints {
  right: string
  left: string
  both: string
}

const sideJointClauses = <T>(
  { right, left }: { right: T | null; left: T | null },
  phrase: (value: T, joints: string) => string,
  joints: HipSideJoints
): string[] => {
  if (right !== null && right === left) return [phrase(right, joints.both)]

  const clauses: string[] = []
  if (right !== null) clauses.push(phrase(right, joints.right))
  if (left !== null) clauses.push(phrase(left, joints.left))

  return clauses
}

const OSTEOPOROSIS_JOINTS: HipSideJoints = {
  right: 'правый тазобедренный сустав',
  left: 'левый тазобедренный сустав',
  both: 'тазобедренные суставы'
}

const osteoporosisBones = (osteoporosis: HipOsteoporosis, joints: string): string =>
  `${OSTEOPOROSIS_PHRASES[osteoporosis]} костей, образующих ${joints}`

const osteoporosisClauses = ({ right, left }: HipSideOsteoporosis): string[] =>
  sideJointClauses({ right, left }, osteoporosisBones, OSTEOPOROSIS_JOINTS)

const coxarthrosisClause = ({ right, left }: HipSideGrades): string | null => {
  if (right === '0' && left === '0') return null
  if (right === left) return `двухстороннего коксартроза ${right} стадии`
  if (left === '0') return `правостороннего коксартроза ${right} стадии`
  if (right === '0') return `левостороннего коксартроза ${left} стадии`

  return `двухстороннего коксартроза: справа ${right} стадии, слева ${left} стадии`
}

const endoprosthesisSentence = ({ right, left }: HipSideFlags): string | null => {
  if (right && left) {
    return 'Состояние после тотального эндопротезирования обоих тазобедренных суставов.'
  }
  if (right) return 'Состояние после тотального эндопротезирования правого тазобедренного сустава.'
  if (left) return 'Состояние после тотального эндопротезирования левого тазобедренного сустава.'

  return null
}

export const hipDiagnosis = ({ grades, endoprosthesis, osteoporosis }: HipDiagnosis): string => {
  const clause = coxarthrosisClause(grades)

  const parts: string[] = []

  if (clause !== null) parts.push(`${clause} (по Kellgren–Lawrence)`)
  parts.push(...osteoporosisClauses(osteoporosis))

  const signs =
    parts.length === 0
      ? HIP_ARTHROSIS_NORMAL_DIAGNOSIS
      : `Рентгенологические признаки ${parts.join('; ')}.`

  const endoprosthesisText = endoprosthesisSentence(endoprosthesis)

  return endoprosthesisText === null ? signs : `${endoprosthesisText} ${signs}`
}
