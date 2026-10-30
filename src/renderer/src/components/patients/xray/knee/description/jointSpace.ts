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

export const JOINT_SPACE_DESCRIPTIONS = [
  'Незначительно сужена',
  'Умеренно сужена',
  'Выраженно сужена',
  'Резко сужена'
] as const

export const JOINT_SPACE_NORMAL_DESCRIPTION =
  'Рентгенологические суставные щели симметричны, равномерной высоты, не сужены.'

export const JOINT_SPACE_NARROWING_DEGREES: Record<string, string> = {
  'Незначительно сужена': 'незначительно',
  'Умеренно сужена': 'умеренно',
  'Выраженно сужена': 'выраженно',
  'Резко сужена': 'резко'
}

export interface JointSpaceCharacteristics {
  process: 'Симметричный' | 'Асимметричный'
  narrowing: 'Равномерно' | 'Неравномерно'
}

const JOINT_SPACE_JOINT_HEADLINES: Record<JointSpacePointPlace['joint'], string> = {
  left: 'Левый коленный сустав',
  right: 'Правый коленный сустав'
}

const JOINT_SPACE_PROCESS_LABELS: Record<JointSpaceCharacteristics['process'], string> = {
  Симметричный: 'симметричны',
  Асимметричный: 'асимметричны'
}

const JOINT_SPACE_NARROWING_LABELS: Record<JointSpaceCharacteristics['narrowing'], string> = {
  Равномерно: 'равномерно',
  Неравномерно: 'неравномерно'
}

export const jointSpaceSidesLabel = (sides: readonly JointSpaceSide[]): string =>
  `в ${sides.map((side) => JOINT_SPACE_SIDE_PLURAL_ADJECTIVES[side]).join(' и ')} отделах`

export const jointSpaceJointSidesLabel = (sides: readonly JointSpaceSide[]): string => {
  const adjectives = sides.map((side) => JOINT_SPACE_SIDE_ADJECTIVES[side]).join(' и ')
  return sides.length === 1 ? `в ${adjectives} отделе` : `в ${adjectives} отделах`
}

export function jointSpaceDescription(
  notes: readonly JointSpacePointNote[],
  characteristics: JointSpaceCharacteristics
): string {
  if (notes.length === 0) return JOINT_SPACE_NORMAL_DESCRIPTION

  const sentences: string[] = [
    'Рентгенологические суставные щели ' +
      `${JOINT_SPACE_PROCESS_LABELS[characteristics.process]}, ` +
      `${JOINT_SPACE_NARROWING_LABELS[characteristics.narrowing]} сужены.`
  ]

  const descriptionOf = (
    joint: JointSpacePointPlace['joint'],
    side: JointSpaceSide
  ): string | null =>
    notes.find((note) => note.joint === joint && note.side === side)?.description ?? null

  const degreeOf = (description: string): string =>
    JOINT_SPACE_NARROWING_DEGREES[description] ?? lowerFirstLetter(description)

  const sharedSides = JOINT_SPACE_SIDES.filter(
    (side) => descriptionOf('left', side) === descriptionOf('right', side)
  )

  if (sharedSides.length === JOINT_SPACE_SIDES.length) {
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

    for (const side of sharedSides) {
      if (descriptionOf('left', side) !== null) continue
      sentences.push(
        `${upperFirstLetter(jointSpaceSidesLabel([side]))} высота суставной щели сохранена.`
      )
    }

    return sentences.join(' ')
  }

  for (const joint of JOINT_SPACE_JOINTS) {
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
