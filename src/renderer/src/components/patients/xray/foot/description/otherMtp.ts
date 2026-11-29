import {
  deviationPhrase,
  type FootFirstMtpDeviationDegree,
  type FootFirstMtpDeviationDirection
} from './firstMtp'
import {
  FOOT_TOE_NOUN,
  METATARSAL_HEADS,
  cystsDescription,
  joinParts,
  jointSpaceDescription,
  mergePlaces,
  osteophytesDescription,
  placesGenitive,
  surfacesDescription,
  type FootJointCystNote,
  type FootJointOsteophyteNote,
  type FootJointPlace,
  type FootJointSpaceNote,
  type FootJointSurfaceNote
} from './jointGroup'

/** Where a note of the group sits: one of the II–V toes of one foot. */
export type FootMtpNotePlace = FootJointPlace

export type FootOtherMtpJointSpaceNote = FootJointSpaceNote

export type FootOtherMtpJointSurfaceNote = FootJointSurfaceNote

export type FootOtherMtpOsteophyteNote = FootJointOsteophyteNote

export type FootOtherMtpCystNote = FootJointCystNote

export interface FootOtherMtpDeviationNote extends FootJointPlace {
  direction: FootFirstMtpDeviationDirection | null
  degree: FootFirstMtpDeviationDegree | null
}

export interface FootOtherMtpNotes {
  jointSpace: readonly FootOtherMtpJointSpaceNote[]
  jointSurfaces: readonly FootOtherMtpJointSurfaceNote[]
  osteophytes: readonly FootOtherMtpOsteophyteNote[]
  cysts: readonly FootOtherMtpCystNote[]
  deviations: readonly FootOtherMtpDeviationNote[]
}

export type FootOtherMtpPointId =
  | 'rightSecond'
  | 'rightThird'
  | 'rightFourth'
  | 'rightFifth'
  | 'leftSecond'
  | 'leftThird'
  | 'leftFourth'
  | 'leftFifth'

export const FOOT_OTHER_MTP_POINT_PLACES: Record<FootOtherMtpPointId, FootJointPlace> = {
  rightSecond: { side: 'right', joint: 2 },
  rightThird: { side: 'right', joint: 3 },
  rightFourth: { side: 'right', joint: 4 },
  rightFifth: { side: 'right', joint: 5 },
  leftSecond: { side: 'left', joint: 2 },
  leftThird: { side: 'left', joint: 3 },
  leftFourth: { side: 'left', joint: 4 },
  leftFifth: { side: 'left', joint: 5 }
}

export const FOOT_OTHER_MTP_POINT_IDS: readonly FootOtherMtpPointId[] = [
  'rightSecond',
  'rightThird',
  'rightFourth',
  'rightFifth',
  'leftSecond',
  'leftThird',
  'leftFourth',
  'leftFifth'
]

/** One block for the eight joints, so the heading names the group and every finding its place. */
const LEVEL_LABEL = 'II–V плюснефаланговые и межфаланговые суставы'

/** The interphalangeal joints are not marked yet, so the group always closes with the norm. */
const INTERPHALANGEAL_NORMAL = 'Межфаланговые суставы без патологии.'

/** Direction and degree are two separate picks of the panel, so a note is described by the pair. */
const pairKey = (note: FootOtherMtpDeviationNote): string =>
  `${note.degree ?? ''}|${note.direction ?? ''}`

interface DeviationGroup {
  sample: FootOtherMtpDeviationNote
  notes: FootOtherMtpDeviationNote[]
}

/** Pairs keep the order they are met in, which is the order of the joints on the picture. */
const groupByPair = (notes: readonly FootOtherMtpDeviationNote[]): DeviationGroup[] => {
  const groups: DeviationGroup[] = []

  for (const note of notes) {
    const key = pairKey(note)
    const group = groups.find((candidate) => pairKey(candidate.sample) === key)

    if (group === undefined) groups.push({ sample: note, notes: [note] })
    else group.notes.push(note)
  }

  return groups
}

const deviationDescription = (notes: readonly FootOtherMtpDeviationNote[]): string => {
  const picked = notes.filter((note) => note.direction !== null || note.degree !== null)
  if (picked.length === 0) return ''

  const groups = groupByPair(picked)
  const pairText = ({ sample }: DeviationGroup): string =>
    `${deviationPhrase(sample.direction, sample.degree)} девиация основных фаланг`

  if (groups.length === 1) {
    const places = mergePlaces(FOOT_TOE_NOUN, picked, pairKey, pairKey(groups[0].sample))

    return `Определяется ${pairText(groups[0])} ${placesGenitive(FOOT_TOE_NOUN, places)}.`
  }

  const parts = groups.map((group) => {
    const places = mergePlaces(FOOT_TOE_NOUN, group.notes, pairKey, pairKey(group.sample))

    return `${pairText(group)} ${placesGenitive(FOOT_TOE_NOUN, places)}`
  })

  return `Оси пальцев нарушены: ${joinParts(parts)}.`
}

/**
 * The II–V metatarsophalangeal joints and the interphalangeal ones: one block for the eight joints,
 * worded as the hand window words a level — a finding names the toes it sits in, and the toes read as
 * intervals. The block always closes with the interphalangeal norm, those joints having no markers.
 */
export function footOtherMtpDescription(notes: FootOtherMtpNotes): string {
  const parts = [
    `${LEVEL_LABEL}: ${jointSpaceDescription(FOOT_TOE_NOUN, notes.jointSpace)}`,
    surfacesDescription(FOOT_TOE_NOUN, notes.jointSurfaces)
  ]

  if (notes.osteophytes.length > 0) {
    parts.push(osteophytesDescription(FOOT_TOE_NOUN, notes.osteophytes))
  }
  if (notes.cysts.length > 0) {
    parts.push(cystsDescription(FOOT_TOE_NOUN, notes.cysts, METATARSAL_HEADS))
  }

  const deviation = deviationDescription(notes.deviations)
  if (deviation !== '') parts.push(deviation)

  parts.push(INTERPHALANGEAL_NORMAL)

  return parts.join(' ')
}
