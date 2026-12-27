export const WRIST_ARTHROSIS_GRADES = ['0', 'I', 'II', 'III', 'IV'] as const

export type WristArthrosisGrade = (typeof WRIST_ARTHROSIS_GRADES)[number]

export interface WristSideGrades {
  right: WristArthrosisGrade
  left: WristArthrosisGrade
}

export type WristDiagnosisGroup = 'wrist' | 'rhizarthrosis'

export const WRIST_DIAGNOSIS_GROUPS: readonly WristDiagnosisGroup[] = ['wrist', 'rhizarthrosis']

export type WristDiagnosisGrades = Record<WristDiagnosisGroup, WristSideGrades>

export const WRIST_OSTEOPOROSIS_OPTIONS = ['Околосуставной', 'Диффузный'] as const

export type WristOsteoporosis = (typeof WRIST_OSTEOPOROSIS_OPTIONS)[number]

export interface WristSideOsteoporosis {
  right: WristOsteoporosis | null
  left: WristOsteoporosis | null
}

export interface WristDiagnosis {
  grades: WristDiagnosisGrades
  osteoporosis: WristSideOsteoporosis
}

export const WRIST_DIAGNOSIS_DEFAULT: WristDiagnosis = {
  grades: {
    wrist: { right: '0', left: '0' },
    rhizarthrosis: { right: '0', left: '0' }
  },
  osteoporosis: { right: null, left: null }
}

export const WRIST_ARTHROSIS_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков патологических изменений лучезапястных суставов не выявлено.'

const OSTEOPOROSIS_PHRASES: Record<WristOsteoporosis, string> = {
  Околосуставной: 'околосуставного остеопороза',
  Диффузный: 'диффузного остеопороза'
}

interface WristSideJoints {
  right: string
  left: string
  both: string
}

const ARTHROSIS_JOINTS: Record<WristDiagnosisGroup, WristSideJoints> = {
  wrist: {
    right: 'правого лучезапястного сустава',
    left: 'левого лучезапястного сустава',
    both: 'лучезапястных суставов'
  },
  rhizarthrosis: {
    right: 'первого запястно-пястного сустава (ризартроза) правой кисти',
    left: 'первого запястно-пястного сустава (ризартроза) левой кисти',
    both: 'первого запястно-пястного сустава (ризартроза) кистей'
  }
}

const sideJointClauses = <T>(
  { right, left }: { right: T | null; left: T | null },
  phrase: (value: T, joints: string) => string,
  joints: WristSideJoints
): string[] => {
  if (right !== null && right === left) return [phrase(right, joints.both)]

  const clauses: string[] = []
  if (right !== null) clauses.push(phrase(right, joints.right))
  if (left !== null) clauses.push(phrase(left, joints.left))

  return clauses
}

const OSTEOPOROSIS_JOINTS: WristSideJoints = {
  right: 'правый лучезапястный сустав',
  left: 'левый лучезапястный сустав',
  both: 'лучезапястные суставы'
}

const osteoporosisBones = (osteoporosis: WristOsteoporosis, joints: string): string =>
  `${OSTEOPOROSIS_PHRASES[osteoporosis]} костей, образующих ${joints}`

const osteoporosisClauses = ({ right, left }: WristSideOsteoporosis): string[] =>
  sideJointClauses({ right, left }, osteoporosisBones, OSTEOPOROSIS_JOINTS)

const groupClause = (joints: WristSideJoints, { right, left }: WristSideGrades): string | null => {
  if (right === '0' && left === '0') return null
  if (right === left) return `артроза ${joints.both} ${right} стадии`
  if (left === '0') return `артроза ${joints.right} ${right} стадии`
  if (right === '0') return `артроза ${joints.left} ${left} стадии`

  return `артроза ${joints.both}: справа ${right} стадии, слева ${left} стадии`
}

export const wristDiagnosis = ({ grades, osteoporosis }: WristDiagnosis): string => {
  const clauses = WRIST_DIAGNOSIS_GROUPS.map((group) =>
    groupClause(ARTHROSIS_JOINTS[group], grades[group])
  ).filter((clause): clause is string => clause !== null)

  const parts: string[] = []

  if (clauses.length > 0) parts.push(`${clauses.join('; ')} (по Kellgren–Lawrence)`)
  parts.push(...osteoporosisClauses(osteoporosis))

  return parts.length === 0
    ? WRIST_ARTHROSIS_NORMAL_DIAGNOSIS
    : `Рентгенологические признаки ${parts.join('; ')}.`
}
