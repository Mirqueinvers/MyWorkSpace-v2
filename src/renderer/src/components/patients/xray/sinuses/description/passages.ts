export const NASAL_PASSAGE_EDEMAS = ['Умеренный', 'Выраженный'] as const

export type NasalPassageEdema = (typeof NASAL_PASSAGE_EDEMAS)[number]

export const NASAL_PASSAGE_SIDES = ['right', 'left'] as const

export type NasalPassageSide = (typeof NASAL_PASSAGE_SIDES)[number]

/** What the window holds: the oedema of each passage, or null while that passage is unmarked. */
export type NasalPassageMarks = Record<NasalPassageSide, NasalPassageEdema | null>

/** The degree as the sentence spells it: «умеренно сужены», «выраженно сужены». */
const NASAL_PASSAGE_ADVERBS: Record<NasalPassageEdema, string> = {
  Умеренный: 'умеренно',
  Выраженный: 'выраженно'
}

const NASAL_PASSAGE_SIDE_ADVERBS: Record<NasalPassageSide, string> = {
  right: 'справа',
  left: 'слева'
}

/** A pair with nothing marked on it is free, and is dictated as such like every pair of the picture. */
const NORMAL_WORDING = 'Носовые ходы свободны, не сужены.'

/**
 * Always one sentence: an equal pair shares its degree, an unequal one is spelled out as a colon list
 * of the narrowed sides, right first — so a passage marked on its own reads as that list of one item.
 */
export function nasalPassageDescription(marks: NasalPassageMarks): string {
  const { right, left } = marks

  if (right === null && left === null) return NORMAL_WORDING
  if (right !== null && right === left) {
    return `Носовые ходы ${NASAL_PASSAGE_ADVERBS[right]} сужены за счет отека.`
  }

  const narrowed = NASAL_PASSAGE_SIDES.flatMap((side) => {
    const edema = marks[side]
    return edema === null
      ? []
      : [`${NASAL_PASSAGE_ADVERBS[edema]} ${NASAL_PASSAGE_SIDE_ADVERBS[side]}`]
  })

  return `Носовые ходы сужены за счет отека: ${narrowed.join(', ')}.`
}
