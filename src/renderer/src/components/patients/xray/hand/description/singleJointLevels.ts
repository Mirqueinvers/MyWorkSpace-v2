import { handCystPhrase, type HandCystNote } from './cysts'
import { handDeviationPhrase, type HandDeviationNote } from './deviations'
import {
  HAND_SIDES,
  handJointLevelLabel,
  handJointSpaceSingularPhrase,
  joinParts,
  type HandJointLevel,
  type HandJointSpacePointNote,
  type HandSide
} from './jointSpace'
import { handJointSurfacePhrase, type HandJointSurfaceNote } from './jointSurfaces'
import { handLevelNormalDescription } from './normal'
import { handOsteophytePhrase, type HandOsteophyteNote } from './osteophytes'

/** The thumb's own joints: one per hand, so the block speaks about a side and not about a finger. */
export type HandSingleJointLevel = 'МФС I' | 'ЗПС I'

export const handIsSingleJointLevel = (level: HandJointLevel): level is HandSingleJointLevel =>
  level === 'МФС I' || level === 'ЗПС I'

export interface HandSingleJointLevelNotes {
  jointSpace: readonly HandJointSpacePointNote[]
  jointSurfaces: readonly HandJointSurfaceNote[]
  osteophytes: readonly HandOsteophyteNote[]
  cysts: readonly HandCystNote[]
  deviations: readonly HandDeviationNote[]
}

const SIDE_ADVERBS: Record<HandSide, string> = { right: 'справа', left: 'слева' }

const NO_FINDINGS = 'без рентгенологических изменений'

interface SideFinding {
  text: string
  plural: boolean
}

const onSide = <Note extends { hand: HandSide }>(
  notes: readonly Note[],
  hand: HandSide
): readonly Note[] => notes.filter((note) => note.hand === hand)

const sideFindings = (
  notes: HandSingleJointLevelNotes,
  level: HandSingleJointLevel,
  hand: HandSide
): SideFinding[] => [
  ...onSide(notes.jointSurfaces, hand).map((note) => ({
    text: handJointSurfacePhrase(note.grade),
    plural: false
  })),
  ...onSide(notes.osteophytes, hand).map((note) => ({
    text: handOsteophytePhrase(note.size),
    plural: true
  })),
  ...onSide(notes.cysts, hand).map((note) => ({
    text: handCystPhrase(note.size, level),
    plural: true
  })),
  ...onSide(notes.deviations, hand).map((note) => ({
    text: handDeviationPhrase(note, level),
    plural: false
  }))
]

/** `суставная щель умеренно неравномерно сужена, определяются …`; empty for a side nothing marks. */
const sideBody = (
  notes: HandSingleJointLevelNotes,
  level: HandSingleJointLevel,
  hand: HandSide
): string => {
  const jointSpace = onSide(notes.jointSpace, hand)
    .map((note) => handJointSpaceSingularPhrase(note.grade))
    .join(', ')

  const findings = sideFindings(notes, level, hand)
  const findingsText =
    findings.length === 0
      ? ''
      : `${
          findings.length > 1 || findings[0].plural ? 'определяются' : 'определяется'
        } ${joinParts(findings.map((finding) => finding.text))}`

  return [jointSpace, findingsText].filter((part) => part !== '').join(', ')
}

export function handSingleJointLevelDescription(
  notes: HandSingleJointLevelNotes,
  level: HandSingleJointLevel
): string {
  const marked =
    notes.jointSpace.length +
      notes.jointSurfaces.length +
      notes.osteophytes.length +
      notes.cysts.length +
      notes.deviations.length >
    0
  if (!marked) return handLevelNormalDescription(level)

  const bodies = HAND_SIDES.map((hand) => sideBody(notes, level, hand))

  // The two sides reading alike are named once: `справа и слева суставная щель …`.
  const sideParts =
    bodies[0] === bodies[1] && bodies[0] !== ''
      ? [`${SIDE_ADVERBS.right} и ${SIDE_ADVERBS.left} ${bodies[0]}`]
      : HAND_SIDES.map((hand, index) => {
          const body = bodies[index]

          return body === ''
            ? `${SIDE_ADVERBS[hand]} — ${NO_FINDINGS}`
            : `${SIDE_ADVERBS[hand]} ${body}`
        })

  return `${handJointLevelLabel(level)}: ${sideParts.join('; ')}.`
}
