import {
  mergePlaces,
  placesGenitive,
  placesPrepositional,
  type HandJointSpacePointPlace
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

/** A single-joint level lists the finding as a noun phrase: `мелкие (до 0,5 мм) краевые остеофиты`. */
export const handOsteophytePhrase = (size: HandOsteophyteSize): string =>
  `${SIZE_LABELS[size]} краевые остеофиты`

export function handOsteophytesDescription(notes: readonly HandOsteophyteNote[]): string {
  if (notes.length === 0) return HAND_OSTEOPHYTE_NORMAL_DESCRIPTION

  const sizes = HAND_OSTEOPHYTE_OPTIONS.filter((size) => notes.some((note) => note.size === size))

  if (sizes.length === 1) {
    const places = mergePlaces(notes, (note) => note.size, sizes[0])

    return (
      `По краям суставных поверхностей ${placesGenitive(places, 'обеих кистей')} ` +
      `определяются ${SIZE_LABELS[sizes[0]]} остеофиты.`
    )
  }

  const sizeParts = sizes.map((size) => {
    const places = mergePlaces(notes, (note) => note.size, size)

    return `${SIZE_LABELS[size]} — ${placesPrepositional(places, 'обеих кистей')}`
  })

  return (
    'По краям суставных поверхностей определяются остеофиты различной величины: ' +
    `${sizeParts.join('; ')}.`
  )
}
