import { useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'
import {
  fieldValue,
  formatStudyDate,
  groupStudiesByDate,
  type XrayStudiesState,
  type XrayStudyGroup
} from '../../../lib/xray'
import PatientXrayStudyAreaModal from './PatientXrayStudyAreaModal'

interface PatientXrayStudiesProps {
  /** Что известно об исследованиях: состояние грузит навигатор разделов (useXrayStudies). */
  state: XrayStudiesState
  /** Повторить загрузку — кнопка в ветке ошибки. */
  onRetry: () => void
}

/**
 * Столбец списка: заголовок шапки, ширина и классы ячеек. Порядок и состав — как поля
 * исследования в базе (`XrayStudyDto`), кроме служебных `id`, `patientId` и `createdAt`:
 * в карточке пациента они ничего не значат. Описания среди столбцов нет: в строку оно не
 * помещается (в v1 до ~1300 знаков вместе с заключением), а окно по клику на строку
 * (PatientXrayStudyAreaModal) определяет область исследования, полей же не показывает.
 *
 * Ширины заданы заранее (`width` уходит в colgroup таблицы): по умолчанию браузер считает их
 * по содержимому видимых строк, а сворачивание дня уносит его данные из этого расчёта — и все
 * столбцы прыгают. «Дата» меряется в rem: сжатая доля заставила бы её заезжать на «Вид»,
 * растянутая оставляла бы в столбце пустоту. Остальные — доли свободного места.
 *
 * `wrap-anywhere` — чтобы длинное слово переносилось внутри столбца, а не расширяло его:
 * расширение одного столбца сдвигало бы остальные ровно так же. Исключение — «Дата»: она
 * не переносится и держит столбец по своей ширине (перенос даты читался бы как сломанная).
 *
 * Столбец «Дата» строки не заполняют: дату называет шапка ветки дня, а в ячейке стоит только
 * проводник дерева (см. XrayStudyRow). Остальные столбцы — значения полей, как они есть.
 */
const COLUMNS = [
  {
    key: 'studyDate',
    label: 'Дата',
    width: 'w-[8rem]',
    className: 'pr-3 whitespace-nowrap tabular-nums'
  },
  { key: 'studyType', label: 'Вид', width: 'w-[12%]', className: 'px-3 wrap-anywhere' },
  { key: 'studyArea', label: 'Область', width: 'w-[17%]', className: 'px-3 wrap-anywhere' },
  { key: 'cassette', label: 'Кассета', width: 'w-[8%]', className: 'px-3 wrap-anywhere' },
  {
    key: 'studyCount',
    label: 'Снимков',
    width: 'w-[7%]',
    className: 'px-3 text-right tabular-nums wrap-anywhere'
  },
  {
    key: 'radiationDose',
    label: 'Доза',
    width: 'w-[8%]',
    className: 'px-3 text-right tabular-nums wrap-anywhere'
  },
  { key: 'referredBy', label: 'Направил', width: 'w-[12%]', className: 'px-3 wrap-anywhere' },
  { key: 'referralDiagnosis', label: 'Диагноз', width: 'w-[36%]', className: 'px-3 wrap-anywhere' }
] as const

/** Ключи COLUMNS, значения которых печатает cellValue: «Дата» — забота шапки ветки. */
type ValueColumnKey = Exclude<(typeof COLUMNS)[number]['key'], 'studyDate'>

/**
 * Значение ячейки: число снимков показывается как есть, остальное — текстом, пустое поле
 * прочерком. Колонки описаны строками выше, поэтому значение выбирается по ключу поля, а не
 * по месту в разметке. Даты среди ключей нет: её печатает шапка ветки (XrayStudyGroupRows).
 */
function cellValue(columnKey: ValueColumnKey, study: XrayStudyDto): string {
  switch (columnKey) {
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
 * Строка списка: кликабельна целиком — это единственный вход в окно области исследования
 * (PatientXrayStudyAreaModal).
 * Фокус виден рамкой: с клавиатуры до строки добираются Tab, а открывает её Enter.
 *
 * Дата в строке не печатается: её назвала шапка ветки, а на месте даты стоит проводник
 * дерева — так строки одной даты читаются как одна ветка.
 */
const rowClassName =
  'cursor-pointer border-b border-neutral-100 align-top outline-none transition-colors ' +
  'duration-100 last:border-b-0 hover:bg-neutral-50 focus-visible:bg-neutral-50 ' +
  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-300'

interface XrayStudyRowProps {
  study: XrayStudyDto
  /** Куда уходит клик по строке: окно области исследования (PatientXrayStudyAreaModal). */
  onOpen: (study: XrayStudyDto) => void
  /** Проводник ветки: '├' — не последняя строка дня, '└' — последняя. */
  branch: BranchGuide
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
          {column.key === 'studyDate' ? (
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
  /** Куда уходит клик по строке ветки: окно области исследования (PatientXrayStudyAreaModal). */
  onOpen: (study: XrayStudyDto) => void
}

/**
 * Ветка дерева — исследования одной даты: шапка с датой и строки под ней. Ветку получает
 * каждый день, в том числе с единственным исследованием: список тогда выглядит однородно,
 * а строка одного дня не выбивается из дерева.
 *
 * Шапка сделана кнопкой (aria-expanded): она сворачивает и разворачивает содержимое, а дата
 * остаётся на виду и у свёрнутой ветки — по ней видно, что эта ветка скрывает. Строки ветки
 * открывают окно области исследования так же, как любые строки списка.
 */
function XrayStudyGroupRows({ group, onOpen }: XrayStudyGroupRowsProps): React.JSX.Element {
  // Ветка развёрнута сразу: свёрнутая прячет данные за лишний клик, а сворачивают её, когда
  // нужно вернуть списку прежний вид, — как в дереве файлов.
  const [expanded, setExpanded] = useState(true)
  const lastIndex = group.studies.length - 1
  const toggle = (): void => setExpanded((value) => !value)

  return (
    <>
      {/* Строка даты: сворачивает её и клик мимо даты, поэтому курсор-указатель на всей
          строке, а не только на кнопке. */}
      <tr className="cursor-pointer border-b border-neutral-100 bg-neutral-50">
        {/* Дата стоит в своём столбце «Дата», как и в прежнем плоском списке: во всю ширину
            строки она заезжала бы на соседние столбцы — шапка ветки лежит на той же сетке,
            что и строки «Дата · Вид · …». */}
        <td className="pr-3 whitespace-nowrap tabular-nums">
          <button
            type="button"
            aria-expanded={expanded}
            title={expanded ? 'Свернуть исследования даты' : 'Развернуть исследования даты'}
            onClick={toggle}
            className={
              'flex w-full items-center gap-2 rounded-md text-left text-sm font-medium ' +
              'text-neutral-800 outline-none transition-colors duration-100 hover:text-sky-800 ' +
              'focus-visible:ring-2 focus-visible:ring-sky-300'
            }
          >
            <BranchChevron expanded={expanded} />
            <span>{fieldValue(formatStudyDate(group.studyDate))}</span>
          </button>
        </td>
        {/* Остальные столбцы — одна пустая ячейка: без неё дата выпадала бы из сетки таблицы.
            Её клик сворачивает ветку так же, как клик по дате, а клавиатуре хватает кнопки. */}
        <td colSpan={COLUMNS.length - 1} onClick={toggle} />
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
 * Строки приходят двумя путями: разовым переносом из v1 (`npm run db:import`) и формой
 * «Новое исследование» — кнопкой в навигаторе разделов (PatientTabs), поэтому сама панель
 * только показывает данные, а заводит их навигатор. Пустая таблица и пустой список пациента —
 * разные случаи, и подсказки у них разные: какой именно, подсказывает count из main
 * (0 — переноса ещё не было).
 *
 * Состояние раздела приходит готовым: его грузит навигатор разделов (useXrayStudies
 * в lib/xray.ts) — счётчик исследований стоит рядом с вкладкой «Рентген», и данные нужны
 * до её открытия. Здесь остаётся показ: три состояния рисуются по-разному, а «Повторить»
 * и тихое обновление списка после добавления исследования поднимаются наверх обработчиками
 * из навигатора.
 *
 * Список — дерево по дате: каждый день собирается в ветку с шапкой-датой (XrayStudyGroupRows),
 * и день с несколькими исследованиями, и день с одним: список тогда выглядит однородно, а
 * строка одного исследования не выпадает из дерева. Ветки строит groupStudiesByDate
 * (lib/xray.ts), строку рисует XrayStudyRow; окно области исследования открывает любая строка,
 * а шапка ветки только сворачивает её.
 */
export default function PatientXrayStudies({
  state,
  onRetry
}: PatientXrayStudiesProps): React.JSX.Element {
  /** Открыто ли окно области исследования (PatientXrayStudyAreaModal). */
  const [areaModalOpen, setAreaModalOpen] = useState(false)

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
        {/* Ширины столбцов — из colgroup: тогда они зависят только от ширины окна раздела,
            а не от того, какие строки сейчас видны (иначе столбцы прыгали бы при
            сворачивании дня). */}
        <colgroup>
          {COLUMNS.map((column) => (
            <col key={column.key} className={column.width} />
          ))}
        </colgroup>
        {/* Шапка закреплена: прокручивается не окно раздела, а содержимое внутри него, и
            верхняя граница прокрутки проходит ровно по строке заголовков — поэтому при
            прокрутке шапка стоит на месте, а строки уходят под неё. bg-white — иначе строки
            просвечивали бы сквозь шапку. */}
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
            // Ключ — дата вместе с пациентом: панель разделов не пересоздаётся при выборе
            // другого пациента, и без patientId свёрнутая ветка «перешла» бы пациенту
            // с исследованиями той же даты.
            const groupKey = `${group.studies[0].patientId}:${group.studyDate}`

            // Ветку получает каждый день — и с одним исследованием тоже: список выглядит
            // однородно, и строка одного дня не выпадает из дерева.
            return (
              <XrayStudyGroupRows
                key={groupKey}
                group={group}
                // Исследование строки окну не нужно: оно определяет область по кнопкам.
                onOpen={() => setAreaModalOpen(true)}
              />
            )
          })}
        </tbody>
      </table>

      {/* Окно области исследования — поверх карточки пациента: поиск и две колонки кнопок.
          Исследование окну не передаётся: своих полей оно не показывает, область выбирают
          по кнопкам. */}
      {areaModalOpen && <PatientXrayStudyAreaModal onClose={() => setAreaModalOpen(false)} />}
    </>
  )
}
