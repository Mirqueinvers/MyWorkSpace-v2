import { useRef, useState } from 'react'
import PatientXrayStudies from './PatientXrayStudies'

/**
 * Разделы карты пациента — вкладки контентного окна под кнопками РМИС.
 *
 * Данные есть только у «Рентгена»: исследования пациента приходят из main (таблица
 * xray_studies) и рисуются PatientXrayStudies. Остальные разделы — каркас: место под
 * снимки, осмотры и документы видно уже сейчас, а сами окна не перекраиваются, когда
 * появится хранение. Подсказка в панели говорит, что здесь окажется.
 */
const PATIENT_TABS = [
  { id: 'xray', label: 'Рентген' },
  { id: 'fluorography', label: 'Флюорография' },
  { id: 'ultrasound', label: 'УЗИ' },
  { id: 'dermatologist', label: 'Дерматолог' },
  { id: 'checkups', label: 'Мед. осмотры' },
  { id: 'sick-leaves', label: 'Больничные листы' },
  { id: 'certificates', label: 'Справки' }
] as const

type PatientTabId = (typeof PATIENT_TABS)[number]['id']

/** Разделы без данных: id → подсказка, что в них появится. */
type EmptyTabId = Exclude<PatientTabId, 'xray'>

const EMPTY_TAB_HINTS: Record<EmptyTabId, string> = {
  fluorography: 'Раздел пока пуст — флюорографии появятся здесь.',
  ultrasound: 'Раздел пока пуст — заключения УЗИ появятся здесь.',
  dermatologist: 'Раздел пока пуст — осмотры дерматолога появятся здесь.',
  checkups: 'Раздел пока пуст — медосмотры появятся здесь.',
  'sick-leaves': 'Раздел пока пуст — больничные листы появятся здесь.',
  certificates: 'Раздел пока пуст — справки появятся здесь.'
}

interface PatientTabsProps {
  /** id пациента: раздел «Рентген» читает по нему исследования. */
  patientId: number
}

/**
 * Активная вкладка — подчёркнутая линией снизу (border-b-2 с отрицательным отступом
 * ложится поверх линии окна), неактивная — серая. Ширина линии у обеих одинаковая,
 * поэтому при переключении подписи не смещаются.
 */
const tabClassName = (isActive: boolean): string =>
  'inline-flex shrink-0 items-center rounded-t-md px-3 py-2 text-sm outline-none ' +
  'transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isActive
    ? '-mb-px border-b-2 border-sky-700 font-medium text-sky-800'
    : 'border-b-2 border-transparent text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900')

/**
 * Контентное окно карты пациента: по верхнему краю переключаются разделы, тело окна
 * растягивается на остаток высоты карточки и прокручивается внутри себя — шапка с ФИО
 * и кнопками РМИС при этом остаётся на месте.
 *
 * Переключение сделано по правилам роли `tab`: фокус в списке один (roving tabindex),
 * стрелки и Home/End двигают выбор вместе с фокусом, а Tab уходит из полосы в панель.
 */
export default function PatientTabs({ patientId }: PatientTabsProps): React.JSX.Element {
  const [activeId, setActiveId] = useState<PatientTabId>('xray')
  /** Кнопки вкладок: стрелкам нужен доступ к соседям, чтобы перевести на них фокус. */
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  // Индексы вместо прямого поиска по id: стрелкам нужен номер вкладки, а не её ключ.
  const activeIndex = Math.max(
    0,
    PATIENT_TABS.findIndex((tab) => tab.id === activeId)
  )
  const activeTab = PATIENT_TABS[activeIndex]

  const selectTab = (index: number): void => {
    const tab = PATIENT_TABS[index]
    if (tab === undefined) return
    setActiveId(tab.id)
    tabRefs.current[index]?.focus()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const count = PATIENT_TABS.length
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (activeIndex + 1) % count
    else if (event.key === 'ArrowLeft') nextIndex = (activeIndex - 1 + count) % count
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = count - 1
    if (nextIndex === null) return
    // Иначе браузер сам прокрутит окно стрелкой вместо переключения раздела.
    event.preventDefault()
    selectTab(nextIndex)
  }

  return (
    <div className="mt-6 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white">
      <div
        role="tablist"
        aria-label="Разделы карты пациента"
        onKeyDown={handleKeyDown}
        // flex-wrap: узкое окно переносит вкладки во вторую строку, а не обрезает их.
        className="flex shrink-0 flex-wrap items-center gap-x-1 border-b border-neutral-200 px-2 pt-1.5"
      >
        {PATIENT_TABS.map((tab, index) => {
          const isActive = tab.id === activeId
          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element
              }}
              type="button"
              role="tab"
              id={`patient-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`patient-tabpanel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectTab(index)}
              className={tabClassName(isActive)}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* tabIndex={0} — панель доступна с клавиатуры: содержимое разделов может быть
          длиннее окна, и прокрутить его нужно уметь без мыши. */}
      <div
        role="tabpanel"
        id={`patient-tabpanel-${activeTab.id}`}
        aria-labelledby={`patient-tab-${activeTab.id}`}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto p-4 outline-none"
      >
        {activeTab.id === 'xray' ? (
          <PatientXrayStudies patientId={patientId} />
        ) : (
          <p className="text-sm leading-relaxed text-neutral-500">
            {EMPTY_TAB_HINTS[activeTab.id]}
          </p>
        )}
      </div>
    </div>
  )
}
