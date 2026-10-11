import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { studyDescriptionDraft } from '../../../lib/xray'

interface PatientXrayStudyDetailModalProps {
  /**
   * Area of the chosen sub-option: together with the sub-option it names the dialog for assistive
   * tech (the window carries no visible title) and picks the draft of the description
   * (studyDescriptionDraft).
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
 * The window defines the shape of the next step the way the area modal itself once defined the
 * shape of the choice. Three quarters of the width hold the fields — a multi-line one that takes the
 * free height and a one-line one under it — and the fourth quarter is deliberately left empty for
 * now. The multi-line field does not open blank: it carries the choice of the previous step written
 * out (studyDescriptionDraft in lib/xray.ts) — the drafts are filled in area by area and so far only
 * for the knee joints, so any other area leaves the field empty. The one-line field under it has no
 * draft yet. Nothing is validated and nothing is saved.
 */
export default function PatientXrayStudyDetailModal({
  areaLabel,
  subOptionLabel,
  onClose
}: PatientXrayStudyDetailModalProps): React.JSX.Element {
  // Escape closes the window, as in the app's other modals: it is the only window on screen, so
  // nothing else listens for the key. The «✕» in the bar is the other way out.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // The phrase this step starts with: the area and the projection that were chosen in the previous
  // window. The field is uncontrolled (defaultValue rather than value) — it is a draft the user edits
  // by hand, and the list mounts this window anew for every choice, so the phrase cannot go stale.
  const descriptionDraft = studyDescriptionDraft(areaLabel, subOptionLabel)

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
          width: three quarters of it must fit the fields and the empty quarter must stay visible
          next to them. max-h-full and w-full are the real limit in a small app window: at the default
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

        {/* Three quarters for the fields and one for the empty place: that split is the window's
            whole content so far. The multi-line field fills the free height, so it needs min-h-0 —
            otherwise the flex floor keeps the textarea from shrinking and it pushes past the
            window instead. It opens with descriptionDraft and stays an ordinary editable field:
            the draft is a starting point, not a fixed value. */}
        <div className="grid min-h-0 flex-1 grid-cols-4">
          <div className="col-span-3 flex min-h-0 flex-col gap-3 p-4">
            <textarea
              autoFocus
              aria-label="Текстовое поле"
              defaultValue={descriptionDraft}
              className={`${fieldClassName} min-h-0 flex-1 resize-none`}
            />
            <input type="text" aria-label="Поле ввода" className={fieldClassName} />
          </div>
          {/* The fourth quarter stays empty on purpose: it is the place of whatever will stand
              next to the fields. */}
          <div className="col-span-1 border-l border-neutral-100" />
        </div>
      </div>
    </div>,
    document.body
  )
}
