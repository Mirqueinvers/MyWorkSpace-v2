import {
  JOINT_SPACE_JOINTS,
  JOINT_SPACE_SIDE_ADJECTIVES,
  JOINT_SPACE_SIDE_PLURAL_ADJECTIVES,
  JOINT_SPACE_SIDES,
  lowerFirstLetter,
  upperFirstLetter,
  type JointSpacePointNote,
  type JointSpacePointPlace,
  type JointSpaceSide
} from './common'

/**
 * The degrees of narrowing a gap circle offers: the knee joints window and the patella window draw the
 * same four, so a renamed option is renamed here once.
 */
export const JOINT_SPACE_DESCRIPTIONS = [
  'Незначительно сужена',
  'Умеренно сужена',
  'Выраженно сужена',
  'Резко сужена'
] as const

/** The degree inside a sentence («…, где высота снижена умеренно»), keyed by the options above. */
export const JOINT_SPACE_NARROWING_DEGREES: Record<string, string> = {
  'Незначительно сужена': 'незначительно',
  'Умеренно сужена': 'умеренно',
  'Выраженно сужена': 'выраженно',
  'Резко сужена': 'резко'
}

/**
 * The two answers of the card over the pictures: how the process affects both knees and how their gap
 * narrows. They are the card's own strings, so a renamed button is renamed here as well.
 */
export interface JointSpaceCharacteristics {
  /** «Симметричный» or «Асимметричный». */
  process: 'Симметричный' | 'Асимметричный'
  /** «Равномерно» or «Неравномерно». */
  narrowing: 'Равномерно' | 'Неравномерно'
}

/** The knee that opens a sentence of its own: «Левый коленный сустав: …». */
const JOINT_SPACE_JOINT_HEADLINES: Record<JointSpacePointPlace['joint'], string> = {
  left: 'Левый коленный сустав',
  right: 'Правый коленный сустав'
}

/** The answers of the card inside the summary sentence: «… симметричны, неравномерно сужены». */
const JOINT_SPACE_PROCESS_LABELS: Record<JointSpaceCharacteristics['process'], string> = {
  Симметричный: 'симметричны',
  Асимметричный: 'асимметричны'
}

const JOINT_SPACE_NARROWING_LABELS: Record<JointSpaceCharacteristics['narrowing'], string> = {
  Равномерно: 'равномерно',
  Неравномерно: 'неравномерно'
}

/** Both knees at once through the sides: «в латеральных и медиальных отделах». */
export const jointSpaceSidesLabel = (sides: readonly JointSpaceSide[]): string =>
  `в ${sides.map((side) => JOINT_SPACE_SIDE_PLURAL_ADJECTIVES[side]).join(' и ')} отделах`

/**
 * The sides of one knee: «в медиальном отделе», but «в латеральном и медиальном отделах» — each side
 * keeps its singular adjective, only the noun goes plural.
 */
export const jointSpaceJointSidesLabel = (sides: readonly JointSpaceSide[]): string => {
  const adjectives = sides.map((side) => JOINT_SPACE_SIDE_ADJECTIVES[side]).join(' и ')
  return sides.length === 1 ? `в ${adjectives} отделе` : `в ${adjectives} отделах`
}

/**
 * The phrase of the joint space window: the card's two answers as one summary sentence, then the marks —
 * both knees together while they read alike, one sentence per knee otherwise. No mark gives ''.
 */
export function jointSpaceDescription(
  notes: readonly JointSpacePointNote[],
  characteristics: JointSpaceCharacteristics
): string {
  if (notes.length === 0) return ''

  const sentences: string[] = [
    'Рентгенологические суставные щели ' +
      `${JOINT_SPACE_PROCESS_LABELS[characteristics.process]}, ` +
      `${JOINT_SPACE_NARROWING_LABELS[characteristics.narrowing]} сужены.`
  ]

  /** The narrowing written on one point; `null` is an unmarked point, and therefore the norm. */
  const descriptionOf = (
    joint: JointSpacePointPlace['joint'],
    side: JointSpaceSide
  ): string | null =>
    notes.find((note) => note.joint === joint && note.side === side)?.description ?? null

  /** The degree as the phrase says it; a description the table does not know keeps its own wording. */
  const degreeOf = (description: string): string =>
    JOINT_SPACE_NARROWING_DEGREES[description] ?? lowerFirstLetter(description)

  /** Sides both joints describe the same way: one sentence speaks for the two of them. */
  const sharedSides = JOINT_SPACE_SIDES.filter(
    (side) => descriptionOf('left', side) === descriptionOf('right', side)
  )

  if (sharedSides.length === JOINT_SPACE_SIDES.length) {
    // Sides narrowed to the same degree share a sentence; the Map keeps the order of JOINT_SPACE_SIDES.
    const narrowedSides = new Map<string, JointSpaceSide[]>()
    for (const side of sharedSides) {
      const description = descriptionOf('left', side)
      if (description === null) continue
      narrowedSides.set(description, [...(narrowedSides.get(description) ?? []), side])
    }

    for (const [description, sides] of narrowedSides) {
      sentences.push(
        `Сужение отмечается ${jointSpaceSidesLabel(sides)} обоих суставов, ` +
          `где высота снижена ${degreeOf(description)}.`
      )
    }

    // The preserved sides follow what is found: they are the unmarked points, taken as the norm.
    for (const side of sharedSides) {
      if (descriptionOf('left', side) !== null) continue
      sentences.push(
        `${upperFirstLetter(jointSpaceSidesLabel([side]))} высота суставной щели сохранена.`
      )
    }

    return sentences.join(' ')
  }

  // The marks differ, so a sentence about both joints would be wrong: every joint is written out on its
  // own, the narrowed sides before the preserved ones and the left joint before the right one.
  for (const joint of JOINT_SPACE_JOINTS) {
    // The sides narrowed to the same degree are named together again, this time inside one joint:
    // «в латеральном и медиальном отделах сужена умеренно» needs one verb, not two.
    const narrowedSides = new Map<string, JointSpaceSide[]>()
    const preserved: JointSpaceSide[] = []
    for (const side of JOINT_SPACE_SIDES) {
      const description = descriptionOf(joint, side)
      if (description === null) {
        preserved.push(side)
        continue
      }
      narrowedSides.set(description, [...(narrowedSides.get(description) ?? []), side])
    }

    if (narrowedSides.size === 0) {
      sentences.push(
        `${JOINT_SPACE_JOINT_HEADLINES[joint]}: суставная щель ` +
          `${jointSpaceJointSidesLabel(preserved)} сохранена.`
      )
      continue
    }

    // The preserved sides close the same sentence through a comma: a joint reads as one sentence, and
    // «в латеральном отделе суставная щель сохранена» is said in it rather than after it.
    const parts = [...narrowedSides].map(
      ([description, sides]) =>
        `${jointSpaceJointSidesLabel(sides)} сужена ${degreeOf(description)}`
    )
    if (preserved.length > 0) {
      parts.push(`${jointSpaceJointSidesLabel(preserved)} суставная щель сохранена`)
    }

    sentences.push(`${JOINT_SPACE_JOINT_HEADLINES[joint]}: суставная щель ${parts.join(', ')}.`)
  }

  return sentences.join(' ')
}
