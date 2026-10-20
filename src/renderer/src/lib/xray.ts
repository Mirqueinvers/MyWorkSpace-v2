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
  /** «Симметричный» or «Ассиметричный». */
  process: 'Симметричный' | 'Ассиметричный'
  /** «Равномерно» or «Неравномерно». */
  narrowing: 'Равномерно' | 'Неравномерно'
}

/** Names the phrase is assembled from; user-facing, therefore Russian. */
const JOINT_SPACE_JOINT_LABELS: Record<JointSpacePointPlace['joint'], string> = {
  left: 'левого коленного сустава',
  right: 'правого коленного сустава'
}

const JOINT_SPACE_SIDE_LABELS: Record<JointSpaceSide, string> = {
  lateral: 'в латеральном отделе',
  medial: 'в медиальном отделе'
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
  Ассиметричный: 'ассиметричны'
}

const JOINT_SPACE_NARROWING_LABELS: Record<JointSpaceCharacteristics['narrowing'], string> = {
  Равномерно: 'равномерно',
  Неравномерно: 'неравномерно'
}

/**
 * The degree of the narrowing as the phrase says it about the height of the gap: a mark reads
 * «Умеренно сужена», while the sentence about both joints reads «…, где высота снижена умеренно».
 * The keys are the descriptions the window offers (JOINT_SPACE_DESCRIPTIONS in
 * PatientXrayKneeJointSpaceModal): the flow hands every pick over as text, so a renamed option has to
 * be renamed here as well — a description the table does not know falls back to its own wording.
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
 * Both joints at once through the sides: «в медиальных отделах», «в латеральных и медиальных
 * отделах». The noun is written once, after the adjectives, because the sides share it.
 */
const jointSpaceSidesLabel = (sides: readonly JointSpaceSide[]): string =>
  `в ${sides.map((side) => JOINT_SPACE_SIDE_PLURAL_ADJECTIVES[side]).join(' и ')} отделах`

/**
 * The phrase the joint space window adds to the study description
 * (PatientXrayKneeJointSpaceModal → PatientXrayStudyDetailModal): first the two characteristics of
 * the card over the pictures as one summary sentence, then the marks written out, e.g.
 * «Рентгенологические суставные щели симметричны, неравномерно сужены.
 * Сужение отмечается в медиальных отделах обоих суставов, где высота снижена умеренно.
 * В латеральных отделах высота суставной щели сохранена.»
 *
 * The marks are read through the sides rather than through the joints: a side both joints describe the
 * same way — the same degree of narrowing, or no mark at all — is one sentence about the two joints,
 * while a side the joints describe differently stays a sentence per joint. An unmarked point is the
 * norm and reads as a preserved height, so the untouched side of the gap is mentioned as well, and it
 * goes last: what is found comes first. Two sides narrowed to the same degree share one sentence
 * («… в латеральных и медиальных отделах обоих суставов, где высота снижена умеренно»).
 *
 * The summary depends on the two choices only: the card describes both joints at once, so its answer
 * opens the phrase whatever points are marked. The rest depends on the marks and not on the order they
 * were made in: the sides go in a fixed order (lateral before medial) and so do the joints (left before
 * right), so the same marks always read the same way. A window without any mark gives an empty string —
 * the window keeps its «Добавить» button disabled in that case, so the empty phrase never reaches the
 * field.
 *
 * The sentences are joined by a space, not by a line break: the phrase lands in the description as one
 * paragraph, next to the sentence it follows, and a new line after a full stop would read as a separate
 * entry of the report.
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

  /** Sides both joints describe the same way: one sentence speaks for the two of them. */
  const sharedSides = JOINT_SPACE_SIDES.filter(
    (side) => descriptionOf('left', side) === descriptionOf('right', side)
  )

  // Sides narrowed to the same degree share a sentence, hence the grouping; it also keeps the order of
  // JOINT_SPACE_SIDES, because a Map remembers the order its keys were inserted in.
  const narrowedSides = new Map<string, JointSpaceSide[]>()
  for (const side of sharedSides) {
    const description = descriptionOf('left', side)
    if (description === null) continue
    narrowedSides.set(description, [...(narrowedSides.get(description) ?? []), side])
  }

  for (const [description, sides] of narrowedSides) {
    const degree = JOINT_SPACE_NARROWING_DEGREES[description] ?? lowerFirstLetter(description)
    sentences.push(
      `Сужение отмечается ${jointSpaceSidesLabel(sides)} обоих суставов, ` +
        `где высота снижена ${degree}.`
    )
  }

  // The preserved sides follow what is found: they are the unmarked points, taken as the norm.
  for (const side of sharedSides) {
    if (descriptionOf('left', side) !== null) continue
    sentences.push(
      `${upperFirstLetter(jointSpaceSidesLabel([side]))} высота суставной щели сохранена.`
    )
  }

  // The sides the joints describe differently: still one sentence per joint, and only its marked points
  // are listed — the wording for an asymmetric lesion is not written yet.
  for (const joint of JOINT_SPACE_JOINTS) {
    const parts = JOINT_SPACE_SIDES.flatMap((side) => {
      if (sharedSides.includes(side)) return []
      const description = descriptionOf(joint, side)
      if (description === null) return []
      return [`${JOINT_SPACE_SIDE_LABELS[side]} ${lowerFirstLetter(description)}`]
    })

    if (parts.length > 0) {
      sentences.push(`Суставная щель ${JOINT_SPACE_JOINT_LABELS[joint]}: ${parts.join(', ')}.`)
    }
  }

  return sentences.join(' ')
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
