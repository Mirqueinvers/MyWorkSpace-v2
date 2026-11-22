import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import handImage from '../../../../assets/hand/hand.jpg'

interface HandDistalMcpModalProps {
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

export default function HandDistalMcpModal({
  onClose
}: HandDistalMcpModalProps): React.JSX.Element {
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
      aria-label="Дистальные МФС"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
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

        <div className="relative flex min-h-0 flex-1">
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Mirrored copy of the same shot: the right hand next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правой кисти"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${handImage})` }}
            />
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левой кисти"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${handImage})` }}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
