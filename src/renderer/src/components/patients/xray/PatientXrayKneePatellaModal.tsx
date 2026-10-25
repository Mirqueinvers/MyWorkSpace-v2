import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import patellaImage from '../../../assets/knee/patella.jpg'

interface PatientXrayKneePatellaModalProps {
  /** Close the window: Escape and its own «✕». The backdrop is dimming only. */
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/** A lateralisation mark: the plain letter in the corner of the picture area, as a radiograph has it. */
const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

/**
 * Window of the patella: opened by the «Надколенник» button in the fourth quarter of the detail window
 * (PatientXrayStudyDetailModal) and stacked over it like the joint space, surfaces and osteophytes
 * windows. It repeats their size and their bar, because a step of the same flow must not read as a
 * hint.
 *
 * So far the body is pictures only: the right patella fills the left half of the window and the left
 * one the right half, as in the neighbouring windows (a front view puts the patient's right side on
 * the viewer's left). Both halves show the same axial radiograph, the left one mirrored — one picture
 * stands for both sides. The markers over them are still to come, so the window has no «Добавить» in
 * its bar and never writes into the description of the detail window.
 */
export default function PatientXrayKneePatellaModal({
  onClose
}: PatientXrayKneePatellaModalProps): React.JSX.Element {
  // Escape closes the window — the detail window under it steps aside while this one is open (its
  // effect checks the same flag), so one press closes one window.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Надколенник"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      {/* The backdrop is dimming only: Escape and «✕» are the ways out, as in the other windows of
          the flow. The size repeats the detail window (h-[48rem] / max-w-[72rem]); in a small app
          window the visible size is set by the backdrop's p-4. */}
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        {/* The bar carries no heading — the button that opened the window already named it, and the
            window has nothing to commit yet, so only the «✕» is left. */}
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

        {/* The two halves are backgrounds rather than <img> elements, as in the joint space window: a
            background is clipped to the half and scales with it. The left picture is the same file
            mirrored (-scale-x-100), which is what gives the second knee. */}
        <div className="relative flex min-h-0 flex-1">
          {/* Lateralisation of the picture area: decorative — each half is named by its aria-label. */}
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого надколенника"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${patellaImage})` }}
            />
          </div>
          {/* The line marks the border between the halves: two pictures of the same tone would
              otherwise read as one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого надколенника"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${patellaImage})` }}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
