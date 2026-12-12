import { Fragment, useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  LUNG_FIELD_VOLUME_HINTS,
  LUNG_FIELD_VOLUMES,
  lungFieldsDescription,
  type LungFieldVolume
} from './description/fields'

interface LungFieldsModalProps {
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

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-neutral-900'

const DEFAULT_VOLUME: LungFieldVolume = 'Норма'

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

interface HintMarkProps {
  option: LungFieldVolume
  hint: string
}

// The note is a tooltip for the eye only (`aria-hidden`), the screen reader reads it from the label.
function HintMark({ option, hint }: HintMarkProps): React.JSX.Element {
  return (
    <span className="group relative inline-flex shrink-0">
      <button
        type="button"
        aria-label={`Пояснение к варианту «${option}»: ${hint}`}
        className={
          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-neutral-300 ' +
          'bg-white text-[0.62rem] leading-none font-semibold text-neutral-600 outline-none ' +
          'transition-colors duration-100 hover:border-neutral-500 hover:text-neutral-900 ' +
          'focus-visible:ring-2 focus-visible:ring-sky-300'
        }
      >
        ?
      </button>
      <span
        aria-hidden="true"
        className={
          'pointer-events-none invisible absolute top-full right-0 z-20 mt-1.5 w-64 rounded-md ' +
          'border border-neutral-200 bg-white p-2 text-left text-[0.7rem] leading-snug font-normal ' +
          'text-neutral-700 wrap-anywhere opacity-0 shadow-lg shadow-neutral-900/10 ' +
          'transition-opacity duration-100 group-hover:visible group-hover:opacity-100 ' +
          'group-focus-within:visible group-focus-within:opacity-100'
        }
      >
        {hint}
      </span>
    </span>
  )
}

interface VolumeChoiceProps {
  caption: string
  options: readonly LungFieldVolume[]
  value: LungFieldVolume
  onChange: (value: LungFieldVolume) => void
}

function VolumeChoice({ caption, options, value, onChange }: VolumeChoiceProps): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1.5">
      <span id={captionId} className="text-[0.62rem] leading-none text-neutral-500">
        {caption}
      </span>
      <div className="flex items-center gap-1">
        {options.map((option) => {
          const hint = LUNG_FIELD_VOLUME_HINTS[option]

          return (
            <Fragment key={option}>
              <button
                type="button"
                aria-pressed={option === value}
                onClick={() => onChange(option)}
                className={choiceButtonClassName(option === value)}
              >
                {option}
              </button>
              {hint !== undefined && <HintMark option={option} hint={hint} />}
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}

export default function LungFieldsModal({
  onAddText,
  onClose
}: LungFieldsModalProps): React.JSX.Element {
  const [volume, setVolume] = useState<LungFieldVolume>(DEFAULT_VOLUME)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const addDescription = (): void => {
    // A whole conclusion block starts one blank line below the text above it.
    onAddText(`\n${lungFieldsDescription(volume)}`)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Легочные поля"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание легочных полей в текстовое поле"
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

        {/* No radiograph of the lung fields yet: the window is the settings card over the bare picture
            area that still carries the laterality signs. */}
        <div className="relative min-h-0 flex-1 bg-neutral-100">
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          <div className="absolute top-6 left-1/2 z-10 flex w-full max-w-xs -translate-x-1/2 flex-col gap-2.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg shadow-neutral-900/10">
            <VolumeChoice
              caption="Симметричность и объем"
              options={LUNG_FIELD_VOLUMES}
              value={volume}
              onChange={setVolume}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
