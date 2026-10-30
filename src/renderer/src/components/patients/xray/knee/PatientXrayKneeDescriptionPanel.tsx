import { useEffect, useState } from 'react'
import PatientXrayKneeGeneralModal from './PatientXrayKneeGeneralModal'
import PatientXrayKneeJointSpaceModal from './PatientXrayKneeJointSpaceModal'
import PatientXrayKneeJointSurfacesModal from './PatientXrayKneeJointSurfacesModal'
import PatientXrayKneeOsteophytesModal from './PatientXrayKneeOsteophytesModal'
import PatientXrayKneePatellaModal from './PatientXrayKneePatellaModal'

export interface PatientXrayKneeDescriptionPanelProps {
  /**
   * Phrase a window has built: the window reports the text and nothing else — the field it lands in
   * belongs to the detail window (PatientXrayStudyDetailModal), which appends it to its own state.
   */
  onAddText: (text: string) => void
  /**
   * Whether one of the five windows stands over the detail window: while it does, the Escape key
   * belongs to it — otherwise one press would close both windows at once.
   */
  onStackedOpenChange: (open: boolean) => void
}

/**
 * Button of the quarter: the frame of the app's secondary buttons, as in the choices of the area
 * modal (choiceButtonClassName) — it opens a window rather than committing anything. The label is
 * centred and the button spans the quarter, so the empty place next to the fields stays a place of
 * its own and not a stray corner.
 */
const sectionButtonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

/**
 * Knee joints beside the description field (PatientXrayStudyDetailModal): the buttons of the five
 * descriptions and the windows they open. A window is stacked over the detail window, not put in its
 * place, so the chosen area and the typed description stay visible under it; it reports the phrase it
 * has built (onAddText) and closes itself. Only one of the five is open at a time — all are opened
 * from the same quarter, and each of them covers it.
 */
export default function PatientXrayKneeDescriptionPanel({
  onAddText,
  onStackedOpenChange
}: PatientXrayKneeDescriptionPanelProps): React.JSX.Element {
  /** The general description of the knee joints is open: the first button of the quarter. */
  const [generalOpen, setGeneralOpen] = useState(false)
  /** The joint space window is open: it describes the four points of the gap. */
  const [jointSpaceOpen, setJointSpaceOpen] = useState(false)
  /** The articular surfaces window is open: it marks sclerosis and osteoporosis. */
  const [jointSurfacesOpen, setJointSurfacesOpen] = useState(false)
  /** The osteophytes window is open: it marks the margins of the condyles. */
  const [osteophytesOpen, setOsteophytesOpen] = useState(false)
  /** The patella window is open: it marks the poles and the gap under the patellae. */
  const [patellaOpen, setPatellaOpen] = useState(false)

  const stackedOpen =
    generalOpen || jointSpaceOpen || jointSurfacesOpen || osteophytesOpen || patellaOpen

  // The detail window under this one keeps its own Escape handler and has to know whether a window
  // of the quarter stands on top of it.
  useEffect(() => {
    onStackedOpenChange(stackedOpen)
  }, [stackedOpen, onStackedOpenChange])

  return (
    <>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setGeneralOpen(true)}
          className={sectionButtonClassName}
        >
          Общее
        </button>
        <button
          type="button"
          onClick={() => setJointSpaceOpen(true)}
          className={sectionButtonClassName}
        >
          Суставная щель
        </button>
        <button
          type="button"
          onClick={() => setJointSurfacesOpen(true)}
          className={sectionButtonClassName}
        >
          Суставные поверхности
        </button>
        <button
          type="button"
          onClick={() => setOsteophytesOpen(true)}
          className={sectionButtonClassName}
        >
          Остеофиты
        </button>
        <button
          type="button"
          onClick={() => setPatellaOpen(true)}
          className={sectionButtonClassName}
        >
          Надколенник
        </button>
      </div>

      {/* The windows are rendered here rather than by the list (PatientXrayStudies): a sibling of the
          detail window is what ties them to it — closing the detail window takes them away with it.
          Their own portals put them outside this markup, and z-[60] (their overlay) over the z-50 of
          the detail window keeps them on top. */}
      {/* The only window of the quarter without pictures: the answers of the card describe both
          joints with one phrase. */}
      {generalOpen && (
        <PatientXrayKneeGeneralModal onAddText={onAddText} onClose={() => setGeneralOpen(false)} />
      )}

      {jointSpaceOpen && (
        <PatientXrayKneeJointSpaceModal
          onAddText={onAddText}
          onClose={() => setJointSpaceOpen(false)}
        />
      )}

      {jointSurfacesOpen && (
        <PatientXrayKneeJointSurfacesModal
          onAddText={onAddText}
          onClose={() => setJointSurfacesOpen(false)}
        />
      )}

      {osteophytesOpen && (
        <PatientXrayKneeOsteophytesModal
          onAddText={onAddText}
          onClose={() => setOsteophytesOpen(false)}
        />
      )}

      {patellaOpen && (
        <PatientXrayKneePatellaModal onAddText={onAddText} onClose={() => setPatellaOpen(false)} />
      )}
    </>
  )
}
