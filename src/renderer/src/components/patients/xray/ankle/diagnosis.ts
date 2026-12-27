export const ANKLE_ARTHROSIS_GRADES = ['0', 'I', 'II', 'III', 'IV'] as const

export type AnkleArthrosisGrade = (typeof ANKLE_ARTHROSIS_GRADES)[number]

export interface AnkleSideGrades {
  right: AnkleArthrosisGrade
  left: AnkleArthrosisGrade
}

export type AnkleDiagnosisGroup = 'ankle' | 'subtalar' | 'talonavicular'

export const ANKLE_DIAGNOSIS_GROUPS: readonly AnkleDiagnosisGroup[] = [
  'ankle',
  'subtalar',
  'talonavicular'
]

export type AnkleDiagnosisGrades = Record<AnkleDiagnosisGroup, AnkleSideGrades>

export const ANKLE_DEFORMITY_OPTIONS = ['Вальгусная', 'Варусная'] as const

export type AnkleDeformity = (typeof ANKLE_DEFORMITY_OPTIONS)[number]

export interface AnkleSideDeformity {
  right: AnkleDeformity | null
  left: AnkleDeformity | null
}

export interface AnkleDiagnosis {
  grades: AnkleDiagnosisGrades
  deformity: AnkleSideDeformity
}

export const ANKLE_DIAGNOSIS_DEFAULT: AnkleDiagnosis = {
  grades: {
    ankle: { right: '0', left: '0' },
    subtalar: { right: '0', left: '0' },
    talonavicular: { right: '0', left: '0' }
  },
  deformity: { right: null, left: null }
}

export const ANKLE_ARTHROSIS_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков патологических изменений голеностопных суставов не выявлено.'

// Clause head per side pick; `both` also heads the split form, so `двухстороннего …` stays.
interface AnkleClauseHeads {
  right: string
  left: string
  both: string
}

const ARTHROSIS_HEADS: Record<AnkleDiagnosisGroup, AnkleClauseHeads> = {
  ankle: {
    right: 'артроза правого голеностопного сустава',
    left: 'артроза левого голеностопного сустава',
    both: 'артроза голеностопных суставов'
  },
  subtalar: {
    right: 'подтаранного артроза справа',
    left: 'подтаранного артроза слева',
    both: 'двухстороннего подтаранного артроза'
  },
  talonavicular: {
    right: 'артроза правого таранно-ладьевидного сустава',
    left: 'артроза левого таранно-ладьевидного сустава',
    both: 'двухстороннего артроза таранно-ладьевидного сустава'
  }
}

const groupClause = (heads: AnkleClauseHeads, { right, left }: AnkleSideGrades): string | null => {
  if (right === '0' && left === '0') return null
  if (right === left) return `${heads.both} ${right} стадии`
  if (left === '0') return `${heads.right} ${right} стадии`
  if (right === '0') return `${heads.left} ${left} стадии`

  return `${heads.both}: справа ${right} стадии, слева ${left} стадии`
}

const DEFORMITY_TYPES: Record<AnkleDeformity, string> = {
  Вальгусная: 'вальгусному',
  Варусная: 'варусному'
}

const deformityClauses = ({ right, left }: AnkleSideDeformity): string[] => {
  if (right !== null && right === left) {
    return [`двухсторонней деформации голеностопных суставов по ${DEFORMITY_TYPES[right]} типу`]
  }

  const clauses: string[] = []
  if (right !== null) {
    clauses.push(`деформации правого голеностопного сустава по ${DEFORMITY_TYPES[right]} типу`)
  }
  if (left !== null) {
    clauses.push(`деформации левого голеностопного сустава по ${DEFORMITY_TYPES[left]} типу`)
  }

  return clauses
}

export const ankleDiagnosis = ({ grades, deformity }: AnkleDiagnosis): string => {
  const clauses = ANKLE_DIAGNOSIS_GROUPS.map((group) =>
    groupClause(ARTHROSIS_HEADS[group], grades[group])
  ).filter((clause): clause is string => clause !== null)

  const parts: string[] = []

  if (clauses.length > 0) parts.push(`${clauses.join('; ')} (по Kellgren–Lawrence)`)
  parts.push(...deformityClauses(deformity))

  return parts.length === 0
    ? ANKLE_ARTHROSIS_NORMAL_DIAGNOSIS
    : `Рентгенологические признаки ${parts.join('; ')}.`
}
