import { useCallback, useEffect, useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'

/**
 * Помощники раздела «Рентген» (components/patients/PatientXrayStudies.tsx,
 * PatientXrayStudyAreaModal.tsx и PatientXrayStudyFormModal.tsx): поля строки печатает список,
 * дату называет заголовок окна области исследования, а форма отдаёт те же значения в main —
 * поэтому преобразования вынесены сюда: так они не разъезжаются.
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
