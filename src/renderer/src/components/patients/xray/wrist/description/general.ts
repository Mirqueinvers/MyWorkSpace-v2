export const WRIST_PROJECTION_OPTIONS = [
  'Прямая',
  'Прямая и боковая',
  'Правый (прямая + боковая)',
  'Левый (прямая + боковая)'
] as const
export const WRIST_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const WRIST_CONGRUENCE_OPTIONS = ['Не нарушена', 'Ульнарная', 'Радиальная'] as const

export const WRIST_OSTEOPOROSIS_OPTIONS = ['Диффузный', 'Околосуставной'] as const

export type WristProjection = (typeof WRIST_PROJECTION_OPTIONS)[number]
export type WristBoneDestruction = (typeof WRIST_BONE_DESTRUCTION_OPTIONS)[number]
export type WristCongruence = (typeof WRIST_CONGRUENCE_OPTIONS)[number]
export type WristOsteoporosis = (typeof WRIST_OSTEOPOROSIS_OPTIONS)[number]

export interface WristGeneralCharacteristics {
  projection: WristProjection
  boneDestruction: WristBoneDestruction
  osteoporosis: WristOsteoporosis | null
  congruence: WristCongruence
}

// The side-specific projections describe one joint, so the preamble drops "обоих".
const WRIST_GENERAL_PREAMBLES: Record<WristProjection, string> = {
  Прямая:
    'На представленных рентгенограммах обоих лучезапястных суставов, выполненных в прямой проекции',
  'Прямая и боковая':
    'На представленных рентгенограммах обоих лучезапястных суставов, выполненных в прямой и боковой проекциях',
  'Правый (прямая + боковая)':
    'На представленных рентгенограммах правого лучезапястного сустава, выполненных в прямой и боковой проекциях',
  'Левый (прямая + боковая)':
    'На представленных рентгенограммах левого лучезапястного сустава, выполненных в прямой и боковой проекциях'
}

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
  projection,
  boneDestruction,
  osteoporosis,
  congruence
}: WristGeneralCharacteristics): string {
  const osteoporosisSentence =
    osteoporosis === null ? null : WRIST_OSTEOPOROSIS_SENTENCES[osteoporosis]

  return [
    `${WRIST_GENERAL_PREAMBLES[projection]}, ${WRIST_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    ...(osteoporosisSentence === null ? [] : [osteoporosisSentence]),
    wristCongruenceSentence(WRIST_DEFORMITY_TYPES[congruence])
  ].join(' ')
}
