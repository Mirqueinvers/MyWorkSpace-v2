export const ANKLE_PROJECTION_OPTIONS = [
  'Прямая',
  'Прямая и боковая',
  'Правый (прямая + боковая)',
  'Левый (прямая + боковая)'
] as const
export const ANKLE_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const ANKLE_CONGRUENCE_OPTIONS = ['Не нарушена', 'Вальгусная', 'Варусная'] as const

export type AnkleProjection = (typeof ANKLE_PROJECTION_OPTIONS)[number]
export type AnkleBoneDestruction = (typeof ANKLE_BONE_DESTRUCTION_OPTIONS)[number]
export type AnkleCongruence = (typeof ANKLE_CONGRUENCE_OPTIONS)[number]

export interface AnkleGeneralCharacteristics {
  projection: AnkleProjection
  boneDestruction: AnkleBoneDestruction
  congruence: AnkleCongruence
}

// The side-specific projections describe one joint, so the preamble drops "обоих".
const ANKLE_GENERAL_PREAMBLES: Record<AnkleProjection, string> = {
  Прямая:
    'На представленных рентгенограммах обоих голеностопных суставов, выполненных в прямой проекции',
  'Прямая и боковая':
    'На представленных рентгенограммах обоих голеностопных суставов, выполненных в прямой и боковой проекциях',
  'Правый (прямая + боковая)':
    'На представленных рентгенограммах правого голеностопного сустава, выполненных в прямой и боковой проекциях',
  'Левый (прямая + боковая)':
    'На представленных рентгенограммах левого голеностопного сустава, выполненных в прямой и боковой проекциях'
}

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
  const { projection, boneDestruction, congruence } = characteristics

  return [
    `${ANKLE_GENERAL_PREAMBLES[projection]}, ${ANKLE_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    ankleCongruenceSentence(ANKLE_DEFORMITY_TYPES[congruence])
  ].join(' ')
}
