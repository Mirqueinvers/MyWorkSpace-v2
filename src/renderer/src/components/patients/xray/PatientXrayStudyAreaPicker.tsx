import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { XRAY_STUDY_AREAS } from '@shared/ipc'

type StudyArea = (typeof XRAY_STUDY_AREAS)[number]

interface StudyAreaGroup {
  label: string
  /** The group itself is a stored area: its caption is a button. null — the group is only a caption. */
  area: StudyArea | null
  subsections: readonly StudyArea[]
}

// Same order as XRAY_STUDY_AREAS: the subsections sit right behind the area they belong to.
const STUDY_AREA_GROUPS: readonly StudyAreaGroup[] = [
  { label: 'Органы грудной клетки', area: 'Органы грудной клетки', subsections: [] },
  {
    label: 'Верхние конечности',
    area: 'Верхние конечности',
    subsections: ['Кисти', 'Лучезапястные суставы', 'Локтевые суставы', 'Плечевые суставы']
  },
  {
    label: 'Нижние конечности',
    area: 'Нижние конечности',
    subsections: ['Коленные суставы', 'Голеностопные суставы', 'Стопы', 'Пяточные кости']
  },
  {
    label: 'Позвоночник',
    area: null,
    subsections: [
      'Шейный отдел позвоночника',
      'Грудной отдел позвоночника',
      'Поясничный отдел позвоночника'
    ]
  },
  { label: 'Тазобедренные суставы', area: 'Тазобедренные суставы', subsections: [] },
  { label: 'Ребра и грудина', area: 'Ребра и грудина', subsections: ['Ребра', 'Грудина'] },
  {
    label: 'Череп, гол. мозг, ЧЛО',
    area: 'Череп, гол. мозг, ЧЛО',
    subsections: ['ППН', 'Череп', 'Кости носа', 'Нижняя челюсть']
  },
  { label: 'Органы брюшной полости', area: 'Органы брюшной полости', subsections: [] },
  { label: 'Почки, мочевыводящая система', area: 'Почки, мочевыводящая система', subsections: [] }
]

const areaButtonClassName =
  'flex-1 rounded-md px-2.5 py-1.5 text-left text-sm font-medium text-neutral-800 outline-none ' +
  'transition-colors duration-100 hover:bg-sky-50 hover:text-sky-800 focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300'
const captionClassName = 'flex-1 px-2.5 py-1.5 text-left text-sm font-medium text-neutral-500'
const subsectionButtonClassName =
  'rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 ' +
  'outline-none transition-colors duration-100 hover:bg-sky-50 hover:text-sky-800 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300'
const chevronButtonClassName =
  'flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-neutral-500 outline-none ' +
  'transition-colors duration-100 hover:bg-neutral-100 hover:text-neutral-900 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300'
const closeButtonClassName =
  'flex h-6 w-6 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 ' +
  'hover:text-neutral-900 focus-visible:bg-neutral-200 focus-visible:text-neutral-900 ' +
  'focus-visible:outline-none'

function ChevronIcon({ expanded }: { expanded: boolean }): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
        expanded ? 'rotate-90' : ''
      }`}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

interface StudyAreaGroupRowProps {
  group: StudyAreaGroup
  onSelect: (area: StudyArea) => void
}

function StudyAreaGroupRow({ group, onSelect }: StudyAreaGroupRowProps): React.JSX.Element {
  const { label, area, subsections } = group
  const [expanded, setExpanded] = useState(true)
  const hasSubsections = subsections.length > 0

  return (
    <li className="overflow-hidden rounded-lg border border-neutral-200">
      <div className="flex items-center gap-1">
        {area === null ? (
          <span className={captionClassName}>{label}</span>
        ) : (
          <button type="button" onClick={() => onSelect(area)} className={areaButtonClassName}>
            {label}
          </button>
        )}

        {hasSubsections && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={expanded ? `Скрыть подразделы: ${label}` : `Показать подразделы: ${label}`}
            title={expanded ? 'Скрыть подразделы' : 'Показать подразделы'}
            onClick={() => setExpanded((value) => !value)}
            className={chevronButtonClassName}
          >
            <ChevronIcon expanded={expanded} />
          </button>
        )}
      </div>

      {hasSubsections && expanded && (
        <div className="flex flex-wrap gap-1.5 border-t border-neutral-100 px-2 py-2">
          {subsections.map((subsection) => (
            <button
              key={subsection}
              type="button"
              onClick={() => onSelect(subsection)}
              className={subsectionButtonClassName}
            >
              {subsection}
            </button>
          ))}
        </div>
      )}
    </li>
  )
}

interface PatientXrayStudyAreaPickerProps {
  onClose: () => void
  /** The chosen area: the new-study form opens with its select already set to it. */
  onSelect: (area: StudyArea) => void
}

/**
 * The area list shown before the new-study form: its buttons offer the same choice as the form's
 * «Область исследования» select, grouped so a limb, the spine, the ribs and the head are picked
 * either as a whole or by their subsection.
 */
export default function PatientXrayStudyAreaPicker({
  onClose,
  onSelect
}: PatientXrayStudyAreaPickerProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Область исследования"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div
        className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-4 py-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-neutral-800">
            Область исследования
          </h3>
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            onClick={onClose}
            className={closeButtonClassName}
          >
            ✕
          </button>
        </header>

        <ul className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-3">
          {STUDY_AREA_GROUPS.map((group) => (
            <StudyAreaGroupRow key={group.label} group={group} onSelect={onSelect} />
          ))}
        </ul>
      </div>
    </div>,
    document.body
  )
}
