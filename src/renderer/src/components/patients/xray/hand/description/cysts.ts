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

/** The cyst sits in the head of the bone below the joint, so it follows the joint level. */
const LEVEL_BONE_HEADS: Record<HandJointLevel, { singular: string; plural: string }> = {
  ДМФС: { singular: 'средней фаланги', plural: 'средних фаланг' },
  ПМФС: { singular: 'основной фаланги', plural: 'основных фаланг' },
  ПФС: { singular: 'пястной кости', plural: 'пястных костей' },
  'МФС I': { singular: 'основной фаланги', plural: 'основных фаланг' }
}

/** One marked joint reads `в головке средней фаланги II пальца`, several `в головках … пальцев`. */
const boneHeadsText = (level: HandJointLevel, places: readonly HandPlace[]): string => {
  const heads = LEVEL_BONE_HEADS[level]
  const oneJoint =
    places.length === 1 && places[0].hands.length === 1 && places[0].fingers.length === 1

  return oneJoint ? `в головке ${heads.singular}` : `в головках ${heads.plural}`
}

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
      `${boneHeadsText(level, places)} ${placesGenitive(places, 'обоих кистей')}.`
    )
  }

  const sizeParts = sizes.map((size) => {
    const places = mergePlaces(notes, (note) => note.size, size)

    return `${SIZE_LABELS[size]} — ${placesPrepositional(places, 'обоих кистей')}`
  })

  // Two sizes need at least two marked joints, so this sentence always stays plural.
  return (
    'Определяются субхондральные очаги кистовидной перестройки различного размера ' +
    `в головках ${LEVEL_BONE_HEADS[level].plural}: ${sizeParts.join('; ')}.`
  )
}
