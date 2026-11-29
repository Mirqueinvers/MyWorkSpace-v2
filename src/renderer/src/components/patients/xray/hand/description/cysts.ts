import {
  mergePlaces,
  placesGenitive,
  placesPrepositional,
  type HandJointLevel,
  type HandJointSpacePointPlace,
  type HandPlace
} from './jointSpace'

export const HAND_CYST_OPTIONS = [
  'Мелкие (до 2 мм)',
  'Средние (2-3 мм)',
  'Крупные (более 3 мм)'
] as const

export type HandCystSize = (typeof HAND_CYST_OPTIONS)[number]

export const HAND_CYST_NORMAL_DESCRIPTION =
  'Субхондральные очаги кистовидной перестройки не определяются.'

const SIZE_LABELS: Record<HandCystSize, string> = {
  'Мелкие (до 2 мм)': 'мелкие (до 2 мм)',
  'Средние (2-3 мм)': 'средние (2–3 мм)',
  'Крупные (более 3 мм)': 'крупные (более 3 мм)'
}

export interface HandCystNote extends HandJointSpacePointPlace {
  size: HandCystSize
}

/**
 * The cyst sits in the head of the bone below the joint, so the phrase follows the joint level — but
 * the thumb's carpometacarpal joint has the trapezium above it, and the trapezium has no head.
 */
const LEVEL_BONE_TEXT: Record<HandJointLevel, { singular: string; plural: string }> = {
  ДМФС: { singular: 'в головке средней фаланги', plural: 'в головках средних фаланг' },
  ПМФС: { singular: 'в головке основной фаланги', plural: 'в головках основных фаланг' },
  ПФС: { singular: 'в головке пястной кости', plural: 'в головках пястных костей' },
  'МФС I': { singular: 'в головке основной фаланги', plural: 'в головках основных фаланг' },
  'ЗПС I': { singular: 'в кости-трапеции', plural: 'в костях-трапециях' }
}

/** One marked joint reads `в головке средней фаланги II пальца`, several `в головках … пальцев`. */
const boneText = (level: HandJointLevel, places: readonly HandPlace[]): string => {
  const oneJoint =
    places.length === 1 && places[0].hands.length === 1 && places[0].fingers.length === 1

  return oneJoint ? LEVEL_BONE_TEXT[level].singular : LEVEL_BONE_TEXT[level].plural
}

/** A single-joint level lists the finding as a noun phrase, the bone named without the finger. */
export const handCystPhrase = (size: HandCystSize, level: HandJointLevel): string =>
  `${SIZE_LABELS[size]} субхондральные очаги кистовидной перестройки ` +
  LEVEL_BONE_TEXT[level].singular

export function handCystsDescription(
  notes: readonly HandCystNote[],
  level: HandJointLevel
): string {
  if (notes.length === 0) return HAND_CYST_NORMAL_DESCRIPTION

  const sizes = HAND_CYST_OPTIONS.filter((size) => notes.some((note) => note.size === size))

  if (sizes.length === 1) {
    const places = mergePlaces(notes, (note) => note.size, sizes[0])

    return (
      `Определяются ${SIZE_LABELS[sizes[0]]} субхондральные очаги кистовидной перестройки ` +
      `${boneText(level, places)} ${placesGenitive(places, 'обоих кистей')}.`
    )
  }

  const sizeParts = sizes.map((size) => {
    const places = mergePlaces(notes, (note) => note.size, size)

    return `${SIZE_LABELS[size]} — ${placesPrepositional(places, 'обоих кистей')}`
  })

  // Two sizes need at least two marked joints, so this sentence always stays plural.
  return (
    'Определяются субхондральные очаги кистовидной перестройки различного размера ' +
    `${LEVEL_BONE_TEXT[level].plural}: ${sizeParts.join('; ')}.`
  )
}
