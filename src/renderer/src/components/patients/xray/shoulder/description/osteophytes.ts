export const SHOULDER_OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Массивные (3-5 мм)'
] as const

export type ShoulderOsteophyteSize = (typeof SHOULDER_OSTEOPHYTE_SIZES)[number]

export type ShoulderOsteophyteJoint = 'right' | 'left'

/** The two edges the window marks on every shoulder: the lower glenoid rim and the head edge below it. */
export type ShoulderOsteophyteArea = 'glenoidLowerEdge' | 'humeralHeadLowerMedial'

export interface ShoulderOsteophytePointPlace {
  joint: ShoulderOsteophyteJoint
  area: ShoulderOsteophyteArea
}

export interface ShoulderOsteophyteNote extends ShoulderOsteophytePointPlace {
  size: ShoulderOsteophyteSize
}

export type ShoulderOsteophytePointId =
  | 'rightGlenoidLowerEdge'
  | 'rightHumeralHeadLowerMedial'
  | 'leftGlenoidLowerEdge'
  | 'leftHumeralHeadLowerMedial'

export type ShoulderOsteophyteMarks = Record<
  ShoulderOsteophytePointId,
  ShoulderOsteophyteSize | null
>

export const SHOULDER_OSTEOPHYTE_POINT_PLACES: Record<
  ShoulderOsteophytePointId,
  ShoulderOsteophytePointPlace
> = {
  rightGlenoidLowerEdge: { joint: 'right', area: 'glenoidLowerEdge' },
  rightHumeralHeadLowerMedial: { joint: 'right', area: 'humeralHeadLowerMedial' },
  leftGlenoidLowerEdge: { joint: 'left', area: 'glenoidLowerEdge' },
  leftHumeralHeadLowerMedial: { joint: 'left', area: 'humeralHeadLowerMedial' }
}

export const SHOULDER_OSTEOPHYTE_POINT_IDS: readonly ShoulderOsteophytePointId[] = [
  'rightGlenoidLowerEdge',
  'rightHumeralHeadLowerMedial',
  'leftGlenoidLowerEdge',
  'leftHumeralHeadLowerMedial'
]

const SHOULDER_OSTEOPHYTE_AREAS: readonly ShoulderOsteophyteArea[] = [
  'glenoidLowerEdge',
  'humeralHeadLowerMedial'
]

const SHOULDER_OSTEOPHYTE_JOINTS: readonly ShoulderOsteophyteJoint[] = ['right', 'left']

const SHOULDER_OSTEOPHYTE_SIZE_LABELS: Record<ShoulderOsteophyteSize, string> = {
  'Начальные (до 1 мм)': 'начальные (до 1 мм)',
  'Мелкие (1-2 мм)': 'мелкие (1–2 мм)',
  'Умеренные (2-3 мм)': 'умеренные (2–3 мм)',
  'Массивные (3-5 мм)': 'массивные (3–5 мм)'
}

interface ShoulderOsteophyteAreaPlace {
  one: Record<ShoulderOsteophyteJoint, string>
  both: string
}

const SHOULDER_OSTEOPHYTE_AREA_PLACES: Record<ShoulderOsteophyteArea, ShoulderOsteophyteAreaPlace> =
  {
    glenoidLowerEdge: {
      one: {
        right: 'по нижнему краю суставной впадины лопатки правого плечевого сустава',
        left: 'по нижнему краю суставной впадины лопатки левого плечевого сустава'
      },
      both: 'по нижним краям суставных впадин обеих лопаток'
    },
    humeralHeadLowerMedial: {
      one: {
        right: 'по нижне-медиальному краю головки правой плечевой кости',
        left: 'по нижне-медиальному краю головки левой плечевой кости'
      },
      both: 'по нижне-медиальным краям головок обеих плечевых костей'
    }
  }

/** An edge marked on both shoulders is named once, in the plural; a lone mark carries its side. */
const areaParts = (notes: readonly ShoulderOsteophyteNote[]): string[] =>
  SHOULDER_OSTEOPHYTE_AREAS.flatMap((area) => {
    const joints = SHOULDER_OSTEOPHYTE_JOINTS.filter((joint) =>
      notes.some((note) => note.joint === joint && note.area === area)
    )
    if (joints.length === 0) return []

    const place = SHOULDER_OSTEOPHYTE_AREA_PLACES[area]

    return joints.length === SHOULDER_OSTEOPHYTE_JOINTS.length
      ? [place.both]
      : joints.map((joint) => place.one[joint])
  })

export function shoulderOsteophyteDescription(notes: readonly ShoulderOsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const sizes = SHOULDER_OSTEOPHYTE_SIZES.filter((size) => notes.some((note) => note.size === size))

  if (sizes.length === 1) {
    const [size] = sizes
    const parts = areaParts(notes.filter((note) => note.size === size))

    return `Определяются ${SHOULDER_OSTEOPHYTE_SIZE_LABELS[size]} краевые остеофиты ${parts.join(' и ')}.`
  }

  const parts = sizes.map((size) => {
    const places = areaParts(notes.filter((note) => note.size === size))

    return `${SHOULDER_OSTEOPHYTE_SIZE_LABELS[size]} ${places.join(' и ')}`
  })

  return `Определяются краевые остеофиты различного размера: ${parts.join('; ')}.`
}
