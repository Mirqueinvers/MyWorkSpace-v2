import {
  FOOT_TARSOMETATARSAL_NOUN,
  jointCystsDescription,
  jointSpaceDescription,
  osteophytesDescription,
  surfacesDescription,
  type FootJointCystNote,
  type FootJointOsteophyteNote,
  type FootJointPlace,
  type FootJointSpaceNote,
  type FootJointSurfaceNote
} from './jointGroup'

/** Where a note of the group sits: one of the five tarsometatarsal joints of one foot. */
export type FootLisfrancNotePlace = FootJointPlace

export type FootLisfrancJointSpaceNote = FootJointSpaceNote

export type FootLisfrancJointSurfaceNote = FootJointSurfaceNote

export type FootLisfrancOsteophyteNote = FootJointOsteophyteNote

export type FootLisfrancCystNote = FootJointCystNote

/** No deviation: these joints carry no phalanges, so the panel offers the four remaining sections. */
export interface FootLisfrancNotes {
  jointSpace: readonly FootLisfrancJointSpaceNote[]
  jointSurfaces: readonly FootLisfrancJointSurfaceNote[]
  osteophytes: readonly FootLisfrancOsteophyteNote[]
  cysts: readonly FootLisfrancCystNote[]
}

export type FootLisfrancPointId =
  | 'rightFirst'
  | 'rightSecond'
  | 'rightThird'
  | 'rightFourth'
  | 'rightFifth'
  | 'leftFirst'
  | 'leftSecond'
  | 'leftThird'
  | 'leftFourth'
  | 'leftFifth'

export const FOOT_LISFRANC_POINT_PLACES: Record<FootLisfrancPointId, FootJointPlace> = {
  rightFirst: { side: 'right', joint: 1 },
  rightSecond: { side: 'right', joint: 2 },
  rightThird: { side: 'right', joint: 3 },
  rightFourth: { side: 'right', joint: 4 },
  rightFifth: { side: 'right', joint: 5 },
  leftFirst: { side: 'left', joint: 1 },
  leftSecond: { side: 'left', joint: 2 },
  leftThird: { side: 'left', joint: 3 },
  leftFourth: { side: 'left', joint: 4 },
  leftFifth: { side: 'left', joint: 5 }
}

export const FOOT_LISFRANC_POINT_IDS: readonly FootLisfrancPointId[] = [
  'rightFirst',
  'rightSecond',
  'rightThird',
  'rightFourth',
  'rightFifth',
  'leftFirst',
  'leftSecond',
  'leftThird',
  'leftFourth',
  'leftFifth'
]

const LEVEL_LABEL = 'Сустав Лисфранка (предплюсне-плюсневые суставы)'

/**
 * The ten tarsometatarsal joints: one block for both feet, worded as the II–V metatarsophalangeal
 * group is — a finding names the joint it sits in, and the joints read as intervals.
 */
export function footLisfrancDescription(notes: FootLisfrancNotes): string {
  const parts = [
    `${LEVEL_LABEL}: ${jointSpaceDescription(FOOT_TARSOMETATARSAL_NOUN, notes.jointSpace)}`,
    surfacesDescription(FOOT_TARSOMETATARSAL_NOUN, notes.jointSurfaces)
  ]

  if (notes.osteophytes.length > 0) {
    parts.push(osteophytesDescription(FOOT_TARSOMETATARSAL_NOUN, notes.osteophytes))
  }
  if (notes.cysts.length > 0) {
    parts.push(jointCystsDescription(FOOT_TARSOMETATARSAL_NOUN, notes.cysts))
  }

  return parts.join(' ')
}
