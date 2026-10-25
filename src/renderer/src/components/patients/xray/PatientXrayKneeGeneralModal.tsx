import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  KNEE_BONE_DESTRUCTION_OPTIONS,
  KNEE_CONGRUENCE_OPTIONS,
  KNEE_ENDOPROSTHESIS_OPTIONS,
  kneeGeneralDescription,
  type KneeBoneDestruction,
  type KneeCongruence,
  type KneeEndoprosthesis
} from '../../../lib/xray'
import Select, { type SelectOption } from '../../ui/Select'

interface PatientXrayKneeGeneralModalProps {
  /**
   * Phrase of the answered questions: the window reports the text and nothing else — the field it
   * lands in belongs to the detail window (PatientXrayStudyDetailModal), which appends it to its own
   * state.
   */
  onAddText: (text: string) => void
  /** Close the window: Escape and its own «✕». The backdrop is dimming only. */
  onClose: () => void
}

const labelClassName = 'text-xs font-medium text-neutral-600'

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/** «Добавить» in the bar: the primary colour of a commit, kept at the height of the «✕» next to it. */
const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

/**
 * The answers the window opens on: bones intact and the surfaces meeting as they should — the norm
 * needs no click. Both stay in the window's state and open the phrase of the description
 * (kneeGeneralDescription); the study stores neither of them, so a reopened window starts from the
 * defaults again.
 */
const DEFAULT_BONE_DESTRUCTION: KneeBoneDestruction = 'Не выявлены'
const DEFAULT_CONGRUENCE: KneeCongruence = 'Не нарушена'

/**
 * A prosthesis has no default: the list opens on «Не выбран», and until a side is picked the phrase
 * says nothing about it. The empty value is an ordinary option, as in the empty choice of the study
 * form — Select always shows a really chosen value.
 */
type EndoprosthesisChoice = KneeEndoprosthesis | ''

const ENDOPROSTHESIS_OPTIONS: ReadonlyArray<SelectOption<EndoprosthesisChoice>> = [
  { value: '', label: 'Не выбран' },
  ...KNEE_ENDOPROSTHESIS_OPTIONS.map((option): SelectOption<EndoprosthesisChoice> => ({
    value: option,
    label: option
  }))
]

const BONE_DESTRUCTION_OPTIONS: ReadonlyArray<SelectOption<KneeBoneDestruction>> =
  KNEE_BONE_DESTRUCTION_OPTIONS.map((option) => ({ value: option, label: option }))

const CONGRUENCE_OPTIONS: ReadonlyArray<SelectOption<KneeCongruence>> = KNEE_CONGRUENCE_OPTIONS.map(
  (option) => ({ value: option, label: option })
)

interface GeneralFieldSelectProps<T extends string> {
  /** Caption of the field, user-facing: «Костно-деструктивные изменения», «Конгруэнтность», … */
  label: string
  value: T
  options: ReadonlyArray<SelectOption<T>>
  onChange: (value: T) => void
}

/** One field of the window: the caption and the select under it, as the fields of the study form. */
function GeneralFieldSelect<T extends string>({
  label,
  value,
  options,
  onChange
}: GeneralFieldSelectProps<T>): React.JSX.Element {
  return (
    <div className="flex flex-col gap-1">
      <span className={labelClassName}>{label}</span>
      <Select value={value} options={options} onChange={onChange} />
    </div>
  )
}

/**
 * The general window of the knee joints: three plain selects — a bone destruction, a congruence and
 * a prosthesis — instead of the pictures the neighbouring windows of the flow mark up. It is stacked
 * over the detail window (PatientXrayStudyDetailModal) rather than taking its place, so the typed
 * description stays visible under it.
 *
 * The window is as wide as its three fields need and not as wide as the picture windows: there is
 * nothing to draw here, and an empty canvas of 72 rem would read as a step whose content failed to
 * load.
 */
export default function PatientXrayKneeGeneralModal({
  onAddText,
  onClose
}: PatientXrayKneeGeneralModalProps): React.JSX.Element {
  const [boneDestruction, setBoneDestruction] =
    useState<KneeBoneDestruction>(DEFAULT_BONE_DESTRUCTION)
  const [congruence, setCongruence] = useState<KneeCongruence>(DEFAULT_CONGRUENCE)
  const [endoprosthesis, setEndoprosthesis] = useState<EndoprosthesisChoice>('')

  // Escape closes the window, as in the app's other modals. A list of a select swallows the key
  // itself while it is open (Select), so one press never closes the list and the window together.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  /**
   * «Добавить»: the answers become the phrase of the description (kneeGeneralDescription) and the
   * window closes — the text is in the field underneath. The phrase is never empty, so the button
   * has nothing to wait for.
   */
  const addDescription = (): void => {
    onAddText(
      kneeGeneralDescription({
        boneDestruction,
        congruence,
        endoprosthesis: endoprosthesis === '' ? null : endoprosthesis
      })
    )
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Общее описание коленных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      {/* The backdrop is dimming only: under this window lies a window whose fields may already be
          filled in, and a stray click must not take the step away. */}
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        {/* «Добавить» takes the left edge of the bar, mr-auto pushes the «✕» to the right one. */}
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

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
          <GeneralFieldSelect
            label="Костно-деструктивные изменения"
            value={boneDestruction}
            options={BONE_DESTRUCTION_OPTIONS}
            onChange={setBoneDestruction}
          />
          <GeneralFieldSelect
            label="Конгруэнтность"
            value={congruence}
            options={CONGRUENCE_OPTIONS}
            onChange={setCongruence}
          />
          <GeneralFieldSelect
            label="Эндопротез"
            value={endoprosthesis}
            options={ENDOPROSTHESIS_OPTIONS}
            onChange={setEndoprosthesis}
          />
        </div>
      </div>
    </div>,
    document.body
  )
}
