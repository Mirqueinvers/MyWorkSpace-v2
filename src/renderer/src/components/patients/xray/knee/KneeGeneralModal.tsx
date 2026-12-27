import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  KNEE_BONE_DESTRUCTION_OPTIONS,
  KNEE_CONGRUENCE_OPTIONS,
  KNEE_ENDOPROSTHESIS_OPTIONS,
  KNEE_PROJECTION_OPTIONS,
  KNEE_SIDE_OPTIONS,
  KNEE_SUBLUXATION_OPTIONS,
  kneeGeneralDescription,
  type KneeBoneDestruction,
  type KneeCongruence,
  type KneeEndoprosthesis,
  type KneeProjection,
  type KneeSide,
  type KneeSubluxation
} from './description/general'

interface KneeGeneralModalProps {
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

const DEFAULT_PROJECTION: KneeProjection = 'Прямая'
const DEFAULT_BONE_DESTRUCTION: KneeBoneDestruction = 'Не выявлены'
const DEFAULT_CONGRUENCE: KneeCongruence = 'Не нарушена'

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
  /** Long option lists wrap onto several rows instead of squeezing into one. */
  wrap?: boolean
}

function ChoiceGroup<T extends string>({
  caption,
  options,
  value,
  onChange,
  onClear,
  wrap = false
}: ChoiceGroupProps<T>): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1">
      <span id={captionId} className="text-[0.62rem] leading-none text-neutral-500">
        {caption}
      </span>
      <div className={`flex gap-1${wrap ? ' flex-wrap' : ''}`}>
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

export default function KneeGeneralModal({
  onAddText,
  onClose
}: KneeGeneralModalProps): React.JSX.Element {
  const [projection, setProjection] = useState<KneeProjection>(DEFAULT_PROJECTION)
  const [boneDestruction, setBoneDestruction] =
    useState<KneeBoneDestruction>(DEFAULT_BONE_DESTRUCTION)
  const [congruence, setCongruence] = useState<KneeCongruence>(DEFAULT_CONGRUENCE)
  const [subluxation, setSubluxation] = useState<KneeSubluxation | null>(null)
  const [side, setSide] = useState<KneeSide | null>(null)
  const [endoprosthesis, setEndoprosthesis] = useState<KneeEndoprosthesis | null>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const addDescription = (): void => {
    const phrase = kneeGeneralDescription({
      projection,
      boneDestruction,
      congruence,
      subluxation,
      side,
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
      aria-label="Общее описание коленных суставов"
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
              caption="Проекции"
              value={projection}
              options={KNEE_PROJECTION_OPTIONS}
              onChange={setProjection}
              wrap
            />
            <ChoiceGroup
              caption="Костно-деструктивные изменения"
              value={boneDestruction}
              options={KNEE_BONE_DESTRUCTION_OPTIONS}
              onChange={setBoneDestruction}
            />
            <div className="flex flex-col gap-2.5 rounded-md border border-dashed border-neutral-300 p-2">
              <ChoiceGroup
                caption="Конгруэнтность"
                value={congruence}
                options={KNEE_CONGRUENCE_OPTIONS}
                onChange={setCongruence}
              />
              <ChoiceGroup
                caption="Подвывих"
                value={subluxation}
                options={KNEE_SUBLUXATION_OPTIONS}
                onChange={setSubluxation}
                onClear={() => setSubluxation(null)}
              />
              <ChoiceGroup
                caption="Сторона"
                value={side}
                options={KNEE_SIDE_OPTIONS}
                onChange={setSide}
                onClear={() => setSide(null)}
              />
            </div>
            <ChoiceGroup
              caption="Эндопротез"
              value={endoprosthesis}
              options={KNEE_ENDOPROSTHESIS_OPTIONS}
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
