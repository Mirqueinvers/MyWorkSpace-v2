import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { studyDescriptionDraft } from '../../../lib/xray'
import PatientXrayKneeGeneralModal from './PatientXrayKneeGeneralModal'
import PatientXrayKneeJointSpaceModal from './PatientXrayKneeJointSpaceModal'
import PatientXrayKneeJointSurfacesModal from './PatientXrayKneeJointSurfacesModal'
import PatientXrayKneeOsteophytesModal from './PatientXrayKneeOsteophytesModal'
import PatientXrayKneePatellaModal from './PatientXrayKneePatellaModal'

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
 * Area of the knee joints — the one whose joint space has a window of its own so far. The value is
 * the caption the area modal gives that area (STUDY_AREA_PLACEHOLDERS in PatientXrayStudyAreaModal)
 * and the key the drafts table is indexed by (STUDY_DESCRIPTION_DRAFTS in lib/xray.ts): the flow
 * passes the choice on as text, so the three places are matched by the string and a renamed button
 * has to be renamed here as well.
 */
const KNEE_JOINT_AREA_LABEL = 'Коленных суставов'

/**
 * Button of the fourth quarter: the frame of the app's secondary buttons, as in the choices of the
 * area modal (choiceButtonClassName) — it opens a window rather than committing anything. The label
 * is centred and the button spans the quarter, so the empty place next to the fields stays a place
 * of its own and not a stray corner.
 */
const jointSpaceButtonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

/**
 * Window of the chosen sub-option: a click on a sub-option button at the second level of the area
 * modal (PatientXrayStudyAreaModal) opens it in place of that modal — the area modal is already
 * closed by then, so the two are never stacked. Both windows belong to the list that renders them
 * (PatientXrayStudies): the area modal only reports the chosen projection, and the list closes it
 * before opening this one. Closing this window therefore ends the flow — nothing opens back.
 *
 * The window defines the shape of the next step the way the area modal itself once defined the
 * shape of the choice. Three quarters of the width hold the fields — a multi-line one that takes the
 * free height and a one-line one under it — and the fourth quarter is the place next to them: while
 * the knee joints are chosen it holds the «Общее», «Суставная щель», «Суставные поверхности»,
 * «Остеофиты» and «Надколенник» buttons, which open the general, the joint space, the surfaces, the
 * osteophytes and the patella windows (PatientXrayKneeGeneralModal / PatientXrayKneeJointSpaceModal /
 * PatientXrayKneeJointSurfacesModal / PatientXrayKneeOsteophytesModal / PatientXrayKneePatellaModal)
 * on top of this one — a window
 * opened from here is stacked, not substituted, so the choice and the typed description stay visible
 * under it. Any other area leaves the quarter empty, as it was. The multi-line field does not open
 * blank: it carries the choice of the previous step written out (studyDescriptionDraft in
 * lib/xray.ts) — the drafts are filled in area by area and so far only for the knee joints, so any
 * other area leaves the field empty. All four stacked windows append their own phrase to the same
 * field (onAddText), therefore the text lives in this window's state and not in the DOM. The
 * one-line field under it has no draft yet.
 * Nothing is validated and nothing is saved.
 */
export default function PatientXrayStudyDetailModal({
  areaLabel,
  subOptionLabel,
  onClose
}: PatientXrayStudyDetailModalProps): React.JSX.Element {
  /** The general window is open over this one (the first button of the fourth quarter). */
  const [generalOpen, setGeneralOpen] = useState(false)
  /** The joint space window is open over this one (the button of the fourth quarter). */
  const [jointSpaceOpen, setJointSpaceOpen] = useState(false)
  /** The articular surfaces window is open over this one (the second button of that quarter). */
  const [jointSurfacesOpen, setJointSurfacesOpen] = useState(false)
  /** The osteophytes window is open over this one (the third button of that quarter). */
  const [osteophytesOpen, setOsteophytesOpen] = useState(false)
  /** The patella window is open over this one (the button under «Остеофиты»). */
  const [patellaOpen, setPatellaOpen] = useState(false)

  // Escape closes the window, as in the app's other modals. While a stacked window stands on top, the
  // key is left to it — otherwise one press would close both windows at once, exactly as the delete
  // confirmation is spared by the patient form. The «✕» in the bar is the other way out.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (
        event.key === 'Escape' &&
        !generalOpen &&
        !jointSpaceOpen &&
        !jointSurfacesOpen &&
        !osteophytesOpen &&
        !patellaOpen
      ) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [generalOpen, jointSpaceOpen, jointSurfacesOpen, osteophytesOpen, patellaOpen, onClose])

  // The phrase this step starts with: the area and the projection that were chosen in the previous
  // window. The field is controlled (value rather than defaultValue) because the joint space window
  // writes into it while standing on top of this one: an uncontrolled field would keep whatever it was
  // mounted with, and the phrase built above would never show up.
  const [description, setDescription] = useState(() =>
    studyDescriptionDraft(areaLabel, subOptionLabel)
  )

  /**
   * Text of the joint space window added to the description as a paragraph of its own (the window
   * reports the phrase, the field is this window's own state). The trailing whitespace of what is
   * already typed is dropped first: the field is edited by hand and may end with a newline or a space,
   * and the phrase would otherwise start a blank line below it. The phrase goes on a new line, while
   * its sentences follow one another inside it — only the lead-in a prosthesis leaves for the other
   * knee («Левый коленный сустав:») keeps a line of its own, and the per-knee phrases land under it.
   */
  const appendDescription = (text: string): void => {
    setDescription((current) => {
      const typed = current.trimEnd()
      return typed.length === 0 ? text : `${typed}\n${text}`
    })
  }

  // The joint space has been described for the knee joints so far, and it is the only area that gets
  // the button of the fourth quarter: the rest keep the quarter empty.
  const isKneeJointArea = areaLabel === KNEE_JOINT_AREA_LABEL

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
            editable field: the draft is a starting point, not a fixed value — and the windows opened
            from the quarter on the right append their own phrase to the same text
            (appendDescription). */}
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
          {/* The fourth quarter is where whatever stands next to the fields will go. So far it holds
              five things, and only for the knee joints: the buttons of the general description, of
              their joint space, of their articular surfaces, of their osteophytes and of their
              patella. Any other area leaves the quarter empty, as it was. */}
          <div className="col-span-1 border-l border-neutral-100 p-4">
            {isKneeJointArea && (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setGeneralOpen(true)}
                  className={jointSpaceButtonClassName}
                >
                  Общее
                </button>
                <button
                  type="button"
                  onClick={() => setJointSpaceOpen(true)}
                  className={jointSpaceButtonClassName}
                >
                  Суставная щель
                </button>
                <button
                  type="button"
                  onClick={() => setJointSurfacesOpen(true)}
                  className={jointSpaceButtonClassName}
                >
                  Суставные поверхности
                </button>
                <button
                  type="button"
                  onClick={() => setOsteophytesOpen(true)}
                  className={jointSpaceButtonClassName}
                >
                  Остеофиты
                </button>
                <button
                  type="button"
                  onClick={() => setPatellaOpen(true)}
                  className={jointSpaceButtonClassName}
                >
                  Надколенник
                </button>
              </div>
            )}
          </div>
        </div>

        {/* The general window of the knee joints: the first of the quarter and the only one without
            pictures, stacked the same way. It is a sibling here for the same reason as the other
            four — closing the detail window takes it away with it. */}
        {generalOpen && (
          <PatientXrayKneeGeneralModal
            onAddText={appendDescription}
            onClose={() => setGeneralOpen(false)}
          />
        )}

        {/* The joint space window of the knee joints: it is stacked over this one instead of taking
            its place — the chosen area and the description typed above stay visible under it. Its
            own portal puts it outside this window's markup, and z-[60] (its overlay) over this z-50:
            a sibling rendered here rather than by the list (PatientXrayStudies) is what ties it to
            the window that opened it — closing the detail window takes it away with it. The window
            reports the phrase it has built (onAddText) and closes itself; the text lands in the field
            above. */}
        {jointSpaceOpen && (
          <PatientXrayKneeJointSpaceModal
            onAddText={appendDescription}
            onClose={() => setJointSpaceOpen(false)}
          />
        )}

        {/* The window of the articular surfaces: stacked the same way and for the same reason. Only
            one of the five is open at a time — all are opened from the same quarter, and each of them
            covers it. */}
        {jointSurfacesOpen && (
          <PatientXrayKneeJointSurfacesModal
            onAddText={appendDescription}
            onClose={() => setJointSurfacesOpen(false)}
          />
        )}

        {/* The window of the osteophytes: the third of the quarter, stacked the same way. */}
        {osteophytesOpen && (
          <PatientXrayKneeOsteophytesModal
            onAddText={appendDescription}
            onClose={() => setOsteophytesOpen(false)}
          />
        )}

        {/* The window of the patella: the last of the quarter, stacked the same way. It has nothing to
            commit yet, so it takes no onAddText and leaves the field above untouched. */}
        {patellaOpen && <PatientXrayKneePatellaModal onClose={() => setPatellaOpen(false)} />}
      </div>
    </div>,
    document.body
  )
}
