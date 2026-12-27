import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import FootCalcaneusGeneralMarker from './FootCalcaneusGeneralMarker'
import FootCalcaneusMarker from './FootCalcaneusMarker'
import {
  CALCANEUS_POINT_IDS,
  calcaneusDescription,
  type CalcaneusBoneDestruction,
  type CalcaneusMark,
  type CalcaneusMarks,
  type CalcaneusOsteoporosis,
  type CalcaneusPointId,
  type CalcaneusProjection,
  type CalcaneusSoftTissues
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
  'leading-none font-semibold text-black'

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

const DEFAULT_PROJECTION: CalcaneusProjection = 'Боковая'
const DEFAULT_BONE_DESTRUCTION: CalcaneusBoneDestruction = 'Не выявлены'
const DEFAULT_OSTEOPOROSIS: CalcaneusOsteoporosis = 'Не выявлено'
const DEFAULT_SOFT_TISSUES: CalcaneusSoftTissues = 'Не изменены'

// The left half shows the photo as it was taken — the right heel — and the right half is its mirror
// image, the left heel, so both groups sit symmetrically about the seam. Offsets are counted from the
// centre of the half; the panel grows away from the seam.
const LEFT_HALF_CALCANEUS_MARKERS: readonly CalcaneusMarker[] = [
  {
    point: 'rightPlantar',
    label: 'Энтезофит подошвенной поверхности правой пяточной кости',
    position: 'top-[calc(50%_+_2.5cm)] left-[calc(50%_+_0.5cm)]',
    align: 'end'
  },
  {
    point: 'rightAchilles',
    label: 'Энтезофит задней поверхности правой пяточной кости',
    position: 'top-[calc(50%_-_1cm)] left-[calc(50%_+_4.5cm)]',
    align: 'end'
  }
]

const RIGHT_HALF_CALCANEUS_MARKERS: readonly CalcaneusMarker[] = [
  {
    point: 'leftPlantar',
    label: 'Энтезофит подошвенной поверхности левой пяточной кости',
    position: 'top-[calc(50%_+_2.5cm)] left-[calc(50%_-_0.5cm)]',
    align: 'start'
  },
  {
    point: 'leftAchilles',
    label: 'Энтезофит задней поверхности левой пяточной кости',
    position: 'top-[calc(50%_-_1cm)] left-[calc(50%_-_4.5cm)]',
    align: 'start'
  }
]

export default function FootCalcaneusModal({
  onAddText,
  onClose
}: FootCalcaneusModalProps): React.JSX.Element {
  const [marks, setMarks] = useState<CalcaneusMarks>(EMPTY_CALCANEUS_MARKS)
  const [projection, setProjection] = useState<CalcaneusProjection>(DEFAULT_PROJECTION)
  const [boneDestruction, setBoneDestruction] =
    useState<CalcaneusBoneDestruction>(DEFAULT_BONE_DESTRUCTION)
  const [osteoporosis, setOsteoporosis] = useState<CalcaneusOsteoporosis>(DEFAULT_OSTEOPOROSIS)
  const [softTissues, setSoftTissues] = useState<CalcaneusSoftTissues>(DEFAULT_SOFT_TISSUES)

  const setPointMark = (point: CalcaneusPointId, mark: CalcaneusMark | null): void => {
    setMarks((current) => ({ ...current, [point]: mark }))
  }

  const hasMarkedPoints = CALCANEUS_POINT_IDS.some((point) => marks[point] !== null)

  const addDescription = (): void => {
    // The window opens a new part of the protocol, so the block starts one blank line below the text.
    onAddText(
      `\n${calcaneusDescription(marks, { projection, boneDestruction, osteoporosis, softTissues })}`
    )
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
          <FootCalcaneusGeneralMarker
            projection={projection}
            onProjectionChange={setProjection}
            boneDestruction={boneDestruction}
            onBoneDestructionChange={setBoneDestruction}
            osteoporosis={osteoporosis}
            onOsteoporosisChange={setOsteoporosis}
            softTissues={softTissues}
            onSoftTissuesChange={setSoftTissues}
            className="top-[calc(1.5rem_+_0.5cm)] left-1/2 z-20"
          />

          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правой пяточной кости"
              className="h-full border-r border-neutral-200 bg-neutral-100 bg-cover bg-no-repeat bg-[position:calc(50%_-_2.5cm)]"
              style={{ backgroundImage: `url(${calcaneusImage})` }}
            />
            {LEFT_HALF_CALCANEUS_MARKERS.map(({ point, label, position, align }) => (
              <FootCalcaneusMarker
                key={point}
                label={label}
                value={marks[point]}
                onChange={(mark) => setPointMark(point, mark)}
                className={position}
                align={align}
              />
            ))}
          </div>
          {/* Mirroring flips the horizontal offset too, so the same value shifts this half to the right. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левой пяточной кости"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-no-repeat bg-[position:calc(50%_-_2.5cm)]"
              style={{ backgroundImage: `url(${calcaneusImage})` }}
            />
            {RIGHT_HALF_CALCANEUS_MARKERS.map(({ point, label, position, align }) => (
              <FootCalcaneusMarker
                key={point}
                label={label}
                value={marks[point]}
                onChange={(mark) => setPointMark(point, mark)}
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
