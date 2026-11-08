import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  HIP_OSTEOPHYTE_SIZES,
  type HipOsteophyteMarks,
  type HipOsteophytePointId,
  type HipOsteophyteSize
} from './description/osteophytes'
import MarkerSelect from '../../../ui/MarkerSelect'
import hipImage from '../../../../assets/hip/tbs.webp'

interface HipOsteophytesModalProps {
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

interface OsteophytePoint {
  point: HipOsteophytePointId
  label: string
  position: string
  align?: 'start' | 'end'
}

// The roof margins sit 2 cm lateral of and 0.5 cm above the joint-surface point of the acetabular
// roof (HipJointSurfacesModal: top-[calc(50%_+_0.5cm)], left-[calc(25%_-_2cm)] per half); the
// upper-lateral head margins sit 1.5 cm below and 0.5 cm medial of those, and the lower-medial ones
// another 3 cm below and 2.7 cm medial — so the three marks of a joint follow the head's contour.
const OSTEOPHYTE_POINTS: readonly OsteophytePoint[] = [
  {
    point: 'rightRoofMargin',
    label: 'Край крыши вертлужной впадины правого тазобедренного сустава',
    position: 'top-[50%] left-[calc(25%_-_3.5cm)]'
  },
  {
    point: 'rightHeadUpperLateral',
    label: 'Верхне-латеральный край суставной поверхности головки правой бедренной кости',
    position: 'top-[calc(50%_+_1.5cm)] left-[calc(25%_-_3cm)]'
  },
  {
    point: 'rightHeadLowerMedial',
    label: 'Нижне-медиальный край суставной поверхности головки правой бедренной кости',
    position: 'top-[calc(50%_+_4cm)] left-[calc(25%_-_0.3cm)]'
  },
  {
    point: 'leftRoofMargin',
    label: 'Край крыши вертлужной впадины левого тазобедренного сустава',
    position: 'top-[50%] left-[calc(75%_+_3.5cm)]',
    align: 'end'
  },
  {
    point: 'leftHeadUpperLateral',
    label: 'Верхне-латеральный край суставной поверхности головки левой бедренной кости',
    position: 'top-[calc(50%_+_1.5cm)] left-[calc(75%_+_3cm)]',
    align: 'end'
  },
  {
    point: 'leftHeadLowerMedial',
    label: 'Нижне-медиальный край суставной поверхности головки левой бедренной кости',
    position: 'top-[calc(50%_+_4cm)] left-[calc(75%_+_0.3cm)]',
    align: 'end'
  }
]

const EMPTY_MARKS: HipOsteophyteMarks = {
  rightRoofMargin: null,
  rightHeadUpperLateral: null,
  rightHeadLowerMedial: null,
  leftRoofMargin: null,
  leftHeadUpperLateral: null,
  leftHeadLowerMedial: null
}

// The "Добавить" action is still missing: the margins are marked, nothing is phrased yet.
export default function HipOsteophytesModal({
  onClose
}: HipOsteophytesModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [marks, setMarks] = useState<HipOsteophyteMarks>(EMPTY_MARKS)

  const setMark = (point: HipOsteophytePointId, size: HipOsteophyteSize | null): void => {
    setMarks((current) => ({ ...current, [point]: size }))
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Остеофиты тазобедренных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center justify-end gap-2 border-b border-neutral-100 px-4 py-2.5">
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

        <div className="relative flex min-h-0 flex-1">
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          <div
            role="img"
            aria-label="Рентгенограмма тазобедренных суставов"
            className="h-full w-full bg-neutral-100 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${hipImage})` }}
          />

          {OSTEOPHYTE_POINTS.map(({ point, label, position, align = 'start' }) => (
            <MarkerSelect
              key={point}
              label={label}
              options={HIP_OSTEOPHYTE_SIZES}
              value={marks[point]}
              onChange={(size) => setMark(point, size)}
              className={position}
              align={align}
            />
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
