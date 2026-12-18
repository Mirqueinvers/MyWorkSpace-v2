import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { nestedStudyOptionLabel } from './xray'

interface PatientXrayStudyAreaModalProps {
  onClose: () => void
  onSubOptionSelect: (area: StudyAreaLabel, label: string) => void
}

const UNIVERSAL_AREA_LABEL = 'Универсальный'
const SPINE_AREA_GROUP_LABEL = 'Позвоночник'

// The four spine studies sit one level down, behind the single «Позвоночник» choice.
const SPINE_AREA_LABELS = [
  'Поясничный отдел позвоночника',
  'Грудной отдел позвоночника',
  'Грудопоясничный отдел позвоночника',
  'Шейный отдел позвоночника'
] as const

const STUDY_AREA_PLACEHOLDERS = [
  UNIVERSAL_AREA_LABEL,
  'Коленных суставов',
  'Тазобедренных суставов',
  'Кистей',
  'Стоп',
  SPINE_AREA_GROUP_LABEL,
  'Голеностопных суставов',
  'Плечевых суставов',
  'Пяточных костей',
  'Плоскостопие',
  'Придаточных пазух носа',
  'Органов грудной клетки',
  'Луче-запястных суставов',
  'Локтевых суставов',
  'Грудной клетки',
  'Костей носа',
  'Черепа',
  'Брюшная полость'
] as const

type StudyAreaLabel = (typeof STUDY_AREA_PLACEHOLDERS)[number] | (typeof SPINE_AREA_LABELS)[number]

type RefinedStudyAreaLabel = Exclude<
  StudyAreaLabel,
  typeof UNIVERSAL_AREA_LABEL | typeof SPINE_AREA_GROUP_LABEL
>

const STUDY_AREA_SUB_OPTIONS: Record<RefinedStudyAreaLabel, readonly string[]> = {
  'Коленных суставов': [
    'В прямой проекции',
    'В прямой и боковой проекциях',
    'Правый прямая + боковая',
    'Левый прямая + боковая'
  ],
  'Тазобедренных суставов': ['В прямой проекции', 'Правый прямая', 'Левый прямая'],

  Кистей: [
    'В прямой проекции',
    'В прямой и боковой проекциях',
    'Правая прямая + боковая',
    'Левая прямая + боковая'
  ],
  Стоп: [
    'В прямой проекции',
    'В боковой проекции',
    'В прямой и боковой проекциях',
    'Правая прямая + боковая',
    'Левая прямая + боковая',
    'Продольное плоскостопие',
    'Пяточные кости'
  ],
  'Поясничный отдел позвоночника': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Грудной отдел позвоночника': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Грудопоясничный отдел позвоночника': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Шейный отдел позвоночника': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Голеностопных суставов': [
    'В прямой проекции',
    'В прямой и боковой проекциях',
    'Правый прямая + боковая',
    'Левый прямая + боковая'
  ],
  'Плечевых суставов': ['В прямой проекции', 'Правый в прямой проекции', 'Левый в прямой проекции'],
  'Пяточных костей': [
    'В прямой проекции',
    'Правая в боковой проекции',
    'Левая в боковой проекции',
    'Правая в прямой проекции',
    'Левая в прямой проекции',
    'В прямой и боковой проекциях',
    'Правая прямая + боковая',
    'Левая прямая + боковая'
  ],
  Плоскостопие: ['В боковой проекции'],
  'Придаточных пазух носа': ['В прямой проекции'],
  'Органов грудной клетки': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Луче-запястных суставов': [
    'В прямой проекции',
    'В прямой и боковой проекциях',
    'Правая прямая + боковая',
    'Левая прямая + боковая'
  ],
  'Локтевых суставов': [
    'В прямой проекции',
    'В прямой и боковой проекциях',
    'Правый прямая + боковая',
    'Левый прямая + боковая'
  ],
  'Грудной клетки': ['В прямой проекции', 'Правая прямая', 'Левая прямая'],
  'Костей носа': ['В прямой проекции', 'В боковой проекции'],
  Черепа: [
    'В прямой проекции',
    'В прямой и левой боковой проекциях',
    'В прямой и правой боковой проекциях',
    'В боковой проекции'
  ],
  'Брюшная полость': ['В прямой проекции']
}

const STUDY_AREA_GROUP_OPTIONS: Partial<Record<StudyAreaLabel, readonly StudyAreaLabel[]>> = {
  [SPINE_AREA_GROUP_LABEL]: SPINE_AREA_LABELS
}

function groupOptionsFor(area: StudyAreaLabel): readonly StudyAreaLabel[] {
  return STUDY_AREA_GROUP_OPTIONS[area] ?? []
}

function subOptionsFor(area: StudyAreaLabel): readonly string[] {
  return area === UNIVERSAL_AREA_LABEL || area === SPINE_AREA_GROUP_LABEL
    ? []
    : STUDY_AREA_SUB_OPTIONS[area]
}

// A projection that opens a third level of its own — the side of the heel bones.
const STUDY_AREA_NESTED_OPTIONS: Partial<
  Record<RefinedStudyAreaLabel, Record<string, readonly string[]>>
> = {
  Стоп: { 'Пяточные кости': ['Обе', 'Правая', 'Левая'] }
}

function nestedOptionsFor(area: StudyAreaLabel, option: string): readonly string[] {
  if (area === UNIVERSAL_AREA_LABEL) return []
  return STUDY_AREA_NESTED_OPTIONS[area]?.[option] ?? []
}

function filterStudyAreas(query: string): readonly StudyAreaLabel[] {
  const needle = query.trim().toLocaleLowerCase('ru')
  if (needle.length === 0) return STUDY_AREA_PLACEHOLDERS

  // The spine areas are hidden behind their group, but searching by name still finds them.
  return [...STUDY_AREA_PLACEHOLDERS, ...SPINE_AREA_LABELS].filter((label) =>
    label.toLocaleLowerCase('ru').includes(needle)
  )
}

const searchInputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500'

const choiceButtonClassName =
  'flex items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

const backButtonClassName =
  'flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-sm text-neutral-700 ' +
  'outline-none transition-colors duration-100 hover:bg-neutral-100 hover:text-neutral-900 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300'

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

function BackIcon(): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  )
}

interface ChoiceGridProps<T extends string> {
  options: readonly T[]
  onSelect: (option: T) => void
}

function ChoiceGrid<T extends string>({
  options,
  onSelect
}: ChoiceGridProps<T>): React.JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onSelect(option)}
          className={choiceButtonClassName}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

export default function PatientXrayStudyAreaModal({
  onClose,
  onSubOptionSelect
}: PatientXrayStudyAreaModalProps): React.JSX.Element {
  const [query, setQuery] = useState('')
  /** Open group — its areas replaced the top-level list; null while that list is on screen. */
  const [activeGroup, setActiveGroup] = useState<StudyAreaLabel | null>(null)
  /** Open area — its projections replaced the list of areas; null while a list is on screen. */
  const [activeArea, setActiveArea] = useState<StudyAreaLabel | null>(null)
  /** Open projection — it brings a third level of its own; null while the projections are on screen. */
  const [activeOption, setActiveOption] = useState<string | null>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const areas = activeGroup === null ? filterStudyAreas(query) : groupOptionsFor(activeGroup)
  const subOptions = activeArea === null ? [] : subOptionsFor(activeArea)
  const nestedOptions =
    activeArea === null || activeOption === null ? [] : nestedOptionsFor(activeArea, activeOption)

  const selectArea = (area: StudyAreaLabel): void => {
    if (groupOptionsFor(area).length > 0) {
      setActiveGroup(area)
      return
    }
    if (subOptionsFor(area).length === 0) return
    setActiveArea(area)
    setActiveOption(null)
  }

  const selectSubOption = (option: string): void => {
    if (activeArea === null) return
    if (nestedOptionsFor(activeArea, option).length === 0) {
      onSubOptionSelect(activeArea, option)
      return
    }
    setActiveOption(option)
  }

  const selectNestedOption = (option: string): void => {
    if (activeArea === null || activeOption === null) return
    onSubOptionSelect(activeArea, nestedStudyOptionLabel(activeOption, option))
  }

  const goBack = (): void => {
    if (activeOption !== null) setActiveOption(null)
    else if (activeArea !== null) setActiveArea(null)
    else setActiveGroup(null)
  }

  const search = (value: string): void => {
    setQuery(value)
    setActiveGroup(null)
    setActiveArea(null)
    setActiveOption(null)
  }

  let levelContent: React.JSX.Element
  if (activeArea === null) {
    levelContent =
      areas.length === 0 ? (
        <p className="text-sm italic text-neutral-400">Ничего не найдено.</p>
      ) : (
        <ChoiceGrid options={areas} onSelect={selectArea} />
      )
  } else if (activeOption === null) {
    levelContent = <ChoiceGrid options={subOptions} onSelect={selectSubOption} />
  } else {
    levelContent = <ChoiceGrid options={nestedOptions} onSelect={selectNestedOption} />
  }

  const backTarget = activeOption ?? activeArea ?? activeGroup
  const backHint = activeOption === null ? 'Назад к областям' : 'Назад к проекциям'

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Область исследования"
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[36.25rem] max-h-full w-full max-w-[41.6rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          {backTarget !== null && (
            <button
              type="button"
              aria-label={backHint}
              title={backHint}
              onClick={goBack}
              className={backButtonClassName}
            >
              <BackIcon />
              <span className="truncate">{backTarget}</span>
            </button>
          )}

          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            onClick={onClose}
            className={`ml-auto ${closeButtonClassName}`}
          >
            ✕
          </button>
        </header>

        <div className="shrink-0 border-b border-neutral-100 px-4 py-3">
          <input
            type="text"
            value={query}
            autoFocus
            placeholder="Поиск"
            aria-label="Поиск области исследования"
            onChange={(event) => search(event.target.value)}
            className={searchInputClassName}
          />
        </div>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">{levelContent}</div>
      </div>
    </div>,
    document.body
  )
}
