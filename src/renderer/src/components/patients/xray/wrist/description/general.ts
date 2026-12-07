export const WRIST_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const WRIST_CONGRUENCE_OPTIONS = ['Не нарушена', 'Ульнарная', 'Радиальная'] as const

export const WRIST_OSTEOPOROSIS_OPTIONS = ['Диффузный', 'Околосуставной'] as const

export type WristBoneDestruction = (typeof WRIST_BONE_DESTRUCTION_OPTIONS)[number]
export type WristCongruence = (typeof WRIST_CONGRUENCE_OPTIONS)[number]
export type WristOsteoporosis = (typeof WRIST_OSTEOPOROSIS_OPTIONS)[number]

export interface WristGeneralCharacteristics {
  boneDestruction: WristBoneDestruction
  osteoporosis: WristOsteoporosis | null
  congruence: WristCongruence
}

const WRIST_GENERAL_PREAMBLE = 'На представленных рентгенограммах обоих лучезапястных суставов'

const WRIST_BONE_DESTRUCTION_CLAUSES: Record<WristBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const WRIST_OSTEOPOROSIS_SENTENCES: Record<WristOsteoporosis, string> = {
  Диффузный:
    'Определяется диффузный остеопороз дистальных отделов лучевой и локтевой костей, а так же костей запястья.',
  Околосуставной:
    'Определяется околосуставной остеопороз дистальных отделов лучевой и локтевой костей, а так же костей запястья.'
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

export function wristGeneralDescription({
  boneDestruction,
  osteoporosis,
  congruence
}: WristGeneralCharacteristics): string {
  const osteoporosisSentence =
    osteoporosis === null ? null : WRIST_OSTEOPOROSIS_SENTENCES[osteoporosis]

  return [
    `${WRIST_GENERAL_PREAMBLE} ${WRIST_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    ...(osteoporosisSentence === null ? [] : [osteoporosisSentence]),
    wristCongruenceSentence(WRIST_DEFORMITY_TYPES[congruence])
  ].join(' ')
}
