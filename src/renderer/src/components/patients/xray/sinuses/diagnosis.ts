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

const INFLAMMATION_PHRASES: Record<SinusInflammation, string> = {
  Катаральный: 'катарального',
  Экссудативный: 'экссудативного'
}

const SIDE_PHRASES: Record<SinusSide, string> = {
  right: 'правостороннего',
  left: 'левостороннего'
}

/** One sinus family: matching sides merge, differing ones share a «двустороннего …: справа — …» clause. */
const inflammationClauses = (
  { right, left }: SinusSideOptions<SinusInflammation | 'Норма'>,
  sinusitis: string
): string[] => {
  const rightPhrase = right === 'Норма' ? null : INFLAMMATION_PHRASES[right]
  const leftPhrase = left === 'Норма' ? null : INFLAMMATION_PHRASES[left]

  if (rightPhrase === null) {
    return leftPhrase === null ? [] : [`левостороннего ${leftPhrase} ${sinusitis}`]
  }
  if (leftPhrase === null) return [`правостороннего ${rightPhrase} ${sinusitis}`]
  if (right === left) return [`двухстороннего ${rightPhrase} ${sinusitis}`]

  return [`двустороннего ${sinusitis}: справа — ${rightPhrase}, слева — ${leftPhrase}`]
}

const cystClause = (side: SinusSide): string =>
  `кисты ${side === 'right' ? 'правой' : 'левой'} верхнечелюстной пазухи`

const maxillarySideClause = (
  mark: MaxillarySinusDiagnosisOption,
  side: SinusSide
): string | null => {
  if (mark === 'Норма') return null
  if (mark === 'Киста') return cystClause(side)

  return `${SIDE_PHRASES[side]} ${INFLAMMATION_PHRASES[mark]} верхнечелюстного синусита`
}

// A cyst is not a sinusitis, so a side carrying one is named on its own instead of joining a pair.
const maxillaryClauses = ({
  right,
  left
}: SinusSideOptions<MaxillarySinusDiagnosisOption>): string[] => {
  if (right === 'Киста' && left === 'Киста') return ['кист обеих верхнечелюстных пазух']

  if (right === 'Киста' || left === 'Киста') {
    return [maxillarySideClause(right, 'right'), maxillarySideClause(left, 'left')].filter(
      (clause): clause is string => clause !== null
    )
  }

  return inflammationClauses({ right, left }, 'верхнечелюстного синусита')
}

const frontalClauses = ({ right, left }: SinusSideOptions<FrontalSinusDiagnosisOption>): string[] =>
  inflammationClauses({ right, left }, 'фронтита')

export const sinusesDiagnosis = ({ maxillary, frontal }: SinusesDiagnosis): string => {
  const clauses = [...maxillaryClauses(maxillary), ...frontalClauses(frontal)]

  return clauses.length === 0
    ? SINUSES_NORMAL_DIAGNOSIS
    : `Рентгенологические признаки ${clauses.join(', ')}.`
}
