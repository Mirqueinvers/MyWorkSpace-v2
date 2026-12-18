import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { nestedStudyOptionLabel } from './xray'
import fullbodyImage from '../../../assets/fullbody/fullbody.jpg'

interface PatientXrayStudyAreaModalProps {
  onClose: () => void
  onSubOptionSelect: (area: StudyAreaLabel, label: string) => void
}

const UNIVERSAL_AREA_LABEL = 'Универсальный'

const STUDY_AREA_PLACEHOLDERS = [
  UNIVERSAL_AREA_LABEL,
  'Коленных суставов',
  'Тазобедренных суставов',
  'Кистей',
  'Стоп',
  'Поясничный отдел позвоночника',
  'Грудной отдел позвоночника',
  'Грудопоясничный отдел позвоночника',
  'Шейный отдел позвоночника',
  'Голеностопных суставов',
  'Плечевых суставов',
  'Придаточных пазух носа',
  'Луче-запястных суставов',
  'Локтевых суставов'
] as const

type StudyAreaLabel = (typeof STUDY_AREA_PLACEHOLDERS)[number]

type RefinedStudyAreaLabel = Exclude<StudyAreaLabel, typeof UNIVERSAL_AREA_LABEL>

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
  'Придаточных пазух носа': ['В прямой проекции'],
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
  ]
}

function subOptionsFor(area: StudyAreaLabel): readonly string[] {
  return area === UNIVERSAL_AREA_LABEL ? [] : STUDY_AREA_SUB_OPTIONS[area]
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

const choiceButtonClassName =
  'flex items-center justify-center rounded-md border border-neutral-300 bg-white px-3 py-2 ' +
  'text-center text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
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

  const subOptions = activeArea === null ? [] : subOptionsFor(activeArea)
  const nestedOptions =
    activeArea === null || activeOption === null ? [] : nestedOptionsFor(activeArea, activeOption)

  const selectArea = (area: StudyAreaLabel): void => {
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
  }

  let levelContent: React.JSX.Element
  if (activeArea === null) {
    levelContent = <ChoiceGrid options={STUDY_AREA_PLACEHOLDERS} onSelect={selectArea} />
  } else if (activeOption === null) {
    levelContent = <ChoiceGrid options={subOptions} onSelect={selectSubOption} />
  } else {
    levelContent = <ChoiceGrid options={nestedOptions} onSelect={selectNestedOption} />
  }

  const backTarget = activeOption ?? activeArea
  const backHint = activeOption === null ? 'Назад к областям' : 'Назад к проекциям'

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Область исследования"
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-[42rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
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

        {/* The box carries the picture's own 3:4 (480 × 640), so the image fills it edge to edge and
            the modal is exactly the picture plus its header. On a window too short for that,
            `max-h-full` squeezes the box and `bg-contain` keeps the whole figure visible. */}
        <div
          className="no-scrollbar aspect-[3/4] min-h-0 w-full overflow-y-auto bg-[#080f16] bg-contain bg-center bg-no-repeat px-4 py-3"
          style={{ backgroundImage: `url(${fullbodyImage})` }}
        >
          {levelContent}
        </div>
      </div>
    </div>,
    document.body
  )
}
