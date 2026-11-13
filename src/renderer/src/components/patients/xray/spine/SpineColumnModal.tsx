import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { spineColumnDescription } from './description/column'

interface SpineColumnModalProps {
  onAddText: (text: string) => void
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

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

interface Vertebra {
  label: string
  groupClassName: string
  startsGroup: boolean
}

const VERTEBRAE: readonly Vertebra[] = VERTEBRA_GROUPS.flatMap((group, groupIndex) =>
  group.labels.map((label, labelIndex) => ({
    label,
    groupClassName: group.className,
    startsGroup: groupIndex > 0 && labelIndex === 0
  }))
)

const VERTEBRA_CLASS_NAME =
  'rounded-md border py-1 text-sm font-medium outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300'

const PICKED_VERTEBRA_CLASS_NAME = 'border-sky-700 bg-sky-700 text-white'

const OUT_OF_RANGE_VERTEBRA_CLASS_NAME = 'border-neutral-200 bg-neutral-100 text-neutral-300'

function vertebraClassName(vertebra: Vertebra, isPicked: boolean, isVisualized: boolean): string {
  const layoutClassName = `${VERTEBRA_CLASS_NAME} ${vertebra.startsGroup ? 'mt-2' : ''}`

  if (isPicked) return `${layoutClassName} ${PICKED_VERTEBRA_CLASS_NAME}`
  return `${layoutClassName} ${
    isVisualized ? vertebra.groupClassName : OUT_OF_RANGE_VERTEBRA_CLASS_NAME
  }`
}

export default function SpineColumnModal({
  onAddText,
  onClose
}: SpineColumnModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [picked, setPicked] = useState<readonly number[]>([])

  const rangeStart = picked.length === 2 ? Math.min(picked[0], picked[1]) : null
  const rangeEnd = picked.length === 2 ? Math.max(picked[0], picked[1]) : null

  // First click sets one end of the range, second click closes it; a further click starts over.
  const pickVertebra = (index: number): void => {
    setPicked((current) => (current.length === 1 ? [current[0], index] : [index]))
  }

  const addDescription = (): void => {
    if (rangeStart === null || rangeEnd === null) return

    // A whole sentence starts a blank line below the text above it, as in NormalDescriptionButton.
    onAddText(`\n${spineColumnDescription(VERTEBRAE[rangeStart].label, VERTEBRAE[rangeEnd].label)}`)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Позвоночный столб"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-xs flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание уровня визуализации в текстовое поле"
            disabled={rangeStart === null}
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <span className="mx-auto text-sm font-medium text-neutral-700">Позвоночный столб</span>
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
          {VERTEBRAE.map((vertebra, index) => {
            const isPicked = picked.includes(index)
            const isVisualized =
              rangeStart === null || (rangeEnd !== null && index >= rangeStart && index <= rangeEnd)

            return (
              <button
                key={vertebra.label}
                type="button"
                aria-pressed={isPicked}
                onClick={() => pickVertebra(index)}
                className={vertebraClassName(vertebra, isPicked, isVisualized)}
              >
                {vertebra.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>,
    document.body
  )
}
