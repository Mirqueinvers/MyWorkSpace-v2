export const LORDOSIS_VARIANTS = ['Не изменен', 'Сглажен', 'Выпрямлен', 'Гиперлордоз'] as const

export type LordosisVariant = (typeof LORDOSIS_VARIANTS)[number]

export const LORDOSIS_DESCRIPTIONS: Record<LordosisVariant, string> = {
  'Не изменен': 'Физиологический поясничный лордоз сохранен.',
  Сглажен: 'Поясничный лордоз сглажен.',
  Выпрямлен: 'Поясничный лордоз выпрямлен.',
  Гиперлордоз: 'Поясничный лордоз усилен (гиперлордоз).'
}
