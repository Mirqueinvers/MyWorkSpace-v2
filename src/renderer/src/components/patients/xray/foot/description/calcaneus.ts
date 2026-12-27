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

export const CALCANEUS_PROJECTION_OPTIONS = [
  'Боковая',
  'Правая в боковой',
  'Левая в боковой'
] as const

export const CALCANEUS_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const

export const CALCANEUS_OSTEOPOROSIS_OPTIONS = ['Не выявлено', 'Диффузный', 'Пятнистый'] as const

export const CALCANEUS_SOFT_TISSUES_OPTIONS = ['Не изменены', 'Изменены'] as const

export type CalcaneusProjection = (typeof CALCANEUS_PROJECTION_OPTIONS)[number]

export type CalcaneusBoneDestruction = (typeof CALCANEUS_BONE_DESTRUCTION_OPTIONS)[number]

export type CalcaneusOsteoporosis = (typeof CALCANEUS_OSTEOPOROSIS_OPTIONS)[number]

export type CalcaneusSoftTissues = (typeof CALCANEUS_SOFT_TISSUES_OPTIONS)[number]

/** What the «Общее» capsule carries: the findings that belong to the whole shot, not to one point. */
export interface CalcaneusGeneralCharacteristics {
  projection: CalcaneusProjection
  boneDestruction: CalcaneusBoneDestruction
  osteoporosis: CalcaneusOsteoporosis
  softTissues: CalcaneusSoftTissues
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
      ? 'По задней поверхности обеих пяточных костей, в области прикрепления ахиллова сухожилия,'
      : `По задней поверхности ${
          CALCANEUS_SIDE_GENITIVES[side]
        } пяточной кости, в области прикрепления ахиллова сухожилия,`
  }

  return side === null
    ? 'На подошвенной поверхности обеих пяточных костей, в области прикрепления подошвенного апоневроза,'
    : `На подошвенной поверхности ${
        CALCANEUS_SIDE_GENITIVES[side]
      } пяточной кости, в области прикрепления подошвенного апоневроза,`
}

const sizeClause = (mark: CalcaneusMark): string =>
  mark.size === '' ? '' : ` размерами до ${mark.size} мм`

/** Both heels at once: one size for the pair when they match, otherwise a size per side. */
const pairSizeClause = (right: CalcaneusMark, left: CalcaneusMark): string => {
  if (right.size === '' || left.size === '') return ''
  if (right.size === left.size) return ` размерами до ${right.size} мм`

  return `: справа размерами до ${right.size} мм, слева размерами до ${left.size} мм`
}

// The side-specific projections describe one heel, so the preamble drops "обеих".
const CALCANEUS_GENERAL_PREAMBLES: Record<CalcaneusProjection, string> = {
  Боковая:
    'На представленных рентгенограммах обеих пяточных костей, выполненных в боковой проекции',
  'Правая в боковой':
    'На представленных рентгенограммах правой пяточной кости, выполненных в боковой проекции',
  'Левая в боковой':
    'На представленных рентгенограммах левой пяточной кости, выполненных в боковой проекции'
}

const CALCANEUS_BONE_DESTRUCTION_CLAUSES: Record<CalcaneusBoneDestruction, string> = {
  'Не выявлены':
    'костно-деструктивных и костно-травматических изменений не выявлено. Форма и размеры пяточных костей не изменены, контуры ровные, кортикальный слой четкий.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const CALCANEUS_OSTEOPOROSIS_PATTERNS: Record<CalcaneusOsteoporosis, string | null> = {
  'Не выявлено': null,
  Диффузный: 'диффузное',
  Пятнистый: 'очаговое'
}

const CALCANEUS_SOFT_TISSUES_SENTENCES: Record<CalcaneusSoftTissues, string> = {
  'Не изменены': 'Окружающие мягкие ткани без рентгенологических особенностей.',
  Изменены: 'Определяются изменения окружающих мягких тканей.'
}

/**
 * One sentence per enthesis: both heels marked the same way read as a single sentence about the pair
 * (plural enthesophytes), a heel marked alone is named with its side. The plantar aponeurosis comes
 * before the Achilles tendon, and the right heel before the left one.
 */
function calcaneusEnthesophyteDescription(marks: CalcaneusMarks): string {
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

/**
 * The whole text of the window: the bone state, the osteoporosis and the enthesophytes of the marked
 * points, with the soft tissues closing it — that clause comes last whatever precedes it.
 */
export function calcaneusDescription(
  marks: CalcaneusMarks,
  general: CalcaneusGeneralCharacteristics
): string {
  const pattern = CALCANEUS_OSTEOPOROSIS_PATTERNS[general.osteoporosis]

  return [
    `${CALCANEUS_GENERAL_PREAMBLES[general.projection]}, ${CALCANEUS_BONE_DESTRUCTION_CLAUSES[general.boneDestruction]}`,
    ...(pattern === null
      ? []
      : [`Определяется ${pattern} снижение плотности костной ткани пяточных костей.`]),
    calcaneusEnthesophyteDescription(marks),
    CALCANEUS_SOFT_TISSUES_SENTENCES[general.softTissues]
  ]
    .filter((part) => part !== '')
    .join('\n')
}
