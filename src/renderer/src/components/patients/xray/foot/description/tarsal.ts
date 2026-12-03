import {
  FOOT_TARSAL_NOUN,
  jointCystsDescription,
  jointSpaceDescription,
  osteophytesDescription,
  surfacesDescription,
  type FootJointCystNote,
  type FootJointOsteophyteNote,
  type FootJointPlace,
  type FootJointSpaceNote,
  type FootJointSurfaceNote,
  type FootTarsalJoint
} from './jointGroup'

/** Where a note of the group sits: one of the two hindfoot joints of one foot. */
export type FootTarsalNotePlace = FootJointPlace<FootTarsalJoint>

export type FootTarsalJointSpaceNote = FootJointSpaceNote<FootTarsalJoint>

export type FootTarsalJointSurfaceNote = FootJointSurfaceNote<FootTarsalJoint>

export type FootTarsalOsteophyteNote = FootJointOsteophyteNote<FootTarsalJoint>

export type FootTarsalCystNote = FootJointCystNote<FootTarsalJoint>

/** No deviation: these joints carry no phalanges, so the panel offers the four remaining sections. */
export interface FootTarsalNotes {
  jointSpace: readonly FootTarsalJointSpaceNote[]
  jointSurfaces: readonly FootTarsalJointSurfaceNote[]
  osteophytes: readonly FootTarsalOsteophyteNote[]
  cysts: readonly FootTarsalCystNote[]
}

export type FootTarsalPointId =
  'rightTalonavicular' | 'rightCalcaneocuboid' | 'leftTalonavicular' | 'leftCalcaneocuboid'

export const FOOT_TARSAL_POINT_PLACES: Record<FootTarsalPointId, FootTarsalNotePlace> = {
  rightTalonavicular: { side: 'right', joint: 'talonavicular' },
  rightCalcaneocuboid: { side: 'right', joint: 'calcaneocuboid' },
  leftTalonavicular: { side: 'left', joint: 'talonavicular' },
  leftCalcaneocuboid: { side: 'left', joint: 'calcaneocuboid' }
}

export const FOOT_TARSAL_POINT_IDS: readonly FootTarsalPointId[] = [
  'rightTalonavicular',
  'rightCalcaneocuboid',
  'leftTalonavicular',
  'leftCalcaneocuboid'
]

const LEVEL_LABEL = 'Суставы предплюсны'

/**
 * The four hindfoot joints: one block for both feet, worded as the Lisfranc group is — a finding names
 * the joint it sits in, and the two joints of a foot read as one list. Their names take the genitive,
 * so the head noun stays «сустава»/«суставов».
 */
export function footTarsalDescription(notes: FootTarsalNotes): string {
  const parts = [
    `${LEVEL_LABEL}: ${jointSpaceDescription(FOOT_TARSAL_NOUN, notes.jointSpace)}`,
    surfacesDescription(FOOT_TARSAL_NOUN, notes.jointSurfaces)
  ]

  if (notes.osteophytes.length > 0) {
    parts.push(osteophytesDescription(FOOT_TARSAL_NOUN, notes.osteophytes))
  }
  if (notes.cysts.length > 0) {
    parts.push(jointCystsDescription(FOOT_TARSAL_NOUN, notes.cysts))
  }

  return parts.join(' ')
}
