export const ANKLE_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const ANKLE_CONGRUENCE_OPTIONS = ['Не нарушена', 'Вальгусная', 'Варусная'] as const

export type AnkleBoneDestruction = (typeof ANKLE_BONE_DESTRUCTION_OPTIONS)[number]
export type AnkleCongruence = (typeof ANKLE_CONGRUENCE_OPTIONS)[number]

export interface AnkleGeneralCharacteristics {
  boneDestruction: AnkleBoneDestruction
  congruence: AnkleCongruence
}

const ANKLE_GENERAL_PREAMBLE = 'На представленных рентгенограммах обоих голеностопных суставов'

const ANKLE_BONE_DESTRUCTION_CLAUSES: Record<AnkleBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const ANKLE_CONGRUENCE_SENTENCE = 'Конгруэнтность суставных поверхностей не нарушена.'

const ANKLE_DEFORMITY_TYPES: Record<AnkleCongruence, string | null> = {
  'Не нарушена': null,
  Вальгусная: 'вальгусному',
  Варусная: 'варусному'
}

function ankleCongruenceSentence(deformityType: string | null): string {
  if (deformityType === null) return ANKLE_CONGRUENCE_SENTENCE
  return `Определяется деформация голеностопных суставов по ${deformityType} типу.`
}

export function ankleGeneralDescription(characteristics: AnkleGeneralCharacteristics): string {
  const { boneDestruction, congruence } = characteristics

  return [
    `${ANKLE_GENERAL_PREAMBLE} ${ANKLE_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    ankleCongruenceSentence(ANKLE_DEFORMITY_TYPES[congruence])
  ].join(' ')
}
