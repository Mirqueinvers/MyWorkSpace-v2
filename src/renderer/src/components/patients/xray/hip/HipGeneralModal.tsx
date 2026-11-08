import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  HIP_BONE_DESTRUCTION_OPTIONS,
  HIP_CONGRUENCE_OPTIONS,
  HIP_ENDOPROSTHESIS_OPTIONS,
  HIP_HEAD_SPHERICITY_OPTIONS,
  hipGeneralDescription,
  type HipBoneDestruction,
  type HipCongruence,
  type HipEndoprosthesis,
  type HipHeadFinding
} from './description/general'

interface HipGeneralModalProps {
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

const DEFAULT_BONE_DESTRUCTION: HipBoneDestruction = 'Не выявлены'
const DEFAULT_CONGRUENCE: HipCongruence = 'Не нарушена'
const NO_HEAD_FINDINGS: readonly HipHeadFinding[] = []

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
  value: T | null
  onChange: (value: T) => void
  onClear?: () => void
  /** Five side-specific options do not fit one row: the neutral first one takes the row, the rest pair up. */
  paired?: boolean
}

function ChoiceGroup<T extends string>({
  caption,
  options,
  value,
  onChange,
  onClear,
  paired = false
}: ChoiceGroupProps<T>): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1">
      <span id={captionId} className="text-[0.62rem] leading-none text-neutral-500">
        {caption}
      </span>
      <div className={paired ? 'grid grid-cols-2 gap-1' : 'flex gap-1'}>
        {options.map((option, index) => {
          const isPicked = option === value
          const spanClassName = paired && index === 0 ? ' col-span-2' : ''
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isPicked}
              onClick={() => (isPicked && onClear !== undefined ? onClear() : onChange(option))}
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

interface MultiChoiceGroupProps {
  caption: string
  /** Stands for "nothing picked": lit when the set is empty and clears the set when clicked. */
  neutralLabel: string
  options: readonly HipHeadFinding[]
  values: readonly HipHeadFinding[]
  onChange: (values: readonly HipHeadFinding[]) => void
}

function MultiChoiceGroup({
  caption,
  neutralLabel,
  options,
  values,
  onChange
}: MultiChoiceGroupProps): React.JSX.Element {
  const captionId = useId()
  const isNeutral = values.length === 0

  const toggle = (option: HipHeadFinding): void => {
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

export default function HipGeneralModal({
  onAddText,
  onClose
}: HipGeneralModalProps): React.JSX.Element {
  const [boneDestruction, setBoneDestruction] =
    useState<HipBoneDestruction>(DEFAULT_BONE_DESTRUCTION)
  const [congruence, setCongruence] = useState<HipCongruence>(DEFAULT_CONGRUENCE)
  const [headFindings, setHeadFindings] = useState<readonly HipHeadFinding[]>(NO_HEAD_FINDINGS)
  const [endoprosthesis, setEndoprosthesis] = useState<HipEndoprosthesis | null>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const addDescription = (): void => {
    const phrase = hipGeneralDescription({
      boneDestruction,
      congruence,
      headFindings,
      endoprosthesis
    })
    // A whole conclusion block starts one blank line below the text above it.
    onAddText(`\n${phrase}`)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Общее описание тазобедренных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить общее описание в текстовое поле"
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
          <div className="flex w-full max-w-sm flex-col gap-2.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg shadow-neutral-900/10">
            <ChoiceGroup
              caption="Костно-деструктивные изменения"
              value={boneDestruction}
              options={HIP_BONE_DESTRUCTION_OPTIONS}
              onChange={setBoneDestruction}
            />
            <ChoiceGroup
              caption="Конгруэнтность"
              value={congruence}
              options={HIP_CONGRUENCE_OPTIONS}
              onChange={setCongruence}
              paired
            />
            <MultiChoiceGroup
              caption="Сферичность головки"
              neutralLabel="Норма"
              values={headFindings}
              options={HIP_HEAD_SPHERICITY_OPTIONS}
              onChange={setHeadFindings}
            />
            <ChoiceGroup
              caption="Эндопротез"
              value={endoprosthesis}
              options={HIP_ENDOPROSTHESIS_OPTIONS}
              onChange={setEndoprosthesis}
              onClear={() => setEndoprosthesis(null)}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
