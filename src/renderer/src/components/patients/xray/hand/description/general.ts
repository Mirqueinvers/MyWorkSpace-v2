export const HAND_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const

export type HandBoneDestruction = (typeof HAND_BONE_DESTRUCTION_OPTIONS)[number]

export const HAND_OSTEOPOROSIS_DIFFUSE = 'Диффузный'

export const HAND_OSTEOPOROSIS_LEVELS = ['ДМФС', 'ПМФС', 'ПФС'] as const

export const HAND_OSTEOPOROSIS_OPTIONS = [
  HAND_OSTEOPOROSIS_DIFFUSE,
  ...HAND_OSTEOPOROSIS_LEVELS
] as const

export type HandOsteoporosisOption = (typeof HAND_OSTEOPOROSIS_OPTIONS)[number]

export interface HandGeneralCharacteristics {
  boneDestruction: HandBoneDestruction
  osteoporosis: readonly HandOsteoporosisOption[]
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

const BONE_DESTRUCTION_SENTENCES: Record<HandBoneDestruction, string> = {
  'Не выявлены': 'Костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'Определяются костно-деструктивные и костно-травматические изменения.'
}

const OSTEOPOROSIS_DIFFUSE_SENTENCE = 'Определяется диффузный остеопороз костей кистей и запястья.'

export function handGeneralDescription({
  boneDestruction,
  osteoporosis
}: HandGeneralCharacteristics): string[] {
  const levels = HAND_OSTEOPOROSIS_LEVELS.filter((level) => osteoporosis.includes(level))

  const osteoporosisSentence = osteoporosis.includes(HAND_OSTEOPOROSIS_DIFFUSE)
    ? OSTEOPOROSIS_DIFFUSE_SENTENCE
    : levels.length === 0
      ? null
      : `Определяется околосуставной остеопороз на уровне ${levels.join(', ')}.`

  return [
    BONE_DESTRUCTION_SENTENCES[boneDestruction],
    ...(osteoporosisSentence === null ? [] : [osteoporosisSentence])
  ]
}
