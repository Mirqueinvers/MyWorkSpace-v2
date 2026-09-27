import { useRef, useState } from 'react'
import { useXrayStudies } from '../../lib/xray'
import PatientXrayStudies from './PatientXrayStudies'

/**
 * Разделы карты пациента — вкладки полосы-навигатора над контентным окном.
 *
 * Данные есть только у «Рентгена»: исследования пациента приходят из main (таблица
 * xray_studies) и рисуются PatientXrayStudies, а их число видно бейджем у самой вкладки.
 * Остальные разделы — каркас: место под снимки, осмотры и документы видно уже сейчас, а сами
 * окна не перекраиваются, когда появится хранение. Подсказка в панели говорит, что здесь
 * окажется.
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
 * Вкладка навигатора — «таблетка»: активная выделена белым фоном с рамкой и тенью,
 * неактивная — серым текстом. Подчёркивания с отрицательным отступом (`-mb-px`) здесь нет
 * намеренно: полоса вкладок больше не лежит на верхнем краю окна, подмешиваться к его рамке
 * нечему, а разделение видно по отступу до окна. Рамка у активной вкладки — ring, а не
 * border, чтобы размер таблетки не менялся при переключении и подписи не смещались.
 */
const tabClassName = (isActive: boolean): string =>
  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm outline-none ' +
  'transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isActive
    ? 'bg-white font-medium text-sky-800 shadow-sm ring-1 ring-neutral-200'
    : 'text-neutral-600 hover:bg-white hover:text-neutral-900')

/**
 * Счётчик исследований у вкладки — бейдж, как у запланированных напоминаний в Reminders:
 * цифра видна сразу в полосе, а имя вкладки озвучивает её целиком (aria-label ниже).
 */
const badgeClassName = (isActive: boolean): string =>
  'inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.65rem] ' +
  'leading-none font-semibold tabular-nums ' +
  (isActive ? 'bg-sky-700 text-white' : 'bg-neutral-200 text-neutral-600')

/**
 * Разделы карты пациента: полоса-навигатор и окно содержимого — соседние блоки, а не одна
 * рамка. Поэтому заголовки («Рентген», «УЗИ», …) читаются как переключатель, а не сливаются
 * с тем, что показано внутри: у полосы свой фон и своя рамка, у окна — свои.
 *
 * Высоту делит окно: оно растягивается на остаток высоты карточки и прокручивается внутри
 * себя — шапка с ФИО и кнопками РМИС при этом остаётся на месте.
 *
 * Переключение сделано по правилам роли `tab`: фокус в списке один (roving tabindex),
 * стрелки и Home/End двигают выбор вместе с фокусом, а Tab уходит из полосы в панель.
 */
export default function PatientTabs({ patientId }: PatientTabsProps): React.JSX.Element {
  const [activeId, setActiveId] = useState<PatientTabId>('xray')
  /** Кнопки вкладок: стрелкам нужен доступ к соседям, чтобы перевести на них фокус. */
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  /**
   * Исследования грузит навигатор, а не панель раздела: счётчик нужен у вкладки сразу,
   * до открытия «Рентгена». Заодно список переживает переключение вкладок — панель получает
   * уже загруженные данные и не запрашивает их заново (панель размонтируется при уходе).
   */
  const { state: xrayState, retry: retryXray } = useXrayStudies(patientId)
  /** Число исследований пациента для бейджа; пока данные не пришли — null (бейджа нет). */
  const xrayCount = xrayState.status === 'loaded' ? xrayState.items.length : null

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
    <div className="mt-6 flex min-h-0 flex-1 flex-col">
      {/* Полоса разделов: своя рамка и светлый фон. Окно содержимого идёт отдельной карточкой
          ниже (см. tabpanel) — так заголовки не сливаются с тем, что в окне показано. */}
      <div
        role="tablist"
        aria-label="Разделы карты пациента"
        onKeyDown={handleKeyDown}
        // flex-wrap: узкое окно переносит вкладки во вторую строку, а не обрезает их.
        className="flex shrink-0 flex-wrap items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1"
      >
        {PATIENT_TABS.map((tab, index) => {
          const isActive = tab.id === activeId
          // Счётчик есть только у «Рентгена»: остальные разделы данных пока не имеют.
          const count = tab.id === 'xray' ? xrayCount : null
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
              // Имя вкладки повторяет цифру бейджа словами: «Рентген, исследований: 3».
              aria-label={count === null ? undefined : `${tab.label}, исследований: ${count}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectTab(index)}
              className={tabClassName(isActive)}
            >
              {tab.label}
              {count !== null && <span className={badgeClassName(isActive)}>{count}</span>}
            </button>
          )
        })}
      </div>

      {/* Прокрутка отдана содержимому внутри окна, а не самому окну. Тогда окно держит
          вертикальный отступ (py-4), и верхняя граница прокрутки проходит ровно по строке
          заголовков таблицы исследований: при прокрутке шапка не двигается, строки уходят
          под неё. У самого прокручиваемого блока тот же отступ стал бы неподвижной полосой,
          в которой виден хвост ушедшей строки, а верхняя граница прокрутки оказалась бы выше
          шапки — и она «прижималась» бы к верхнему краю окна. Горизонтальный отступ (px-4)
          взят содержимым: так поле не съедается полосой прокрутки, и колесо работает по всей
          ширине окна.
          tabIndex={0} — прокрутка нужна и без мыши, поэтому окно доступно с клавиатуры.
          Кольцо фокуса видимое: outline-none без него оставляло панель в фокусе «невидимой».
          no-scrollbar прячет полосу прокрутки: она шла бы поверх столбцов таблицы
          исследований и читалась бы как ещё один столбец. Прокрутка при этом остаётся —
          колесом, тачпадом и с клавиатуры; так же сделаны окно формы пациента
          (PatientFormModal) и окно описания исследования (PatientXrayStudyModal). */}
      <div
        role="tabpanel"
        id={`patient-tabpanel-${activeTab.id}`}
        aria-labelledby={`patient-tab-${activeTab.id}`}
        className={
          'mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-neutral-200 ' +
          'bg-white py-4'
        }
      >
        <div
          tabIndex={0}
          className={
            'no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 outline-none ' +
            'focus-visible:ring-2 focus-visible:ring-sky-300'
          }
        >
          {activeTab.id === 'xray' ? (
            <PatientXrayStudies state={xrayState} onRetry={retryXray} />
          ) : (
            <p className="text-sm leading-relaxed text-neutral-500">
              {EMPTY_TAB_HINTS[activeTab.id]}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
