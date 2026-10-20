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

/** A described point: where it sits and the narrowing written on it, e.g. «Умеренно сужена». */
export interface JointSpacePointNote extends JointSpacePointPlace {
  description: string
}

/** Names the phrase is assembled from; user-facing, therefore Russian. */
const JOINT_SPACE_JOINT_LABELS: Record<JointSpacePointPlace['joint'], string> = {
  left: 'левого коленного сустава',
  right: 'правого коленного сустава'
}

const JOINT_SPACE_SIDE_LABELS: Record<JointSpacePointPlace['side'], string> = {
  lateral: 'в латеральном отделе',
  medial: 'в медиальном отделе'
}

/**
 * The order the phrase lists the joints and the sides in: the left joint first, and the lateral side
 * before the medial one within every joint.
 */
const JOINT_SPACE_JOINTS: readonly JointSpacePointPlace['joint'][] = ['left', 'right']
const JOINT_SPACE_SIDES: readonly JointSpacePointPlace['side'][] = ['lateral', 'medial']

/**
 * The narrowing is written on its own («Умеренно сужена»), but inside the phrase it follows the side
 * («в латеральном отделе умеренно сужена»), so the first letter is folded with the Russian locale —
 * the same call the patient search uses for Cyrillic case folding.
 */
const lowerFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleLowerCase('ru') + text.slice(1)

/**
 * The phrase the joint space window adds to the study description
 * (PatientXrayKneeJointSpaceModal → PatientXrayStudyDetailModal): the marked points written out, one
 * sentence per joint, e.g. «Суставная щель левого коленного сустава: в латеральном отделе умеренно
 * сужена, в медиальном отделе незначительно сужена.» A joint without marked points gives no sentence,
 * a window without any gives an empty string — the window keeps its «Добавить» button disabled in that
 * case, so the empty phrase never reaches the field.
 *
 * The phrase depends on the marks and not on the order they were made in: the left joint always goes
 * before the right one and the lateral side before the medial one, so the same marks always read the
 * same way.
 */
export function jointSpaceDescription(notes: readonly JointSpacePointNote[]): string {
  const sentences: string[] = []

  for (const joint of JOINT_SPACE_JOINTS) {
    const parts = JOINT_SPACE_SIDES.flatMap((side) => {
      const note = notes.find((item) => item.joint === joint && item.side === side)
      if (note === undefined) return []
      return [`${JOINT_SPACE_SIDE_LABELS[side]} ${lowerFirstLetter(note.description)}`]
    })

    if (parts.length > 0) {
      sentences.push(`Суставная щель ${JOINT_SPACE_JOINT_LABELS[joint]}: ${parts.join(', ')}.`)
    }
  }

  return sentences.join('\n')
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
