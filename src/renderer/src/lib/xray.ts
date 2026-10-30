import { useCallback, useEffect, useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'

/**
 * Помощники раздела «Рентген» (components/patients/xray/PatientXrayStudies.tsx): список печатает
 * поля исследования, поэтому преобразования значений — дату как «ДД.ММ.ГГГГ», пустое поле
 * прочерком — живут здесь, вдали от разметки, а не внутри компонента списка.
 *
 * Здесь же хук useXrayStudies: исследования нужны сразу троим — навигатору разделов
 * (счётчик рядом с вкладкой «Рентген»), самой панели раздела и обновлению списка после
 * добавления исследования, поэтому загрузка живёт в одном месте, а не внутри панели.
 *
 * Сборка списка в дерево по дате (groupStudiesByDate) тоже здесь: это разбор данных, а не
 * разметка, и от того, как строки лягут в ветки, зависит один список — панель раздела.
 */

/** Дата исследования из базы ('YYYY-MM-DD') → «ДД.ММ.ГГГГ»; иной формат вернём как есть. */
const STUDY_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export function formatStudyDate(value: string): string {
  const match = STUDY_DATE.exec(value)
  return match === null ? value : `${match[3]}.${match[2]}.${match[1]}`
}

/**
 * Значение поля для показа: пустое заменяем прочерком. В v1 часть полей не заполнялась,
 * а пустая ячейка в таблице читается как «сломалось», а не как «данных нет».
 */
export function fieldValue(value: string): string {
  return value.trim().length === 0 ? '—' : value
}

/**
 * Drafts of the study description for the window of the chosen projection
 * (PatientXrayStudyDetailModal): the step just taken — the area together with its projection — is
 * turned into the phrase the description opens with, e.g. the knee joints in the direct projection
 * become «Рентгенография коленных суставов в прямой проекции».
 *
 * The keys are the very Russian strings the area modal offers on its buttons
 * (STUDY_AREA_PLACEHOLDERS / STUDY_AREA_SUB_OPTIONS in PatientXrayStudyAreaModal): the flow passes
 * the choice on as text, so there is no id to match the two tables by — a renamed button has to be
 * renamed here as well. Areas are written out one at a time, the knee joints first, therefore a
 * missing row is a normal state and not an error (see studyDescriptionDraft).
 */
const STUDY_DESCRIPTION_DRAFTS: Record<string, Record<string, string> | undefined> = {
  'Коленных суставов': {
    'В прямой проекции': 'Рентгенография коленных суставов в прямой проекции',
    'В прямой и боковой проекциях': 'Рентгенография коленных суставов в прямой и боковой проекциях',
    'Правый прямая + боковая':
      'Рентгенография правого коленного сустава в прямой и боковой проекциях',
    'Левый прямая + боковая': 'Рентгенография левого коленного сустава в прямой и боковой проекциях'
  }
}

/**
 * The phrase the multi-line field of the detail window starts with: the choice of the previous step
 * written out. An area without drafts yet — and any choice the table does not know — give an empty
 * string, so that step opens with a blank field: a half-written phrase would have to be corrected by
 * hand, a blank one is simply typed.
 */
export function studyDescriptionDraft(areaLabel: string, subOptionLabel: string): string {
  return STUDY_DESCRIPTION_DRAFTS[areaLabel]?.[subOptionLabel] ?? ''
}

/**
 * Where a point of the joint space sits: the joint it belongs to and the side of the gap. There are
 * four points in the joint space window of the knee joints, two per joint, and this pair is all the
 * phrase needs — the point itself carries only the narrowing.
 */
export interface JointSpacePointPlace {
  joint: 'left' | 'right'
  /** Lateral — the outer edge of the picture, medial — the side facing the other joint. */
  side: 'lateral' | 'medial'
}

/** One of the two sides of a gap: the phrase names them on their own, apart from a joint. */
type JointSpaceSide = JointSpacePointPlace['side']

/** A described point: where it sits and the narrowing written on it, e.g. «Умеренно сужена». */
export interface JointSpacePointNote extends JointSpacePointPlace {
  description: string
}

/**
 * The two characteristics the card over the pictures asks for: how the process affects the two joints
 * and how their gap narrows. They are passed on as the very strings of the card's buttons
 * (PROCESS_CHARACTERS / NARROWING_CHARACTERS in PatientXrayKneeJointSpaceModal), because the flow
 * hands every choice over as text — a renamed button has to be renamed here as well, exactly as with
 * STUDY_DESCRIPTION_DRAFTS and the area modal.
 */
export interface JointSpaceCharacteristics {
  /** «Симметричный» or «Асимметричный». */
  process: 'Симметричный' | 'Асимметричный'
  /** «Равномерно» or «Неравномерно». */
  narrowing: 'Равномерно' | 'Неравномерно'
}

/**
 * The joints as the phrase names them when each joint gets a sentence of its own: the name opens the
 * sentence, so it stands in the nominative case («Левый коленный сустав: …»).
 */
const JOINT_SPACE_JOINT_HEADLINES: Record<JointSpacePointPlace['joint'], string> = {
  left: 'Левый коленный сустав',
  right: 'Правый коленный сустав'
}

/**
 * A side of one joint in the prepositional case, the form the phrase needs for «в латеральном отделе».
 * Only the adjective is listed: a sentence about one joint writes the noun itself, in the number its
 * sides call for (see jointSpaceJointSidesLabel).
 */
const JOINT_SPACE_SIDE_ADJECTIVES: Record<JointSpaceSide, string> = {
  lateral: 'латеральном',
  medial: 'медиальном'
}

/**
 * The same sides in the plural, as the phrase names both joints at once: «в медиальных отделах обоих
 * суставов». The adjective alone is listed here, because a sentence about both sides joins two of them
 * («в латеральных и медиальных отделах») and the noun is written once.
 */
const JOINT_SPACE_SIDE_PLURAL_ADJECTIVES: Record<JointSpaceSide, string> = {
  lateral: 'латеральных',
  medial: 'медиальных'
}

/**
 * How the two characteristics read inside the summary sentence that opens the phrase:
 * «… симметричны, неравномерно сужены». The options themselves stay in the window — these are their
 * forms in the phrase, and only that.
 */
const JOINT_SPACE_PROCESS_LABELS: Record<JointSpaceCharacteristics['process'], string> = {
  Симметричный: 'симметричны',
  Асимметричный: 'асимметричны'
}

const JOINT_SPACE_NARROWING_LABELS: Record<JointSpaceCharacteristics['narrowing'], string> = {
  Равномерно: 'равномерно',
  Неравномерно: 'неравномерно'
}

/**
 * The degrees of narrowing a joint space circle offers: the knee joints window and the patella window
 * draw the same four, and the phrases below read the very strings of the buttons — a renamed option is
 * renamed here once.
 */
export const JOINT_SPACE_DESCRIPTIONS = [
  'Незначительно сужена',
  'Умеренно сужена',
  'Выраженно сужена',
  'Резко сужена'
] as const

/**
 * The degree of the narrowing as the phrase says it about the height of the gap: a mark reads
 * «Умеренно сужена», while the sentence about both joints reads «…, где высота снижена умеренно».
 * The keys are the descriptions the windows offer (JOINT_SPACE_DESCRIPTIONS above): the flow hands
 * every pick over as text, so a renamed option has to be renamed here as well — a description the
 * table does not know falls back to its own wording.
 */
const JOINT_SPACE_NARROWING_DEGREES: Record<string, string> = {
  'Незначительно сужена': 'незначительно',
  'Умеренно сужена': 'умеренно',
  'Выраженно сужена': 'выраженно',
  'Резко сужена': 'резко'
}

/**
 * The order the phrase walks the sides and the joints in: the lateral side before the medial one, the
 * left joint before the right one. The sides order the sentences about both joints, the joints order
 * the sentences about one joint each.
 */
const JOINT_SPACE_JOINTS: readonly JointSpacePointPlace['joint'][] = ['left', 'right']
const JOINT_SPACE_SIDES: readonly JointSpaceSide[] = ['lateral', 'medial']

/**
 * The narrowing is written on its own («Умеренно сужена»), but inside the phrase it follows the side
 * («в латеральном отделе умеренно сужена»), so the first letter is folded with the Russian locale —
 * the same call the patient search uses for Cyrillic case folding.
 */
const lowerFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleLowerCase('ru') + text.slice(1)

/** The other way round: «в латеральных отделах» opens a sentence of its own, so it is capitalised. */
const upperFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleUpperCase('ru') + text.slice(1)

/**
 * A Russian list of the parts a sentence enumerates: «… справа и … слева» for two, a comma each for
 * the rest («…, … и …»), so the last part is the only one joined by «и».
 */
const joinRussianList = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/**
 * Both joints at once through the sides: «в медиальных отделах», «в латеральных и медиальных
 * отделах». The noun is written once, after the adjectives, because the sides share it.
 */
const jointSpaceSidesLabel = (sides: readonly JointSpaceSide[]): string =>
  `в ${sides.map((side) => JOINT_SPACE_SIDE_PLURAL_ADJECTIVES[side]).join(' и ')} отделах`

/**
 * The sides of one joint: «в медиальном отделе» for a single side and «в латеральном и медиальном
 * отделах» for both — each side keeps its own singular adjective, only the noun goes plural, because it
 * is the two departments that are named, not one of them twice.
 */
const jointSpaceJointSidesLabel = (sides: readonly JointSpaceSide[]): string => {
  const adjectives = sides.map((side) => JOINT_SPACE_SIDE_ADJECTIVES[side]).join(' и ')
  return sides.length === 1 ? `в ${adjectives} отделе` : `в ${adjectives} отделах`
}

/**
 * The phrase the joint space window adds to the study description
 * (PatientXrayKneeJointSpaceModal → PatientXrayStudyDetailModal): first the two characteristics of
 * the card over the pictures as one summary sentence, then the marks written out, e.g.
 * «Рентгенологические суставные щели симметричны, неравномерно сужены.
 * Сужение отмечается в медиальных отделах обоих суставов, где высота снижена умеренно.
 * В латеральных отделах высота суставной щели сохранена.»
 *
 * The marks are read through the sides rather than through the joints: when both joints are described
 * the same way — the same degree of narrowing on a side, or no mark at all — the phrase speaks about
 * the two of them at once, and an unmarked point is the norm, so the untouched side reads as a
 * preserved height and goes last: what is found comes first. Two sides narrowed to the same degree
 * share one sentence («… в латеральных и медиальных отделах обоих суставов, где высота снижена
 * умеренно»).
 *
 * Marks that differ switch the phrase to one sentence per joint, the left one first, and the preserved
 * sides close that sentence through a comma:
 * «Левый коленный сустав: суставная щель в медиальном отделе сужена резко, в латеральном отделе
 * суставная щель сохранена. Правый коленный сустав: суставная щель в медиальном отделе сужена
 * выраженно, в латеральном отделе суставная щель сохранена.» A joint without a single mark says so in
 * the same shape: «Левый коленный сустав: суставная щель в латеральном и медиальном отделах
 * сохранена.»
 *
 * The summary depends on the two choices only: the card describes both joints at once, so its answer
 * opens the phrase whatever points are marked. The rest depends on the marks and not on the order they
 * were made in: the sides go in a fixed order (lateral before medial) and so do the joints (left before
 * right), so the same marks always read the same way. A window without any mark gives an empty string —
 * the window keeps its «Добавить» button disabled in that case, so the empty phrase never reaches the
 * field.
 *
 * The sentences are joined by a space, not by a line break: the phrase is appended to the description
 * as one line of its own (PatientXrayStudyDetailModal), so a line break between its sentences would
 * read as separate entries of the report. The single line break the window adds belongs to the step
 * that puts the phrase into the field, not to the phrase itself.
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
    // Sides narrowed to the same degree share a sentence, hence the grouping; it also keeps the order of
    // JOINT_SPACE_SIDES, because a Map remembers the order its keys were inserted in.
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
  } else {
    // The marks differ, so a sentence about both joints would be wrong: every joint is written out on
    // its own, the narrowed sides before the preserved ones and the left joint before the right one.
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

      // The preserved sides close the same sentence through a comma: a joint reads as one sentence,
      // and «в латеральном отделе суставная щель сохранена» is said in it rather than after it.
      const parts = [...narrowedSides].map(
        ([description, sides]) =>
          `${jointSpaceJointSidesLabel(sides)} сужена ${degreeOf(description)}`
      )
      if (preserved.length > 0) {
        parts.push(`${jointSpaceJointSidesLabel(preserved)} суставная щель сохранена`)
      }

      sentences.push(`${JOINT_SPACE_JOINT_HEADLINES[joint]}: суставная щель ${parts.join(', ')}.`)
    }
  }

  return sentences.join(' ')
}

/**
 * The osteoporosis the card over the pictures asks for: which joints it covers and how it looks. The
 * two halves are the buttons' own strings (OSTEOPOROSIS_SIDES / OSTEOPOROSIS_PATTERNS in
 * PatientXrayKneeJointSurfacesModal) — the flow hands a pick over as text, as everywhere in this window.
 */
export type JointSurfaceOsteoporosisSide = 'Справа' | 'Двухсторонний' | 'Слева'
export type JointSurfaceOsteoporosisPattern = 'Диффузный' | 'Пятнистый'

/**
 * A picked osteoporosis: the sentence names the joints and the pattern together, so one half alone says
 * nothing and the window keeps it `null` until both are picked.
 */
export interface JointSurfaceOsteoporosis {
  side: JointSurfaceOsteoporosisSide
  pattern: JointSurfaceOsteoporosisPattern
}

/** Both joints read as one object: «… костей составляющих коленные суставы». */
const JOINT_SURFACE_OSTEOPOROSIS_SIDES: Record<JointSurfaceOsteoporosisSide, string> = {
  Справа: 'правый коленный сустав',
  Слева: 'левый коленный сустав',
  Двухсторонний: 'коленные суставы'
}

const JOINT_SURFACE_OSTEOPOROSIS_PATTERNS: Record<JointSurfaceOsteoporosisPattern, string> = {
  Диффузный: 'диффузное',
  Пятнистый: 'очаговое'
}

/**
 * The osteoporosis as the phrase writes it: «Определяется диффузное снижение плотности костной ткани
 * костей составляющих правый коленный сустав.» — said about the bone, therefore appended after the
 * sentences about surfaces.
 */
const jointSurfaceOsteoporosisSentence = (osteoporosis: JointSurfaceOsteoporosis): string =>
  `Определяется ${JOINT_SURFACE_OSTEOPOROSIS_PATTERNS[osteoporosis.pattern]} снижение плотности ` +
  `костной ткани костей составляющих ${JOINT_SURFACE_OSTEOPOROSIS_SIDES[osteoporosis.side]}.`

/**
 * Degree of sclerosis as the phrase says it: «Умеренный склероз» → «отмечается умеренный субхондральный
 * склероз …». The keys are the descriptions the window offers (SURFACE_SCLEROSIS_DESCRIPTIONS in
 * PatientXrayKneeJointSurfacesModal), so a renamed option has to be renamed here as well.
 */
const JOINT_SURFACE_SCLEROSIS_DEGREES: Record<string, string> = {
  'Незначительный склероз': 'незначительный',
  'Умеренный склероз': 'умеренный',
  'Выраженный склероз': 'выраженный',
  'Резко выраженный склероз': 'резко выраженный'
}

/** How the asymmetric sentence names a joint: «… справа», «… слева». */
const JOINT_SURFACE_JOINT_ADVERBS: Record<JointSpacePointPlace['joint'], string> = {
  left: 'слева',
  right: 'справа'
}

/** The asymmetric sentence names the right knee first: «… справа, … слева». */
const JOINT_SURFACE_JOINTS: readonly JointSpacePointPlace['joint'][] = ['right', 'left']

/** The two range markers of a point of the surfaces: one above the joint line, one below it. */
export type JointSurfaceRangeSide = 'above' | 'below'

/** A picked range in millimetres, its ends in the order the marker offers them. */
export type JointSurfaceRange = readonly [number, number]

/**
 * A range marker: where its point sits, which side of the joint line it marks and the range itself.
 * A range closes the phrase with a sentence about cystic changes against the sclerosis before it.
 */
export interface JointSurfaceRangeNote extends JointSpacePointPlace {
  /** Above the joint line lies the femur, below it the tibia. */
  level: JointSurfaceRangeSide
  range: JointSurfaceRange
}

/**
 * Genitive forms the cystic sentence needs — «в субхондральной зоне медиального мыщелка правой
 * бедренной кости». The sclerosis sentences stop at the prepositional case, a range marker needs one
 * more.
 */
const JOINT_SURFACE_SIDE_GENITIVES: Record<JointSpaceSide, string> = {
  lateral: 'латерального',
  medial: 'медиального'
}

const JOINT_SURFACE_JOINT_GENITIVES: Record<JointSpacePointPlace['joint'], string> = {
  left: 'левой',
  right: 'правой'
}

/** The bone a marker sits on: the femur above the joint line, the tibia below it. */
const JOINT_SURFACE_BONES: Record<JointSurfaceRangeSide, string> = {
  above: 'бедренной',
  below: 'большеберцовой'
}

/** The markers of a point are read the way the window draws them: the upper one first. */
const JOINT_SURFACE_RANGE_SIDES: readonly JointSurfaceRangeSide[] = ['above', 'below']

/**
 * The size of the foci as the sentence says it. The markers offer 1–10 mm, and the picker groups them
 * in three: 1–3, 4–6, 7–10. A range that straddles two groups is named by its upper end, i.e. by the
 * largest focus it describes.
 */
const jointSurfaceFocusSize = (range: JointSurfaceRange): string => {
  const largest = Math.max(range[0], range[1])
  if (largest <= 3) return 'мелкие'
  if (largest <= 6) return 'средние'
  return 'крупные'
}

/**
 * The range as the sentence writes it: «1–3 мм», or a single «10 мм» when both ends match.
 */
const jointSurfaceRangeLabel = (range: JointSurfaceRange): string =>
  range[0] === range[1] ? `${range[0]} мм` : `${range[0]}–${range[1]} мм`

/** How an item ends: «определяются единичные мелкие очаги кистовидной перестройки (1–3 мм)». */
const jointSurfaceFocusPhrase = (range: JointSurfaceRange): string =>
  `определяются единичные ${jointSurfaceFocusSize(range)} очаги кистовидной перестройки ` +
  `(${jointSurfaceRangeLabel(range)})`

/**
 * An item about one condyle: «латерального мыщелка правой бедренной кости определяются единичные
 * мелкие очаги кистовидной перестройки (1–3 мм)». Every item repeats its own knee and bone, because the
 * lead-in in front of them names only the background.
 */
const jointSurfaceRangeItem = (note: JointSurfaceRangeNote): string =>
  `${JOINT_SURFACE_SIDE_GENITIVES[note.side]} мыщелка ` +
  `${JOINT_SURFACE_JOINT_GENITIVES[note.joint]} ${JOINT_SURFACE_BONES[note.level]} кости ` +
  jointSurfaceFocusPhrase(note.range)

/**
 * An item about a bone whose both condyles are picked: the condyle drops out and the bone is named
 * once — «правой бедренной кости определяются единичные средние очаги кистовидной перестройки
 * (2–4 мм)».
 */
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

/**
 * All picked ranges as one sentence: «На этом фоне в субхондральной зоне медиального мыщелка правой
 * бедренной кости определяются единичные средние очаги кистовидной перестройки (4–6 мм), медиального
 * мыщелка левой бедренной кости определяются единичные крупные очаги кистовидной перестройки (8–10
 * мм).» «На этом фоне» points back at the sclerosis written before it, which is why the sentence closes
 * the phrase, and the lead-in names the background once for every pick.
 */
const jointSurfaceRangesSentence = (items: readonly string[]): string =>
  `На этом фоне в субхондральной зоне ${items.join(', ')}.`

/**
 * The phrase the articular surfaces window adds to the study description
 * (PatientXrayKneeJointSurfacesModal → PatientXrayStudyDetailModal), read through the sides as the
 * joint space reads them: «Отмечается умеренный субхондральный склероз замыкательных пластинок в
 * медиальных отделах. В латеральных отделах замыкательные пластинки не изменены.» A second degree
 * continues the same sentence through a comma («… в латеральных отделах, умеренный в медиальных
 * отделах»), because these sides speak about both joints at once. Marks that differ make one asymmetric
 * sentence naming only the sclerosed sides, the knee after each of them:
 * «Отмечается асимметричный субхондральный склероз замыкательных пластинок (умеренный в медиальном
 * отделе справа, выраженный в латеральном отделе слева). В латеральном отделе справа и в медиальном
 * отделе слева замыкательные пластинки не изменены.»
 *
 * The picked ranges close the phrase with one sentence of their own, after the sclerosis they refer
 * back to: «На этом фоне в субхондральной зоне медиального мыщелка правой бедренной кости
 * определяются единичные средние очаги кистовидной перестройки (4–6 мм), медиального мыщелка левой
 * бедренной кости определяются единичные крупные очаги кистовидной перестройки (8–10 мм).» The
 * lead-in names the background once, so every pick shares it. A bone marked on both condyles is named
 * once, and its range widens to the smallest and the largest end picked on them: «… в субхондральной
 * зоне правой бедренной кости определяются единичные средние очаги кистовидной перестройки
 * (2–4 мм).» The items are read in a fixed order — the joint, then the bone, then the condyle — so the
 * same picks always read the same way.
 *
 * The picked osteoporosis closes the phrase, after the surfaces it is not part of: «Отмечается умеренный
 * субхондральный склероз замыкательных пластинок в медиальных отделах. В латеральных отделах
 * замыкательные пластинки не изменены. Определяется диффузное снижение плотности костной ткани костей
 * составляющих правый коленный сустав.»
 *
 * A mark carries its whole wording («Умеренный склероз»), so the sentence takes the degree out of it
 * (JOINT_SURFACE_SCLEROSIS_DEGREES); an unmarked point is the norm and reads as «не изменены». The
 * window keeps its «Добавить» disabled until a mark or the osteoporosis is picked: a range alone has
 * nothing to stand «на этом фоне» against. With no mark at all the surfaces go unmentioned — reading all
 * four as «не изменены» would contradict a picked osteoporosis — and the phrase is that sentence alone.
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

  // The unmarked sides are the norm, so they go after what is found. A side both joints leave untouched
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

/**
 * Where an osteophyte sits: the joint, the margin of that joint and the bone under it.
 */
export interface OsteophytePointPlace extends JointSpacePointPlace {
  /** Above the joint line lies the femur, below it the tibia. */
  level: JointSurfaceRangeSide
}

/**
 * A described osteophyte: its place and the size written on it, e.g. «Умеренные (2-3 мм)». The sizes are
 * the buttons' own strings (OSTEOPHYTE_SIZES), as everywhere in this flow — a renamed option is renamed
 * here as well.
 */
export interface OsteophyteNote extends OsteophytePointPlace {
  description: OsteophyteSize
}

/**
 * The sizes the osteophytes window offers, smallest first — its list and the phrase read in this order.
 * The window imports them from here: a size cannot be written on a margin without the phrase knowing how
 * to word it.
 */
export const OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Крупные (3-5 мм)',
  'Массивные (5+ мм)'
] as const

export type OsteophyteSize = (typeof OSTEOPHYTE_SIZES)[number]

/** How one size is worded: a single margin reads in the singular, two or more of them in the plural. */
interface OsteophyteSizePhrase {
  /** «мелкий краевой остеофит линейной формы размером 1–2 мм». */
  singular: string
  /** «мелкие краевые остеофиты линейной формы размером 1–2 мм». */
  plural: string
}

const OSTEOPHYTE_SIZE_PHRASES: Record<OsteophyteSize, OsteophyteSizePhrase> = {
  'Начальные (до 1 мм)': {
    singular: 'начальное краевое костное разрастание в виде мелкого заострения (до 1 мм)',
    plural: 'начальные краевые костные разрастания в виде мелких заострений краев (до 1 мм)'
  },
  'Мелкие (1-2 мм)': {
    singular: 'мелкий краевой остеофит линейной формы размером 1–2 мм',
    plural: 'мелкие краевые остеофиты линейной формы размером 1–2 мм'
  },
  'Умеренные (2-3 мм)': {
    singular: 'умеренно выраженный краевой остеофит размером 2–3 мм',
    plural: 'умеренно выраженные краевые остеофиты размером 2–3 мм'
  },
  'Крупные (3-5 мм)': {
    singular: 'крупный деформирующий краевой остеофит клювовидной формы размером 3–5 мм',
    plural: 'крупные деформирующие краевые остеофиты клювовидной формы размером 3–5 мм'
  },
  'Массивные (5+ мм)': {
    singular:
      'массивное грубое костное разрастание размером более 5 мм, ' +
      'значительно деформирующее контур сустава',
    plural:
      'массивные грубые костные разрастания размером более 5 мм, ' +
      'значительно деформирующие контуры сустава'
  }
}

/** The millimetres of a size, the only part the summary sentence keeps: «(3–5 мм)». */
const OSTEOPHYTE_SIZE_EXTENTS: Record<OsteophyteSize, string> = {
  'Начальные (до 1 мм)': 'до 1 мм',
  'Мелкие (1-2 мм)': '1–2 мм',
  'Умеренные (2-3 мм)': '2–3 мм',
  'Крупные (3-5 мм)': '3–5 мм',
  'Массивные (5+ мм)': 'более 5 мм'
}

/** One case of a condyle name: the side adjectives and the noun, in the singular and in the plural. */
interface OsteophyteCondyleCase {
  sides: Record<JointSpaceSide, string>
  sidesPlural: Record<JointSpaceSide, string>
  one: string
  many: string
}

/**
 * The two cases the phrase names a condyle in: the genitive after «по краю суставной поверхности» and the
 * prepositional after «наиболее выраженные в». The bone keeps the same forms in both («правой бедренной
 * кости» / «в правой бедренной кости»), so only the sides and the noun are listed here. The plural side
 * adjectives are the ones the joint space phrase already uses for «в латеральных отделах».
 */
const OSTEOPHYTE_CONDYLE_CASES: Record<'genitive' | 'prepositional', OsteophyteCondyleCase> = {
  genitive: {
    sides: JOINT_SURFACE_SIDE_GENITIVES,
    sidesPlural: JOINT_SPACE_SIDE_PLURAL_ADJECTIVES,
    one: 'мыщелка',
    many: 'мыщелков'
  },
  prepositional: {
    sides: JOINT_SPACE_SIDE_ADJECTIVES,
    sidesPlural: JOINT_SPACE_SIDE_PLURAL_ADJECTIVES,
    one: 'мыщелке',
    many: 'мыщелках'
  }
}

/** The bones in the plural, for the mirror condyles of both knees: «медиальных мыщелков большеберцовых
 * костей». */
const OSTEOPHYTE_BONES_PLURAL: Record<JointSurfaceRangeSide, string> = {
  above: 'бедренных',
  below: 'большеберцовых'
}

/**
 * The marked margins under one name: the bones that share it (the femur before the tibia), the sides that
 * share it and the joints they belong to — one knee, or both when they mirror each other.
 */
interface OsteophyteCondyleGroup {
  levels: JointSurfaceRangeSide[]
  sides: JointSpaceSide[]
  joints: JointSpacePointPlace['joint'][]
}

/**
 * The marked margins gathered under one name per side, in the order the picture is read: the lateral side
 * before the medial one, the femur above the joint line before the tibia below it.
 */
const osteophyteCondyleGroups = (
  margins: readonly OsteophytePointPlace[]
): OsteophyteCondyleGroup[] => {
  const groups: OsteophyteCondyleGroup[] = []

  for (const level of JOINT_SURFACE_RANGE_SIDES) {
    const sidesOf = (joint: JointSpacePointPlace['joint']): JointSpaceSide[] =>
      JOINT_SPACE_SIDES.filter((side) =>
        margins.some(
          (margin) => margin.joint === joint && margin.level === level && margin.side === side
        )
      )

    // A side marked on both knees is the mirror image of itself, so it is named once and in the plural —
    // «медиальных мыщелков большеберцовых костей». Only the sides one knee alone marks keep that knee.
    const mirrored = JOINT_SPACE_SIDES.filter(
      (side) => sidesOf('left').includes(side) && sidesOf('right').includes(side)
    )
    const bones: OsteophyteCondyleGroup[] = []
    if (mirrored.length > 0)
      bones.push({ levels: [level], sides: mirrored, joints: ['left', 'right'] })
    for (const joint of JOINT_SPACE_JOINTS) {
      const own = sidesOf(joint).filter((side) => !mirrored.includes(side))
      if (own.length > 0) bones.push({ levels: [level], sides: own, joints: [joint] })
    }

    for (const bone of bones) {
      // Both knees marked on both bones in the same places read as one name — «латеральных и медиальных
      // мыщелков бедренных костей и большеберцовых костей» — so the tibia joins the femur already listed.
      const shared = groups.find(
        (group) =>
          group.joints.length === 2 &&
          bone.joints.length === 2 &&
          group.sides.every((side, index) => side === bone.sides[index])
      )
      if (shared) shared.levels.push(level)
      else groups.push(bone)
    }
  }

  return groups
}

/**
 * One name: «латерального мыщелка правой бедренной кости», «латерального и медиального мыщелков правой
 * бедренной кости» for both sides of one knee, «медиальных мыщелков большеберцовых костей» for the mirror
 * condyles of both knees.
 */
const osteophyteCondyleName = (
  group: OsteophyteCondyleGroup,
  forms: OsteophyteCondyleCase
): string => {
  const mirrored = group.joints.length === 2
  const sides = group.sides.map((side) => (mirrored ? forms.sidesPlural[side] : forms.sides[side]))
  const condyles = mirrored || sides.length === 2 ? forms.many : forms.one
  const bones = group.levels.map((level) =>
    mirrored
      ? `${OSTEOPHYTE_BONES_PLURAL[level]} костей`
      : `${JOINT_SURFACE_JOINT_GENITIVES[group.joints[0]]} ${JOINT_SURFACE_BONES[level]} кости`
  )

  return `${sides.join(' и ')} ${condyles} ${joinRussianList(bones)}`
}

/** The names of the marked condyles of one size, in the order the picture is read. */
const osteophyteCondyleNames = (
  margins: readonly OsteophytePointPlace[],
  condyleCase: keyof typeof OSTEOPHYTE_CONDYLE_CASES
): string[] => {
  const forms = OSTEOPHYTE_CONDYLE_CASES[condyleCase]
  return osteophyteCondyleGroups(margins).map((group) => osteophyteCondyleName(group, forms))
}

/** The names as the phrase lists them: «…, … и …», the last one joined by «и». */
const osteophyteCondyleList = (
  margins: readonly OsteophytePointPlace[],
  condyleCase: keyof typeof OSTEOPHYTE_CONDYLE_CASES
): string => joinRussianList(osteophyteCondyleNames(margins, condyleCase))

/**
 * The same names after «наиболее выраженные в». An «и» between two of them would drown in the «и» a name
 * merges its own sides with, so a list that has one of those switches to commas: «… в латеральном мыщелке
 * левой бедренной кости, латеральном и медиальном мыщелках левой большеберцовой кости (5+ мм)».
 */
const osteophyteCondylePlaces = (margins: readonly OsteophytePointPlace[]): string => {
  const names = osteophyteCondyleNames(margins, 'prepositional')
  return names.some((name) => name.includes(' и ')) ? names.join(', ') : joinRussianList(names)
}

/**
 * The same names for the summary sentence that lists every marked margin: the names separated by commas
 * only, so a name that carries an «и» of its own stays whole — «медиального мыщелка правой бедренной
 * кости, латерального мыщелка правой большеберцовой кости».
 */
const osteophyteCondyleEnumeration = (margins: readonly OsteophytePointPlace[]): string =>
  osteophyteCondyleNames(margins, 'genitive').join(', ')

/**
 * The phrase the osteophytes window adds to the study description (PatientXrayKneeOsteophytesModal →
 * PatientXrayStudyDetailModal): one sentence per size, and nothing else — the phrase speaks only about the
 * margins that were marked: «По краям суставных поверхностей латерального и медиального мыщелков правой
 * бедренной кости визуализируются мелкие краевые остеофиты линейной формы размером 1–2 мм. По краю
 * суставной поверхности медиального мыщелка левой большеберцовой кости определяется умеренно выраженный
 * краевой остеофит размером 2–3 мм.»
 *
 * The margins are merged by the size written on them, both joints in one sentence, and the joint is
 * named inside the condyle («правой бедренной кости») because no sentence speaks for one knee alone: a
 * single margin reads in the singular, several of them in the plural. A side marked on both knees is named
 * once, in the plural — «По краям суставных поверхностей медиальных мыщелков большеберцовых костей
 * визуализируются мелкие краевые остеофиты линейной формы размером 1–2 мм.» The sizes go from the smallest
 * to the largest, the condyles of a size keep the order of the picture.
 *
 * Three sizes and more are too many to enumerate, so they collapse into one summary sentence that first
 * lists every marked margin: «По краям латеральных и медиальных мыщелков бедренных костей и большеберцовых
 * костей определяются множественные остеофиты различного размера, наиболее выраженные в латеральном
 * мыщелке левой бедренной кости, латеральном и медиальном мыщелках левой большеберцовой кости (5+ мм).»
 * The worst size names its condyles, the millimetres alone say how large they grew.
 */
export function osteophyteDescription(notes: readonly OsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const sentences: string[] = []
  const sizes = OSTEOPHYTE_SIZES.filter((size) => notes.some((note) => note.description === size))

  if (sizes.length > 2) {
    const worst = sizes[sizes.length - 1]
    const places = osteophyteCondylePlaces(notes.filter((note) => note.description === worst))
    sentences.push(
      `По краям ${osteophyteCondyleEnumeration(notes)} определяются множественные остеофиты ` +
        `различного размера, наиболее выраженные в ${places} (${OSTEOPHYTE_SIZE_EXTENTS[worst]}).`
    )
  } else {
    for (const size of sizes) {
      const described = notes.filter((note) => note.description === size)
      const phrase = OSTEOPHYTE_SIZE_PHRASES[size]
      const names = osteophyteCondyleList(described, 'genitive')
      sentences.push(
        `${upperFirstLetter(
          described.length === 1
            ? `по краю суставной поверхности ${names} определяется ${phrase.singular}`
            : `по краям суставных поверхностей ${names} визуализируются ${phrase.plural}`
        )}.`
      )
    }
  }

  return sentences.join(' ')
}

/**
 * The states offered for the intercondylar tubercles of one knee — the list of that marker and the wording
 * of its sentence, so a renamed option is renamed once. The norm is a pick of its own, and it is also what
 * a side left unchosen reads as: the sentence about the tubercles is always written.
 */
export const OSTEOPHYTE_TUBERCLE_STATES = [
  'Не изменены',
  'Заострены',
  'Вытянуты',
  'Деформированы',
  'Уплощены'
] as const

export type OsteophyteTubercleState = (typeof OSTEOPHYTE_TUBERCLE_STATES)[number]

/** A described pair of tubercles: the knee it belongs to and the state written on it. */
export interface OsteophyteTubercleNote {
  joint: JointSpacePointPlace['joint']
  description: OsteophyteTubercleState
}

/** How a state is worded after «Бугорки межмыщелковых возвышений», the subject of the sentence. */
const OSTEOPHYTE_TUBERCLE_PREDICATES: Record<OsteophyteTubercleState, string> = {
  'Не изменены': 'не изменены',
  Заострены: 'заострены',
  Вытянуты: 'вытянуты',
  Деформированы: 'деформированы',
  Уплощены: 'уплощены'
}

/**
 * The sentence about the intercondylar tubercles, appended after the phrase about the osteophytes of the
 * same window. A side left unchosen is the norm, so the sentence is written even when the markers were
 * not touched: a state both knees share stays one sentence («Бугорки межмыщелковых возвышений
 * заострены»), two different ones are named per side («Бугорки межмыщелковых возвышений справа
 * заострены, слева уплощены»).
 */
export function osteophyteTubercleDescription(notes: readonly OsteophyteTubercleNote[]): string {
  const stateOf = (joint: OsteophyteTubercleNote['joint']): OsteophyteTubercleState =>
    notes.find((note) => note.joint === joint)?.description ?? 'Не изменены'

  const right = stateOf('right')
  const left = stateOf('left')

  if (right === left) {
    return `Бугорки межмыщелковых возвышений ${OSTEOPHYTE_TUBERCLE_PREDICATES[right]}.`
  }

  return (
    `Бугорки межмыщелковых возвышений ${JOINT_SURFACE_JOINT_ADVERBS.right} ` +
    `${OSTEOPHYTE_TUBERCLE_PREDICATES[right]}, ${JOINT_SURFACE_JOINT_ADVERBS.left} ` +
    `${OSTEOPHYTE_TUBERCLE_PREDICATES[left]}.`
  )
}

/** The two poles of a patella a window can mark: the ends of its contour the osteophytes settle on. */
export type PatellaPole = 'upper' | 'lower'

/** Where a marked pole sits: the joint (the patient's side) and the pole of that patella. */
export interface PatellaOsteophytePointPlace {
  joint: JointSpacePointPlace['joint']
  pole: PatellaPole
}

/**
 * A described pole of a patella: its place and the size written on it, e.g. «Крупные (3-5 мм)». The
 * sizes are the buttons' own strings (OSTEOPHYTE_SIZES), as in the osteophytes window.
 */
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
 * The phrase the patella window adds to the study description (PatientXrayKneePatellaModal →
 * PatientXrayStudyDetailModal): one sentence per size, the smallest first —
 * «Контур правого надколенника в области верхнего полюса деформирован краевыми остеофитами размерами
 * 3–5 мм.»
 *
 * The poles are merged by the size written on them, as the margins are in osteophyteDescription: a pole
 * marked on both patellae is named once, in the plural — «Контуры обоих надколенников в области верхних
 * полюсов деформированы краевыми остеофитами размерами 1–2 мм.» Two poles of one patella keep its
 * outline in the singular, only the pole noun goes plural. A window without a mark gives an empty string,
 * so the empty phrase never reaches the field.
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

    // The picture holds two poles when either patella shows both of them or both patellae show one, and
    // only the outline of a single patella stays in the singular.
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
 * A described joint space of one patella: the patella, named by the patient's side, and the narrowing
 * written on its circle, e.g. «Умеренно сужена». The patellofemoral gap is one gap per patella, so the
 * place needs no side of its own, unlike the joint space of the knee joints.
 */
export interface PatellaJointSpaceNote {
  joint: JointSpacePointPlace['joint']
  description: string
}

/**
 * The phrase the two joint space circles of the patella window add to the study description
 * (PatientXrayKneePatellaModal → PatientXrayStudyDetailModal). Both patellae described the same way
 * speak as one: «Суставные щели обоих надколенников сужены умеренно.» Otherwise every patella gets a
 * sentence of its own — the described ones first, the left before the right, because what is found
 * comes first — and an unmarked circle reads as the norm:
 * «Суставная щель правого надколенника умеренно сужена. Суставная щель левого надколенника не сужена.»
 *
 * The verb stays inside the description («Умеренно сужена»), so only the shared sentence takes the
 * adverb from the table and a description the table does not know switches the phrase to the
 * per-patella sentences, keeping its own wording. A window without a mark gives an empty string, so the
 * empty phrase never reaches the field.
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

/**
 * Choices of the general window of the knee joints (PatientXrayKneeGeneralModal): the bone
 * destruction, the congruence of the articular surfaces, a tibial subluxation and its side, and a
 * prosthesis. The strings are user-facing, therefore Russian, and they are the options themselves —
 * the phrase (kneeGeneralDescription) is built from them, so a renamed option is renamed once.
 */
export const KNEE_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const KNEE_CONGRUENCE_OPTIONS = ['Не нарушена', 'Вальгусная (Х)', 'Варусная (О)'] as const
export const KNEE_SUBLUXATION_OPTIONS = ['Медиальный', 'Латеральный'] as const
export const KNEE_SIDE_OPTIONS = ['Справа', 'Слева'] as const
export const KNEE_ENDOPROSTHESIS_OPTIONS = ['Справа', 'Слева', 'С двух сторон'] as const

export type KneeBoneDestruction = (typeof KNEE_BONE_DESTRUCTION_OPTIONS)[number]
export type KneeCongruence = (typeof KNEE_CONGRUENCE_OPTIONS)[number]
export type KneeSubluxation = (typeof KNEE_SUBLUXATION_OPTIONS)[number]
export type KneeSide = (typeof KNEE_SIDE_OPTIONS)[number]
export type KneeEndoprosthesis = (typeof KNEE_ENDOPROSTHESIS_OPTIONS)[number]

/**
 * The answers of the general window. The first two have a default each — the norm the window opens
 * on — while `null` means nothing was picked, and the phrase then says nothing about the
 * subluxation, its side or the prosthesis.
 */
export interface KneeGeneralCharacteristics {
  boneDestruction: KneeBoneDestruction
  congruence: KneeCongruence
  subluxation: KneeSubluxation | null
  side: KneeSide | null
  endoprosthesis: KneeEndoprosthesis | null
}

/** Every phrase of the window opens with this, whichever answer the bone destruction got. */
const KNEE_GENERAL_PREAMBLE = 'На представленных рентгенограммах обоих коленных суставов'

const KNEE_BONE_DESTRUCTION_CLAUSES: Record<KneeBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const KNEE_CONGRUENCE_SENTENCE = 'Конгруэнтность суставных поверхностей не нарушена.'

/** The deformity as the dative after «по … типу»; `null` — the surfaces meet as they should. */
const KNEE_DEFORMITY_TYPES: Record<KneeCongruence, string | null> = {
  'Не нарушена': null,
  'Вальгусная (Х)': 'вальгусному',
  'Варусная (О)': 'варусному'
}

/** The side of the subluxation as the genitive after «признаки … подвывиха». */
const KNEE_SUBLUXATION_ADJECTIVES: Record<KneeSubluxation, string> = {
  Медиальный: 'медиального',
  Латеральный: 'латерального'
}

/** The side as the adverb closing the sentence about the joint («… костей справа.»). */
const KNEE_SIDE_ADVERBS: Record<KneeSide, string> = {
  Справа: 'справа',
  Слева: 'слева'
}

/**
 * A prosthesis gets a sentence of its own instead of a label: the joint in the genitive after
 * «эндопротез».
 */
const KNEE_ENDOPROSTHESIS_JOINTS: Record<KneeEndoprosthesis, string> = {
  Справа: 'правого коленного сустава',
  Слева: 'левого коленного сустава',
  'С двух сторон': 'обоих коленных суставов'
}

const KNEE_ENDOPROSTHESIS_FINDINGS =
  'признаков миграции или нарушения целостности металлоконструкции не выявлено.'

/**
 * The line a prosthesis ends the phrase with: it names the knee that is still left to describe, so
 * the per-knee phrases of the other windows are appended under it — the other knee, not the one the
 * prosthesis is on. A prosthesis on both knees leaves no other knee to name, and the phrase falls
 * back to the right one, where the per-knee description starts.
 */
const KNEE_ENDOPROSTHESIS_HEADINGS: Record<KneeEndoprosthesis, string> = {
  Справа: 'Левый коленный сустав:',
  Слева: 'Правый коленный сустав:',
  'С двух сторон': 'Правый коленный сустав:'
}

/**
 * The sentence about the joint as a whole: the deformity and the subluxation share it, the way they
 * are dictated together, and the picked side closes it — one word for both clauses. With neither
 * there is nothing the side could qualify, so the answer «Не нарушена» is repeated as the norm the
 * window opens on.
 */
function kneeJointSentence(
  deformityType: string | null,
  subluxationAdjective: string | null,
  side: string | null
): string {
  const sideSuffix = side === null ? '' : ` ${side}`

  if (deformityType !== null && subluxationAdjective !== null) {
    return (
      `Определяется деформация коленных суставов по ${deformityType} типу и признаки ` +
      `${subluxationAdjective} подвывиха большеберцовой кости${sideSuffix}.`
    )
  }

  if (deformityType !== null) {
    return `Определяется деформация коленных суставов по ${deformityType} типу${sideSuffix}.`
  }

  if (subluxationAdjective !== null) {
    return `Определяются признаки ${subluxationAdjective} подвывиха большеберцовой кости${sideSuffix}.`
  }

  return KNEE_CONGRUENCE_SENTENCE
}

/**
 * The phrase the general window adds to the study description: the preamble with the bone
 * destruction, then the joint — its congruence, or the deformity and the subluxation ended by the
 * picked side — and a picked prosthesis last, followed by the line that opens the other knee. Like
 * the phrases of the other windows it never comes out empty: the first two answers open on their
 * defaults, so the window has nothing to wait for. The sentences are joined by a space, as in
 * jointSpaceDescription, and only the prosthesis line breaks the phrase in two.
 */
export function kneeGeneralDescription(characteristics: KneeGeneralCharacteristics): string {
  const { boneDestruction, congruence, subluxation, side, endoprosthesis } = characteristics

  const phrase = [
    `${KNEE_GENERAL_PREAMBLE} ${KNEE_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    kneeJointSentence(
      KNEE_DEFORMITY_TYPES[congruence],
      subluxation === null ? null : KNEE_SUBLUXATION_ADJECTIVES[subluxation],
      side === null ? null : KNEE_SIDE_ADVERBS[side]
    )
  ].join(' ')

  if (endoprosthesis === null) return phrase

  return (
    `${phrase} Определяется эндопротез ${KNEE_ENDOPROSTHESIS_JOINTS[endoprosthesis]}, ` +
    `${KNEE_ENDOPROSTHESIS_FINDINGS}\n${KNEE_ENDOPROSTHESIS_HEADINGS[endoprosthesis]}`
  )
}

/**
 * Исследования одной даты — ветка дерева в списке: дата уходит в шапку ветки, строки — в её
 * содержимое.
 */
export interface XrayStudyGroup {
  /** Дата ровно как в базе ('YYYY-MM-DD'; '' — не заполнена). По ней ветки и различаются. */
  studyDate: string
  /** Исследования этой даты в том порядке, в каком их отдал main, — свежие сверху. */
  studies: XrayStudyDto[]
}

/**
 * Собирает список в дерево по дате исследования: строки одного дня становятся одной веткой.
 *
 * Порядок строк и дат сохраняется (main отдаёт исследования свежими сверху, а Map помнит
 * порядок вставки), поэтому дерево показывает то же, что и прежний плоский список. Ветка из
 * одного исследования — тоже ветка: список рисует деревом каждый день, а не только те, где
 * строк несколько (PatientXrayStudies), и отсеивать одиночек здесь незачем.
 */
export function groupStudiesByDate(studies: XrayStudyDto[]): XrayStudyGroup[] {
  const groups = new Map<string, XrayStudyDto[]>()

  for (const study of studies) {
    const sameDate = groups.get(study.studyDate)
    if (sameDate === undefined) groups.set(study.studyDate, [study])
    else sameDate.push(study)
  }

  return [...groups].map(([studyDate, items]) => ({ studyDate, studies: items }))
}

/**
 * Что знает раздел о данных: загрузка, готовый список и ошибка чтения.
 * `total` — число исследований во всей базе: по нему отличаем «нет переноса из v1»
 * (0) от «у пациента нет исследований».
 */
export type XrayStudiesState =
  | { status: 'loading' }
  | { status: 'loaded'; items: XrayStudyDto[]; total: number }
  | { status: 'error' }

/**
 * Исследования пациента для карты: свежие сверху плюс число строк во всей таблице.
 *
 * Три состояния раздела одним значением: загрузка, данные и ошибка. Сброса состояния
 * в эффекте нет намеренно — синхронный setState в теле эффекта вызывает каскадный
 * рендер (правило react-hooks/set-state-in-effect). Карточка живёт с одним patientId,
 * а `retry` возвращает загрузку прямо из обработчика клика.
 *
 * `refresh` — то же чтение, но без состояния «Загрузка…»: им обновляют список после
 * добавления исследования (форма в PatientTabs), когда данные уже на экране. Показывать
 * вместо этого «Загрузка исследований…» значило бы мигнуть пустым разделом и потерять
 * бейдж у вкладки ровно в тот момент, когда пользователь ждёт появления новой строки.
 */
export function useXrayStudies(patientId: number): {
  state: XrayStudiesState
  retry: () => void
  refresh: () => void
} {
  const [state, setState] = useState<XrayStudiesState>({ status: 'loading' })
  /** Номер попытки: «Повторить» и refresh перезапускают загрузку. */
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    void Promise.all([window.api.xray.studies(patientId), window.api.xray.count()])
      .then(([items, total]) => {
        if (cancelled) return
        setState({ status: 'loaded', items, total })
      })
      .catch((cause) => {
        if (cancelled) return
        console.error('[xray] не удалось прочитать исследования:', cause)
        setState({ status: 'error' })
      })

    return () => {
      cancelled = true
    }
  }, [patientId, attempt])

  // Ссылка стабильна: «Повторить» уходит в панель раздела как есть, и её перерисовка
  // (например, при переключении вкладок) не перезапускает загрузку исследований.
  const retry = useCallback((): void => {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }, [])

  /** Перечитать список, оставив на экране то, что уже загружено. */
  const refresh = useCallback((): void => {
    setAttempt((value) => value + 1)
  }, [])

  return { state, retry, refresh }
}
