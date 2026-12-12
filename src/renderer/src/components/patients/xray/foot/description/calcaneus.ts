export const CALCANEUS_ENTHESOPHYTE_OPTIONS = [
  'Остроконечный энтезофит',
  'Энтезофит с закругленной верхушкой'
] as const

export type CalcaneusEnthesophyteOption = (typeof CALCANEUS_ENTHESOPHYTE_OPTIONS)[number]

export type CalcaneusSide = 'right' | 'left'

/** The two entheses of the heel: the plantar aponeurosis of the sole and the Achilles tendon behind. */
export type CalcaneusPointKind = 'plantar' | 'achilles'

export type CalcaneusPointId = 'rightPlantar' | 'rightAchilles' | 'leftPlantar' | 'leftAchilles'

export type CalcaneusMarks = Record<CalcaneusPointId, CalcaneusMark | null>

/** What one point of a heel carries: the shape of the enthesophyte and its size in millimetres. */
export interface CalcaneusMark {
  enthesophyte: CalcaneusEnthesophyteOption
  /** As typed in the marker, `''` while the doctor has not measured it yet. */
  size: string
}

export const CALCANEUS_SIDES: readonly CalcaneusSide[] = ['right', 'left']

export const CALCANEUS_POINT_KINDS: readonly CalcaneusPointKind[] = ['plantar', 'achilles']

export const CALCANEUS_POINT_IDS: readonly CalcaneusPointId[] = [
  'rightPlantar',
  'rightAchilles',
  'leftPlantar',
  'leftAchilles'
]

const CALCANEUS_POINT_ID: Record<CalcaneusPointKind, Record<CalcaneusSide, CalcaneusPointId>> = {
  plantar: { right: 'rightPlantar', left: 'leftPlantar' },
  achilles: { right: 'rightAchilles', left: 'leftAchilles' }
}

const CALCANEUS_SIDE_GENITIVES: Record<CalcaneusSide, string> = {
  right: 'правой',
  left: 'левой'
}

// A pair of heels needs the plural of the option the marker offers in the singular.
const CALCANEUS_ENTHESOPHYTE_PHRASES: Record<
  CalcaneusEnthesophyteOption,
  { one: string; many: string }
> = {
  'Остроконечный энтезофит': { one: 'остроконечный энтезофит', many: 'остроконечные энтезофиты' },
  'Энтезофит с закругленной верхушкой': {
    one: 'энтезофит с закругленной верхушкой',
    many: 'энтезофиты с закругленной верхушкой'
  }
}

/** Where the enthesis lies; a null side is the sentence about both heels at once. */
function calcaneusLocation(point: CalcaneusPointKind, side: CalcaneusSide | null): string {
  if (point === 'achilles') {
    return side === null
      ? 'По задней поверхности обеих пяточных костей, в области прикрепления ахиллова сухожилия'
      : `По задней поверхности пяточной кости, в области прикрепления ахиллова сухожилия ${
          CALCANEUS_SIDE_GENITIVES[side]
        } пяточной кости`
  }

  return side === null
    ? 'На подошвенной поверхности обеих пяточных костей, в области прикрепления подошвенного апоневроза'
    : `На подошвенной поверхности ${
        CALCANEUS_SIDE_GENITIVES[side]
      } пяточной кости, в области прикрепления подошвенного апоневроза`
}

const sizeClause = (mark: CalcaneusMark): string =>
  mark.size === '' ? '' : ` размерами до ${mark.size} мм`

/** Both heels at once: one size for the pair when they match, otherwise a size per side. */
const pairSizeClause = (right: CalcaneusMark, left: CalcaneusMark): string => {
  if (right.size === '' || left.size === '') return ''
  if (right.size === left.size) return ` размерами до ${right.size} мм`

  return `: справа размерами до ${right.size} мм, слева размерами до ${left.size} мм`
}

/**
 * One sentence per enthesis: both heels marked the same way read as a single sentence about the pair
 * (plural enthesophytes), a heel marked alone is named with its side. The plantar aponeurosis comes
 * before the Achilles tendon, and the right heel before the left one.
 */
export function calcaneusDescription(marks: CalcaneusMarks): string {
  const sentences: string[] = []

  for (const point of CALCANEUS_POINT_KINDS) {
    const right = marks[CALCANEUS_POINT_ID[point].right]
    const left = marks[CALCANEUS_POINT_ID[point].left]

    if (right !== null && left !== null && right.enthesophyte === left.enthesophyte) {
      const phrase = CALCANEUS_ENTHESOPHYTE_PHRASES[right.enthesophyte].many
      sentences.push(
        `${calcaneusLocation(point, null)} определяются ${phrase}${pairSizeClause(right, left)}.`
      )
      continue
    }

    for (const side of CALCANEUS_SIDES) {
      const mark = marks[CALCANEUS_POINT_ID[point][side]]
      if (mark === null) continue

      const phrase = CALCANEUS_ENTHESOPHYTE_PHRASES[mark.enthesophyte].one
      sentences.push(`${calcaneusLocation(point, side)} определяется ${phrase}${sizeClause(mark)}.`)
    }
  }

  return sentences.join('\n')
}
