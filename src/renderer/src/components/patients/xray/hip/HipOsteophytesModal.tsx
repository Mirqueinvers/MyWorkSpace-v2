import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  HIP_OSTEOPHYTE_POINT_IDS,
  HIP_OSTEOPHYTE_POINT_PLACES,
  HIP_OSTEOPHYTE_SIZES,
  hipOsteophytesDescription,
  type HipOsteophyteMarks,
  type HipOsteophyteNote,
  type HipOsteophytePointId,
  type HipOsteophyteSize
} from './description/osteophytes'
import MarkerSelect from '../../../ui/MarkerSelect'
import hipImage from '../../../../assets/hip/tbs.webp'

interface HipOsteophytesModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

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
// roof (HipJointSurfacesModal: top-[calc(50%_+_0.5cm)], left-[calc(25%_-_2cm)] per half); every next
// mark of a joint steps from the previous one — head upper-lateral 1.5 cm down / 0.5 cm medial, head
// lower-medial 2.5 cm down / 2.7 cm medial, acetabular lower-medial 0.5 cm up / 1.7 cm medial; the
// greater trochanter sits 3 cm lateral of and 1 cm below the head upper-lateral mark.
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
    point: 'rightAcetabulumLowerMedial',
    label: 'Нижне-медиальный край вертлужной впадины правого тазобедренного сустава',
    position: 'top-[calc(50%_+_3.5cm)] left-[calc(25%_+_1.9cm)]'
  },
  {
    point: 'rightGreaterTrochanter',
    label: 'Большой вертел правой бедренной кости',
    position: 'top-[calc(50%_+_2.5cm)] left-[calc(25%_-_6cm)]'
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
  },
  {
    point: 'leftAcetabulumLowerMedial',
    label: 'Нижне-медиальный край вертлужной впадины левого тазобедренного сустава',
    position: 'top-[calc(50%_+_3.5cm)] left-[calc(75%_-_1.6cm)]',
    align: 'end'
  },
  {
    point: 'leftGreaterTrochanter',
    label: 'Большой вертел левой бедренной кости',
    position: 'top-[calc(50%_+_2.5cm)] left-[calc(75%_+_6cm)]',
    align: 'end'
  }
]

const EMPTY_MARKS: HipOsteophyteMarks = {
  rightRoofMargin: null,
  rightHeadUpperLateral: null,
  rightHeadLowerMedial: null,
  rightAcetabulumLowerMedial: null,
  rightGreaterTrochanter: null,
  leftRoofMargin: null,
  leftHeadUpperLateral: null,
  leftHeadLowerMedial: null,
  leftAcetabulumLowerMedial: null,
  leftGreaterTrochanter: null
}

export default function HipOsteophytesModal({
  onAddText,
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

  const hasDescribedPoints = HIP_OSTEOPHYTE_POINT_IDS.some((point) => marks[point] !== null)

  const addDescription = (): void => {
    const notes = HIP_OSTEOPHYTE_POINT_IDS.flatMap((point): HipOsteophyteNote[] => {
      const description = marks[point]
      return description === null ? [] : [{ ...HIP_OSTEOPHYTE_POINT_PLACES[point], description }]
    })

    const text = hipOsteophytesDescription(notes)
    if (text.length === 0) return

    onAddText(text)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Остеофиты тазобедренных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание остеофитов в текстовое поле"
            disabled={!hasDescribedPoints}
            onClick={addDescription}
            className={`mr-auto ${addButtonClassName}`}
          >
            Добавить
          </button>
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
