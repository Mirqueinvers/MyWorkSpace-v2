export const PARAVERTEBRAL_VARIANTS = ['Норма', 'Аорта'] as const

export type ParavertebralVariant = (typeof PARAVERTEBRAL_VARIANTS)[number]

export const PARAVERTEBRAL_DESCRIPTIONS: Record<ParavertebralVariant, string> = {
  Норма: 'Паравертебральные мягкие ткани не имеют рентген-позитивных признаков изменений.',
  Аорта:
    'В проекции брюшной аорты определяются линейные участки обызвествления ее стенок ' +
    '(атеросклероз аорты).'
}
