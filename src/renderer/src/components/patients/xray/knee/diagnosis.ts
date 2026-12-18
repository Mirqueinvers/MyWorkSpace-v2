export const KNEE_ARTHROSIS_GRADES = ['0', 'I', 'II', 'III', 'IV'] as const

export type KneeArthrosisGrade = (typeof KNEE_ARTHROSIS_GRADES)[number]

export interface KneeSideGrades {
  right: KneeArthrosisGrade
  left: KneeArthrosisGrade
}

export interface KneeSideFlags {
  right: boolean
  left: boolean
}

export type KneeDiagnosisGroup = 'gonarthrosis' | 'patellofemoral'

export const KNEE_DIAGNOSIS_GROUPS: readonly KneeDiagnosisGroup[] = [
  'gonarthrosis',
  'patellofemoral'
]

export type KneeDiagnosisGrades = Record<KneeDiagnosisGroup, KneeSideGrades>

export const KNEE_OSTEOPOROSIS_OPTIONS = ['Околосуставной', 'Диффузный'] as const

export type KneeOsteoporosis = (typeof KNEE_OSTEOPOROSIS_OPTIONS)[number]

export const KNEE_DEVIATION_OPTIONS = ['Вальгусная', 'Варусная'] as const

export type KneeDeviation = (typeof KNEE_DEVIATION_OPTIONS)[number]

export interface KneeSideOsteoporosis {
  right: KneeOsteoporosis | null
  left: KneeOsteoporosis | null
}

export interface KneeSideDeviation {
  right: KneeDeviation | null
  left: KneeDeviation | null
}

export interface KneeDiagnosis {
  grades: KneeDiagnosisGrades
  endoprosthesis: KneeSideFlags
  deviation: KneeSideDeviation
  osteoporosis: KneeSideOsteoporosis
}

export const KNEE_DIAGNOSIS_DEFAULT: KneeDiagnosis = {
  grades: {
    gonarthrosis: { right: '0', left: '0' },
    patellofemoral: { right: '0', left: '0' }
  },
  endoprosthesis: { right: false, left: false },
  deviation: { right: null, left: null },
  osteoporosis: { right: null, left: null }
}

export const KNEE_ARTHROSIS_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков патологических изменений коленных суставов не выявлено.'

const GROUP_NAMES: Record<KneeDiagnosisGroup, string> = {
  gonarthrosis: 'гонартроза',
  patellofemoral: 'артроза пателлофеморального сустава'
}

const OSTEOPOROSIS_PHRASES: Record<KneeOsteoporosis, string> = {
  Околосуставной: 'околосуставного остеопороза',
  Диффузный: 'диффузного остеопороза'
}

interface KneeSideJoints {
  right: string
  left: string
  both: string
}

const sideJointClauses = <T>(
  { right, left }: { right: T | null; left: T | null },
  phrase: (value: T, joints: string) => string,
  joints: KneeSideJoints
): string[] => {
  if (right !== null && right === left) return [phrase(right, joints.both)]

  const clauses: string[] = []
  if (right !== null) clauses.push(phrase(right, joints.right))
  if (left !== null) clauses.push(phrase(left, joints.left))

  return clauses
}

const DEVIATION_PHRASES: Record<KneeDeviation, string> = {
  Вальгусная: 'вальгусной деформации',
  Варусная: 'варусной деформации'
}

const DEVIATION_JOINTS: KneeSideJoints = {
  right: 'правого коленного сустава',
  left: 'левого коленного сустава',
  both: 'коленных суставов'
}

const deviationPhrase = (deviation: KneeDeviation, joints: string): string =>
  `${DEVIATION_PHRASES[deviation]} ${joints}`

const deviationClauses = ({ right, left }: KneeSideDeviation): string[] =>
  sideJointClauses({ right, left }, deviationPhrase, DEVIATION_JOINTS)

const OSTEOPOROSIS_JOINTS: KneeSideJoints = {
  right: 'правый коленный сустав',
  left: 'левый коленный сустав',
  both: 'коленные суставы'
}

const osteoporosisBones = (osteoporosis: KneeOsteoporosis, joints: string): string =>
  `${OSTEOPOROSIS_PHRASES[osteoporosis]} костей, образующих ${joints}`

const osteoporosisClauses = ({ right, left }: KneeSideOsteoporosis): string[] =>
  sideJointClauses({ right, left }, osteoporosisBones, OSTEOPOROSIS_JOINTS)

const groupClause = (name: string, { right, left }: KneeSideGrades): string | null => {
  if (right === '0' && left === '0') return null
  if (right === left) return `двухстороннего ${name} ${right} стадии`
  if (left === '0') return `правостороннего ${name} ${right} стадии`
  if (right === '0') return `левостороннего ${name} ${left} стадии`

  return `двухстороннего ${name}: справа ${right} стадии, слева ${left} стадии`
}

const endoprosthesisSentence = ({ right, left }: KneeSideFlags): string | null => {
  if (right && left) return 'Состояние после тотального эндопротезирования обоих коленных суставов.'
  if (right) return 'Состояние после тотального эндопротезирования правого коленного сустава.'
  if (left) return 'Состояние после тотального эндопротезирования левого коленного сустава.'

  return null
}

export const kneeDiagnosis = ({
  grades,
  endoprosthesis,
  deviation,
  osteoporosis
}: KneeDiagnosis): string => {
  const clauses = KNEE_DIAGNOSIS_GROUPS.map((group) =>
    groupClause(GROUP_NAMES[group], grades[group])
  ).filter((clause): clause is string => clause !== null)

  const parts: string[] = []

  if (clauses.length > 0) parts.push(`${clauses.join('; ')} (по Kellgren–Lawrence)`)
  parts.push(...deviationClauses(deviation))
  parts.push(...osteoporosisClauses(osteoporosis))

  const signs =
    parts.length === 0
      ? KNEE_ARTHROSIS_NORMAL_DIAGNOSIS
      : `Рентгенологические признаки ${parts.join('; ')}.`

  const endoprosthesisText = endoprosthesisSentence(endoprosthesis)

  return endoprosthesisText === null ? signs : `${endoprosthesisText} ${signs}`
}
