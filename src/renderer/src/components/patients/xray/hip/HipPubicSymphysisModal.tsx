import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  PUBIC_SYMPHYSIS_JOINT_SPACE_OPTIONS,
  PUBIC_SYMPHYSIS_OSTEOPHYTE_OPTIONS,
  PUBIC_SYMPHYSIS_SURFACE_OPTIONS,
  PUBIC_SYMPHYSIS_SYMMETRY_OPTIONS,
  pubicSymphysisDescription,
  type PubicSymphysisJointSpace,
  type PubicSymphysisOsteophyteEdge,
  type PubicSymphysisSurface,
  type PubicSymphysisSymmetry
} from './description/pubicSymphysis'

interface HipPubicSymphysisModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

const DEFAULT_SYMMETRY: PubicSymphysisSymmetry = 'Симметрично'
const DEFAULT_JOINT_SPACE: PubicSymphysisJointSpace = 'Равномерной высоты'
const DEFAULT_SURFACE: PubicSymphysisSurface = 'Не изменены'
const NO_OSTEOPHYTE_EDGES: readonly PubicSymphysisOsteophyteEdge[] = []

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

interface ChoiceGroupProps<T extends string> {
  caption: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  /** Long picks do not fit one row: they pair up, an odd list giving the first pick a whole row. */
  paired?: boolean
}

function ChoiceGroup<T extends string>({
  caption,
  options,
  value,
  onChange,
  paired = false
}: ChoiceGroupProps<T>): React.JSX.Element {
  const captionId = useId()
  const spanFirst = paired && options.length % 2 === 1

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1">
      <span id={captionId} className="text-[0.62rem] leading-none text-neutral-500">
        {caption}
      </span>
      <div className={paired ? 'grid grid-cols-2 gap-1' : 'flex gap-1'}>
        {options.map((option, index) => {
          const isPicked = option === value
          const spanClassName = spanFirst && index === 0 ? ' col-span-2' : ''
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isPicked}
              onClick={() => onChange(option)}
              className={`${choiceButtonClassName(isPicked)}${spanClassName}`}
            >
              {option}
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface MultiChoiceGroupProps<T extends string> {
  caption: string
  /** Stands for "nothing picked": lit when the set is empty and clears the set when clicked. */
  neutralLabel: string
  options: readonly T[]
  values: readonly T[]
  onChange: (values: readonly T[]) => void
}

function MultiChoiceGroup<T extends string>({
  caption,
  neutralLabel,
  options,
  values,
  onChange
}: MultiChoiceGroupProps<T>): React.JSX.Element {
  const captionId = useId()
  const isNeutral = values.length === 0

  const toggle = (option: T): void => {
    onChange(
      values.includes(option) ? values.filter((value) => value !== option) : [...values, option]
    )
  }

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1">
      <span id={captionId} className="text-[0.62rem] leading-none text-neutral-500">
        {caption}
      </span>
      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          aria-pressed={isNeutral}
          onClick={() => onChange([])}
          className={`${choiceButtonClassName(isNeutral)} col-span-2`}
        >
          {neutralLabel}
        </button>
        {options.map((option) => {
          const isPicked = values.includes(option)
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isPicked}
              onClick={() => toggle(option)}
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

export default function HipPubicSymphysisModal({
  onAddText,
  onClose
}: HipPubicSymphysisModalProps): React.JSX.Element {
  const [symmetry, setSymmetry] = useState<PubicSymphysisSymmetry>(DEFAULT_SYMMETRY)
  const [jointSpace, setJointSpace] = useState<PubicSymphysisJointSpace>(DEFAULT_JOINT_SPACE)
  const [surface, setSurface] = useState<PubicSymphysisSurface>(DEFAULT_SURFACE)
  const [osteophyteEdges, setOsteophyteEdges] =
    useState<readonly PubicSymphysisOsteophyteEdge[]>(NO_OSTEOPHYTE_EDGES)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const addDescription = (): void => {
    onAddText(pubicSymphysisDescription({ symmetry, jointSpace, surface, osteophyteEdges }))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Лонное сочленение"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание лонного сочленения в текстовое поле"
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

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-4">
          <div className="flex w-full max-w-md flex-col gap-2.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg shadow-neutral-900/10">
            <ChoiceGroup
              caption="Симметричность"
              options={PUBIC_SYMPHYSIS_SYMMETRY_OPTIONS}
              value={symmetry}
              onChange={setSymmetry}
            />
            <ChoiceGroup
              caption="Суставная щель"
              options={PUBIC_SYMPHYSIS_JOINT_SPACE_OPTIONS}
              value={jointSpace}
              onChange={setJointSpace}
              paired
            />
            <ChoiceGroup
              caption="Суставные поверхности"
              options={PUBIC_SYMPHYSIS_SURFACE_OPTIONS}
              value={surface}
              onChange={setSurface}
              paired
            />
            <MultiChoiceGroup
              caption="Остеофиты"
              neutralLabel="Не выявлены"
              options={PUBIC_SYMPHYSIS_OSTEOPHYTE_OPTIONS}
              values={osteophyteEdges}
              onChange={setOsteophyteEdges}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
