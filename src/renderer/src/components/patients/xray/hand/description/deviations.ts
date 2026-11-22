import { mergePlaces, placesGenitive, type HandJointSpacePointPlace } from './jointSpace'

export const HAND_DEVIATION_DIRECTIONS = ['Ульнарная', 'Радиальная'] as const

export type HandDeviationDirection = (typeof HAND_DEVIATION_DIRECTIONS)[number]

export const HAND_DEVIATION_DEGREES = ['Легкая', 'Умеренная', 'Выраженная'] as const

export type HandDeviationDegree = (typeof HAND_DEVIATION_DEGREES)[number]

const DIRECTION_LABELS: Record<HandDeviationDirection, string> = {
  Ульнарная: 'ульнарная',
  Радиальная: 'радиальная'
}

const DEGREE_LABELS: Record<HandDeviationDegree, string> = {
  Легкая: 'легкая',
  Умеренная: 'умеренная',
  Выраженная: 'выраженная'
}

export interface HandDeviationNote extends HandJointSpacePointPlace {
  direction: HandDeviationDirection | null
  degree: HandDeviationDegree | null
}

/** Direction and degree are two separate picks of the marker, so a note is described by the pair. */
const pairKey = (note: HandDeviationNote): string => `${note.degree ?? ''}|${note.direction ?? ''}`

export function handDeviationsDescription(notes: readonly HandDeviationNote[]): string {
  const picked = notes.filter((note) => note.degree !== null || note.direction !== null)
  if (picked.length === 0) return ''

  // Pairs keep the order they are met in, which is the order of the joints in the picture.
  const pairs = new Map<string, HandDeviationNote>()
  for (const note of picked) {
    if (!pairs.has(pairKey(note))) pairs.set(pairKey(note), note)
  }

  const phrases = [...pairs].map(([key, sample]) => {
    const places = mergePlaces(picked, pairKey, key)
    const phalanxes = places.reduce(
      (total, place) => total + place.fingers.length * place.hands.length,
      0
    )

    const labels = [
      sample.degree === null ? null : DEGREE_LABELS[sample.degree],
      sample.direction === null ? null : DIRECTION_LABELS[sample.direction]
    ].filter((label) => label !== null)

    return (
      `${labels.join(' ')} девиация ` +
      `${phalanxes === 1 ? 'дистальной фаланги' : 'дистальных фаланг'} ` +
      placesGenitive(places, 'обеих кистей')
    )
  })

  return `Определяется ${phrases.join('; определяется ')}.`
}
