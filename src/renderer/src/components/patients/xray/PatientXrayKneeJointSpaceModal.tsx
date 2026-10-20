import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import kneeLeftImage from '../../../assets/knee/knee-left.jpg'
import kneeRightImage from '../../../assets/knee/knee-right.jpg'

interface PatientXrayKneeJointSpaceModalProps {
  /** Close the window: Escape and its own «✕». The backdrop is dimming only. */
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/**
 * A measurement point of the joint space: one centimetre across (CSS `cm`, i.e. ≈ 38 px on a 96 dpi
 * screen — the width the radiologist works with, not a size relative to the picture) and filled with
 * a translucent sky, so the joint itself stays visible through the marker. The translations centre
 * the circle on the anchor given by `left-*` / `top-*` instead of letting it grow to the right and
 * down from it.
 */
const jointSpaceMarkerClassName =
  'absolute h-[1cm] w-[1cm] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400/30'

/**
 * Vertical anchor of the markers: a little below the middle of the picture (56 % of its height),
 * raised by another 0.8 cm — the gap of the knee joint shows up higher than that line, and the shift
 * is given in `cm`, like the marker itself, so it is a physical distance on the screen and not a share
 * of the window that would drift when the window is resized.
 */
const jointSpaceMarkerTop = 'top-[calc(56%_-_0.8cm)]'

/**
 * Window of the joint space of the knee joints: it is opened by the «Суставная щель» button in the
 * fourth quarter of the detail window (PatientXrayStudyDetailModal), and — unlike the area modal,
 * which the detail window replaced — it stacks on top of it: the area chosen a step earlier and the
 * description typed there stay visible under this window. That is why its state lives in the detail
 * window itself instead of travelling up to the study list (PatientXrayStudies), the way the two
 * earlier windows do: a stacked window has no reason to outlive the one it belongs to.
 *
 * The window sets the shape of the next step the way the detail window once set its own: it repeats
 * the size of that window on purpose — a step of the same flow must not read as a hint — and its body
 * shows the two knee images side by side (left joint on the left half, right joint on the right)
 * while the fields describing the joint space are still to be filled in: until then nothing is
 * validated and nothing is saved. z-[60] is what puts it over the detail window (z-50),
 * exactly as ConfirmDialog stands over the patient form: with equal z-index the order would be left
 * to the DOM.
 */
export default function PatientXrayKneeJointSpaceModal({
  onClose
}: PatientXrayKneeJointSpaceModalProps): React.JSX.Element {
  // Escape closes the window — as in the app's other modals. The detail window under it listens for
  // the same key, therefore it steps aside while this one is open (its effect checks the same flag):
  // one press closes one window, and the window underneath stays.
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
      aria-label="Суставная щель коленных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      {/* The backdrop is dimming only: a click outside no longer closes the window — under this one
          lies a window whose fields may already be filled in, and a stray click must not take the
          step away. Escape and «✕» remain the ways out, as in the neighbouring windows of the flow,
          and the panel has no reason to swallow clicks either. */}
      {/* The size is the size of the detail window (h-[48rem] / max-w-[72rem]): the window is a step
          of the same flow, and both must look alike. max-h-full and w-full are the real limit in a
          small app window: at the default 900 × 670 the visible size is set by the backdrop's p-4,
          not by these rem values. */}
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        {/* The bar holds only the «✕»: the window has nothing to name itself by — the button that
            opened it already named it. ml-auto keeps the «✕» at the right edge. */}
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

        {/* The body carries the two knee images as backgrounds: the left joint fills the left half
            of the window, the right joint the right half. They are backgrounds rather than <img>
            elements because they only frame the fields still to come — a background is clipped to
            the panel and scales with it, so no absolute wrapper or object-fit is needed. bg-cover
            keeps the aspect ratio of the picture while it fills its half; the neutral backdrop
            shows through only if a half is wider than the image's proportions allow. */}
        <div className="flex min-h-0 flex-1">
          {/* Each half is relative because it carries the markers of its joint: the two are placed at
              1/3 and 2/3 of the half's width, so they stay on the image when the window is resized.
              The pair is mirrored across the centre line — the medial points face each other at the
              divider, the lateral ones sit at the outer edges: on the left picture 1/3 is the lateral
              point and 2/3 the medial one, on the right picture the other way round. Together with
              the top anchor this gives the four points of the request. */}
          <div
            role="img"
            aria-label="Рентгенограмма левого коленного сустава"
            className="relative h-full w-1/2 bg-neutral-100 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${kneeLeftImage})` }}
          >
            <span
              aria-hidden="true"
              className={`${jointSpaceMarkerClassName} ${jointSpaceMarkerTop} left-1/3`}
            />
            <span
              aria-hidden="true"
              className={`${jointSpaceMarkerClassName} ${jointSpaceMarkerTop} left-2/3`}
            />
          </div>
          {/* The line marks the border between the joints: without it two pictures of the same
              tone blend into one. */}
          <div
            role="img"
            aria-label="Рентгенограмма правого коленного сустава"
            className="relative h-full w-1/2 border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${kneeRightImage})` }}
          >
            <span
              aria-hidden="true"
              className={`${jointSpaceMarkerClassName} ${jointSpaceMarkerTop} left-1/3`}
            />
            <span
              aria-hidden="true"
              className={`${jointSpaceMarkerClassName} ${jointSpaceMarkerTop} left-2/3`}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
