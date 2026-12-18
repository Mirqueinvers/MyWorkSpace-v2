import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { studyDescriptionDraft } from './xray'
import { JOINT_DESCRIPTION_PANELS } from './jointDescriptionPanels'
import { JOINT_DIAGNOSIS_MODALS } from './jointDiagnosisModals'

interface PatientXrayStudyDetailModalProps {
  areaLabel: string
  subOptionLabel: string
  onClose: () => void
}

const fieldClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500'

// Twice the height of a single-line field (2.125rem); the description flexes down by the same amount.
const diagnosisRowClassName = 'flex h-[4.25rem] shrink-0 items-stretch gap-3'

const conclusionButtonClassName =
  'shrink-0 rounded-md bg-emerald-700 px-4 text-sm font-medium text-white outline-none ' +
  'transition-colors duration-100 hover:bg-emerald-800 focus-visible:ring-2 ' +
  'focus-visible:ring-emerald-300 disabled:cursor-default disabled:bg-neutral-300'

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

export default function PatientXrayStudyDetailModal({
  areaLabel,
  subOptionLabel,
  onClose
}: PatientXrayStudyDetailModalProps): React.JSX.Element {
  const [panelStackedOpen, setPanelStackedOpen] = useState(false)
  const [diagnosisOpen, setDiagnosisOpen] = useState(false)
  const stackedOpen = panelStackedOpen || diagnosisOpen

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !stackedOpen) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stackedOpen, onClose])

  const [description, setDescription] = useState(() =>
    studyDescriptionDraft(areaLabel, subOptionLabel)
  )

  const [diagnosis, setDiagnosis] = useState('')

  const appendDescription = (text: string): void => {
    setDescription((current) => {
      const typed = current.trimEnd()
      return typed.length === 0 ? text.trimStart() : `${typed}\n${text}`
    })
  }

  const JointDescriptionPanel = JOINT_DESCRIPTION_PANELS[areaLabel]
  const JointDiagnosisModal = JOINT_DIAGNOSIS_MODALS[areaLabel]

  return createPortal(
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Исследование: ${areaLabel} — ${subOptionLabel}`}
        className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      >
        <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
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

          <div className="grid min-h-0 flex-1 grid-cols-4">
            <div className="col-span-3 flex min-h-0 flex-col gap-3 p-4">
              <textarea
                autoFocus
                aria-label="Текстовое поле"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className={`${fieldClassName} min-h-0 flex-1 resize-none`}
              />
              <div className={diagnosisRowClassName}>
                <textarea
                  aria-label="Поле ввода"
                  value={diagnosis}
                  onChange={(event) => setDiagnosis(event.target.value)}
                  className={`${fieldClassName} min-h-0 min-w-0 flex-1 resize-none`}
                />
                <button
                  type="button"
                  disabled={JointDiagnosisModal === undefined}
                  onClick={() => setDiagnosisOpen(true)}
                  className={conclusionButtonClassName}
                >
                  Заключение
                </button>
              </div>
            </div>

            <div className="col-span-1 border-l border-neutral-100 p-4">
              {JointDescriptionPanel !== undefined && (
                <JointDescriptionPanel
                  onAddText={appendDescription}
                  onSetDiagnosis={setDiagnosis}
                  onStackedOpenChange={setPanelStackedOpen}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {diagnosisOpen && JointDiagnosisModal !== undefined && (
        <JointDiagnosisModal
          onSetDiagnosis={setDiagnosis}
          onClose={() => setDiagnosisOpen(false)}
        />
      )}
    </>,
    document.body
  )
}
