export const HAND_PROJECTION_OPTIONS = [
  'Прямая',
  'Прямая и боковая',
  'Правая (прямая + боковая)',
  'Левая (прямая + боковая)'
] as const
export const HAND_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const

export type HandProjection = (typeof HAND_PROJECTION_OPTIONS)[number]
export type HandBoneDestruction = (typeof HAND_BONE_DESTRUCTION_OPTIONS)[number]

export const HAND_OSTEOPOROSIS_DIFFUSE = 'Диффузный'

export const HAND_OSTEOPOROSIS_LEVELS = ['ДМФС', 'ПМФС', 'ПФС'] as const

export const HAND_OSTEOPOROSIS_OPTIONS = [
  HAND_OSTEOPOROSIS_DIFFUSE,
  ...HAND_OSTEOPOROSIS_LEVELS
] as const

export type HandOsteoporosisOption = (typeof HAND_OSTEOPOROSIS_OPTIONS)[number]

export const HAND_SOFT_TISSUES_OPTIONS = ['Не изменены', 'Изменены'] as const

export type HandSoftTissues = (typeof HAND_SOFT_TISSUES_OPTIONS)[number]

export interface HandGeneralCharacteristics {
  projection: HandProjection
  boneDestruction: HandBoneDestruction
  osteoporosis: readonly HandOsteoporosisOption[]
  softTissues: HandSoftTissues
}

/** «Диффузный» covers the whole hand, so it replaces the periarticular levels and vice versa. */
export function toggleOsteoporosisOption(
  picks: readonly HandOsteoporosisOption[],
  option: HandOsteoporosisOption
): readonly HandOsteoporosisOption[] {
  if (picks.includes(option)) return picks.filter((picked) => picked !== option)
  if (option === HAND_OSTEOPOROSIS_DIFFUSE) return [option]

  return [...picks.filter((picked) => picked !== HAND_OSTEOPOROSIS_DIFFUSE), option]
}

// The side-specific projections describe one hand, so the preamble drops "обеих".
const HAND_GENERAL_PREAMBLES: Record<HandProjection, string> = {
  Прямая: 'На представленных рентгенограммах обеих кистей, выполненных в прямой проекции',
  'Прямая и боковая':
    'На представленных рентгенограммах обеих кистей, выполненных в прямой и боковой проекциях',
  'Правая (прямая + боковая)':
    'На представленных рентгенограммах правой кисти, выполненных в прямой и боковой проекциях',
  'Левая (прямая + боковая)':
    'На представленных рентгенограммах левой кисти, выполненных в прямой и боковой проекциях'
}

const BONE_DESTRUCTION_CLAUSES: Record<HandBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const OSTEOPOROSIS_DIFFUSE_SENTENCE = 'Определяется диффузный остеопороз костей кистей и запястья.'

const SOFT_TISSUES_SENTENCES: Record<HandSoftTissues, string> = {
  'Не изменены': 'Параартикулярные мягкие ткани не имеют рентген-позитивных признаков изменений.',
  Изменены: 'Определяются изменения параартикулярных мягких тканей.'
}

export function handGeneralDescription({
  projection,
  boneDestruction,
  osteoporosis,
  softTissues
}: HandGeneralCharacteristics): string[] {
  const levels = HAND_OSTEOPOROSIS_LEVELS.filter((level) => osteoporosis.includes(level))

  const osteoporosisSentence = osteoporosis.includes(HAND_OSTEOPOROSIS_DIFFUSE)
    ? OSTEOPOROSIS_DIFFUSE_SENTENCE
    : levels.length === 0
      ? null
      : `Определяется околосуставной остеопороз на уровне ${levels.join(', ')}.`

  return [
    `${HAND_GENERAL_PREAMBLES[projection]}, ${BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    ...(osteoporosisSentence === null ? [] : [osteoporosisSentence]),
    SOFT_TISSUES_SENTENCES[softTissues]
  ]
}
