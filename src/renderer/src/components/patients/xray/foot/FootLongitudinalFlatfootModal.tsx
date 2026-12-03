import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Select, { type SelectOption } from '../../../ui/Select'
import {
  FLATFOOT_ANGLE_VALUES,
  FLATFOOT_DEGREE_LABELS,
  FLATFOOT_DEGREE_ROWS,
  FLATFOOT_HEIGHT_VALUES,
  FLATFOOT_SIDES,
  FLATFOOT_SIDE_LABELS,
  flatfootDegreeByAngle,
  type FlatfootSide
} from './description/flatfoot'

interface FootLongitudinalFlatfootModalProps {
  onClose: () => void
}

interface FootFlatfootValues {
  angle: string
  archHeight: string
}

interface FootFlatfootCardProps {
  side: FlatfootSide
  angle: string
  archHeight: string
  onAngleChange: (value: string) => void
  onArchHeightChange: (value: string) => void
}

const NOT_CHOSEN: SelectOption<string> = { value: '', label: 'Не выбрано' }

const ANGLE_OPTIONS: readonly SelectOption<string>[] = [
  NOT_CHOSEN,
  ...FLATFOOT_ANGLE_VALUES.map((value) => ({ value, label: `${value}°` }))
]

const HEIGHT_OPTIONS: readonly SelectOption<string>[] = [
  NOT_CHOSEN,
  ...FLATFOOT_HEIGHT_VALUES.map((value) => ({ value, label: `${value} мм` }))
]

const EMPTY_VALUES: FootFlatfootValues = { angle: '', archHeight: '' }

const EMPTY_FLATFOOT_VALUES: Record<FlatfootSide, FootFlatfootValues> = {
  right: EMPTY_VALUES,
  left: EMPTY_VALUES
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const panelClassName = 'flex flex-col overflow-hidden rounded-lg border border-neutral-200'

const panelHeaderClassName =
  'shrink-0 border-b border-neutral-100 px-3 py-2 text-xs font-semibold tracking-wide text-neutral-800'

const fieldLabelClassName = 'text-[0.62rem] leading-none text-neutral-500'

function FootFlatfootCard({
  side,
  angle,
  archHeight,
  onAngleChange,
  onArchHeightChange
}: FootFlatfootCardProps): React.JSX.Element {
  const degree = flatfootDegreeByAngle(angle === '' ? null : Number(angle))

  return (
    <section className={panelClassName}>
      <h3 className={panelHeaderClassName}>{FLATFOOT_SIDE_LABELS[side]}</h3>

      <div className="flex items-stretch gap-2 p-3">
        <div className="min-w-0 flex-1">
          <Select
            label="Угол свода"
            value={angle}
            options={ANGLE_OPTIONS}
            onChange={onAngleChange}
            searchable
          />
        </div>

        <div className="min-w-0 flex-1">
          <Select
            label="Высота свода"
            value={archHeight}
            options={HEIGHT_OPTIONS}
            onChange={onArchHeightChange}
            searchable
          />
        </div>

        <div className="flex w-28 shrink-0 flex-col gap-1">
          <span className={fieldLabelClassName}>Степень</span>
          <div className="flex flex-1 items-center justify-center rounded-md border border-neutral-200 bg-neutral-50 px-2 text-xs font-medium">
            <span className={degree === null ? 'text-neutral-400' : 'text-neutral-900'}>
              {degree === null ? '—' : FLATFOOT_DEGREE_LABELS[degree]}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

// The window repeats the shape of the feet one: the boxes of the two feet fill the upper half, the
// reference table of the degrees sits right below them.
export default function FootLongitudinalFlatfootModal({
  onClose
}: FootLongitudinalFlatfootModalProps): React.JSX.Element {
  const [values, setValues] =
    useState<Record<FlatfootSide, FootFlatfootValues>>(EMPTY_FLATFOOT_VALUES)

  const setAngle = (side: FlatfootSide, angle: string): void => {
    setValues((current) => ({ ...current, [side]: { ...current[side], angle } }))
  }

  const setArchHeight = (side: FlatfootSide, archHeight: string): void => {
    setValues((current) => ({ ...current, [side]: { ...current[side], archHeight } }))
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
      aria-label="Продольное плоскостопие"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center border-b border-neutral-100 px-4 py-2.5">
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

        <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-3">
            {FLATFOOT_SIDES.map((side) => (
              <FootFlatfootCard
                key={side}
                side={side}
                angle={values[side].angle}
                archHeight={values[side].archHeight}
                onAngleChange={(angle) => setAngle(side, angle)}
                onArchHeightChange={(archHeight) => setArchHeight(side, archHeight)}
              />
            ))}
          </div>

          <section className={`${panelClassName} shrink-0`}>
            <h3 className={panelHeaderClassName}>Степени продольного плоскостопия</h3>

            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-500">
                <tr className="border-b border-neutral-200">
                  <th scope="col" className="px-3 py-1.5 font-medium">
                    Степень
                  </th>
                  <th scope="col" className="px-3 py-1.5 font-medium">
                    Угол свода
                  </th>
                  <th scope="col" className="px-3 py-1.5 font-medium">
                    Высота свода
                  </th>
                </tr>
              </thead>
              <tbody>
                {FLATFOOT_DEGREE_ROWS.map((row) => (
                  <tr key={row.degree} className="border-b border-neutral-100 last:border-b-0">
                    <th scope="row" className="px-3 py-1.5 font-medium text-neutral-700">
                      {FLATFOOT_DEGREE_LABELS[row.degree]}
                    </th>
                    <td className="px-3 py-1.5 text-neutral-600">{row.angleRange}</td>
                    <td className="px-3 py-1.5 text-neutral-600">{row.heightRange}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </div>,
    document.body
  )
}
