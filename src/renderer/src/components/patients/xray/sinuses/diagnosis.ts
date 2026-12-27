export const MAXILLARY_SINUS_DIAGNOSIS_OPTIONS = [
  'Норма',
  'Катаральный',
  'Экссудативный',
  'Киста'
] as const

export type MaxillarySinusDiagnosisOption = (typeof MAXILLARY_SINUS_DIAGNOSIS_OPTIONS)[number]

export const FRONTAL_SINUS_DIAGNOSIS_OPTIONS = ['Норма', 'Катаральный', 'Экссудативный'] as const

export type FrontalSinusDiagnosisOption = (typeof FRONTAL_SINUS_DIAGNOSIS_OPTIONS)[number]

export type SinusSide = 'right' | 'left'

export interface SinusSideOptions<T> {
  right: T
  left: T
}

export interface SinusesDiagnosis {
  maxillary: SinusSideOptions<MaxillarySinusDiagnosisOption>
  frontal: SinusSideOptions<FrontalSinusDiagnosisOption>
}

export const SINUSES_DIAGNOSIS_DEFAULT: SinusesDiagnosis = {
  maxillary: { right: 'Норма', left: 'Норма' },
  frontal: { right: 'Норма', left: 'Норма' }
}

export const SINUSES_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков патологических изменений придаточных пазух носа не выявлено.'

type SinusInflammation = 'Катаральный' | 'Экссудативный'
type Sides = SinusSide | 'both'

const INFLAMMATION_PHRASES: Record<SinusInflammation, string> = {
  Катаральный: 'катарального',
  Экссудативный: 'экссудативного'
}

const SIDE_PHRASES: Record<Sides, string> = {
  right: 'правостороннего',
  left: 'левостороннего',
  both: 'двухстороннего'
}

const maxillaryClause = (mark: MaxillarySinusDiagnosisOption, sides: Sides): string | null => {
  if (mark === 'Норма') return null
  if (mark === 'Киста') {
    if (sides === 'both') return 'кист обеих верхнечелюстных пазух'

    return `кисты ${sides === 'right' ? 'правой' : 'левой'} верхнечелюстной пазухи`
  }

  return `${SIDE_PHRASES[sides]} ${INFLAMMATION_PHRASES[mark]} верхнечелюстного синусита`
}

const frontalClause = (mark: FrontalSinusDiagnosisOption, sides: Sides): string | null =>
  mark === 'Норма' ? null : `${SIDE_PHRASES[sides]} ${INFLAMMATION_PHRASES[mark]} фронтита`

/** Matching marks of the two sides fold into one «двухстороннего …» clause, others stay apart. */
const pairClauses = <T extends string>(
  { right, left }: SinusSideOptions<T>,
  clause: (mark: T, sides: Sides) => string | null
): string[] => {
  if (right === left) {
    const both = clause(right, 'both')
    return both === null ? [] : [both]
  }

  return [clause(right, 'right'), clause(left, 'left')].filter(
    (item): item is string => item !== null
  )
}

export const sinusesDiagnosis = ({ maxillary, frontal }: SinusesDiagnosis): string => {
  const clauses = [
    ...pairClauses(maxillary, maxillaryClause),
    ...pairClauses(frontal, frontalClause)
  ]

  return clauses.length === 0
    ? SINUSES_NORMAL_DIAGNOSIS
    : `Рентгенологические признаки ${clauses.join(', ')}.`
}
