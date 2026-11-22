export const KIMMERLE_VARIANTS = ['Полная', 'Не полная'] as const

export type KimmerleVariant = (typeof KIMMERLE_VARIANTS)[number]

export const KIMMERLE_DESCRIPTIONS: Record<KimmerleVariant, string> = {
  Полная:
    'Над задней дугой атланта (C1) в проекции борозды позвоночной артерии определяется ' +
    'замкнутый костный мостик (аномалия Киммерле).',
  'Не полная':
    'Над задней дугой C1 позвонка определяется незамкнутый костный мостик, неполностью ' +
    'перекрывающий борозду позвоночной артерии (аномалия Киммерле, неполная форма).'
}
