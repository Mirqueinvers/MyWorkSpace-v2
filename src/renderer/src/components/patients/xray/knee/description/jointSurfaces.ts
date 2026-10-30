import {
  JOINT_SURFACE_BONES,
  JOINT_SURFACE_JOINT_ADVERBS,
  JOINT_SURFACE_JOINT_GENITIVES,
  JOINT_SURFACE_JOINTS,
  JOINT_SURFACE_RANGE_SIDES,
  JOINT_SURFACE_SIDE_GENITIVES,
  JOINT_SPACE_SIDES,
  joinRussianList,
  lowerFirstLetter,
  upperFirstLetter,
  type JointSpacePointNote,
  type JointSpacePointPlace,
  type JointSpaceSide,
  type JointSurfaceRangeSide
} from './common'
import { jointSpaceJointSidesLabel, jointSpaceSidesLabel } from './jointSpace'

export type JointSurfaceOsteoporosisSide = 'Справа' | 'Двухсторонний' | 'Слева'
export type JointSurfaceOsteoporosisPattern = 'Диффузный' | 'Пятнистый'

export interface JointSurfaceOsteoporosis {
  side: JointSurfaceOsteoporosisSide
  pattern: JointSurfaceOsteoporosisPattern
}

const JOINT_SURFACE_OSTEOPOROSIS_SIDES: Record<JointSurfaceOsteoporosisSide, string> = {
  Справа: 'правый коленный сустав',
  Слева: 'левый коленный сустав',
  Двухсторонний: 'коленные суставы'
}

const JOINT_SURFACE_OSTEOPOROSIS_PATTERNS: Record<JointSurfaceOsteoporosisPattern, string> = {
  Диффузный: 'диффузное',
  Пятнистый: 'очаговое'
}

const jointSurfaceOsteoporosisSentence = (osteoporosis: JointSurfaceOsteoporosis): string =>
  `Определяется ${JOINT_SURFACE_OSTEOPOROSIS_PATTERNS[osteoporosis.pattern]} снижение плотности ` +
  `костной ткани костей составляющих ${JOINT_SURFACE_OSTEOPOROSIS_SIDES[osteoporosis.side]}.`

export const SURFACE_SCLEROSIS_DESCRIPTIONS = [
  'Незначительный склероз',
  'Умеренный склероз',
  'Выраженный склероз',
  'Резко выраженный склероз'
] as const

export type SurfaceSclerosisDescription = (typeof SURFACE_SCLEROSIS_DESCRIPTIONS)[number]

export const JOINT_SURFACE_NORMAL_DESCRIPTION =
  'Суставные поверхности ровные, чёткие, без признаков деформации.'

export const JOINT_SURFACE_SCLEROSIS_DEGREES: Record<string, string> = {
  'Незначительный склероз': 'незначительный',
  'Умеренный склероз': 'умеренный',
  'Выраженный склероз': 'выраженный',
  'Резко выраженный склероз': 'резко выраженный'
}

export type JointSurfaceRange = readonly [number, number]

export interface JointSurfaceRangeNote extends JointSpacePointPlace {
  level: JointSurfaceRangeSide
  range: JointSurfaceRange
}

const jointSurfaceFocusSize = (range: JointSurfaceRange): string => {
  const largest = Math.max(range[0], range[1])
  if (largest <= 3) return 'мелкие'
  if (largest <= 6) return 'средние'
  return 'крупные'
}

const jointSurfaceRangeLabel = (range: JointSurfaceRange): string =>
  range[0] === range[1] ? `${range[0]} мм` : `${range[0]}–${range[1]} мм`

const jointSurfaceFocusPhrase = (range: JointSurfaceRange): string =>
  `определяются единичные ${jointSurfaceFocusSize(range)} очаги кистовидной перестройки ` +
  `(${jointSurfaceRangeLabel(range)})`

const jointSurfaceRangeItem = (note: JointSurfaceRangeNote): string =>
  `${JOINT_SURFACE_SIDE_GENITIVES[note.side]} мыщелка ` +
  `${JOINT_SURFACE_JOINT_GENITIVES[note.joint]} ${JOINT_SURFACE_BONES[note.level]} кости ` +
  jointSurfaceFocusPhrase(note.range)

const jointSurfaceBoneItem = (
  joint: JointSpacePointPlace['joint'],
  level: JointSurfaceRangeSide,
  range: JointSurfaceRange
): string =>
  `${JOINT_SURFACE_JOINT_GENITIVES[joint]} ${JOINT_SURFACE_BONES[level]} кости ` +
  jointSurfaceFocusPhrase(range)

const jointSurfaceRangeBounds = (notes: readonly JointSurfaceRangeNote[]): JointSurfaceRange => {
  const ends = notes.flatMap((note) => note.range)
  return [Math.min(...ends), Math.max(...ends)]
}

const jointSurfaceRangesSentence = (items: readonly string[]): string =>
  `На этом фоне в субхондральной зоне ${items.join(', ')}.`

export function jointSurfaceDescription(
  notes: readonly JointSpacePointNote[],
  osteoporosis: JointSurfaceOsteoporosis | null,
  ranges: readonly JointSurfaceRangeNote[] = []
): string {
  if (notes.length === 0) {
    return osteoporosis === null
      ? JOINT_SURFACE_NORMAL_DESCRIPTION
      : jointSurfaceOsteoporosisSentence(osteoporosis)
  }

  const descriptionOf = (
    joint: JointSpacePointPlace['joint'],
    side: JointSpaceSide
  ): string | null =>
    notes.find((note) => note.joint === joint && note.side === side)?.description ?? null

  const degreeOf = (description: string): string =>
    JOINT_SURFACE_SCLEROSIS_DEGREES[description] ?? lowerFirstLetter(description)

  const sharedSides = JOINT_SPACE_SIDES.filter(
    (side) => descriptionOf('left', side) === descriptionOf('right', side)
  )

  const sharedSclerosedSides = new Map<string, JointSpaceSide[]>()
  for (const side of sharedSides) {
    const description = descriptionOf('left', side)
    if (description === null) continue
    sharedSclerosedSides.set(description, [...(sharedSclerosedSides.get(description) ?? []), side])
  }

  const sentences: string[] = []

  if (sharedSclerosedSides.size > 0) {
    const parts = [...sharedSclerosedSides].map(([description, sides], index) => {
      const label = jointSpaceSidesLabel(sides)
      return index === 0
        ? `Отмечается ${degreeOf(description)} субхондральный склероз замыкательных пластинок ` +
            label
        : `${degreeOf(description)} ${label}`
    })
    sentences.push(`${parts.join(', ')}.`)
  }

  if (sharedSides.length !== JOINT_SPACE_SIDES.length) {
    const asymmetricSides = JOINT_SPACE_SIDES.filter((side) => !sharedSides.includes(side))
    const jointParts = JOINT_SURFACE_JOINTS.map((joint): string => {
      const sclerosedSides = new Map<string, JointSpaceSide[]>()
      for (const side of asymmetricSides) {
        const description = descriptionOf(joint, side)
        if (description === null) continue
        sclerosedSides.set(description, [...(sclerosedSides.get(description) ?? []), side])
      }

      return [...sclerosedSides]
        .map(
          ([description, sides]) =>
            `${degreeOf(description)} ${jointSpaceJointSidesLabel(sides)} ` +
            JOINT_SURFACE_JOINT_ADVERBS[joint]
        )
        .join(', ')
    }).filter((part) => part.length > 0)

    if (jointParts.length > 0) {
      sentences.push(
        'Отмечается асимметричный субхондральный склероз замыкательных пластинок ' +
          `(${jointParts.join(', ')}).`
      )
    }
  }

  const untouchedSides = JOINT_SPACE_SIDES.filter(
    (side) => descriptionOf('left', side) === null && descriptionOf('right', side) === null
  )
  const untouchedParts = untouchedSides.length > 0 ? [jointSpaceSidesLabel(untouchedSides)] : []
  for (const joint of JOINT_SURFACE_JOINTS) {
    const untouched = JOINT_SPACE_SIDES.filter(
      (side) => descriptionOf(joint, side) === null && !untouchedSides.includes(side)
    )
    if (untouched.length === 0) continue
    untouchedParts.push(
      `${jointSpaceJointSidesLabel(untouched)} ${JOINT_SURFACE_JOINT_ADVERBS[joint]}`
    )
  }

  if (untouchedParts.length > 0) {
    sentences.push(
      `${upperFirstLetter(joinRussianList(untouchedParts))} замыкательные пластинки не изменены.`
    )
  }

  const rangeItems: string[] = []
  for (const joint of JOINT_SURFACE_JOINTS) {
    for (const level of JOINT_SURFACE_RANGE_SIDES) {
      const picked = JOINT_SPACE_SIDES.flatMap((side) =>
        ranges.filter((note) => note.joint === joint && note.level === level && note.side === side)
      )
      if (picked.length === JOINT_SPACE_SIDES.length) {
        rangeItems.push(jointSurfaceBoneItem(joint, level, jointSurfaceRangeBounds(picked)))
      } else {
        rangeItems.push(...picked.map(jointSurfaceRangeItem))
      }
    }
  }
  if (rangeItems.length > 0) sentences.push(jointSurfaceRangesSentence(rangeItems))

  if (osteoporosis !== null) sentences.push(jointSurfaceOsteoporosisSentence(osteoporosis))

  return sentences.join(' ')
}
