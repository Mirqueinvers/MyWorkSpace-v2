export const KNEE_ARTHROSIS_GRADES = ['0', 'I', 'II', 'III', 'IV'] as const

export type KneeArthrosisGrade = (typeof KNEE_ARTHROSIS_GRADES)[number]

export interface KneeArthrosisGrades {
  right: KneeArthrosisGrade
  left: KneeArthrosisGrade
}

export const KNEE_ARTHROSIS_DEFAULT_GRADES: KneeArthrosisGrades = { right: '0', left: '0' }

export const KNEE_ARTHROSIS_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков патологических изменений коленных суставов не выявлено.'

const gonarthrosisDiagnosis = (adjective: string, grade: KneeArthrosisGrade): string =>
  `Рентгенологические признаки ${adjective} гонартроза ${grade} стадии (по Kellgren–Lawrence).`

export const kneeArthrosisDiagnosis = ({ right, left }: KneeArthrosisGrades): string => {
  if (right === '0' && left === '0') return KNEE_ARTHROSIS_NORMAL_DIAGNOSIS
  if (right === left) return gonarthrosisDiagnosis('двухстороннего', right)
  if (left === '0') return gonarthrosisDiagnosis('правостороннего', right)
  if (right === '0') return gonarthrosisDiagnosis('левостороннего', left)

  return (
    'Рентгенологические признаки двухстороннего гонартроза: ' +
    `справа ${right} стадии, слева ${left} стадии (по Kellgren–Lawrence).`
  )
}
