export const SHOULDER_CYST_SIZES = [
  'Мелкие (до 2 мм)',
  'Средние (2-3 мм)',
  'Крупные (более 3 мм)'
] as const

export type ShoulderCystSize = (typeof SHOULDER_CYST_SIZES)[number]

export type ShoulderCystJoint = 'right' | 'left'

/** The two spots the window marks on every shoulder: the greater tubercle and the head below it. */
export type ShoulderCystArea = 'greaterTubercle' | 'humeralHead'

export interface ShoulderCystPointPlace {
  joint: ShoulderCystJoint
  area: ShoulderCystArea
}

export interface ShoulderCystNote extends ShoulderCystPointPlace {
  size: ShoulderCystSize
}

export type ShoulderCystPointId =
  'rightGreaterTubercle' | 'rightHumeralHead' | 'leftGreaterTubercle' | 'leftHumeralHead'

export type ShoulderCystMarks = Record<ShoulderCystPointId, ShoulderCystSize | null>

export const SHOULDER_CYST_POINT_PLACES: Record<ShoulderCystPointId, ShoulderCystPointPlace> = {
  rightGreaterTubercle: { joint: 'right', area: 'greaterTubercle' },
  rightHumeralHead: { joint: 'right', area: 'humeralHead' },
  leftGreaterTubercle: { joint: 'left', area: 'greaterTubercle' },
  leftHumeralHead: { joint: 'left', area: 'humeralHead' }
}

export const SHOULDER_CYST_POINT_IDS: readonly ShoulderCystPointId[] = [
  'rightGreaterTubercle',
  'rightHumeralHead',
  'leftGreaterTubercle',
  'leftHumeralHead'
]

const SHOULDER_CYST_AREAS: readonly ShoulderCystArea[] = ['greaterTubercle', 'humeralHead']

const SHOULDER_CYST_JOINTS: readonly ShoulderCystJoint[] = ['right', 'left']

const SHOULDER_CYST_SIZE_LABELS: Record<ShoulderCystSize, string> = {
  'Мелкие (до 2 мм)': 'мелкие (до 2 мм)',
  'Средние (2-3 мм)': 'средние (2–3 мм)',
  'Крупные (более 3 мм)': 'крупные (более 3 мм)'
}

// The greater tubercle finding is subcortical by definition, the head cysts are named plainly.
const SHOULDER_CYST_AREA_NOUNS: Record<ShoulderCystArea, string> = {
  greaterTubercle: 'субкортикальные кисты',
  humeralHead: 'кисты'
}

interface ShoulderCystAreaPlace {
  one: Record<ShoulderCystJoint, string>
  both: string
}

const SHOULDER_CYST_AREA_PLACES: Record<ShoulderCystArea, ShoulderCystAreaPlace> = {
  greaterTubercle: {
    one: {
      right: 'в области большого бугорка правой плечевой кости',
      left: 'в области большого бугорка левой плечевой кости'
    },
    both: 'в области больших бугорков обеих плечевых костей'
  },
  humeralHead: {
    one: {
      right: 'в головке правой плечевой кости',
      left: 'в головке левой плечевой кости'
    },
    both: 'в головках обеих плечевых костей'
  }
}

/** A spot marked on both shoulders is named once, in the plural; a lone mark carries its side. */
const areaParts = (notes: readonly ShoulderCystNote[]): string[] =>
  SHOULDER_CYST_AREAS.flatMap((area) => {
    const joints = SHOULDER_CYST_JOINTS.filter((joint) =>
      notes.some((note) => note.joint === joint && note.area === area)
    )
    if (joints.length === 0) return []

    const place = SHOULDER_CYST_AREA_PLACES[area]
    const noun = SHOULDER_CYST_AREA_NOUNS[area]

    return joints.length === SHOULDER_CYST_JOINTS.length
      ? [`${noun} ${place.both}`]
      : joints.map((joint) => `${noun} ${place.one[joint]}`)
  })

export function shoulderCystDescription(notes: readonly ShoulderCystNote[]): string {
  if (notes.length === 0) return ''

  const sizes = SHOULDER_CYST_SIZES.filter((size) => notes.some((note) => note.size === size))

  if (sizes.length === 1) {
    const [size] = sizes
    const parts = areaParts(notes.filter((note) => note.size === size))

    return `Определяются ${SHOULDER_CYST_SIZE_LABELS[size]} ${parts.join(' и ')}.`
  }

  const parts = sizes.map((size) => {
    const places = areaParts(notes.filter((note) => note.size === size))

    return `${SHOULDER_CYST_SIZE_LABELS[size]} ${places.join(' и ')}`
  })

  return `Определяются кисты различного размера: ${parts.join('; ')}.`
}
