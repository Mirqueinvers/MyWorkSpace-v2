export const ELBOW_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const ELBOW_CONGRUENCE_OPTIONS = ['Не нарушена', 'Варусная', 'Вальгусная'] as const

export const ELBOW_OSTEOPOROSIS_OPTIONS = ['Диффузный', 'Околосуставной'] as const

export type ElbowBoneDestruction = (typeof ELBOW_BONE_DESTRUCTION_OPTIONS)[number]
export type ElbowCongruence = (typeof ELBOW_CONGRUENCE_OPTIONS)[number]
export type ElbowOsteoporosis = (typeof ELBOW_OSTEOPOROSIS_OPTIONS)[number]

export interface ElbowGeneralCharacteristics {
  boneDestruction: ElbowBoneDestruction
  osteoporosis: ElbowOsteoporosis | null
  congruence: ElbowCongruence
}

const ELBOW_GENERAL_PREAMBLE = 'На представленных рентгенограммах обоих локтевых суставов'

const ELBOW_BONE_DESTRUCTION_CLAUSES: Record<ElbowBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const ELBOW_OSTEOPOROSIS_SENTENCES: Record<ElbowOsteoporosis, string> = {
  Диффузный: 'Определяется диффузный остеопороз костей, составляющих локтевые суставы.',
  Околосуставной: 'Определяется околосуставной остеопороз костей, составляющих локтевые суставы.'
}

const ELBOW_CONGRUENCE_SENTENCE = 'Конгруэнтность суставных поверхностей не нарушена.'

const ELBOW_DEFORMITY_TYPES: Record<ElbowCongruence, string | null> = {
  'Не нарушена': null,
  Варусная: 'варусному',
  Вальгусная: 'вальгусному'
}

function elbowCongruenceSentence(deformityType: string | null): string {
  if (deformityType === null) return ELBOW_CONGRUENCE_SENTENCE
  return `Определяется деформация локтевых суставов по ${deformityType} типу.`
}

export function elbowGeneralDescription({
  boneDestruction,
  osteoporosis,
  congruence
}: ElbowGeneralCharacteristics): string {
  const osteoporosisSentence =
    osteoporosis === null ? null : ELBOW_OSTEOPOROSIS_SENTENCES[osteoporosis]

  return [
    `${ELBOW_GENERAL_PREAMBLE} ${ELBOW_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    ...(osteoporosisSentence === null ? [] : [osteoporosisSentence]),
    elbowCongruenceSentence(ELBOW_DEFORMITY_TYPES[congruence])
  ].join(' ')
}
