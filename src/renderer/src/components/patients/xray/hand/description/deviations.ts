import {
  HAND_GENITIVES,
  HAND_SIDES,
  fingerLevels,
  joinParts,
  mergePlaces,
  placesGenitive,
  type HandFinger,
  type HandJointLevel,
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

/**
 * The phalanx below the joint deviates: distal at ДМФС and the thumb, middle at ПМФС, proximal at
 * ПФС — at the thumb's carpometacarpal joint it is the metacarpal bone itself.
 */
const LEVEL_PHALANX: Record<HandJointLevel, { singular: string; plural: string }> = {
  ДМФС: { singular: 'дистальной фаланги', plural: 'дистальных фаланг' },
  ПМФС: { singular: 'средней фаланги', plural: 'средних фаланг' },
  ПФС: { singular: 'основной фаланги', plural: 'основных фаланг' },
  'МФС I': { singular: 'дистальной фаланги', plural: 'дистальных фаланг' },
  'ЗПС I': { singular: 'пястной кости', plural: 'пястных костей' }
}

/** `дистальной фаланги V пальца`, `основных фаланг II–III пальцев`: the finger number decides. */
const phalanxText = (level: HandJointLevel, fingers: readonly HandFinger[]): string =>
  `${
    fingers.length === 1 ? LEVEL_PHALANX[level].singular : LEVEL_PHALANX[level].plural
  } ${fingerLevels(fingers)} ${fingers.length === 1 ? 'пальца' : 'пальцев'}`

/** A single-joint level lists the finding as a noun phrase, the bone named without the finger. */
export const handDeviationPhrase = (note: HandDeviationNote, level: HandJointLevel): string =>
  `${pairLabel(note)} девиация ${LEVEL_PHALANX[level].singular}`

/** A deviation marked on symmetric joints names both hands instead of «обеих кистей». */
const handsGenitive = (hands: readonly HandSide[]): string =>
  hands.length === HAND_SIDES.length ? 'правой и левой кистей' : `${HAND_GENITIVES[hands[0]]} кисти`

const deviationPlacesText = (level: HandJointLevel, places: readonly HandPlace[]): string =>
  places.length === 1
    ? `${phalanxText(level, places[0].fingers)} ${handsGenitive(places[0].hands)}`
    : // Two places are always the multi-place branch: the shared formatter names each hand itself.
      `${LEVEL_PHALANX[level].plural} ${placesGenitive(places, 'обеих кистей')}`

const findingsText = (level: HandJointLevel, notes: readonly HandDeviationNote[]): string =>
  joinParts(
    groupByPair(notes).map(
      ({ sample, notes: groupNotes }) =>
        `${pairLabel(sample)} девиация ${phalanxText(
          level,
          groupNotes.map((note) => note.finger)
        )}`
    )
  )

export function handDeviationsDescription(
  notes: readonly HandDeviationNote[],
  level: HandJointLevel
): string {
  const picked = notes.filter((note) => note.degree !== null || note.direction !== null)
  if (picked.length === 0) return ''

  const groups = groupByPair(picked)

  if (groups.length === 1) {
    const places = mergePlaces(picked, pairKey, pairKey(groups[0].sample))

    return `Определяется ${pairLabel(groups[0].sample)} девиация ${deviationPlacesText(
      level,
      places
    )}.`
  }

  const handParts = HAND_SIDES.flatMap((hand) => {
    const handNotes = picked.filter((note) => note.hand === hand)
    return handNotes.length === 0 ? [] : [{ hand, text: findingsText(level, handNotes) }]
  }).map(({ hand, text }, index) =>
    index === 0
      ? `на ${HAND_GENITIVES[hand]} кисти определяется ${text}`
      : `на ${HAND_GENITIVES[hand]} кисти — ${text}`
  )

  return `Оси пальцев нарушены асимметрично: ${handParts.join('; ')}.`
}
