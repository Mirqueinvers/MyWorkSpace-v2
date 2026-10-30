export const OSGOOD_SCHLATTER_SIDES = ['Справа', 'Оба', 'Слева'] as const

export type OsgoodSchlatterSide = (typeof OSGOOD_SCHLATTER_SIDES)[number]

export interface OsgoodSchlatterDescription {
  conclusion: string
  diagnosis: string
}

export const OSGOOD_SCHLATTER_DESCRIPTIONS: Record<
  OsgoodSchlatterSide,
  OsgoodSchlatterDescription
> = {
  Справа: {
    conclusion:
      'На представленных рентгенограммах правого коленного сустава определяется фрагментация ' +
      'и уплотнение апофиза бугристости большеберцовой кости. Мягкие ткани в проекции ' +
      'бугристости не изменены.',
    diagnosis: 'Болезнь Осгуда-Шляттера справа.'
  },

  Оба: {
    conclusion:
      'На представленных рентгенограммах обоих коленных суставов определяется фрагментация ' +
      'и уплотнение апофизов бугристостей обеих большеберцовых костей. Мягкие ткани в проекции ' +
      'бугристостей не изменены.',
    diagnosis: 'Болезнь Осгуда-Шляттера с двух сторон.'
  },

  Слева: {
    conclusion:
      'На представленных рентгенограммах левого коленного сустава определяется фрагментация ' +
      'и уплотнение апофиза бугристости большеберцовой кости. Мягкие ткани в проекции ' +
      'бугристости не изменены.',
    diagnosis: 'Болезнь Осгуда-Шляттера слева.'
  }
}
