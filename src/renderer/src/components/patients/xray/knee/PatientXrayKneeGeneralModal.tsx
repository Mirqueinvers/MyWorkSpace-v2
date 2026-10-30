import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  KNEE_BONE_DESTRUCTION_OPTIONS,
  KNEE_CONGRUENCE_OPTIONS,
  KNEE_ENDOPROSTHESIS_OPTIONS,
  KNEE_SIDE_OPTIONS,
  KNEE_SUBLUXATION_OPTIONS,
  kneeGeneralDescription,
  type KneeBoneDestruction,
  type KneeCongruence,
  type KneeEndoprosthesis,
  type KneeSide,
  type KneeSubluxation
} from '../../../../lib/xray-knee'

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
 * A choice of a group: the frame of the buttons of the joint space card
 * (PatientXrayKneeJointSpaceModal) — the picked one filled, the rest outlined. Toggle buttons with
 * `aria-pressed` rather than a dropdown: every answer is two or three short words, and the app keeps
 * such choices visible.
 */
const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

interface ChoiceGroupProps<T extends string> {
  /** Caption of the group, user-facing: «Костно-деструктивные изменения», «Конгруэнтность», … */
  caption: string
  options: readonly T[]
  /** `null` — nothing is picked, and no button of the group is filled. */
  value: T | null
  onChange: (value: T) => void
  /** Clears the pick: a repeated click on the filled button leaves the group empty. */
  onClear?: () => void
}

/**
 * One group of the window: the caption, and under it the options in one row with the picked one
 * filled. A group without a default opens with no filled button and reports `null` until one is
 * picked; the caption names the group for assistive tech as well, hence `aria-labelledby` over a
 * second label.
 */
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
      <span id={captionId} className="text-[0.62rem] leading-none text-neutral-500">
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

/**
 * The general window of the knee joints: five groups of buttons — a bone destruction, a congruence,
 * a subluxation with its side, and a prosthesis — instead of the pictures the neighbouring windows of
 * the flow mark up. The buttons are the ones of the joint space card, and the card sits in the middle
 * of the window, so the two steps read the same. It is stacked over the detail window
 * (PatientXrayStudyDetailModal) rather than taking its place, so the typed description stays visible
 * under it.
 *
 * The window is as wide as its five groups need and not as wide as the picture windows: there is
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
  // The subluxation, its side and the prosthesis have no default: nothing is filled in until one is
  // picked, and the phrase says nothing about them meanwhile. A repeated click clears the pick, so a
  // group can be left empty again.
  const [subluxation, setSubluxation] = useState<KneeSubluxation | null>(null)
  const [side, setSide] = useState<KneeSide | null>(null)
  const [endoprosthesis, setEndoprosthesis] = useState<KneeEndoprosthesis | null>(null)

  // Escape closes the window, as in the app's other modals. The window has no lists that could
  // swallow the key first, so one press always means the window.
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
      kneeGeneralDescription({ boneDestruction, congruence, subluxation, side, endoprosthesis })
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

        {/* The card of the answers sits in the middle of the body, as the card of the joint space
            window does over its pictures, and takes only the width its buttons need. */}
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-4">
          <div className="flex w-full max-w-sm flex-col gap-2.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg shadow-neutral-900/10">
            <ChoiceGroup
              caption="Костно-деструктивные изменения"
              value={boneDestruction}
              options={KNEE_BONE_DESTRUCTION_OPTIONS}
              onChange={setBoneDestruction}
            />
            {/* The three answers that describe one joint share a dashed frame: the congruence names
                the deformity, the subluxation and its side qualify it, and the phrase turns all
                three into one sentence. */}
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
