export const HIP_OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Крупные (3-5 мм)',
  'Массивные (5+ мм)'
] as const

export type HipOsteophyteSize = (typeof HIP_OSTEOPHYTE_SIZES)[number]

export type HipOsteophytePointId =
  | 'rightRoofMargin'
  | 'rightHeadUpperLateral'
  | 'rightHeadLowerMedial'
  | 'rightAcetabulumLowerMedial'
  | 'leftRoofMargin'
  | 'leftHeadUpperLateral'
  | 'leftHeadLowerMedial'
  | 'leftAcetabulumLowerMedial'

export type HipOsteophyteMarks = Record<HipOsteophytePointId, HipOsteophyteSize | null>
