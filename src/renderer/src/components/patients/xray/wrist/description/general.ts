export const WRIST_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const WRIST_CONGRUENCE_OPTIONS = ['Не нарушена', 'Ульнарная', 'Радиальная'] as const

export type WristBoneDestruction = (typeof WRIST_BONE_DESTRUCTION_OPTIONS)[number]
export type WristCongruence = (typeof WRIST_CONGRUENCE_OPTIONS)[number]

export interface WristGeneralCharacteristics {
  boneDestruction: WristBoneDestruction
  congruence: WristCongruence
}

const WRIST_GENERAL_PREAMBLE = 'На представленных рентгенограммах обоих лучезапястных суставов'

const WRIST_BONE_DESTRUCTION_CLAUSES: Record<WristBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const WRIST_CONGRUENCE_SENTENCE = 'Конгруэнтность суставных поверхностей не нарушена.'

const WRIST_DEFORMITY_TYPES: Record<WristCongruence, string | null> = {
  'Не нарушена': null,
  Ульнарная: 'ульнарному',
  Радиальная: 'радиальному'
}

function wristCongruenceSentence(deformityType: string | null): string {
  if (deformityType === null) return WRIST_CONGRUENCE_SENTENCE
  return `Определяется деформация лучезапястных суставов по ${deformityType} типу.`
}

export function wristGeneralDescription(characteristics: WristGeneralCharacteristics): string {
  const { boneDestruction, congruence } = characteristics

  return [
    `${WRIST_GENERAL_PREAMBLE} ${WRIST_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    wristCongruenceSentence(WRIST_DEFORMITY_TYPES[congruence])
  ].join(' ')
}
