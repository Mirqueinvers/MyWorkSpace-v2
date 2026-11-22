import {
  mergePlaces,
  placesGenitive,
  placesPrepositional,
  type HandJointSpacePointPlace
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

export function handCystsDescription(notes: readonly HandCystNote[]): string {
  if (notes.length === 0) return HAND_CYST_NORMAL_DESCRIPTION

  const sizes = HAND_CYST_OPTIONS.filter((size) => notes.some((note) => note.size === size))

  if (sizes.length === 1) {
    const places = mergePlaces(notes, (note) => note.size, sizes[0])

    return (
      'Определяются субхондральные очаги кистовидной перестройки ' +
      `в головках основных фаланг ${placesGenitive(places, 'обоих кистей')}.`
    )
  }

  const sizeParts = sizes.map((size) => {
    const places = mergePlaces(notes, (note) => note.size, size)

    return `${SIZE_LABELS[size]} — ${placesPrepositional(places, 'обоих кистей')}`
  })

  return (
    'Определяются субхондральные очаги кистовидной перестройки различного размера ' +
    `в головках основных фаланг: ${sizeParts.join('; ')}.`
  )
}
