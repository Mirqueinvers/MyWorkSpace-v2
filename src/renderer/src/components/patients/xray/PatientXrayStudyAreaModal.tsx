import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { nestedStudyOptionLabel } from './xray'
import { MarkerGroupSelect } from '../../ui/MarkerSelect'
import fullbodyImage from '../../../assets/fullbody/fullbody.jpg'

interface PatientXrayStudyAreaModalProps {
  onClose: () => void
  onSubOptionSelect: (area: StudyAreaLabel, label: string) => void
}

const STUDY_AREA_SUB_OPTIONS = {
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
    'Левая прямая + боковая'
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
} as const

type StudyAreaLabel = keyof typeof STUDY_AREA_SUB_OPTIONS

/**
 * A row of a group: a plain string is both its text and the label it reports; the object form is for
 * a row whose short text differs from the label the description draft is keyed by.
 */
type StudyAreaGroupOption = string | { label: string; subOption: string }

interface StudyAreaGroup {
  /** Heading over the group's rows; a marker of a single area has none. */
  caption?: string
  /** The area its picks are reported under: captions and description drafts are keyed by it. */
  area: StudyAreaLabel
  options: readonly StudyAreaGroupOption[]
}

interface StudyAreaMarker {
  /** Russian name of the place — it names the marker and its list for screen readers. */
  label: string
  /** Anchor on the picture, in the picture's own percentages: `top-… left-…`. */
  position: string
  /** `end` opens the list upwards — for the markers whose list would run off the modal's bottom. */
  verticalAlign?: 'start' | 'end'
  groups: readonly StudyAreaGroup[]
}

// The heel bones were a third level (a projection of the foot whose side is picked next), so they sit
// as a group of the foot marker: the rows show the side, the pick reports the composite label.
const CALCANEUS_OPTIONS: readonly StudyAreaGroupOption[] = ['Обе', 'Правая', 'Левая'].map(
  (side) => ({
    label: side,
    subOption: nestedStudyOptionLabel('Пяточные кости', side)
  })
)

/** The whole projection list of one area as a marker's only group. */
const areaGroup = (area: StudyAreaLabel): StudyAreaGroup => ({
  area,
  options: STUDY_AREA_SUB_OPTIONS[area]
})

const STUDY_AREA_MARKERS: readonly StudyAreaMarker[] = [
  {
    label: 'Придаточные пазухи носа',
    position: 'top-[13.5%] left-[50%]',
    groups: [areaGroup('Придаточных пазух носа')]
  },
  {
    label: 'Шейный отдел позвоночника',
    position: 'top-[20%] left-[50%]',
    groups: [areaGroup('Шейный отдел позвоночника')]
  },
  {
    label: 'Грудной отдел позвоночника',
    position: 'top-[35%] left-[50%]',
    groups: [
      {
        caption: 'Грудной отдел',
        area: 'Грудной отдел позвоночника',
        options: STUDY_AREA_SUB_OPTIONS['Грудной отдел позвоночника']
      },
      {
        caption: 'Грудопоясничный отдел',
        area: 'Грудопоясничный отдел позвоночника',
        options: STUDY_AREA_SUB_OPTIONS['Грудопоясничный отдел позвоночника']
      }
    ]
  },
  {
    label: 'Поясничный отдел позвоночника',
    position: 'top-[42%] left-[50%]',
    groups: [areaGroup('Поясничный отдел позвоночника')]
  },
  {
    label: 'Плечевые суставы',
    position: 'top-[25%] left-[37%]',
    groups: [areaGroup('Плечевых суставов')]
  },
  {
    label: 'Локтевые суставы',
    position: 'top-[40%] left-[33%]',
    groups: [areaGroup('Локтевых суставов')]
  },
  {
    label: 'Луче-запястные суставы',
    position: 'top-[51%] left-[29%]',
    groups: [areaGroup('Луче-запястных суставов')]
  },
  {
    label: 'Кисти',
    position: 'top-[56%] left-[27%]',
    groups: [areaGroup('Кистей')]
  },
  {
    label: 'Тазобедренные суставы',
    position: 'top-[51.5%] left-[43.5%]',
    groups: [areaGroup('Тазобедренных суставов')]
  },
  {
    label: 'Коленные суставы',
    position: 'top-[72%] left-[44%]',
    groups: [areaGroup('Коленных суставов')]
  },
  {
    label: 'Голеностопные суставы',
    position: 'top-[89.5%] left-[44.5%]',
    verticalAlign: 'end',
    groups: [areaGroup('Голеностопных суставов')]
  },
  {
    label: 'Стопы',
    position: 'top-[94%] left-[43.5%]',
    verticalAlign: 'end',
    groups: [
      { caption: 'Стопы', area: 'Стоп', options: STUDY_AREA_SUB_OPTIONS['Стоп'] },
      {
        caption: 'Плоскостопие',
        area: 'Стоп',
        options: [{ label: 'Продольное', subOption: 'Продольное плоскостопие' }]
      },
      { caption: 'Пяточные кости', area: 'Стоп', options: CALCANEUS_OPTIONS }
    ]
  }
]

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

export default function PatientXrayStudyAreaModal({
  onClose,
  onSubOptionSelect
}: PatientXrayStudyAreaModalProps): React.JSX.Element {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-[42rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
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
          className="relative aspect-[3/4] min-h-0 w-full bg-[#080f16] bg-contain bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${fullbodyImage})` }}
        >
          {STUDY_AREA_MARKERS.map(({ label, position, verticalAlign, groups }) => (
            <MarkerGroupSelect
              key={label}
              label={label}
              groups={groups.map((group) => ({
                caption: group.caption,
                options: group.options.map((option) => {
                  const { label: text, subOption } =
                    typeof option === 'string' ? { label: option, subOption: option } : option
                  return { value: { area: group.area, subOption }, label: text }
                })
              }))}
              onPick={({ value }) => onSubOptionSelect(value.area, value.subOption)}
              className={position}
              verticalAlign={verticalAlign}
            />
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
