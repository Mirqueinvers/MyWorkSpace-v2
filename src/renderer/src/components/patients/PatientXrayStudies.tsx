import { useEffect, useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'
import { descriptionPreview, fieldValue, formatStudyDate } from '../../lib/xray'
import PatientXrayStudyModal from './PatientXrayStudyModal'

interface PatientXrayStudiesProps {
  /** id пациента в таблице patients — по нему main выбирает исследования. */
  patientId: number
}

/**
 * Что знает раздел о данных: загрузка, готовый список и ошибка чтения.
 * `total` — число исследований во всей базе: по нему отличаем «нет переноса из v1»
 * (0) от «у пациента нет исследований».
 */
type XrayStudiesState =
  | { status: 'loading' }
  | { status: 'loaded'; items: XrayStudyDto[]; total: number }
  | { status: 'error' }

/**
 * Столбец списка: заголовок шапки и значение поля строки. Порядок и состав — как поля
 * исследования в базе (`XrayStudyDto`), кроме служебных `id`, `patientId` и `createdAt`:
 * в карточке пациента они ничего не значат. Описания среди столбцов нет — ему отведён
 * последний столбец с началом текста, а целиком его показывает PatientXrayStudyModal.
 */
const COLUMNS = [
  { key: 'studyDate', label: 'Дата', className: 'pr-3 whitespace-nowrap tabular-nums' },
  { key: 'studyType', label: 'Вид', className: 'px-3' },
  { key: 'studyArea', label: 'Область', className: 'px-3' },
  { key: 'cassette', label: 'Кассета', className: 'px-3 whitespace-nowrap' },
  { key: 'studyCount', label: 'Снимков', className: 'px-3 text-right tabular-nums' },
  { key: 'radiationDose', label: 'Доза', className: 'px-3 text-right tabular-nums' },
  { key: 'referredBy', label: 'Направил', className: 'px-3' },
  { key: 'referralDiagnosis', label: 'Диагноз', className: 'px-3' }
] as const

/**
 * Значение ячейки: дата переводится в ДД.ММ.ГГГГ, число снимков показывается как есть,
 * остальное — текстом, пустое поле прочерком. Колонки описаны строками выше, поэтому
 * значение выбирается по ключу поля, а не по месту в разметке.
 */
function cellValue(columnKey: (typeof COLUMNS)[number]['key'], study: XrayStudyDto): string {
  switch (columnKey) {
    case 'studyDate':
      return formatStudyDate(study.studyDate)
    case 'studyCount':
      return String(study.studyCount)
    case 'studyType':
      return fieldValue(study.studyType)
    case 'studyArea':
      return fieldValue(study.studyArea)
    case 'cassette':
      return fieldValue(study.cassette)
    case 'radiationDose':
      return fieldValue(study.radiationDose)
    case 'referredBy':
      return fieldValue(study.referredBy)
    case 'referralDiagnosis':
      return fieldValue(study.referralDiagnosis)
  }
}

const linkButtonClassName =
  'max-w-full truncate font-medium text-sky-700 outline-none transition-colors duration-100 ' +
  'hover:text-sky-900 focus-visible:ring-2 focus-visible:ring-sky-300'

/**
 * Вкладка «Рентген» карты пациента: исследования из таблицы xray_studies, свежие сверху.
 *
 * Раздел только на чтение — строки приносит разовый перенос из v1 (`npm run db:import`),
 * поэтому новых исследований здесь не заводят (в v1 их писал журнал рентгена). Пустая
 * таблица и пустой список пациента — разные случаи, и подсказки у них разные: какой
 * именно, подсказывает count из main (0 — переноса ещё не было).
 */
export default function PatientXrayStudies({
  patientId
}: PatientXrayStudiesProps): React.JSX.Element {
  // Три состояния раздела одним значением: загрузка, данные и ошибка. Сброса состояния
  // в эффекте нет намеренно — синхронный setState в теле эффекта вызывает каскадный
  // рендер (правило react-hooks/set-state-in-effect). Карточка живёт с одним patientId,
  // а «Повторить» возвращает загрузку прямо из обработчика клика.
  const [state, setState] = useState<XrayStudiesState>({ status: 'loading' })
  /** Номер попытки: кнопка «Повторить» перезапускает загрузку. */
  const [attempt, setAttempt] = useState(0)
  /** Исследование, открытое в карточке (модальное окно с полным описанием). */
  const [openedStudy, setOpenedStudy] = useState<XrayStudyDto | null>(null)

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

  const retry = (): void => {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }

  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm leading-relaxed text-red-600">
          Не удалось загрузить исследования. Попробуйте ещё раз.
        </p>
        <button
          type="button"
          onClick={retry}
          className={
            'rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium ' +
            'text-neutral-700 outline-none transition-colors duration-100 hover:bg-neutral-100 ' +
            'focus-visible:ring-2 focus-visible:ring-sky-300'
          }
        >
          Повторить
        </button>
      </div>
    )
  }

  if (state.status === 'loading') {
    return <p className="text-sm leading-relaxed text-neutral-400">Загрузка исследований…</p>
  }

  const { items, total } = state

  if (items.length === 0) {
    // Переноса ещё не было — об этом говорит пустая таблица целиком, а не пустой список
    // пациента: без этой подсказки пустой раздел выглядел бы как «у пациента нет снимков».
    if (total === 0) {
      return (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-xs leading-relaxed text-amber-800">
            Исследований нет ни у одного пациента: данные из v1 ещё не перенесены. Перенос выполняет
            команда <span className="font-mono">npm run db:import</span>.
          </p>
        </div>
      )
    }

    return (
      <p className="text-sm leading-relaxed text-neutral-500">
        По этому пациенту рентгенологических исследований нет.
      </p>
    )
  }

  return (
    <div className="flex flex-col">
      <p className="text-xs text-neutral-400">
        Исследований: <span className="tabular-nums">{items.length}</span>
      </p>

      <table className="mt-2 w-full border-collapse text-left text-sm">
        {/* Шапка закреплена: список прокручивается внутри окна раздела, и подписи столбцов
            остаются на виду. bg-white — иначе строки просвечивали бы сквозь шапку. */}
        <thead className="sticky top-0 z-10 bg-white text-xs font-medium text-neutral-400">
          <tr className="border-b border-neutral-200">
            {/* Столбцы — те поля исследования, что лежат в базе. */}
            {COLUMNS.map((column) => (
              <th key={column.key} scope="col" className={`pb-1.5 font-medium ${column.className}`}>
                {column.label}
              </th>
            ))}
            <th scope="col" className="pb-1.5 pl-3 text-right font-medium">
              Описание
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((study) => (
            // Клик по строке открывает карточку исследования: столбцов много, и врезка с
            // описанием растянула бы каждую строку на пол-экрана.
            <tr
              key={study.id}
              onClick={() => setOpenedStudy(study)}
              className="cursor-pointer border-b border-neutral-100 align-top transition-colors duration-100 last:border-b-0 hover:bg-neutral-50"
            >
              {COLUMNS.map((column) => (
                <td key={column.key} className={`py-2 text-neutral-700 ${column.className}`}>
                  {cellValue(column.key, study)}
                </td>
              ))}
              <td className="max-w-48 py-2 pl-3 text-right">
                {/* Та же карточка, но доступная с клавиатуры: у строки таблицы своей роли
                    в разметке нет, поэтому фокус в списке держит эта кнопка. */}
                <button
                  type="button"
                  onClick={(event) => {
                    // Клик по кнопке не должен срабатывать второй раз через строку.
                    event.stopPropagation()
                    setOpenedStudy(study)
                  }}
                  title={descriptionPreview(study.description) || 'Описание не заполнено'}
                  className={linkButtonClassName}
                >
                  {study.description.trim().length > 0 ? (
                    descriptionPreview(study.description)
                  ) : (
                    <span className="font-normal text-neutral-300">—</span>
                  )}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Описание исследования целиком — отдельным окном поверх карточки пациента. */}
      {openedStudy !== null && (
        <PatientXrayStudyModal study={openedStudy} onClose={() => setOpenedStudy(null)} />
      )}
    </div>
  )
}
