export const SHOULDER_PROJECTION_OPTIONS = ['Прямая', 'Правый в прямой', 'Левый в прямой'] as const
export const SHOULDER_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const SHOULDER_CONGRUENCE_OPTIONS = [
  'Не нарушена',
  'Подвывих справа',
  'Подвывих слева',
  'Вывих справа',
  'Вывих слева'
] as const

export const SHOULDER_OSTEOPOROSIS_OPTIONS = ['Диффузный', 'Околосуставной'] as const

export type ShoulderProjection = (typeof SHOULDER_PROJECTION_OPTIONS)[number]
export type ShoulderBoneDestruction = (typeof SHOULDER_BONE_DESTRUCTION_OPTIONS)[number]
export type ShoulderCongruence = (typeof SHOULDER_CONGRUENCE_OPTIONS)[number]
export type ShoulderOsteoporosis = (typeof SHOULDER_OSTEOPOROSIS_OPTIONS)[number]

export interface ShoulderGeneralCharacteristics {
  projection: ShoulderProjection
  boneDestruction: ShoulderBoneDestruction
  osteoporosis: ShoulderOsteoporosis | null
  congruence: ShoulderCongruence
}

// A one-joint projection describes that shoulder only, so the preamble drops "обоих".
const SHOULDER_GENERAL_PREAMBLES: Record<ShoulderProjection, string> = {
  Прямая:
    'На представленных рентгенограммах обоих плечевых суставов, выполненных в прямой проекции',
  'Правый в прямой':
    'На представленных рентгенограммах правого плечевого сустава, выполненных в прямой проекции',
  'Левый в прямой':
    'На представленных рентгенограммах левого плечевого сустава, выполненных в прямой проекции'
}

const SHOULDER_BONE_DESTRUCTION_CLAUSES: Record<ShoulderBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const SHOULDER_OSTEOPOROSIS_SENTENCES: Record<ShoulderOsteoporosis, string> = {
  Диффузный: 'Определяется диффузный остеопороз костей, составляющих плечевые суставы.',
  Околосуставной: 'Определяется околосуставной остеопороз костей, составляющих плечевые суставы.'
}

const SHOULDER_CONGRUENCE_FINDINGS: Record<ShoulderCongruence, string | null> = {
  'Не нарушена': null,
  'Подвывих справа': 'определяется подвывих правого плечевого сустава.',
  'Подвывих слева': 'определяется подвывих левого плечевого сустава.',
  'Вывих справа': 'определяется вывих правого плечевого сустава.',
  'Вывих слева': 'определяется вывих левого плечевого сустава.'
}

function shoulderCongruenceSentence(congruence: ShoulderCongruence): string {
  const finding = SHOULDER_CONGRUENCE_FINDINGS[congruence]
  if (finding === null) return 'Конгруэнтность суставных поверхностей не нарушена.'
  return `Конгруэнтность суставных поверхностей нарушена: ${finding}`
}

export function shoulderGeneralDescription({
  projection,
  boneDestruction,
  osteoporosis,
  congruence
}: ShoulderGeneralCharacteristics): string {
  const osteoporosisSentence =
    osteoporosis === null ? null : SHOULDER_OSTEOPOROSIS_SENTENCES[osteoporosis]

  return [
    `${SHOULDER_GENERAL_PREAMBLES[projection]}, ${SHOULDER_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    ...(osteoporosisSentence === null ? [] : [osteoporosisSentence]),
    shoulderCongruenceSentence(congruence)
  ].join(' ')
}
