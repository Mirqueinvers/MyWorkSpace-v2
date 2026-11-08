import { useEffect } from 'react'
import { createPortal } from 'react-dom'

interface SpineColumnModalProps {
  onClose: () => void
}

interface VertebraGroup {
  labels: readonly string[]
  className: string
}

const VERTEBRA_GROUPS: readonly VertebraGroup[] = [
  {
    labels: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7'],
    className: 'border-rose-200 bg-rose-100 text-rose-900'
  },
  {
    labels: ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'],
    className: 'border-sky-200 bg-sky-100 text-sky-900'
  },
  {
    labels: ['L1', 'L2', 'L3', 'L4', 'L5'],
    className: 'border-amber-200 bg-amber-100 text-amber-900'
  },
  {
    labels: ['S1'],
    className: 'border-emerald-200 bg-emerald-100 text-emerald-900'
  }
]

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

export default function SpineColumnModal({ onClose }: SpineColumnModalProps): React.JSX.Element {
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
      aria-label="Позвоночный столб"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-xs flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <span className="mr-auto text-sm font-medium text-neutral-700">Позвоночный столб</span>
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

        <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
          {VERTEBRA_GROUPS.map((group) => (
            <div key={group.labels[0]} className="flex flex-col gap-1">
              {group.labels.map((label) => (
                <div
                  key={label}
                  className={`flex items-center justify-center rounded-md border py-1 text-sm font-medium ${group.className}`}
                >
                  {label}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
