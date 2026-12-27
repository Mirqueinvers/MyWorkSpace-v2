export const ELBOW_PROJECTION_OPTIONS = [
  'Прямая',
  'Прямая и боковая',
  'Правый (прямая + боковая)',
  'Левый (прямая + боковая)'
] as const
export const ELBOW_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const ELBOW_CONGRUENCE_OPTIONS = ['Не нарушена', 'Варусная', 'Вальгусная'] as const

export const ELBOW_OSTEOPOROSIS_OPTIONS = ['Диффузный', 'Околосуставной'] as const

export type ElbowProjection = (typeof ELBOW_PROJECTION_OPTIONS)[number]
export type ElbowBoneDestruction = (typeof ELBOW_BONE_DESTRUCTION_OPTIONS)[number]
export type ElbowCongruence = (typeof ELBOW_CONGRUENCE_OPTIONS)[number]
export type ElbowOsteoporosis = (typeof ELBOW_OSTEOPOROSIS_OPTIONS)[number]

export interface ElbowGeneralCharacteristics {
  projection: ElbowProjection
  boneDestruction: ElbowBoneDestruction
  osteoporosis: ElbowOsteoporosis | null
  congruence: ElbowCongruence
}

// The side-specific projections describe one joint, so the preamble drops "обоих".
const ELBOW_GENERAL_PREAMBLES: Record<ElbowProjection, string> = {
  Прямая:
    'На представленных рентгенограммах обоих локтевых суставов, выполненных в прямой проекции',
  'Прямая и боковая':
    'На представленных рентгенограммах обоих локтевых суставов, выполненных в прямой и боковой проекциях',
  'Правый (прямая + боковая)':
    'На представленных рентгенограммах правого локтевого сустава, выполненных в прямой и боковой проекциях',
  'Левый (прямая + боковая)':
    'На представленных рентгенограммах левого локтевого сустава, выполненных в прямой и боковой проекциях'
}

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
  projection,
  boneDestruction,
  osteoporosis,
  congruence
}: ElbowGeneralCharacteristics): string {
  const osteoporosisSentence =
    osteoporosis === null ? null : ELBOW_OSTEOPOROSIS_SENTENCES[osteoporosis]

  return [
    `${ELBOW_GENERAL_PREAMBLES[projection]}, ${ELBOW_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    ...(osteoporosisSentence === null ? [] : [osteoporosisSentence]),
    elbowCongruenceSentence(ELBOW_DEFORMITY_TYPES[congruence])
  ].join(' ')
}
