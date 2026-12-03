import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  FLATFOOT_DEGREE_LABELS,
  FLATFOOT_DEGREE_ROWS,
  FLATFOOT_DEGREE_SENTENCES,
  FLATFOOT_SIDES,
  FLATFOOT_SIDE_LABELS,
  flatfootDegreeByAngle,
  flatfootDegreeByHeight,
  flatfootDescription,
  type FlatfootDegree,
  type FlatfootFootValues,
  type FlatfootSide
} from './description/flatfoot'
import {
  TALONAVICULAR_JOINT_SPACE_OPTIONS,
  TALONAVICULAR_OSTEOPHYTE_OPTIONS,
  TALONAVICULAR_SURFACE_OPTIONS
} from './description/talonavicular'

interface FootLongitudinalFlatfootModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

interface FootFlatfootCardProps {
  side: FlatfootSide
  values: FlatfootFootValues
  onChange: (patch: Partial<FlatfootFootValues>) => void
}

interface MeasurementFieldProps {
  label: string
  unit: string
  value: string
  mask: (raw: string) => string
  degree: FlatfootDegree | null
  onChange: (value: string) => void
}

interface ChoiceGroupProps<T extends string> {
  caption: string
  options: readonly T[]
  value: T | null
  onChange: (value: T | null) => void
}

const DEGREE_COLORS: Record<FlatfootDegree, { row: string; text: string }> = {
  normal: { row: 'bg-emerald-50 text-emerald-800', text: 'text-emerald-700' },
  first: { row: 'bg-amber-50 text-amber-800', text: 'text-amber-700' },
  second: { row: 'bg-orange-50 text-orange-800', text: 'text-orange-700' },
  third: { row: 'bg-red-50 text-red-800', text: 'text-red-700' }
}

const EMPTY_VALUES: FlatfootFootValues = {
  angle: '',
  height: '',
  jointSpace: null,
  surfaces: null,
  osteophytes: null
}

const EMPTY_FLATFOOT_VALUES: Record<FlatfootSide, FlatfootFootValues> = {
  right: EMPTY_VALUES,
  left: EMPTY_VALUES
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

const panelClassName = 'flex flex-col overflow-hidden rounded-lg border border-neutral-200'

const panelHeaderClassName =
  'shrink-0 border-b border-neutral-100 px-3 py-2 text-xs font-semibold tracking-wide text-neutral-800'

const labelClassName = 'text-[0.68rem] font-medium text-neutral-600'

const inputClassName =
  'w-24 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 focus:border-neutral-500'

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1.5 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

/** Whole degrees: the angle of the arch is measured without a fraction. */
function maskAngle(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 3)
}

/** Millimetres with at most one fraction digit: `35`, `34.5`. */
function maskHeight(raw: string): string {
  const [whole, ...fraction] = raw
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '')
    .split('.')
  const digits = fraction.join('').slice(0, 1)
  return digits.length === 0 ? whole.slice(0, 2) : `${whole.slice(0, 2)}.${digits}`
}

function MeasurementField({
  label,
  unit,
  value,
  mask,
  degree,
  onChange
}: MeasurementFieldProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-1">
      <span className={labelClassName}>{label}</span>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1">
          <input
            type="text"
            inputMode="decimal"
            aria-label={label}
            value={value}
            onChange={(event) => onChange(mask(event.target.value))}
            className={inputClassName}
          />
          <span className="text-xs text-neutral-500">{unit}</span>
        </div>

        <p
          aria-live="polite"
          className={`min-w-0 flex-1 text-xs leading-snug ${
            degree === null ? '' : DEGREE_COLORS[degree].text
          }`}
        >
          {degree === null ? '' : FLATFOOT_DEGREE_SENTENCES[degree]}
        </p>
      </div>
    </div>
  )
}

function ChoiceGroup<T extends string>({
  caption,
  options,
  value,
  onChange
}: ChoiceGroupProps<T>): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1">
      <span id={captionId} className={labelClassName}>
        {caption}
      </span>

      <div className="flex flex-wrap gap-1">
        {options.map((option) => {
          const isPicked = option === value

          return (
            <button
              key={option}
              type="button"
              aria-pressed={isPicked}
              onClick={() => onChange(isPicked ? null : option)}
              className={choiceButtonClassName(isPicked)}
            >
              {option}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function FootFlatfootCard({ side, values, onChange }: FootFlatfootCardProps): React.JSX.Element {
  return (
    <section className={panelClassName}>
      <h3 className={panelHeaderClassName}>{FLATFOOT_SIDE_LABELS[side]}</h3>

      <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <MeasurementField
          label="Угол свода (УСС)"
          unit="°"
          value={values.angle}
          mask={maskAngle}
          degree={flatfootDegreeByAngle(values.angle)}
          onChange={(angle) => onChange({ angle })}
        />

        <MeasurementField
          label="Высота свода (ВСС)"
          unit="мм"
          value={values.height}
          mask={maskHeight}
          degree={flatfootDegreeByHeight(values.height)}
          onChange={(height) => onChange({ height })}
        />

        <div className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-2.5">
          <h4 className="text-xs font-semibold tracking-wide text-neutral-800">
            Таранно-ладьевидный сустав
          </h4>

          <ChoiceGroup
            caption="Суставная щель"
            options={TALONAVICULAR_JOINT_SPACE_OPTIONS}
            value={values.jointSpace}
            onChange={(jointSpace) => onChange({ jointSpace })}
          />

          <ChoiceGroup
            caption="Суставные поверхности"
            options={TALONAVICULAR_SURFACE_OPTIONS}
            value={values.surfaces}
            onChange={(surfaces) => onChange({ surfaces })}
          />

          <ChoiceGroup
            caption="Остеофиты"
            options={TALONAVICULAR_OSTEOPHYTE_OPTIONS}
            value={values.osteophytes}
            onChange={(osteophytes) => onChange({ osteophytes })}
          />
        </div>
      </div>
    </section>
  )
}

// The window repeats the shape of the feet one: a box per foot fills the upper half, the reference
// table of the degrees sits right below them.
export default function FootLongitudinalFlatfootModal({
  onAddText,
  onClose
}: FootLongitudinalFlatfootModalProps): React.JSX.Element {
  const [values, setValues] =
    useState<Record<FlatfootSide, FlatfootFootValues>>(EMPTY_FLATFOOT_VALUES)

  const updateSide = (side: FlatfootSide, patch: Partial<FlatfootFootValues>): void => {
    setValues((current) => ({ ...current, [side]: { ...current[side], ...patch } }))
  }

  const addDescription = (): void => {
    // The window opens a new part of the protocol, so the block starts one blank line below the text.
    onAddText(`\n${flatfootDescription(values)}`)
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
      aria-label="Продольное плоскостопие"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание в текстовое поле"
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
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
                values={values[side]}
                onChange={(patch) => updateSide(side, patch)}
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
                    Угол свода (УСС)
                  </th>
                  <th scope="col" className="px-3 py-1.5 font-medium">
                    Высота свода (ВСС)
                  </th>
                </tr>
              </thead>
              <tbody>
                {FLATFOOT_DEGREE_ROWS.map((row) => (
                  <tr
                    key={row.degree}
                    className={`border-b border-white last:border-b-0 ${
                      DEGREE_COLORS[row.degree].row
                    }`}
                  >
                    <th scope="row" className="px-3 py-1.5 font-semibold">
                      {FLATFOOT_DEGREE_LABELS[row.degree]}
                    </th>
                    <td className="px-3 py-1.5">{row.angleRange}</td>
                    <td className="px-3 py-1.5">{row.heightRange}</td>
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
