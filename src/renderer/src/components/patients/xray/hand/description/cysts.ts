import {
  HAND_GENITIVES,
  fingerLevels,
  handPlaceText,
  joinParts,
  mergePlaces,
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

/** `в II–V пальцах обеих кистей`, `в II–III пальцах правой и IV–V пальцах левой кистей` */
const placesPrepositional = (places: readonly HandPlace[]): string =>
  places.length === 1
    ? handPlaceText(places[0], 0, 'обеих кистей')
    : `в ${joinParts(
        places.map(
          (place) => `${fingerLevels(place.fingers)} пальцах ${HAND_GENITIVES[place.hands[0]]}`
        )
      )} кистей`

export function handCystsDescription(notes: readonly HandCystNote[]): string {
  if (notes.length === 0) return HAND_CYST_NORMAL_DESCRIPTION

  const sizes = HAND_CYST_OPTIONS.filter((size) => notes.some((note) => note.size === size))

  const sizeParts = sizes.map((size) => {
    const places = mergePlaces(notes, (note) => note.size, size)

    return `${SIZE_LABELS[size]} — ${placesPrepositional(places)}`
  })

  const stem =
    sizes.length === 1
      ? 'Определяются субхондральные очаги кистовидной перестройки'
      : 'Определяются субхондральные очаги кистовидной перестройки различной величины'

  return `${stem}: ${sizeParts.join('; ')}.`
}
