import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { MarkerButton } from '../../ui/MarkerSelect'
import fullbodyImage from '../../../assets/fullbody/fullbody.jpg'

type StudyAreaLabel =
  | 'Придаточных пазух носа'
  | 'Шейный отдел позвоночника'
  | 'Грудной отдел позвоночника'
  | 'Поясничный отдел позвоночника'
  | 'Плечевых суставов'
  | 'Локтевых суставов'
  | 'Луче-запястных суставов'
  | 'Кистей'
  | 'Тазобедренных суставов'
  | 'Коленных суставов'
  | 'Голеностопных суставов'
  | 'Стоп'

interface PatientXrayStudyAreaModalProps {
  onClose: () => void
  onAreaSelect: (area: StudyAreaLabel) => void
}

interface StudyAreaMarker {
  /** Russian name of the place — it names the marker for screen readers. */
  label: string
  /** Anchor on the picture, in the picture's own percentages: `top-… left-…`. */
  position: string
  /** The area the click reports: description panels and diagnosis windows are keyed by it. */
  area: StudyAreaLabel
}

// The thoracic marker also covers the thoracolumbar study: the thoracic area is the main one.
const STUDY_AREA_MARKERS: readonly StudyAreaMarker[] = [
  {
    label: 'Придаточные пазухи носа',
    position: 'top-[13.5%] left-[50%]',
    area: 'Придаточных пазух носа'
  },
  {
    label: 'Шейный отдел позвоночника',
    position: 'top-[20%] left-[50%]',
    area: 'Шейный отдел позвоночника'
  },
  {
    label: 'Грудной отдел позвоночника',
    position: 'top-[35%] left-[50%]',
    area: 'Грудной отдел позвоночника'
  },
  {
    label: 'Поясничный отдел позвоночника',
    position: 'top-[42%] left-[50%]',
    area: 'Поясничный отдел позвоночника'
  },
  {
    label: 'Плечевые суставы',
    position: 'top-[25%] left-[37%]',
    area: 'Плечевых суставов'
  },
  {
    label: 'Локтевые суставы',
    position: 'top-[40%] left-[33%]',
    area: 'Локтевых суставов'
  },
  {
    label: 'Луче-запястные суставы',
    position: 'top-[51%] left-[29%]',
    area: 'Луче-запястных суставов'
  },
  {
    label: 'Кисти',
    position: 'top-[56%] left-[27%]',
    area: 'Кистей'
  },
  {
    label: 'Тазобедренные суставы',
    position: 'top-[51.5%] left-[43.5%]',
    area: 'Тазобедренных суставов'
  },
  {
    label: 'Коленные суставы',
    position: 'top-[72%] left-[44%]',
    area: 'Коленных суставов'
  },
  {
    label: 'Голеностопные суставы',
    position: 'top-[89.5%] left-[44.5%]',
    area: 'Голеностопных суставов'
  },
  {
    label: 'Стопы',
    position: 'top-[94%] left-[43.5%]',
    area: 'Стоп'
  }
]

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

export default function PatientXrayStudyAreaModal({
  onClose,
  onAreaSelect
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
          {STUDY_AREA_MARKERS.map(({ label, position, area }) => (
            <MarkerButton
              key={area}
              label={label}
              onClick={() => onAreaSelect(area)}
              className={position}
            />
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
