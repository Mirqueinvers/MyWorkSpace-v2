import {
  HAND_GENITIVES,
  HAND_SIDES,
  fingerLevels,
  handPlaceText,
  joinParts,
  mergePlaces,
  type HandJointSpacePointPlace,
  type HandPlace
} from './jointSpace'

export const HAND_OSTEOPHYTE_OPTIONS = [
  'Мелкие (до 0.5 мм)',
  'Умеренные (до 1-1.5 мм)',
  'Крупные (до 2-2.5 мм)',
  'Массивные, деформирующие (3 мм и более)'
] as const

export type HandOsteophyteSize = (typeof HAND_OSTEOPHYTE_OPTIONS)[number]

export const HAND_OSTEOPHYTE_NORMAL_DESCRIPTION =
  'По краям суставных поверхностей остеофиты не определяются.'

const SIZE_LABELS: Record<HandOsteophyteSize, string> = {
  'Мелкие (до 0.5 мм)': 'мелкие (до 0,5 мм)',
  'Умеренные (до 1-1.5 мм)': 'умеренные (до 1–1,5 мм)',
  'Крупные (до 2-2.5 мм)': 'крупные (до 2–2,5 мм)',
  'Массивные, деформирующие (3 мм и более)': 'массивные, деформирующие (3 мм и более)'
}

export interface HandOsteophyteNote extends HandJointSpacePointPlace {
  size: HandOsteophyteSize
}

const handsGenitive = (place: HandPlace): string =>
  place.hands.length === HAND_SIDES.length
    ? 'обеих кистей'
    : `${HAND_GENITIVES[place.hands[0]]} кисти`

// A size covering both hands names «кистей» once, after both places:
// `в IV–V пальцах правой и III–IV пальцах левой кистей`.
const bothHandsGenitive = (places: readonly HandPlace[]): string =>
  `${joinParts(
    places.map(
      (place) => `${fingerLevels(place.fingers)} пальцев ${HAND_GENITIVES[place.hands[0]]}`
    )
  )} кистей`

/** `II–V пальцев обеих кистей`, `II–IV пальцев правой и III–V пальцев левой кистей` */
const placesGenitive = (places: readonly HandPlace[]): string => {
  if (places.length > 1) return bothHandsGenitive(places)

  const [place] = places
  const fingers = place.fingers.length === 1 && place.hands.length === 1 ? 'пальца' : 'пальцев'

  return `${fingerLevels(place.fingers)} ${fingers} ${handsGenitive(place)}`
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

export function handOsteophytesDescription(notes: readonly HandOsteophyteNote[]): string {
  if (notes.length === 0) return HAND_OSTEOPHYTE_NORMAL_DESCRIPTION

  const sizes = HAND_OSTEOPHYTE_OPTIONS.filter((size) => notes.some((note) => note.size === size))

  if (sizes.length === 1) {
    const places = mergePlaces(notes, (note) => note.size, sizes[0])

    return (
      `По краям суставных поверхностей ${placesGenitive(places)} ` +
      `определяются ${SIZE_LABELS[sizes[0]]} остеофиты.`
    )
  }

  const sizeParts = sizes.map((size) => {
    const places = mergePlaces(notes, (note) => note.size, size)

    return `${SIZE_LABELS[size]} — ${placesPrepositional(places)}`
  })

  return (
    'По краям суставных поверхностей определяются остеофиты различной величины: ' +
    `${sizeParts.join('; ')}.`
  )
}
