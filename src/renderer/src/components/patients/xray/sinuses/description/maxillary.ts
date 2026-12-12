export const MAXILLARY_SINUS_DESCRIPTIONS = ['Катаральный', 'Экссудативный', 'Киста'] as const

export type MaxillarySinusDescription = (typeof MAXILLARY_SINUS_DESCRIPTIONS)[number]
