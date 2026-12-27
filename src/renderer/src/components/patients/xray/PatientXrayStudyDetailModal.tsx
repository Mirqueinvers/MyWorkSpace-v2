import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { XrayStudyDto } from '@shared/ipc'
import { useToast } from '../../../lib/toast'
import Toast from '../../ui/Toast'
import { JOINT_DESCRIPTION_PANELS } from './jointDescriptionPanels'
import { JOINT_DIAGNOSIS_MODALS } from './jointDiagnosisModals'
import { clipboardStudyDescription, joinStudyDescription, splitStudyDescription } from './xray'

interface PatientXrayStudyDetailModalProps {
  study: XrayStudyDto
  /** The joint the study is of, from the body markers; null — the user has not picked it yet. */
  areaLabel: string | null
  /** The body-markers window is open above this one, so Escape belongs to it. */
  areaPickerOpen: boolean
  onPickArea: () => void
  onClose: () => void
  /** The description is in the database: the list re-reads the study so it keeps the new text. */
  onSaved: () => void
}

const fieldClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500 ' +
  'read-only:bg-neutral-50 read-only:focus:border-neutral-300'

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

// Header buttons are as tall as the close cross, so the row keeps one height in both modes.
const headerButtonClassName =
  'h-6 shrink-0 rounded-md border border-neutral-300 px-3 text-xs font-medium text-neutral-700 ' +
  'outline-none transition-colors duration-100 hover:bg-neutral-100 hover:text-neutral-900 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-default disabled:opacity-50'

const saveButtonClassName =
  'h-6 shrink-0 rounded-md bg-sky-700 px-3 text-xs font-medium text-white outline-none ' +
  'transition-colors duration-100 hover:bg-sky-800 focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 disabled:cursor-default disabled:bg-neutral-300'

export default function PatientXrayStudyDetailModal({
  study,
  areaLabel,
  areaPickerOpen,
  onPickArea,
  onClose,
  onSaved
}: PatientXrayStudyDetailModalProps): React.JSX.Element {
  const [panelStackedOpen, setPanelStackedOpen] = useState(false)
  const [diagnosisOpen, setDiagnosisOpen] = useState(false)
  const stackedOpen = panelStackedOpen || diagnosisOpen

  // A study without a saved description opens ready to type; a saved one opens read-only and
  // «Редактировать» unlocks it, so an old description is not overwritten by accident.
  const [editing, setEditing] = useState(study.description.trim().length === 0)
  const [saving, setSaving] = useState(false)
  const [description, setDescription] = useState(
    () => splitStudyDescription(study.description).description
  )
  const [diagnosis, setDiagnosis] = useState(
    () => splitStudyDescription(study.description).conclusion
  )
  const { toast, showToast } = useToast()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !stackedOpen && !areaPickerOpen && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stackedOpen, areaPickerOpen, saving, onClose])

  const appendDescription = (text: string): void => {
    setDescription((current) => {
      const typed = current.trimEnd()
      return typed.length === 0 ? text.trimStart() : `${typed}\n${text}`
    })
  }

  const clipboardText = clipboardStudyDescription({ description, conclusion: diagnosis })

  const handleCopy = (): void => {
    if (clipboardText.length === 0) return
    navigator.clipboard.writeText(clipboardText).then(
      () => showToast({ tone: 'success', text: 'Описание скопировано' }),
      (cause) => {
        console.error('[xray] failed to copy the study description:', cause)
        showToast({ tone: 'error', text: 'Не удалось скопировать описание. Попробуйте ещё раз.' })
      }
    )
  }

  const handleSave = async (): Promise<void> => {
    if (saving) return
    setSaving(true)
    try {
      const saved = await window.api.xray.updateDescription(
        study.id,
        joinStudyDescription({ description, conclusion: diagnosis })
      )
      // The stored text is the canonical one: show what the database accepted, trimmed.
      const stored = splitStudyDescription(saved.description)
      setDescription(stored.description)
      setDiagnosis(stored.conclusion)
      setEditing(false)
      onSaved()
      showToast({ tone: 'success', text: 'Описание сохранено' })
    } catch (cause) {
      console.error('[xray] failed to save the study description:', cause)
      showToast({ tone: 'error', text: 'Не удалось сохранить описание. Попробуйте ещё раз.' })
    } finally {
      setSaving(false)
    }
  }

  const handleEditAction = (): void => {
    if (editing) void handleSave()
    else setEditing(true)
  }

  const JointDescriptionPanel = areaLabel === null ? undefined : JOINT_DESCRIPTION_PANELS[areaLabel]
  const JointDiagnosisModal = areaLabel === null ? undefined : JOINT_DIAGNOSIS_MODALS[areaLabel]

  return createPortal(
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Исследование: ${areaLabel ?? study.studyArea}`}
        className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      >
        <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
          <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={handleEditAction}
              className={editing ? saveButtonClassName : headerButtonClassName}
            >
              {editing ? 'Сохранить' : 'Редактировать'}
            </button>
            <button
              type="button"
              disabled={clipboardText.length === 0}
              onClick={handleCopy}
              className={headerButtonClassName}
            >
              Копировать
            </button>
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
                readOnly={!editing}
                aria-label="Текстовое поле"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className={`${fieldClassName} min-h-0 flex-1 resize-none`}
              />
              <div className={diagnosisRowClassName}>
                <textarea
                  readOnly={!editing}
                  aria-label="Поле ввода"
                  value={diagnosis}
                  onChange={(event) => setDiagnosis(event.target.value)}
                  className={`${fieldClassName} min-h-0 min-w-0 flex-1 resize-none`}
                />
                <button
                  type="button"
                  disabled={JointDiagnosisModal === undefined || !editing}
                  onClick={() => setDiagnosisOpen(true)}
                  className={conclusionButtonClassName}
                >
                  Заключение
                </button>
              </div>
            </div>

            <div className="col-span-1 border-l border-neutral-100 p-4">
              {JointDescriptionPanel !== undefined ? (
                // A read-only description cannot take phrases: the panel is dimmed and inert.
                <div inert={!editing} className={editing ? undefined : 'opacity-50'}>
                  <JointDescriptionPanel
                    onAddText={appendDescription}
                    onSetDiagnosis={setDiagnosis}
                    onStackedOpenChange={setPanelStackedOpen}
                  />
                </div>
              ) : (
                areaLabel === null && (
                  // A saved description opens without the body markers, so the joint is still
                  // unknown here: this button opens them to bring up the phrase panel.
                  <button
                    type="button"
                    onClick={onPickArea}
                    className={`${headerButtonClassName} w-full`}
                  >
                    Выбрать область
                  </button>
                )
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

      <Toast toast={toast} />
    </>,
    document.body
  )
}
