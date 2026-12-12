import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import MarkerSelect from '../../../ui/MarkerSelect'
import {
  CALCANEUS_ENTHESOPHYTE_OPTIONS,
  CALCANEUS_POINT_IDS,
  calcaneusDescription,
  type CalcaneusEnthesophyteOption,
  type CalcaneusMarks,
  type CalcaneusPointId
} from './description/calcaneus'
import calcaneusImage from '../../../../assets/foot/piatka.jpg'

interface FootCalcaneusModalProps {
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

interface CalcaneusMarker {
  point: CalcaneusPointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /** Which way the panel grows: away from the seam, so it stays inside its own half. */
  align: 'start' | 'end'
}

const EMPTY_CALCANEUS_MARKS: CalcaneusMarks = {
  rightPlantar: null,
  rightAchilles: null,
  leftPlantar: null,
  leftAchilles: null
}

// Both points are counted from the centre of the half the heel is drawn in: the plantar ligament lies
// 3 cm lower and 1 cm towards the seam (medially), the Achilles tendon 3 cm medially and a half higher.
const LEFT_CALCANEUS_MARKERS: readonly CalcaneusMarker[] = [
  {
    point: 'leftPlantar',
    label: 'Энтезофит подошвенной поверхности левой пяточной кости',
    position: 'top-[calc(50%_+_3cm)] left-[calc(50%_+_1cm)]',
    align: 'end'
  },
  {
    point: 'leftAchilles',
    label: 'Энтезофит задней поверхности левой пяточной кости',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(50%_+_3cm)]',
    align: 'end'
  }
]

const RIGHT_CALCANEUS_MARKERS: readonly CalcaneusMarker[] = [
  {
    point: 'rightPlantar',
    label: 'Энтезофит подошвенной поверхности правой пяточной кости',
    position: 'top-[calc(50%_+_3cm)] left-[calc(50%_-_1cm)]',
    align: 'start'
  },
  {
    point: 'rightAchilles',
    label: 'Энтезофит задней поверхности правой пяточной кости',
    position: 'top-[calc(50%_+_0.5cm)] left-[calc(50%_-_3cm)]',
    align: 'start'
  }
]

export default function FootCalcaneusModal({
  onAddText,
  onClose
}: FootCalcaneusModalProps): React.JSX.Element {
  const [marks, setMarks] = useState<CalcaneusMarks>(EMPTY_CALCANEUS_MARKS)

  const setPointMark = (
    point: CalcaneusPointId,
    enthesophyte: CalcaneusEnthesophyteOption | null
  ): void => {
    setMarks((current) => ({ ...current, [point]: enthesophyte }))
  }

  const hasMarkedPoints = CALCANEUS_POINT_IDS.some((point) => marks[point] !== null)

  const addDescription = (): void => {
    const text = calcaneusDescription(marks)
    if (text.length === 0) return

    onAddText(text)
    onClose()
  }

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
      aria-label="Пяточные кости"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание пяточных костей в текстовое поле"
            disabled={!hasMarkedPoints}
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
            L
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            R
          </span>

          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левой пяточной кости"
              className="h-full border-r border-neutral-200 bg-neutral-100 bg-cover bg-no-repeat bg-[position:calc(50%_-_2.5cm)]"
              style={{ backgroundImage: `url(${calcaneusImage})` }}
            />
            {LEFT_CALCANEUS_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={CALCANEUS_ENTHESOPHYTE_OPTIONS}
                value={marks[point]}
                onChange={(enthesophyte) => setPointMark(point, enthesophyte)}
                className={position}
                align={align}
              />
            ))}
          </div>
          {/* Mirroring flips the horizontal offset too, so the same value shifts this half to the right. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правой пяточной кости"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-no-repeat bg-[position:calc(50%_-_2.5cm)]"
              style={{ backgroundImage: `url(${calcaneusImage})` }}
            />
            {RIGHT_CALCANEUS_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={CALCANEUS_ENTHESOPHYTE_OPTIONS}
                value={marks[point]}
                onChange={(enthesophyte) => setPointMark(point, enthesophyte)}
                className={position}
                align={align}
              />
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
