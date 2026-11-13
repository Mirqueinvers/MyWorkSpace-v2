import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { THORACOLUMBOSACRAL_VERTEBRAE, vertebraClassName, type VertebraState } from './vertebrae'

interface SpineOsteophytesModalProps {
  onClose: () => void
}

const OSTEOPHYTE_MARGINS = ['Передние', 'Задние', 'Боковые'] as const

type OsteophyteMargin = (typeof OSTEOPHYTE_MARGINS)[number]

type MarginPicks = Record<OsteophyteMargin, readonly number[]>

const emptyPicks = (): MarginPicks => ({ Передние: [], Задние: [], Боковые: [] })

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const marginButtonClassName = (isPicked: boolean): string =>
  'flex-1 rounded-md border px-3 py-2 text-sm font-medium outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

export default function SpineOsteophytesModal({
  onClose
}: SpineOsteophytesModalProps): React.JSX.Element {
  const [margin, setMargin] = useState<OsteophyteMargin>('Передние')
  // Every margin keeps its own levels, so a vertebra taken by another margin stays linked.
  const [picks, setPicks] = useState(emptyPicks)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const isPicked = (index: number): boolean => picks[margin].includes(index)

  const clickVertebra = (index: number): void => {
    setPicks((current) => {
      const picked = current[margin]

      return {
        ...current,
        [margin]: picked.includes(index)
          ? picked.filter((candidate) => candidate !== index)
          : [...picked, index]
      }
    })
  }

  const vertebraState = (index: number): VertebraState => {
    if (isPicked(index)) return 'picked'
    return OSTEOPHYTE_MARGINS.some((candidate) => picks[candidate].includes(index))
      ? 'linked'
      : 'normal'
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Остеофиты"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <span className="text-sm font-medium text-neutral-700">Остеофиты</span>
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

        <div className="flex min-h-0 flex-1">
          <div className="no-scrollbar flex min-h-0 w-2/3 flex-col gap-3 overflow-y-auto border-r border-neutral-100 p-4">
            <div role="group" aria-label="Края тел позвонков" className="flex gap-2">
              {OSTEOPHYTE_MARGINS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === margin}
                  onClick={() => setMargin(option)}
                  className={marginButtonClassName(option === margin)}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-h-0 w-1/3 flex-col">
            <p className="shrink-0 px-4 pt-4 pb-1 text-xs leading-snug text-neutral-500">
              {`Отметьте позвонки в группе «${margin}».`}
            </p>

            <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
              {THORACOLUMBOSACRAL_VERTEBRAE.map((vertebra, index) => (
                <button
                  key={vertebra.label}
                  type="button"
                  aria-pressed={isPicked(index)}
                  onClick={() => clickVertebra(index)}
                  className={vertebraClassName(vertebra, vertebraState(index), 'compact')}
                >
                  {vertebra.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
