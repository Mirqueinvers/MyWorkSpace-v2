import {
  JOINT_SPACE_JOINTS,
  JOINT_SURFACE_JOINTS,
  lowerFirstLetter,
  type JointSpacePointPlace
} from './common'
import { JOINT_SPACE_NARROWING_DEGREES } from './jointSpace'
import { OSTEOPHYTE_SIZE_EXTENTS, OSTEOPHYTE_SIZES, type OsteophyteSize } from './osteophytes'

/** The two poles of a patella: the ends of its contour the osteophytes settle on. */
export type PatellaPole = 'upper' | 'lower'

/** Where a marked pole sits: the knee (the patient's side) and the pole of that patella. */
export interface PatellaOsteophytePointPlace {
  joint: JointSpacePointPlace['joint']
  pole: PatellaPole
}

/** A described pole: its place and the size written on it, e.g. «Крупные (3-5 мм)». */
export interface PatellaOsteophyteNote extends PatellaOsteophytePointPlace {
  description: OsteophyteSize
}

/** The poles in the order the picture is read: the upper one before the lower one. */
const PATELLA_POLES: readonly PatellaPole[] = ['upper', 'lower']

/** «в области верхнего полюса» / «в области верхнего и нижнего полюсов». */
const PATELLA_POLE_GENITIVES: Record<PatellaPole, string> = {
  upper: 'верхнего',
  lower: 'нижнего'
}

const PATELLA_POLE_PLURAL_GENITIVES: Record<PatellaPole, string> = {
  upper: 'верхних',
  lower: 'нижних'
}

/** The patella as the subject opens the sentence: «Контур правого надколенника». */
const PATELLA_JOINT_GENITIVES: Record<JointSpacePointPlace['joint'], string> = {
  left: 'левого',
  right: 'правого'
}

/**
 * The phrase of the patella window about its contour: one sentence per size, the smallest first. A pole
 * marked on both patellae is named once, in the plural. No mark gives ''.
 */
export function patellaOsteophyteDescription(notes: readonly PatellaOsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const sentences: string[] = []
  const sizes = OSTEOPHYTE_SIZES.filter((size) => notes.some((note) => note.description === size))

  for (const size of sizes) {
    const described = notes.filter((note) => note.description === size)
    const joints = JOINT_SURFACE_JOINTS.filter((joint) =>
      described.some((note) => note.joint === joint)
    )
    const poles = PATELLA_POLES.filter((pole) => described.some((note) => note.pole === pole))

    // The picture holds two poles when either patella shows both of them or both patellae show one.
    const mirrored = joints.length > 1
    const twoPoles = mirrored || poles.length > 1
    const forms = mirrored ? PATELLA_POLE_PLURAL_GENITIVES : PATELLA_POLE_GENITIVES
    const polesLabel = poles.map((pole) => forms[pole]).join(' и ')
    const subject = mirrored
      ? 'Контуры обоих надколенников'
      : `Контур ${PATELLA_JOINT_GENITIVES[joints[0]]} надколенника`

    sentences.push(
      `${subject} в области ${polesLabel} ${twoPoles ? 'полюсов' : 'полюса'} ` +
        `${mirrored ? 'деформированы' : 'деформирован'} краевыми остеофитами ` +
        `размерами ${OSTEOPHYTE_SIZE_EXTENTS[size]}.`
    )
  }

  return sentences.join(' ')
}

/**
 * A described gap of one patella: the patella, named by the patient's side, and the narrowing written on
 * its circle. The patellofemoral gap is one gap per patella, so the place needs no side of its own.
 */
export interface PatellaJointSpaceNote {
  joint: JointSpacePointPlace['joint']
  description: string
}

/**
 * The phrase of the two joint space circles of the patella window: both patellae described the same way
 * speak as one sentence, otherwise every patella gets its own — the described ones first, the left before
 * the right. An unmarked circle reads as the norm; no mark gives ''.
 */
export function patellaJointSpaceDescription(notes: readonly PatellaJointSpaceNote[]): string {
  if (notes.length === 0) return ''

  const descriptionOf = (joint: JointSpacePointPlace['joint']): string | null =>
    notes.find((note) => note.joint === joint)?.description ?? null

  const left = descriptionOf('left')
  const sharedDegree =
    left !== null && left === descriptionOf('right')
      ? JOINT_SPACE_NARROWING_DEGREES[left]
      : undefined

  if (sharedDegree !== undefined) {
    return `Суставные щели обоих надколенников ${sharedDegree} сужены.`
  }

  const described = JOINT_SPACE_JOINTS.filter((joint) => descriptionOf(joint) !== null)
  const untouched = JOINT_SPACE_JOINTS.filter((joint) => descriptionOf(joint) === null)

  return [...described, ...untouched]
    .map((joint) => {
      const subject = `Суставная щель ${PATELLA_JOINT_GENITIVES[joint]} надколенника`
      const description = descriptionOf(joint)
      return description === null
        ? `${subject} не сужена.`
        : `${subject} ${lowerFirstLetter(description)}.`
    })
    .join(' ')
}
