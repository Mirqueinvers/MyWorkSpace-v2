export const KNEE_PROJECTION_OPTIONS = [
  'Прямая',
  'Прямая и боковая',
  'Правый (прямая + боковая)',
  'Левый (прямая + боковая)',
  'Боковая'
] as const
export const KNEE_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const KNEE_CONGRUENCE_OPTIONS = ['Не нарушена', 'Вальгусная (Х)', 'Варусная (О)'] as const
export const KNEE_SUBLUXATION_OPTIONS = ['Медиальный', 'Латеральный'] as const
export const KNEE_SIDE_OPTIONS = ['Справа', 'Слева'] as const
export const KNEE_ENDOPROSTHESIS_OPTIONS = ['Справа', 'Слева', 'С двух сторон'] as const

export type KneeProjection = (typeof KNEE_PROJECTION_OPTIONS)[number]
export type KneeBoneDestruction = (typeof KNEE_BONE_DESTRUCTION_OPTIONS)[number]
export type KneeCongruence = (typeof KNEE_CONGRUENCE_OPTIONS)[number]
export type KneeSubluxation = (typeof KNEE_SUBLUXATION_OPTIONS)[number]
export type KneeSide = (typeof KNEE_SIDE_OPTIONS)[number]
export type KneeEndoprosthesis = (typeof KNEE_ENDOPROSTHESIS_OPTIONS)[number]

export interface KneeGeneralCharacteristics {
  projection: KneeProjection
  boneDestruction: KneeBoneDestruction
  congruence: KneeCongruence
  subluxation: KneeSubluxation | null
  side: KneeSide | null
  endoprosthesis: KneeEndoprosthesis | null
}

// The side-specific projections describe one joint, so the preamble drops "обоих".
const KNEE_GENERAL_PREAMBLES: Record<KneeProjection, string> = {
  Прямая:
    'На представленных рентгенограммах обоих коленных суставов, выполненных в прямой проекции',
  'Прямая и боковая':
    'На представленных рентгенограммах обоих коленных суставов, выполненных в прямой и боковой проекциях',
  'Правый (прямая + боковая)':
    'На представленных рентгенограммах правого коленного сустава, выполненных в прямой и боковой проекциях',
  'Левый (прямая + боковая)':
    'На представленных рентгенограммах левого коленного сустава, выполненных в прямой и боковой проекциях',
  Боковая:
    'На представленных рентгенограммах обоих коленных суставов, выполненных в боковой проекции'
}

const KNEE_BONE_DESTRUCTION_CLAUSES: Record<KneeBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const KNEE_CONGRUENCE_SENTENCE = 'Конгруэнтность суставных поверхностей не нарушена.'

const KNEE_DEFORMITY_TYPES: Record<KneeCongruence, string | null> = {
  'Не нарушена': null,
  'Вальгусная (Х)': 'вальгусному',
  'Варусная (О)': 'варусному'
}

const KNEE_SUBLUXATION_ADJECTIVES: Record<KneeSubluxation, string> = {
  Медиальный: 'медиального',
  Латеральный: 'латерального'
}

const KNEE_SIDE_ADVERBS: Record<KneeSide, string> = {
  Справа: 'справа',
  Слева: 'слева'
}

const KNEE_ENDOPROSTHESIS_JOINTS: Record<KneeEndoprosthesis, string> = {
  Справа: 'правого коленного сустава',
  Слева: 'левого коленного сустава',
  'С двух сторон': 'обоих коленных суставов'
}

const KNEE_ENDOPROSTHESIS_FINDINGS =
  'признаков миграции или нарушения целостности металлоконструкции не выявлено.'

const KNEE_ENDOPROSTHESIS_HEADINGS: Record<KneeEndoprosthesis, string> = {
  Справа: 'Левый коленный сустав:',
  Слева: 'Правый коленный сустав:',
  'С двух сторон': 'Правый коленный сустав:'
}

function kneeJointSentence(
  deformityType: string | null,
  subluxationAdjective: string | null,
  side: string | null
): string {
  const sideSuffix = side === null ? '' : ` ${side}`

  if (deformityType !== null && subluxationAdjective !== null) {
    return (
      `Определяется деформация коленных суставов по ${deformityType} типу и признаки ` +
      `${subluxationAdjective} подвывиха большеберцовой кости${sideSuffix}.`
    )
  }

  if (deformityType !== null) {
    return `Определяется деформация коленных суставов по ${deformityType} типу${sideSuffix}.`
  }

  if (subluxationAdjective !== null) {
    return `Определяются признаки ${subluxationAdjective} подвывиха большеберцовой кости${sideSuffix}.`
  }

  return KNEE_CONGRUENCE_SENTENCE
}

export function kneeGeneralDescription(characteristics: KneeGeneralCharacteristics): string {
  const { projection, boneDestruction, congruence, subluxation, side, endoprosthesis } =
    characteristics

  const phrase = [
    `${KNEE_GENERAL_PREAMBLES[projection]}, ${KNEE_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    kneeJointSentence(
      KNEE_DEFORMITY_TYPES[congruence],
      subluxation === null ? null : KNEE_SUBLUXATION_ADJECTIVES[subluxation],
      side === null ? null : KNEE_SIDE_ADVERBS[side]
    )
  ].join(' ')

  if (endoprosthesis === null) return phrase

  return (
    `${phrase} Определяется эндопротез ${KNEE_ENDOPROSTHESIS_JOINTS[endoprosthesis]}, ` +
    `${KNEE_ENDOPROSTHESIS_FINDINGS}\n${KNEE_ENDOPROSTHESIS_HEADINGS[endoprosthesis]}`
  )
}
