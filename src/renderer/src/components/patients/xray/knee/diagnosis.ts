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

export interface KneeDiagnosis {
  grades: KneeDiagnosisGrades
  endoprosthesis: KneeSideFlags
}

export const KNEE_DIAGNOSIS_DEFAULT: KneeDiagnosis = {
  grades: {
    gonarthrosis: { right: '0', left: '0' },
    patellofemoral: { right: '0', left: '0' }
  },
  endoprosthesis: { right: false, left: false }
}

export const KNEE_ARTHROSIS_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков патологических изменений коленных суставов не выявлено.'

const GROUP_NAMES: Record<KneeDiagnosisGroup, string> = {
  gonarthrosis: 'гонартроза',
  patellofemoral: 'артроза пателлофеморального сустава'
}

const groupClause = (name: string, { right, left }: KneeSideGrades): string | null => {
  if (right === '0' && left === '0') return null
  if (right === left) return `двухстороннего ${name} ${right} стадии`
  if (left === '0') return `правостороннего ${name} ${right} стадии`
  if (right === '0') return `левостороннего ${name} ${left} стадии`

  return `двухстороннего ${name}: справа ${right} стадии, слева ${left} стадии`
}

const arthrosisSentence = (grades: KneeDiagnosisGrades): string => {
  const clauses = KNEE_DIAGNOSIS_GROUPS.map((group) =>
    groupClause(GROUP_NAMES[group], grades[group])
  ).filter((clause): clause is string => clause !== null)

  if (clauses.length === 0) return KNEE_ARTHROSIS_NORMAL_DIAGNOSIS

  return `Рентгенологические признаки ${clauses.join('; ')} (по Kellgren–Lawrence).`
}

const endoprosthesisSentence = ({ right, left }: KneeSideFlags): string | null => {
  if (right && left) return 'Состояние после тотального эндопротезирования обоих коленных суставов.'
  if (right) return 'Состояние после тотального эндопротезирования правого коленного сустава.'
  if (left) return 'Состояние после тотального эндопротезирования левого коленного сустава.'

  return null
}

export const kneeDiagnosis = ({ grades, endoprosthesis }: KneeDiagnosis): string => {
  const endoprosthesisText = endoprosthesisSentence(endoprosthesis)

  return endoprosthesisText === null
    ? arthrosisSentence(grades)
    : `${endoprosthesisText} ${arthrosisSentence(grades)}`
}
