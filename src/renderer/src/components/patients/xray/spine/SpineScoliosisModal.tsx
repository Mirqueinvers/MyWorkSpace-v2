import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  SCOLIOSIS_DIRECTIONS,
  SCOLIOSIS_NORMAL_DESCRIPTION,
  SCOLIOSIS_TORSION_DEGREES,
  sScoliosisDescription,
  scoliosisDescription,
  type ScoliosisDirection,
  type ScoliosisTorsion
} from './description/scoliosis'
import { SPINE_LEVELS, type SpineSection } from './section'
import { vertebraClassName, type Vertebra, type VertebraState } from './vertebrae'

interface SpineScoliosisModalProps {
  section: SpineSection
  onAddText: (text: string) => void
  onClose: () => void
}

const VARIANTS = ['Норма', 'С-образный', 'S-образный'] as const

type ScoliosisVariant = (typeof VARIANTS)[number]

const DEFAULT_VARIANT: ScoliosisVariant = 'Норма'

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

const variantButtonClassName = (isPicked: boolean): string =>
  'flex-1 rounded-md border px-3 py-2 text-sm font-medium outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1.5 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

const inputClassName =
  'w-24 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500'

interface ChoiceGroupProps<T extends string> {
  caption: string
  options: readonly T[]
  value: T | null
  onChange: (value: T) => void
  onClear?: () => void
}

function ChoiceGroup<T extends string>({
  caption,
  options,
  value,
  onChange,
  onClear
}: ChoiceGroupProps<T>): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1">
      <span id={captionId} className="text-xs font-medium text-neutral-600">
        {caption}
      </span>
      <div className="flex gap-1">
        {options.map((option) => {
          const isPicked = option === value
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isPicked}
              onClick={() => (isPicked && onClear !== undefined ? onClear() : onChange(option))}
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

function maskCobbAngle(raw: string): string {
  const cleaned = raw.replace(/[^\d.,]/g, '').replace(/,/g, '.')
  const [whole, ...fraction] = cleaned.split('.')
  const digits = fraction.join('')
  return (digits.length === 0 ? whole : `${whole}.${digits}`).slice(0, 6)
}

function parseCobbAngle(raw: string): number | null {
  const angle = Number.parseFloat(raw)
  return Number.isFinite(angle) && angle > 0 ? angle : null
}

interface CurveFieldsProps {
  caption?: string
  direction: ScoliosisDirection | null
  onDirectionChange: (value: ScoliosisDirection) => void
  torsion: ScoliosisTorsion | null
  onTorsionChange: (value: ScoliosisTorsion) => void
  onTorsionClear: () => void
  cobbAngle: string
  onCobbAngleChange: (value: string) => void
}

function CurveFields({
  caption,
  direction,
  onDirectionChange,
  torsion,
  onTorsionChange,
  onTorsionClear,
  cobbAngle,
  onCobbAngleChange
}: CurveFieldsProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-neutral-200 p-3">
      {caption !== undefined && (
        <span className="text-sm font-medium text-neutral-700">{caption}</span>
      )}
      <ChoiceGroup
        caption="Направление искривления"
        options={SCOLIOSIS_DIRECTIONS}
        value={direction}
        onChange={onDirectionChange}
      />
      <ChoiceGroup
        caption="Торсия"
        options={SCOLIOSIS_TORSION_DEGREES}
        value={torsion}
        onChange={onTorsionChange}
        onClear={onTorsionClear}
      />
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-neutral-600">Угол Кобба, °</span>
        <input
          type="text"
          inputMode="decimal"
          value={cobbAngle}
          placeholder="0"
          onChange={(event) => onCobbAngleChange(maskCobbAngle(event.target.value))}
          className={inputClassName}
        />
      </label>
    </div>
  )
}

function vertebraLabel(vertebrae: readonly Vertebra[], index: number): string {
  return vertebrae[index].label
}

function scoliosisHint(
  vertebrae: readonly Vertebra[],
  anchor: number | null,
  range: readonly [number, number] | null,
  apex: number | null
): string {
  if (range !== null && apex !== null) {
    return (
      `Уровень: ${vertebraLabel(vertebrae, range[0])}–${vertebraLabel(vertebrae, range[1])}, ` +
      `вершина изгиба: ${vertebraLabel(vertebrae, apex)}`
    )
  }
  if (range !== null) return 'Выберите позвонок на вершине изгиба.'
  if (anchor !== null) return 'Выберите второй крайний позвонок уровня сколиоза.'
  return 'Выберите два крайних позвонка уровня сколиоза.'
}

function sScoliosisHint(
  vertebrae: readonly Vertebra[],
  anchor: number | null,
  range: readonly [number, number] | null,
  upperApex: number | null,
  lowerApex: number | null
): string {
  if (range !== null && upperApex !== null && lowerApex !== null) {
    return (
      `Уровень: ${vertebraLabel(vertebrae, range[0])}–${vertebraLabel(vertebrae, range[1])}, ` +
      `верхний изгиб: ${vertebraLabel(vertebrae, upperApex)}, ` +
      `нижний изгиб: ${vertebraLabel(vertebrae, lowerApex)}`
    )
  }
  if (range !== null && upperApex !== null) return 'Выберите позвонок нижнего изгиба.'
  if (range !== null) return 'Выберите позвонок верхнего изгиба, затем нижнего.'
  if (anchor !== null) return 'Выберите второй крайний позвонок уровня сколиоза.'
  return 'Выберите два крайних позвонка уровня сколиоза.'
}

export default function SpineScoliosisModal({
  section,
  onAddText,
  onClose
}: SpineScoliosisModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [variant, setVariant] = useState<ScoliosisVariant>(DEFAULT_VARIANT)
  const [anchor, setAnchor] = useState<number | null>(null)
  const [range, setRange] = useState<readonly [number, number] | null>(null)
  const [apex, setApex] = useState<number | null>(null)
  const [upperApex, setUpperApex] = useState<number | null>(null)
  const [lowerApex, setLowerApex] = useState<number | null>(null)
  const [direction, setDirection] = useState<ScoliosisDirection | null>(null)
  const [torsion, setTorsion] = useState<ScoliosisTorsion | null>(null)
  const [cobbAngle, setCobbAngle] = useState('')
  const [upperDirection, setUpperDirection] = useState<ScoliosisDirection | null>(null)
  const [lowerDirection, setLowerDirection] = useState<ScoliosisDirection | null>(null)
  const [upperTorsion, setUpperTorsion] = useState<ScoliosisTorsion | null>(null)
  const [lowerTorsion, setLowerTorsion] = useState<ScoliosisTorsion | null>(null)
  const [upperCobbAngle, setUpperCobbAngle] = useState('')
  const [lowerCobbAngle, setLowerCobbAngle] = useState('')

  const vertebrae = SPINE_LEVELS[section].scoliosis

  const isCShape = variant === 'С-образный'
  const isSShape = variant === 'S-образный'
  const isCurve = isCShape || isSShape
  const canAdd = isCShape
    ? range !== null && apex !== null && direction !== null
    : !isSShape ||
      (range !== null &&
        upperApex !== null &&
        lowerApex !== null &&
        upperDirection !== null &&
        lowerDirection !== null)

  // First two clicks set the ends of the level, the following ones its apexes; a click outside
  // the level starts a new one, because a curve needs its vertices strictly between the two ends.
  const pickVertebra = (index: number): void => {
    if (!isCurve) return

    if (range !== null) {
      const isInside = index > range[0] && index < range[1]

      if (isCShape && isInside && apex === null) {
        setApex(index)
        return
      }

      if (isSShape && isInside && lowerApex === null) {
        if (upperApex === null) {
          setUpperApex(index)
        } else if (index !== upperApex) {
          setUpperApex(Math.min(upperApex, index))
          setLowerApex(Math.max(upperApex, index))
        }
        return
      }

      setRange(null)
      setApex(null)
      setUpperApex(null)
      setLowerApex(null)
    }

    if (anchor === null) {
      setAnchor(index)
      return
    }

    if (anchor === index) {
      setAnchor(null)
      return
    }

    setRange([Math.min(anchor, index), Math.max(anchor, index)])
    setAnchor(null)
  }

  const vertebraState = (index: number): VertebraState => {
    if (!isCurve) return 'dimmed'
    if (index === anchor) return 'picked'
    if (range === null) return 'normal'
    const apexes = isSShape ? [upperApex, lowerApex] : [apex]
    if (apexes.includes(index)) return 'apex'
    if (index === range[0] || index === range[1]) return 'picked'
    return index > range[0] && index < range[1] ? 'normal' : 'dimmed'
  }

  const addDescription = (): void => {
    if (!isCurve) {
      onAddText(SCOLIOSIS_NORMAL_DESCRIPTION)
      onClose()
      return
    }

    if (isCShape) {
      if (range === null || apex === null || direction === null) return

      onAddText(
        scoliosisDescription({
          direction,
          first: vertebraLabel(vertebrae, range[0]),
          last: vertebraLabel(vertebrae, range[1]),
          apex: vertebraLabel(vertebrae, apex),
          cobbAngle: parseCobbAngle(cobbAngle),
          torsion
        })
      )
      onClose()
      return
    }

    if (
      range === null ||
      upperApex === null ||
      lowerApex === null ||
      upperDirection === null ||
      lowerDirection === null
    ) {
      return
    }

    onAddText(
      sScoliosisDescription({
        first: vertebraLabel(vertebrae, range[0]),
        last: vertebraLabel(vertebrae, range[1]),
        upper: {
          direction: upperDirection,
          cobbAngle: parseCobbAngle(upperCobbAngle),
          torsion: upperTorsion
        },
        lower: {
          direction: lowerDirection,
          cobbAngle: parseCobbAngle(lowerCobbAngle),
          torsion: lowerTorsion
        }
      })
    )
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Сколиоз"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание сколиоза в текстовое поле"
            disabled={!canAdd}
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <span className="mx-auto text-sm font-medium text-neutral-700">Сколиоз</span>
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

        <div className="flex min-h-0 flex-1">
          <div className="no-scrollbar flex min-h-0 w-2/3 flex-col gap-3 overflow-y-auto border-r border-neutral-100 p-4">
            <div className="flex gap-2">
              {VARIANTS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === variant}
                  onClick={() => setVariant(option)}
                  className={variantButtonClassName(option === variant)}
                >
                  {option}
                </button>
              ))}
            </div>

            {isCShape && (
              <CurveFields
                direction={direction}
                onDirectionChange={setDirection}
                torsion={torsion}
                onTorsionChange={setTorsion}
                onTorsionClear={() => setTorsion(null)}
                cobbAngle={cobbAngle}
                onCobbAngleChange={setCobbAngle}
              />
            )}

            {isSShape && (
              <>
                <CurveFields
                  caption="Верхний изгиб"
                  direction={upperDirection}
                  onDirectionChange={setUpperDirection}
                  torsion={upperTorsion}
                  onTorsionChange={setUpperTorsion}
                  onTorsionClear={() => setUpperTorsion(null)}
                  cobbAngle={upperCobbAngle}
                  onCobbAngleChange={setUpperCobbAngle}
                />
                <CurveFields
                  caption="Нижний изгиб"
                  direction={lowerDirection}
                  onDirectionChange={setLowerDirection}
                  torsion={lowerTorsion}
                  onTorsionChange={setLowerTorsion}
                  onTorsionClear={() => setLowerTorsion(null)}
                  cobbAngle={lowerCobbAngle}
                  onCobbAngleChange={setLowerCobbAngle}
                />
              </>
            )}
          </div>

          <div className="flex min-h-0 w-1/3 flex-col">
            {isCurve && (
              <p className="shrink-0 px-4 pt-4 pb-1 text-xs leading-snug text-neutral-500">
                {isSShape
                  ? sScoliosisHint(vertebrae, anchor, range, upperApex, lowerApex)
                  : scoliosisHint(vertebrae, anchor, range, apex)}
              </p>
            )}

            <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
              {vertebrae.map((vertebra, index) => {
                const state = vertebraState(index)

                return (
                  <button
                    key={vertebra.label}
                    type="button"
                    disabled={!isCurve}
                    aria-pressed={state === 'picked' || state === 'apex'}
                    onClick={() => pickVertebra(index)}
                    className={vertebraClassName(vertebra, state)}
                  >
                    {vertebra.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
