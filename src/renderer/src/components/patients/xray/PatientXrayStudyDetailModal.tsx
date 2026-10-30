import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { studyDescriptionDraft } from '../../../lib/xray'
import { JOINT_DESCRIPTION_PANELS } from './jointDescriptionPanels'

interface PatientXrayStudyDetailModalProps {
  /**
   * Area of the chosen sub-option: together with the sub-option it names the dialog for assistive
   * tech (the window carries no visible title), picks the draft of the description
   * (studyDescriptionDraft) and picks the panel of the joint (JOINT_DESCRIPTION_PANELS).
   */
  areaLabel: string
  /** Sub-option the window was opened for: a projection, e.g. «В прямой проекции». */
  subOptionLabel: string
  /** Close the window: Escape and its own «✕». The backdrop is dimming only. */
  onClose: () => void
}

/** Field of the window — the frame the app's other modals give their inputs. */
const fieldClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500'

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/**
 * Window of the chosen sub-option: a click on a sub-option button at the second level of the area
 * modal (PatientXrayStudyAreaModal) opens it in place of that modal — the area modal is already
 * closed by then, so the two are never stacked. Both windows belong to the list that renders them
 * (PatientXrayStudies): the area modal only reports the chosen projection, and the list closes it
 * before opening this one. Closing this window therefore ends the flow — nothing opens back.
 *
 * Three quarters of the width hold the fields — a multi-line one that takes the free height and a
 * one-line one under it. The fourth quarter is the place next to them, and what stands there comes
 * from the joint the study is of (JOINT_DESCRIPTION_PANELS): the knee joints bring the buttons of
 * their description windows, any other area leaves the quarter empty.
 *
 * The multi-line field does not open blank: it carries the choice of the previous step written out
 * (studyDescriptionDraft in lib/xray.ts) — the drafts are filled in area by area, so an area without
 * one opens the field empty. The windows of the joint append their own phrase to that field
 * (onAddText), therefore the text lives in this window's state and not in the DOM. The one-line
 * field under it has no draft yet. Nothing is validated and nothing is saved.
 */
export default function PatientXrayStudyDetailModal({
  areaLabel,
  subOptionLabel,
  onClose
}: PatientXrayStudyDetailModalProps): React.JSX.Element {
  /** A window of the joint panel stands over this one: the Escape key belongs to it. */
  const [stackedOpen, setStackedOpen] = useState(false)

  // Escape closes the window, as in the app's other modals. While a window of the joint stands on
  // top, the key is left to it — otherwise one press would close both windows at once, exactly as the
  // delete confirmation is spared by the patient form. The «✕» in the bar is the other way out.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !stackedOpen) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stackedOpen, onClose])

  // The phrase this step starts with: the area and the projection that were chosen in the previous
  // window. The field is controlled (value rather than defaultValue) because the joint windows write
  // into it while standing on top of this one: an uncontrolled field would keep whatever it was
  // mounted with, and the phrase built above would never show up.
  const [description, setDescription] = useState(() =>
    studyDescriptionDraft(areaLabel, subOptionLabel)
  )

  /**
   * Text a window of the joint added to the description as a paragraph of its own (the window reports
   * the phrase, the field is this window's own state). The trailing whitespace of what is already
   * typed is dropped first: the field is edited by hand and may end with a newline or a space, and
   * the phrase would otherwise start a blank line below it. The phrase goes on a new line, while its
   * sentences follow one another inside it — only the lead-in a prosthesis leaves for the other knee
   * («Левый коленный сустав:») keeps a line of its own, and the per-knee phrases land under it.
   */
  const appendDescription = (text: string): void => {
    setDescription((current) => {
      const typed = current.trimEnd()
      return typed.length === 0 ? text : `${typed}\n${text}`
    })
  }

  // What stands beside the fields: the description windows of the joint, if that joint has any so far.
  const JointDescriptionPanel = JOINT_DESCRIPTION_PANELS[areaLabel]

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Исследование: ${areaLabel} — ${subOptionLabel}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
    >
      {/* The backdrop is dimming only: a click outside no longer closes the window — the ways out
          are Escape and «✕», so the panel has no reason to swallow clicks either. */}
      {/* The window stands alone (the area modal closed when this one opened), so it can afford the
          width: three quarters of it must fit the fields and the quarter beside them must stay
          visible. max-h-full and w-full are the real limit in a small app window: at the default
          900 × 670 the visible size is set by the backdrop's p-4, not by these rem values. */}
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        {/* The bar carries no heading: what was chosen is already known from where the window was
            opened, and repeating it here only takes the space. What is left is the window's own
            «✕» — ml-auto keeps it at the right edge. */}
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

        {/* Three quarters for the fields and one for the place next to them: that split is the
            window's whole content so far. The multi-line field fills the free height, so it needs
            min-h-0 — otherwise the flex floor keeps the textarea from shrinking and it pushes past
            the window instead. It opens with the draft of the previous step and stays an ordinary
            editable field: the draft is a starting point, not a fixed value — and the joint panel on
            the right appends its own phrases to the same text (appendDescription). */}
        <div className="grid min-h-0 flex-1 grid-cols-4">
          <div className="col-span-3 flex min-h-0 flex-col gap-3 p-4">
            <textarea
              autoFocus
              aria-label="Текстовое поле"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={`${fieldClassName} min-h-0 flex-1 resize-none`}
            />
            <input type="text" aria-label="Поле ввода" className={fieldClassName} />
          </div>
          {/* The fourth quarter is where whatever stands next to the fields goes. So far only the
              knee joints have something to put there; any other area leaves the quarter empty. */}
          <div className="col-span-1 border-l border-neutral-100 p-4">
            {JointDescriptionPanel !== undefined && (
              <JointDescriptionPanel
                onAddText={appendDescription}
                onStackedOpenChange={setStackedOpen}
              />
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
