import {
  HAND_GENITIVES,
  HAND_SIDES,
  fingerLevels,
  joinParts,
  mergePlaces,
  placesGenitive,
  type HandFinger,
  type HandJointSpacePointPlace,
  type HandPlace,
  type HandSide
} from './jointSpace'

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

const pairLabel = (note: HandDeviationNote): string =>
  [
    note.degree === null ? null : DEGREE_LABELS[note.degree],
    note.direction === null ? null : DIRECTION_LABELS[note.direction]
  ]
    .filter((label) => label !== null)
    .join(' ')

interface DeviationGroup {
  sample: HandDeviationNote
  notes: HandDeviationNote[]
}

/** Pairs keep the order they are met in, which is the order of the joints in the picture. */
const groupByPair = (notes: readonly HandDeviationNote[]): DeviationGroup[] => {
  const groups: DeviationGroup[] = []

  for (const note of notes) {
    const key = pairKey(note)
    const group = groups.find((candidate) => pairKey(candidate.sample) === key)

    if (group === undefined) groups.push({ sample: note, notes: [note] })
    else group.notes.push(note)
  }

  return groups
}

/** `дистальной фаланги V пальца`, `дистальных фаланг II–III пальцев`: the finger number decides. */
const phalanxText = (fingers: readonly HandFinger[]): string =>
  `${
    fingers.length === 1 ? 'дистальной фаланги' : 'дистальных фаланг'
  } ${fingerLevels(fingers)} ${fingers.length === 1 ? 'пальца' : 'пальцев'}`

/** A deviation marked on symmetric joints names both hands instead of «обеих кистей». */
const handsGenitive = (hands: readonly HandSide[]): string =>
  hands.length === HAND_SIDES.length ? 'правой и левой кистей' : `${HAND_GENITIVES[hands[0]]} кисти`

const deviationPlacesText = (places: readonly HandPlace[]): string =>
  places.length === 1
    ? `${phalanxText(places[0].fingers)} ${handsGenitive(places[0].hands)}`
    : // Two places are always the multi-place branch: the shared formatter names each hand itself.
      `дистальных фаланг ${placesGenitive(places, 'обеих кистей')}`

const findingsText = (notes: readonly HandDeviationNote[]): string =>
  joinParts(
    groupByPair(notes).map(
      ({ sample, notes: groupNotes }) =>
        `${pairLabel(sample)} девиация ${phalanxText(groupNotes.map((note) => note.finger))}`
    )
  )

export function handDeviationsDescription(notes: readonly HandDeviationNote[]): string {
  const picked = notes.filter((note) => note.degree !== null || note.direction !== null)
  if (picked.length === 0) return ''

  const groups = groupByPair(picked)

  if (groups.length === 1) {
    const places = mergePlaces(picked, pairKey, pairKey(groups[0].sample))

    return `Определяется ${pairLabel(groups[0].sample)} девиация ${deviationPlacesText(places)}.`
  }

  const handParts = HAND_SIDES.flatMap((hand) => {
    const handNotes = picked.filter((note) => note.hand === hand)
    return handNotes.length === 0 ? [] : [{ hand, text: findingsText(handNotes) }]
  }).map(({ hand, text }, index) =>
    index === 0
      ? `на ${HAND_GENITIVES[hand]} кисти определяется ${text}`
      : `на ${HAND_GENITIVES[hand]} кисти — ${text}`
  )

  return `Оси пальцев нарушены асимметрично: ${handParts.join('; ')}.`
}
