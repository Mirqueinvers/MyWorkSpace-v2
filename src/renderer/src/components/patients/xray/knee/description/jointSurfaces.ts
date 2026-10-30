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

/**
 * The osteoporosis the card over the pictures asks for: which knees it covers and how it looks. The two
 * halves are the card's own strings, so a renamed button is renamed here as well.
 */
export type JointSurfaceOsteoporosisSide = 'Справа' | 'Двухсторонний' | 'Слева'
export type JointSurfaceOsteoporosisPattern = 'Диффузный' | 'Пятнистый'

/** One half alone says nothing: the window keeps it `null` until both are picked. */
export interface JointSurfaceOsteoporosis {
  side: JointSurfaceOsteoporosisSide
  pattern: JointSurfaceOsteoporosisPattern
}

/** Both knees read as one object: «… костей составляющих коленные суставы». */
const JOINT_SURFACE_OSTEOPOROSIS_SIDES: Record<JointSurfaceOsteoporosisSide, string> = {
  Справа: 'правый коленный сустав',
  Слева: 'левый коленный сустав',
  Двухсторонний: 'коленные суставы'
}

const JOINT_SURFACE_OSTEOPOROSIS_PATTERNS: Record<JointSurfaceOsteoporosisPattern, string> = {
  Диффузный: 'диффузное',
  Пятнистый: 'очаговое'
}

/** The osteoporosis as the phrase writes it; it speaks about the bone, so it closes the phrase. */
const jointSurfaceOsteoporosisSentence = (osteoporosis: JointSurfaceOsteoporosis): string =>
  `Определяется ${JOINT_SURFACE_OSTEOPOROSIS_PATTERNS[osteoporosis.pattern]} снижение плотности ` +
  `костной ткани костей составляющих ${JOINT_SURFACE_OSTEOPOROSIS_SIDES[osteoporosis.side]}.`

/** The degree inside the sentence («отмечается умеренный субхондральный склероз»), keyed by the options. */
const JOINT_SURFACE_SCLEROSIS_DEGREES: Record<string, string> = {
  'Незначительный склероз': 'незначительный',
  'Умеренный склероз': 'умеренный',
  'Выраженный склероз': 'выраженный',
  'Резко выраженный склероз': 'резко выраженный'
}

/** A picked range in millimetres, its ends in the order the marker offers them. */
export type JointSurfaceRange = readonly [number, number]

/** A range marker: where its point sits, which side of the joint line it marks and the range itself. */
export interface JointSurfaceRangeNote extends JointSpacePointPlace {
  /** Above the joint line lies the femur, below it the tibia. */
  level: JointSurfaceRangeSide
  range: JointSurfaceRange
}

/**
 * The size of the foci as the sentence says it: the markers offer 1–10 mm in three groups (1–3, 4–6,
 * 7–10), and a range straddling two is named by its upper end.
 */
const jointSurfaceFocusSize = (range: JointSurfaceRange): string => {
  const largest = Math.max(range[0], range[1])
  if (largest <= 3) return 'мелкие'
  if (largest <= 6) return 'средние'
  return 'крупные'
}

/** The range as the sentence writes it: «1–3 мм», or «10 мм» when both ends match. */
const jointSurfaceRangeLabel = (range: JointSurfaceRange): string =>
  range[0] === range[1] ? `${range[0]} мм` : `${range[0]}–${range[1]} мм`

/** How an item ends: «определяются единичные мелкие очаги кистовидной перестройки (1–3 мм)». */
const jointSurfaceFocusPhrase = (range: JointSurfaceRange): string =>
  `определяются единичные ${jointSurfaceFocusSize(range)} очаги кистовидной перестройки ` +
  `(${jointSurfaceRangeLabel(range)})`

/** An item about one condyle; it repeats its own knee and bone, the lead-in names only the background. */
const jointSurfaceRangeItem = (note: JointSurfaceRangeNote): string =>
  `${JOINT_SURFACE_SIDE_GENITIVES[note.side]} мыщелка ` +
  `${JOINT_SURFACE_JOINT_GENITIVES[note.joint]} ${JOINT_SURFACE_BONES[note.level]} кости ` +
  jointSurfaceFocusPhrase(note.range)

/** An item about a bone whose both condyles are picked: the condyle drops out, the bone is named once. */
const jointSurfaceBoneItem = (
  joint: JointSpacePointPlace['joint'],
  level: JointSurfaceRangeSide,
  range: JointSurfaceRange
): string =>
  `${JOINT_SURFACE_JOINT_GENITIVES[joint]} ${JOINT_SURFACE_BONES[level]} кости ` +
  jointSurfaceFocusPhrase(range)

/** The range of a bone picked on both condyles: from its smallest end to its largest one. */
const jointSurfaceRangeBounds = (notes: readonly JointSurfaceRangeNote[]): JointSurfaceRange => {
  const ends = notes.flatMap((note) => note.range)
  return [Math.min(...ends), Math.max(...ends)]
}

/** All picked ranges as one sentence: «На этом фоне» points back at the sclerosis written before it. */
const jointSurfaceRangesSentence = (items: readonly string[]): string =>
  `На этом фоне в субхондральной зоне ${items.join(', ')}.`

/**
 * The phrase of the articular surfaces window: the sclerosis read through the sides (one sentence while
 * both knees read alike, an asymmetric one otherwise), then the picked ranges, then the osteoporosis.
 * With no mark at all the surfaces go unmentioned and only the osteoporosis is left.
 */
export function jointSurfaceDescription(
  notes: readonly JointSpacePointNote[],
  osteoporosis: JointSurfaceOsteoporosis | null,
  ranges: readonly JointSurfaceRangeNote[] = []
): string {
  if (notes.length === 0) {
    return osteoporosis === null ? '' : jointSurfaceOsteoporosisSentence(osteoporosis)
  }

  /** The sclerosis written on one point; `null` is an unmarked point, and therefore the norm. */
  const descriptionOf = (
    joint: JointSpacePointPlace['joint'],
    side: JointSpaceSide
  ): string | null =>
    notes.find((note) => note.joint === joint && note.side === side)?.description ?? null

  /** The degree as the phrase says it; a description the table does not know keeps its own wording. */
  const degreeOf = (description: string): string =>
    JOINT_SURFACE_SCLEROSIS_DEGREES[description] ?? lowerFirstLetter(description)

  /** Sides both joints describe the same way: one sentence speaks for the two of them. */
  const sharedSides = JOINT_SPACE_SIDES.filter(
    (side) => descriptionOf('left', side) === descriptionOf('right', side)
  )

  // Sides sclerosed to the same degree share a sentence; the Map keeps the order of JOINT_SPACE_SIDES,
  // so the same marks always read the same way.
  const sharedSclerosedSides = new Map<string, JointSpaceSide[]>()
  for (const side of sharedSides) {
    const description = descriptionOf('left', side)
    if (description === null) continue
    sharedSclerosedSides.set(description, [...(sharedSclerosedSides.get(description) ?? []), side])
  }

  const sentences: string[] = []

  if (sharedSclerosedSides.size > 0) {
    // One degree opens the sentence and the next one continues it through a comma, because the sides
    // speak about both joints at once: «… в латеральных отделах, умеренный в медиальных отделах.»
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
    // Only the sclerosed sides go inside the parenthetical, one knee at a time and the right one first,
    // the way the sentence names them («справа», «слева»).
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

  // The unmarked sides are the norm, so they go after what is found. A side both knees leave untouched
  // speaks for them at once; a side only one of them leaves untouched keeps that knee's own word, so
  // «В латеральном отделе справа и в медиальном отделе слева замыкательные пластинки не изменены.»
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

  // The ranges close the phrase as one sentence: «на этом фоне» points back at the sclerosis written
  // above them. A bone picked on both condyles is named once, from its smallest focus to its largest.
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

  // The osteoporosis closes the phrase: it speaks about the bone, everything above it about surfaces.
  if (osteoporosis !== null) sentences.push(jointSurfaceOsteoporosisSentence(osteoporosis))

  return sentences.join(' ')
}
