import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  KNEE_ARTHROSIS_DEFAULT_GRADES,
  KNEE_ARTHROSIS_GRADES,
  kneeArthrosisDiagnosis,
  type KneeArthrosisGrade,
  type KneeArthrosisGrades
} from './description/arthrosis'

interface KneeDiagnosisModalProps {
  onSetDiagnosis: (text: string) => void
  onClose: () => void
}

type KneeSide = keyof KneeArthrosisGrades

const SIDE_SECTIONS: readonly { side: KneeSide; title: string; groupLabel: string }[] = [
  {
    side: 'right',
    title: 'Правый коленный сустав',
    groupLabel: 'Артроз правого коленного сустава'
  },
  { side: 'left', title: 'Левый коленный сустав', groupLabel: 'Артроз левого коленного сустава' }
]

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-neutral-400'

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

export default function KneeDiagnosisModal({
  onSetDiagnosis,
  onClose
}: KneeDiagnosisModalProps): React.JSX.Element {
  const [grades, setGrades] = useState<KneeArthrosisGrades>(KNEE_ARTHROSIS_DEFAULT_GRADES)

  // Escape closes the window; the detail window under it steps aside while this one is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const pickGrade = (side: KneeSide, grade: KneeArthrosisGrade): void => {
    setGrades((current) => ({ ...current, [side]: grade }))
  }

  const addDiagnosis = (): void => {
    onSetDiagnosis(kneeArthrosisDiagnosis(grades))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Заключение: коленные суставы"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить заключение в поле ввода"
            onClick={addDiagnosis}
            className={`mr-auto ${addButtonClassName}`}
          >
            Добавить
          </button>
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

        <div className="relative flex min-h-0 flex-1">
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {SIDE_SECTIONS.map(({ side, title, groupLabel }, index) => (
            <section
              key={side}
              aria-label={title}
              className={
                'no-scrollbar flex min-h-0 w-1/2 flex-col overflow-y-auto px-4 pt-16 pb-4' +
                (index === 0 ? '' : ' border-l border-neutral-100')
              }
            >
              <div
                role="group"
                aria-label={groupLabel}
                className="mx-auto flex w-full max-w-xs flex-col gap-1.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg shadow-neutral-900/10"
              >
                <span className="text-[0.62rem] leading-none text-neutral-500">Артроз</span>
                <div className="flex gap-1">
                  {KNEE_ARTHROSIS_GRADES.map((grade) => {
                    const isPicked = grade === grades[side]
                    return (
                      <button
                        key={grade}
                        type="button"
                        aria-pressed={isPicked}
                        onClick={() => pickGrade(side, grade)}
                        className={choiceButtonClassName(isPicked)}
                      >
                        {grade}
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
