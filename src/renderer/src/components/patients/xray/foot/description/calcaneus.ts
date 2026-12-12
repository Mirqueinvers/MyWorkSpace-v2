export const CALCANEUS_ENTHESOPHYTE_OPTIONS = [
  'Остроконечный энтезофит',
  'Энтезофит с закругленной верхушкой'
] as const

export type CalcaneusEnthesophyteOption = (typeof CALCANEUS_ENTHESOPHYTE_OPTIONS)[number]

export type CalcaneusSide = 'right' | 'left'

/** The two entheses of the heel: the plantar ligament of the sole and the Achilles tendon behind. */
export type CalcaneusPointKind = 'plantar' | 'achilles'

export type CalcaneusPointId = 'rightPlantar' | 'rightAchilles' | 'leftPlantar' | 'leftAchilles'

export interface CalcaneusPointPlace {
  side: CalcaneusSide
  point: CalcaneusPointKind
}

export type CalcaneusMarks = Record<CalcaneusPointId, CalcaneusEnthesophyteOption | null>

export const CALCANEUS_POINT_IDS: readonly CalcaneusPointId[] = [
  'rightPlantar',
  'rightAchilles',
  'leftPlantar',
  'leftAchilles'
]

export const CALCANEUS_POINT_PLACES: Record<CalcaneusPointId, CalcaneusPointPlace> = {
  rightPlantar: { side: 'right', point: 'plantar' },
  rightAchilles: { side: 'right', point: 'achilles' },
  leftPlantar: { side: 'left', point: 'plantar' },
  leftAchilles: { side: 'left', point: 'achilles' }
}

const CALCANEUS_SIDE_GENITIVES: Record<CalcaneusSide, string> = {
  right: 'правой',
  left: 'левой'
}

const CALCANEUS_ENTHESOPHYTE_PHRASES: Record<CalcaneusEnthesophyteOption, string> = {
  'Остроконечный энтезофит': 'остроконечный энтезофит',
  'Энтезофит с закругленной верхушкой': 'энтезофит с закругленной верхушкой'
}

function calcaneusLocation(place: CalcaneusPointPlace): string {
  const bone = `${CALCANEUS_SIDE_GENITIVES[place.side]} пяточной кости`

  return place.point === 'plantar'
    ? `На подошвенной поверхности ${bone}, в области прикрепления плантарной связки`
    : `По задней поверхности пяточной кости, в области прикрепления ахиллова сухожилия ${bone}`
}

/** One sentence per marked enthesis, the right heel first. */
export function calcaneusDescription(marks: CalcaneusMarks): string {
  return CALCANEUS_POINT_IDS.flatMap((point) => {
    const enthesophyte = marks[point]
    if (enthesophyte === null) return []

    const location = calcaneusLocation(CALCANEUS_POINT_PLACES[point])
    return [`${location} определяется ${CALCANEUS_ENTHESOPHYTE_PHRASES[enthesophyte]}.`]
  }).join('\n')
}
