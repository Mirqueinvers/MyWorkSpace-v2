export const SHOULDER_ARTHROSIS_GRADES = ['0', 'I', 'II', 'III', 'IV'] as const

export type ShoulderArthrosisGrade = (typeof SHOULDER_ARTHROSIS_GRADES)[number]

export interface ShoulderSideGrades {
  right: ShoulderArthrosisGrade
  left: ShoulderArthrosisGrade
}

export interface ShoulderSideFlags {
  right: boolean
  left: boolean
}

export type ShoulderDiagnosisGroup = 'shoulder' | 'acJoint'

export const SHOULDER_DIAGNOSIS_GROUPS: readonly ShoulderDiagnosisGroup[] = ['shoulder', 'acJoint']

export type ShoulderDiagnosisGrades = Record<ShoulderDiagnosisGroup, ShoulderSideGrades>

export const SHOULDER_OSTEOPOROSIS_OPTIONS = ['Околосуставной', 'Диффузный'] as const

export type ShoulderOsteoporosis = (typeof SHOULDER_OSTEOPOROSIS_OPTIONS)[number]

export interface ShoulderSideOsteoporosis {
  right: ShoulderOsteoporosis | null
  left: ShoulderOsteoporosis | null
}

export interface ShoulderDiagnosis {
  grades: ShoulderDiagnosisGrades
  osteoporosis: ShoulderSideOsteoporosis
  impingement: ShoulderSideFlags
}

export const SHOULDER_DIAGNOSIS_DEFAULT: ShoulderDiagnosis = {
  grades: {
    shoulder: { right: '0', left: '0' },
    acJoint: { right: '0', left: '0' }
  },
  osteoporosis: { right: null, left: null },
  impingement: { right: false, left: false }
}

export const SHOULDER_ARTHROSIS_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков патологических изменений плечевых суставов не выявлено.'

const OSTEOPOROSIS_PHRASES: Record<ShoulderOsteoporosis, string> = {
  Околосуставной: 'околосуставного остеопороза',
  Диффузный: 'диффузного остеопороза'
}

interface ShoulderSideJoints {
  right: string
  left: string
  both: string
}

const ARTHROSIS_JOINTS: Record<ShoulderDiagnosisGroup, ShoulderSideJoints> = {
  shoulder: {
    right: 'правого плечевого сустава',
    left: 'левого плечевого сустава',
    both: 'плечевых суставов'
  },
  acJoint: {
    right: 'правого акромиально-ключичного сустава',
    left: 'левого акромиально-ключичного сустава',
    both: 'акромиально-ключичных суставов'
  }
}

const sideJointClauses = <T>(
  { right, left }: { right: T | null; left: T | null },
  phrase: (value: T, joints: string) => string,
  joints: ShoulderSideJoints
): string[] => {
  if (right !== null && right === left) return [phrase(right, joints.both)]

  const clauses: string[] = []
  if (right !== null) clauses.push(phrase(right, joints.right))
  if (left !== null) clauses.push(phrase(left, joints.left))

  return clauses
}

const OSTEOPOROSIS_JOINTS: ShoulderSideJoints = {
  right: 'правый плечевой сустав',
  left: 'левый плечевой сустав',
  both: 'плечевые суставы'
}

const osteoporosisBones = (osteoporosis: ShoulderOsteoporosis, joints: string): string =>
  `${OSTEOPOROSIS_PHRASES[osteoporosis]} костей, образующих ${joints}`

const osteoporosisClauses = ({ right, left }: ShoulderSideOsteoporosis): string[] =>
  sideJointClauses({ right, left }, osteoporosisBones, OSTEOPOROSIS_JOINTS)

const groupClause = (
  joints: ShoulderSideJoints,
  { right, left }: ShoulderSideGrades
): string | null => {
  if (right === '0' && left === '0') return null
  if (right === left) return `артроза ${joints.both} ${right} стадии`
  if (left === '0') return `артроза ${joints.right} ${right} стадии`
  if (right === '0') return `артроза ${joints.left} ${left} стадии`

  return `артроза ${joints.both}: справа ${right} стадии, слева ${left} стадии`
}

const IMPINGEMENT_FINDING = 'субакромиального импинджмент-синдрома'

const impingementSentence = ({ right, left }: ShoulderSideFlags): string | null => {
  if (right && left) return `Косвенные рентген-признаки ${IMPINGEMENT_FINDING} с обеих сторон.`
  if (right) return `Косвенные рентген-признаки ${IMPINGEMENT_FINDING} справа.`
  if (left) return `Косвенные рентген-признаки ${IMPINGEMENT_FINDING} слева.`

  return null
}

export const shoulderDiagnosis = ({
  grades,
  osteoporosis,
  impingement
}: ShoulderDiagnosis): string => {
  const clauses = SHOULDER_DIAGNOSIS_GROUPS.map((group) =>
    groupClause(ARTHROSIS_JOINTS[group], grades[group])
  ).filter((clause): clause is string => clause !== null)

  const parts: string[] = []

  if (clauses.length > 0) parts.push(`${clauses.join('; ')} (по Kellgren–Lawrence)`)
  parts.push(...osteoporosisClauses(osteoporosis))

  const sentences = parts.length === 0 ? [] : [`Рентгенологические признаки ${parts.join('; ')}.`]

  const impingementText = impingementSentence(impingement)
  if (impingementText !== null) sentences.push(impingementText)

  return sentences.length === 0 ? SHOULDER_ARTHROSIS_NORMAL_DIAGNOSIS : sentences.join(' ')
}
