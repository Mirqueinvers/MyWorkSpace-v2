export const FOOT_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const

export type FootBoneDestruction = (typeof FOOT_BONE_DESTRUCTION_OPTIONS)[number]

export const FOOT_OSTEOPOROSIS_DIFFUSE = 'Диффузный'

export const FOOT_OSTEOPOROSIS_LEVELS = ['ПФС', 'ППС', 'Предплюсна', 'Межфаланговые'] as const

export const FOOT_OSTEOPOROSIS_OPTIONS = [
  FOOT_OSTEOPOROSIS_DIFFUSE,
  ...FOOT_OSTEOPOROSIS_LEVELS
] as const

export type FootOsteoporosisOption = (typeof FOOT_OSTEOPOROSIS_OPTIONS)[number]

type FootOsteoporosisLevel = (typeof FOOT_OSTEOPOROSIS_LEVELS)[number]

export const FOOT_SOFT_TISSUES_OPTIONS = ['Не изменены', 'Изменены'] as const

export type FootSoftTissues = (typeof FOOT_SOFT_TISSUES_OPTIONS)[number]

export const FOOT_HALLUX_VALGUS_OPTIONS = ['Норма', 'Умеренно', 'Выраженно'] as const

export type FootHalluxValgus = (typeof FOOT_HALLUX_VALGUS_OPTIONS)[number]

export interface FootGeneralCharacteristics {
  boneDestruction: FootBoneDestruction
  osteoporosis: readonly FootOsteoporosisOption[]
  halluxValgus: FootHalluxValgus
  softTissues: FootSoftTissues
}

/** «Диффузный» covers both feet, so it replaces the periarticular levels and vice versa. */
export function toggleOsteoporosisOption(
  picks: readonly FootOsteoporosisOption[],
  option: FootOsteoporosisOption
): readonly FootOsteoporosisOption[] {
  if (picks.includes(option)) return picks.filter((picked) => picked !== option)
  if (option === FOOT_OSTEOPOROSIS_DIFFUSE) return [option]

  return [...picks.filter((picked) => picked !== FOOT_OSTEOPOROSIS_DIFFUSE), option]
}

const BONE_DESTRUCTION_SENTENCES: Record<FootBoneDestruction, string> = {
  'Не выявлены': 'Костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'Костно-травматических изменений не выявлено.'
}

const OSTEOPOROSIS_DIFFUSE_SENTENCE = 'Определяется диффузный остеопороз костей стоп.'

const OSTEOPOROSIS_LEVEL_PLACES: Record<FootOsteoporosisLevel, string> = {
  ПФС: 'плюсне-фаланговых суставов',
  ППС: 'предплюсне-плюсневых суставов',
  Предплюсна: 'предплюсны',
  Межфаланговые: 'межфаланговых суставов'
}

const SOFT_TISSUES_SENTENCES: Record<FootSoftTissues, string> = {
  'Не изменены': 'Параартикулярные мягкие ткани не имеют рентген-позитивных признаков изменений.',
  Изменены: 'Определяются изменения параартикулярных мягких тканей.'
}

const HALLUX_VALGUS_SENTENCES: Record<FootHalluxValgus, string> = {
  Норма: 'Оси первых пальцев не отклонены, соотношения в суставах стоп не нарушены.',
  Умеренно: 'Определяется умеренная вальгусная деформация обеих стоп.',
  Выраженно: 'Определяется выраженная вальгусная деформация обеих стоп.'
}

export function footGeneralDescription({
  boneDestruction,
  osteoporosis,
  halluxValgus,
  softTissues
}: FootGeneralCharacteristics): string[] {
  const levels = FOOT_OSTEOPOROSIS_LEVELS.filter((level) => osteoporosis.includes(level))

  const osteoporosisSentence = osteoporosis.includes(FOOT_OSTEOPOROSIS_DIFFUSE)
    ? OSTEOPOROSIS_DIFFUSE_SENTENCE
    : levels.length === 0
      ? null
      : `Определяется околосуставной остеопороз на уровне ${levels
          .map((level) => OSTEOPOROSIS_LEVEL_PLACES[level])
          .join(', ')}.`

  return [
    BONE_DESTRUCTION_SENTENCES[boneDestruction],
    ...(osteoporosisSentence === null ? [] : [osteoporosisSentence]),
    HALLUX_VALGUS_SENTENCES[halluxValgus],
    SOFT_TISSUES_SENTENCES[softTissues]
  ]
}
