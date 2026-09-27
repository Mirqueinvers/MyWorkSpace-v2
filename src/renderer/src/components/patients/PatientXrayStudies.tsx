import { useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'
import {
  fieldValue,
  formatStudyDate,
  groupStudiesByDate,
  type XrayStudiesState,
  type XrayStudyGroup
} from '../../lib/xray'
import PatientXrayStudyModal from './PatientXrayStudyModal'

interface PatientXrayStudiesProps {
  /** Что известно об исследованиях: состояние грузит навигатор разделов (useXrayStudies). */
  state: XrayStudiesState
  /** Повторить загрузку — кнопка в ветке ошибки. */
  onRetry: () => void
}

/**
 * Столбец списка: заголовок шапки и значение поля строки. Порядок и состав — как поля
 * исследования в базе (`XrayStudyDto`), кроме служебных `id`, `patientId` и `createdAt`:
 * в карточке пациента они ничего не значат. Описания среди столбцов нет: в строку оно не
 * помещается, и целиком его показывает PatientXrayStudyModal — окно по клику на строку.
 *
 * Столбец «Дата» — единственный, чьё содержимое зависит от дерева: у строки внутри ветки
 * вместо даты стоит только проводник (см. XrayStudyRow), сама дата написана в шапке ветки.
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

/** Проводник ветки дерева: '├' — не последняя строка даты, '└' — последняя. */
type BranchGuide = '├' | '└'

/**
 * Строка списка: кликабельна целиком — это единственный вход в карточку исследования.
 * Фокус виден рамкой: с клавиатуры до строки добираются Tab, а открывает её Enter.
 *
 * Одна и та же строка служит и одиночной записи, и строке внутри ветки: `branch` лишь
 * заменяет дату проводником дерева — дату уже назвала шапка ветки.
 */
const rowClassName =
  'cursor-pointer border-b border-neutral-100 align-top outline-none transition-colors ' +
  'duration-100 last:border-b-0 hover:bg-neutral-50 focus-visible:bg-neutral-50 ' +
  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-300'

interface XrayStudyRowProps {
  study: XrayStudyDto
  /** Куда уходит клик по строке: карточка исследования. */
  onOpen: (study: XrayStudyDto) => void
  /** Проводник ветки; null — запись из одного исследования (дата стоит в своей ячейке). */
  branch: BranchGuide | null
}

function XrayStudyRow({ study, onOpen, branch }: XrayStudyRowProps): React.JSX.Element {
  const open = (): void => onOpen(study)

  return (
    <tr
      tabIndex={0}
      onClick={open}
      onKeyDown={(event) => {
        // Enter и пробел — как у кнопки: строка здесь единственное, что нажимается.
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        open()
      }}
      className={rowClassName}
    >
      {COLUMNS.map((column) => (
        <td key={column.key} className={`py-2 text-neutral-700 ${column.className}`}>
          {column.key === 'studyDate' && branch !== null ? (
            // Проводник — знак дерева, а не данные: читать его незачем, дату назвала шапка.
            <span aria-hidden="true" className="pl-3 text-neutral-300">
              {branch}
            </span>
          ) : (
            cellValue(column.key, study)
          )}
        </td>
      ))}
    </tr>
  )
}

/** Сколько исследований в ветке: «2 исследования» читается, а «2 исследование» — нет. */
function studiesCountLabel(count: number): string {
  const tens = count % 100
  const ones = count % 10
  if (tens >= 11 && tens <= 14) return `${count} исследований`
  if (ones === 1) return `${count} исследование`
  if (ones >= 2 && ones <= 4) return `${count} исследования`
  return `${count} исследований`
}

/**
 * Стрелка ветки: вправо у свёрнутой, вниз у развёрнутой. Приём тот же, что у выпадающих
 * списков напоминаний (ReminderRepeatPicker, ReminderTimePicker), — шеврон поворотом, только
 * на 90°, а не на 180°.
 */
function BranchChevron({ expanded }: { expanded: boolean }): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-3.5 w-3.5 shrink-0 text-neutral-400 transition-transform duration-150 ${
        expanded ? 'rotate-90' : ''
      }`}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

interface XrayStudyGroupRowsProps {
  group: XrayStudyGroup
  /** Куда уходит клик по строке ветки: карточка исследования. */
  onOpen: (study: XrayStudyDto) => void
}

/**
 * Ветка дерева — исследования одной даты: шапка с датой и строки под ней.
 *
 * Шапка сделана кнопкой (aria-expanded): она сворачивает и разворачивает содержимое, а дата
 * и число исследований остаются на виду и у свёрнутой ветки — по шапке видно, что внутри,
 * и раскрывать её ради этого не нужно. Строки ветки открывают карточку так же, как обычные
 * строки списка.
 */
function XrayStudyGroupRows({ group, onOpen }: XrayStudyGroupRowsProps): React.JSX.Element {
  // Ветка развёрнута сразу: свёрнутая прячет данные за лишний клик, а сворачивают её, когда
  // нужно вернуть списку прежний вид, — как в дереве файлов.
  const [expanded, setExpanded] = useState(true)
  const lastIndex = group.studies.length - 1

  return (
    <>
      <tr className="border-b border-neutral-100 bg-neutral-50">
        {/* Шапка ветки — одна ячейка во всю ширину: дата и счётчик относятся к ветке целиком,
            а не к какому-то её столбцу. */}
        <td colSpan={COLUMNS.length} className="px-3 py-1.5">
          <button
            type="button"
            aria-expanded={expanded}
            title={expanded ? 'Свернуть исследования даты' : 'Развернуть исследования даты'}
            onClick={() => setExpanded((value) => !value)}
            className={
              'flex w-full items-center gap-2 rounded-md text-left text-sm font-medium ' +
              'text-neutral-800 outline-none transition-colors duration-100 hover:text-sky-800 ' +
              'focus-visible:ring-2 focus-visible:ring-sky-300'
            }
          >
            <BranchChevron expanded={expanded} />
            <span className="tabular-nums">{fieldValue(formatStudyDate(group.studyDate))}</span>
            <span className="text-xs font-normal text-neutral-400">
              {studiesCountLabel(group.studies.length)}
            </span>
          </button>
        </td>
      </tr>

      {expanded &&
        group.studies.map((study, index) => (
          <XrayStudyRow
            key={study.id}
            study={study}
            onOpen={onOpen}
            branch={index === lastIndex ? '└' : '├'}
          />
        ))}
    </>
  )
}

/**
 * Вкладка «Рентген» карты пациента: исследования из таблицы xray_studies, свежие сверху.
 *
 * Раздел только на чтение — строки приносит разовый перенос из v1 (`npm run db:import`),
 * поэтому новых исследований здесь не заводят (в v1 их писал журнал рентгена). Пустая
 * таблица и пустой список пациента — разные случаи, и подсказки у них разные: какой
 * именно, подсказывает count из main (0 — переноса ещё не было).
 *
 * Состояние раздела приходит готовым: его грузит навигатор разделов (useXrayStudies
 * в lib/xray.ts) — счётчик исследований стоит рядом с вкладкой «Рентген», и данные нужны
 * до её открытия. Здесь остаётся показ: три состояния рисуются по-разному, а «Повторить»
 * поднимается наверх обработчиком из навигатора.
 *
 * Список — дерево по дате: несколько исследований одного дня собираются в ветку с шапкой
 * «дата и число исследований» (XrayStudyGroupRows), запись из одного исследования остаётся
 * обычной строкой. Ветки строит groupStudiesByDate (lib/xray.ts), строку рисует XrayStudyRow;
 * карточку исследования открывает любая строка, шапка ветки только сворачивает её.
 */
export default function PatientXrayStudies({
  state,
  onRetry
}: PatientXrayStudiesProps): React.JSX.Element {
  /** Исследование, открытое в карточке (модальное окно с полным описанием). */
  const [openedStudy, setOpenedStudy] = useState<XrayStudyDto | null>(null)

  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm leading-relaxed text-red-600">
          Не удалось загрузить исследования. Попробуйте ещё раз.
        </p>
        <button
          type="button"
          onClick={onRetry}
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

  // Дерево по дате: строки одного дня становятся одной веткой. Порядок при этом не меняется —
  // groupStudiesByDate сохраняет тот, в котором исследования пришли из main (свежие сверху).
  const groups = groupStudiesByDate(items)

  return (
    <>
      {/* Число исследований показывает бейдж у вкладки «Рентген» (PatientTabs): строка со
          счётчиком внутри раздела дублировала бы его и съедала место над таблицей. */}
      <table className="w-full border-collapse text-left text-sm">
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
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const [firstStudy] = group.studies
            // Ключ — дата вместе с пациентом: панель разделов не пересоздаётся при выборе
            // другого пациента, и без patientId свёрнутая ветка «перешла» бы пациенту
            // с исследованиями той же даты.
            const groupKey = `${firstStudy.patientId}:${group.studyDate}`

            // Запись из одного исследования остаётся обычной строкой: ветка ради одной строки
            // добавила бы уровень вложенности, ничего не сгруппировав.
            return group.studies.length === 1 ? (
              <XrayStudyRow
                key={groupKey}
                study={firstStudy}
                onOpen={setOpenedStudy}
                branch={null}
              />
            ) : (
              <XrayStudyGroupRows key={groupKey} group={group} onOpen={setOpenedStudy} />
            )
          })}
        </tbody>
      </table>

      {/* Описание исследования целиком — отдельным окном поверх карточки пациента. */}
      {openedStudy !== null && (
        <PatientXrayStudyModal study={openedStudy} onClose={() => setOpenedStudy(null)} />
      )}
    </>
  )
}
