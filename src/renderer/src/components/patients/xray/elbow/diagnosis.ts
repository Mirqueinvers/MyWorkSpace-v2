export const ELBOW_ARTHROSIS_GRADES = ['0', 'I', 'II', 'III', 'IV'] as const

export type ElbowArthrosisGrade = (typeof ELBOW_ARTHROSIS_GRADES)[number]

export interface ElbowSideGrades {
  right: ElbowArthrosisGrade
  left: ElbowArthrosisGrade
}

export const ELBOW_OSTEOPOROSIS_OPTIONS = ['Околосуставной', 'Диффузный'] as const

export type ElbowOsteoporosis = (typeof ELBOW_OSTEOPOROSIS_OPTIONS)[number]

export interface ElbowSideOsteoporosis {
  right: ElbowOsteoporosis | null
  left: ElbowOsteoporosis | null
}

export interface ElbowDiagnosis {
  grades: ElbowSideGrades
  osteoporosis: ElbowSideOsteoporosis
}

export const ELBOW_DIAGNOSIS_DEFAULT: ElbowDiagnosis = {
  grades: { right: '0', left: '0' },
  osteoporosis: { right: null, left: null }
}

export const ELBOW_ARTHROSIS_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков патологических изменений локтевых суставов не выявлено.'

const OSTEOPOROSIS_PHRASES: Record<ElbowOsteoporosis, string> = {
  Околосуставной: 'околосуставного остеопороза',
  Диффузный: 'диффузного остеопороза'
}

interface ElbowSideJoints {
  right: string
  left: string
  both: string
}

const ARTHROSIS_JOINTS: ElbowSideJoints = {
  right: 'правого локтевого сустава',
  left: 'левого локтевого сустава',
  both: 'локтевых суставов'
}

const sideJointClauses = <T>(
  { right, left }: { right: T | null; left: T | null },
  phrase: (value: T, joints: string) => string,
  joints: ElbowSideJoints
): string[] => {
  if (right !== null && right === left) return [phrase(right, joints.both)]

  const clauses: string[] = []
  if (right !== null) clauses.push(phrase(right, joints.right))
  if (left !== null) clauses.push(phrase(left, joints.left))

  return clauses
}

const OSTEOPOROSIS_JOINTS: ElbowSideJoints = {
  right: 'правый локтевой сустав',
  left: 'левый локтевой сустав',
  both: 'локтевые суставы'
}

const osteoporosisBones = (osteoporosis: ElbowOsteoporosis, joints: string): string =>
  `${OSTEOPOROSIS_PHRASES[osteoporosis]} костей, образующих ${joints}`

const osteoporosisClauses = ({ right, left }: ElbowSideOsteoporosis): string[] =>
  sideJointClauses({ right, left }, osteoporosisBones, OSTEOPOROSIS_JOINTS)

const arthrosisClause = ({ right, left }: ElbowSideGrades): string | null => {
  if (right === '0' && left === '0') return null
  if (right === left) return `артроза ${ARTHROSIS_JOINTS.both} ${right} стадии`
  if (left === '0') return `артроза ${ARTHROSIS_JOINTS.right} ${right} стадии`
  if (right === '0') return `артроза ${ARTHROSIS_JOINTS.left} ${left} стадии`

  return `артроза ${ARTHROSIS_JOINTS.both}: справа ${right} стадии, слева ${left} стадии`
}

export const elbowDiagnosis = ({ grades, osteoporosis }: ElbowDiagnosis): string => {
  const clause = arthrosisClause(grades)

  const parts: string[] = []

  if (clause !== null) parts.push(`${clause} (по Kellgren–Lawrence)`)
  parts.push(...osteoporosisClauses(osteoporosis))

  return parts.length === 0
    ? ELBOW_ARTHROSIS_NORMAL_DIAGNOSIS
    : `Рентгенологические признаки ${parts.join('; ')}.`
}
