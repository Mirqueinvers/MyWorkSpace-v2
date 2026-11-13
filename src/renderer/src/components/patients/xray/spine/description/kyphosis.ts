export const KYPHOSIS_VARIANTS = ['Не изменен', 'Сглажен', 'Выпрямлен', 'Гиперкифоз'] as const

export type KyphosisVariant = (typeof KYPHOSIS_VARIANTS)[number]

export const KYPHOSIS_DESCRIPTIONS: Record<KyphosisVariant, string> = {
  'Не изменен': 'Физиологический грудной кифоз сохранен.',
  Сглажен: 'Грудной кифоз сглажен.',
  Выпрямлен: 'Грудной кифоз выпрямлен.',
  Гиперкифоз: 'Грудной кифоз усилен (гиперкифоз).'
}
