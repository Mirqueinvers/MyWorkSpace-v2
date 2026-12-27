import { useRef, useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'
import { useXrayStudies } from './xray/xray'
import { useToast } from '../../lib/toast'
import PatientXrayStudies from './xray/PatientXrayStudies'
import PatientXrayStudyAreaPicker from './xray/PatientXrayStudyAreaPicker'
import PatientXrayStudyFormModal from './xray/PatientXrayStudyFormModal'
import Toast from '../ui/Toast'

/**
 * The sections of a patient card: the tabs of the strip above the content window. Only «Рентген» has
 * data yet, and the action that creates a row lives next to the strip rather than inside the table.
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

/** Sections without data: id → the hint of what will appear there. */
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
  /** Patient id: the «Рентген» section reads the studies by it. */
  patientId: number
}

/** A strip tab: the active one is a white pill with a ring, so the pill keeps its size when switching. */
const tabClassName = (isActive: boolean): string =>
  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm outline-none ' +
  'transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isActive
    ? 'bg-white font-medium text-sky-800 shadow-sm ring-1 ring-neutral-200'
    : 'text-neutral-600 hover:bg-white hover:text-neutral-900')

/** The study counter of a tab: a badge, as the scheduled reminders have one. */
const badgeClassName = (isActive: boolean): string =>
  'inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.65rem] ' +
  'leading-none font-semibold tabular-nums ' +
  (isActive ? 'bg-sky-700 text-white' : 'bg-neutral-200 text-neutral-600')

/** «Новое исследование»: the same button as «Добавить пациента», standing above the section window. */
const addStudyButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

/**
 * The sections of a patient card: the tab strip and the content window are neighbouring blocks, so the
 * window takes the rest of the card height and scrolls inside itself — the header with the name stays put.
 * Switching follows the `tab` role: one roving tabindex, arrows and Home/End move the choice with the focus.
 */
export default function PatientTabs({ patientId }: PatientTabsProps): React.JSX.Element {
  const [activeId, setActiveId] = useState<PatientTabId>('xray')
  /** Tab buttons: the arrow keys need the neighbours to move the focus to. */
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  /**
   * The studies are loaded here, not in the section panel: the tab needs its counter before the section
   * opens, and the list survives a tab switch. `refresh` re-reads it quietly after a new study — see
   * useXrayStudies in xray.ts.
   */
  const { state: xrayState, retry: retryXray, refresh: refreshXray } = useXrayStudies(patientId)
  /**
   * The new-study flow of the strip button: the area list opens first, and the form opens with the
   * area it reported (`newStudyArea` stays null until then).
   */
  const [isPickingStudyArea, setIsPickingStudyArea] = useState(false)
  const [newStudyArea, setNewStudyArea] = useState<string | null>(null)
  /** The study whose fields the form edits: the pencil of its row in the list. */
  const [editingStudy, setEditingStudy] = useState<XrayStudyDto | null>(null)
  // The toast is shown by the section the row went to: the patient card knows nothing about the add.
  const { toast, showToast } = useToast()
  /** The study count for the badge; null until the data arrives (no badge then). */
  const xrayCount = xrayState.status === 'loaded' ? xrayState.items.length : null

  // Indices instead of a lookup by id: the arrow keys need a position in the strip, not a key.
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
    event.preventDefault()
    selectTab(nextIndex)
  }

  return (
    <div className="mt-6 flex min-h-0 flex-1 flex-col">
      <div
        role="tablist"
        aria-label="Разделы карты пациента"
        onKeyDown={handleKeyDown}
        className="flex shrink-0 flex-wrap items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1"
      >
        {PATIENT_TABS.map((tab, index) => {
          const isActive = tab.id === activeId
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

      {activeTab.id === 'xray' && (
        <div className="mt-3 flex shrink-0 items-center justify-end">
          <button
            type="button"
            onClick={() => setIsPickingStudyArea(true)}
            className={addStudyButtonClassName}
          >
            Новое исследование
          </button>
        </div>
      )}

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
            <PatientXrayStudies
              state={xrayState}
              onRetry={retryXray}
              onRefresh={refreshXray}
              onEdit={setEditingStudy}
            />
          ) : (
            <p className="text-sm leading-relaxed text-neutral-500">
              {EMPTY_TAB_HINTS[activeTab.id]}
            </p>
          )}
        </div>
      </div>

      {isPickingStudyArea && (
        <PatientXrayStudyAreaPicker
          onClose={() => setIsPickingStudyArea(false)}
          onSelect={(area) => {
            setIsPickingStudyArea(false)
            setNewStudyArea(area)
          }}
        />
      )}

      {newStudyArea !== null && (
        <PatientXrayStudyFormModal
          mode="create"
          patientId={patientId}
          initialArea={newStudyArea}
          onClose={() => setNewStudyArea(null)}
          onSaved={() => {
            setNewStudyArea(null)
            refreshXray()
            showToast({ tone: 'success', text: 'Исследование добавлено' })
          }}
        />
      )}

      {editingStudy !== null && (
        <PatientXrayStudyFormModal
          mode="edit"
          study={editingStudy}
          onClose={() => setEditingStudy(null)}
          onSaved={() => {
            setEditingStudy(null)
            refreshXray()
            showToast({ tone: 'success', text: 'Исследование сохранено' })
          }}
          onDeleted={() => {
            setEditingStudy(null)
            refreshXray()
            showToast({ tone: 'success', text: 'Исследование удалено' })
          }}
        />
      )}

      <Toast toast={toast} />
    </div>
  )
}
