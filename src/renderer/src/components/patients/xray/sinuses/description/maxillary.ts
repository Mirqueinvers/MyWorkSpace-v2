export const MAXILLARY_SINUS_CATARRHAL_FORMS = ['Обычный', 'Субтотальный'] as const

export type MaxillarySinusCatarrhalForm = (typeof MAXILLARY_SINUS_CATARRHAL_FORMS)[number]

export const MAXILLARY_SINUS_EXUDATIVE_LEVELS = ['1/3', '1/2', '2/3'] as const

export type MaxillarySinusExudativeLevel = (typeof MAXILLARY_SINUS_EXUDATIVE_LEVELS)[number]

/**
 * What one maxillary sinus is marked with: catarrh by its form, an exudate by the level it fills, or
 * a cyst. The groups are what the picture's list draws a contour around, so a mark keeps its group
 * instead of being a bare «Обычный» that the added description could not classify.
 */
export type MaxillarySinusMark =
  | { kind: 'Катаральный'; form: MaxillarySinusCatarrhalForm }
  | { kind: 'Экссудативный'; level: MaxillarySinusExudativeLevel }
  | { kind: 'Киста' }

/** The mark as one line: the marker's name for screen readers, and later its sentence. */
export const maxillarySinusMarkLabel = (mark: MaxillarySinusMark): string => {
  switch (mark.kind) {
    case 'Катаральный':
      return `Катаральный: ${mark.form}`
    case 'Экссудативный':
      return `Экссудативный: ${mark.level}`
    case 'Киста':
      return mark.kind
  }
}
