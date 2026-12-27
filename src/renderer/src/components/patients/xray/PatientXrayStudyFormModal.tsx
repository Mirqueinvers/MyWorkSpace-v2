import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  XRAY_CASSETTES,
  XRAY_STUDY_AREAS,
  XRAY_STUDY_COUNTS,
  XRAY_STUDY_TYPES,
  type XrayStudyDto,
  type XrayStudyUpdateInput
} from '@shared/ipc'
import { parseISODateString, startOfDayLocal, toISODateString } from '../../../lib/calendar'
import { useToast } from '../../../lib/toast'
import PatientXrayReferredByPicker from './PatientXrayReferredByPicker'
import { studyAreaPreset } from './studyAreaPresets'
import DatePicker from '../../ui/DatePicker'
import ConfirmDialog from '../../ui/ConfirmDialog'
import Select from '../../ui/Select'
import Toast from '../../ui/Toast'

const labelClassName = 'text-xs font-medium text-neutral-600'
const inputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500 ' +
  'disabled:cursor-default disabled:bg-neutral-100'
const cancelButtonClassName =
  'rounded-md px-3 py-1.5 text-sm font-medium text-neutral-600 outline-none transition-colors ' +
  'duration-100 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:opacity-40'
const submitButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'
const deleteButtonClassName =
  'rounded-md px-3 py-1.5 text-sm font-medium text-red-600 outline-none transition-colors ' +
  'duration-100 hover:bg-red-50 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-red-300 ' +
  'disabled:cursor-default disabled:opacity-40'

const DOSE_FRACTION_DIGITS = 3

function maskDose(raw: string): string {
  const [whole, ...rest] = raw
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '')
    .split('.')
  if (rest.length === 0) return whole
  return `${whole}.${rest.join('').slice(0, DOSE_FRACTION_DIGITS)}`
}

const STUDY_COUNT_OPTIONS = XRAY_STUDY_COUNTS.map(String)

// v1 kept values the form does not offer (a latin «x» in a cassette, 12 shots, a broken study
// type). Main rejects anything outside the shared lists, so such a field opens blank and waits
// for a listed choice instead of silently turning into another value.
function listedOrBlank(options: ReadonlyArray<string>, value: string): string {
  return options.includes(value) ? value : ''
}

// A study date the calendar cannot represent (empty or corrupted in v1) opens on today.
function initialStudyDate(study: XrayStudyDto | null): Date {
  const stored = study === null ? null : parseISODateString(study.studyDate)
  return stored ?? startOfDayLocal(new Date())
}

interface StudyFieldSelectProps {
  label: string
  value: string
  options: ReadonlyArray<string>
  onChange: (value: string) => void
  disabled: boolean
  placeholder?: string
}

function StudyFieldSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  placeholder
}: StudyFieldSelectProps): React.JSX.Element {
  const selectOptions = [
    ...(placeholder !== undefined ? [{ value: '', label: placeholder }] : []),
    ...options.map((option) => ({ value: option, label: option }))
  ]

  return (
    <div className="flex flex-col gap-1">
      <span className={labelClassName}>{label}</span>
      <Select value={value} options={selectOptions} onChange={onChange} disabled={disabled} />
    </div>
  )
}

interface PatientXrayStudyFormCommonProps {
  onClose: () => void
  onSaved: (study: XrayStudyDto) => void
}

type PatientXrayStudyFormModalProps =
  | (PatientXrayStudyFormCommonProps & {
      mode: 'create'
      patientId: number
      /** The area picked in the list that opens before this form; it preselects the area select. */
      initialArea?: string
    })
  | (PatientXrayStudyFormCommonProps & {
      mode: 'edit'
      study: XrayStudyDto
      onDeleted: () => void
    })

export default function PatientXrayStudyFormModal(
  props: PatientXrayStudyFormModalProps
): React.JSX.Element {
  const { onClose, onSaved } = props
  const study = props.mode === 'edit' ? props.study : null
  const onDeleted = props.mode === 'edit' ? props.onDeleted : null
  const isEditing = study !== null
  const initialArea = props.mode === 'edit' ? props.study.studyArea : (props.initialArea ?? '')
  const initialPreset = study === null ? studyAreaPreset(initialArea) : null

  const [studyDate, setStudyDate] = useState(() => initialStudyDate(study))
  const [referralDiagnosis, setReferralDiagnosis] = useState(study?.referralDiagnosis ?? '')
  const [studyArea, setStudyArea] = useState(() => listedOrBlank(XRAY_STUDY_AREAS, initialArea))
  const [studyType, setStudyType] = useState(() =>
    study === null ? XRAY_STUDY_TYPES[0] : listedOrBlank(XRAY_STUDY_TYPES, study.studyType)
  )
  const [cassette, setCassette] = useState(() =>
    study === null ? (initialPreset?.cassette ?? '') : listedOrBlank(XRAY_CASSETTES, study.cassette)
  )
  const [studyCount, setStudyCount] = useState(() =>
    study === null
      ? String(initialPreset?.studyCount ?? 1)
      : listedOrBlank(STUDY_COUNT_OPTIONS, String(study.studyCount))
  )
  const [radiationDose, setRadiationDose] = useState(
    study?.radiationDose ?? initialPreset?.radiationDose ?? ''
  )
  const [referredBy, setReferredBy] = useState(study?.referredBy ?? '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const { toast, showToast } = useToast()

  const busy = saving || deleting

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !busy && !confirmingDelete) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, busy, confirmingDelete])

  const input: XrayStudyUpdateInput = {
    studyDate: toISODateString(studyDate),
    referralDiagnosis: referralDiagnosis.trim(),
    studyArea,
    studyType,
    cassette,
    studyCount: Number(studyCount),
    radiationDose: radiationDose.trim(),
    referredBy: referredBy.trim()
  }

  // Editing opens the stored row in the form, so an untouched save must change nothing; a field
  // whose stored value is outside the lists opens blank, so it counts as changed.
  const isDirty =
    study !== null &&
    (input.studyDate !== study.studyDate ||
      input.referralDiagnosis !== study.referralDiagnosis ||
      input.studyArea !== study.studyArea ||
      input.studyType !== study.studyType ||
      input.cassette !== study.cassette ||
      input.studyCount !== study.studyCount ||
      input.radiationDose !== study.radiationDose ||
      input.referredBy !== study.referredBy)

  const listsChosen = studyArea !== '' && studyType !== '' && cassette !== '' && studyCount !== ''
  const canSubmit = !busy && listsChosen && (!isEditing || isDirty)
  const title = isEditing ? 'Редактирование исследования' : 'Новое исследование'

  const handleDelete = async (): Promise<void> => {
    if (busy || study === null || onDeleted === null) return

    setDeleting(true)
    try {
      await window.api.xray.delete(study.id)
      onDeleted()
    } catch (cause) {
      console.error('[xray] failed to delete the study:', cause)
      showToast({ tone: 'error', text: 'Не удалось удалить исследование. Попробуйте ещё раз.' })
      setConfirmingDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  const handleAreaChange = (area: string): void => {
    setStudyArea(area)
    const preset = studyAreaPreset(area)
    if (preset === null) return
    setCassette(preset.cassette)
    setStudyCount(String(preset.studyCount))
    setRadiationDose(preset.radiationDose)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (!canSubmit) return

    setSaving(true)
    try {
      const saved =
        props.mode === 'create'
          ? await window.api.xray.add({ patientId: props.patientId, ...input })
          : await window.api.xray.update(props.study.id, input)
      onSaved(saved)
    } catch (cause) {
      console.error(
        isEditing ? '[xray] failed to save the study:' : '[xray] failed to add a study:',
        cause
      )
      showToast({
        tone: 'error',
        text: isEditing
          ? 'Не удалось сохранить изменения. Попробуйте ещё раз.'
          : 'Не удалось добавить исследование. Попробуйте ещё раз.'
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
        >
          <div className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
            <header className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-4 py-2.5">
              <h3 className="text-xs font-semibold tracking-wide text-neutral-800">{title}</h3>
              <button
                type="button"
                aria-label="Закрыть"
                title="Закрыть"
                disabled={busy}
                onClick={onClose}
                className={
                  'flex h-6 w-6 items-center justify-center rounded-md text-sm leading-none ' +
                  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 ' +
                  'hover:text-neutral-900 focus-visible:bg-neutral-200 focus-visible:text-neutral-900 ' +
                  'focus-visible:outline-none disabled:opacity-40'
                }
              >
                ✕
              </button>
            </header>

            <form
              onSubmit={(event) => void handleSubmit(event)}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="no-scrollbar grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto px-4 py-3">
                <div className="col-span-2 flex flex-col gap-1">
                  <span className={labelClassName}>Дата исследования</span>
                  <DatePicker value={studyDate} onSelect={setStudyDate} disabled={busy} />
                </div>

                <label className="col-span-2 flex flex-col gap-1">
                  <span className={labelClassName}>Направительный диагноз</span>
                  <textarea
                    rows={2}
                    value={referralDiagnosis}
                    disabled={busy}
                    onChange={(event) => setReferralDiagnosis(event.target.value)}
                    className={`${inputClassName} resize-none`}
                  />
                </label>

                <StudyFieldSelect
                  label="Область исследования"
                  value={studyArea}
                  options={XRAY_STUDY_AREAS}
                  onChange={handleAreaChange}
                  disabled={busy}
                  placeholder="Не выбрано"
                />
                <StudyFieldSelect
                  label="Тип исследования"
                  value={studyType}
                  options={XRAY_STUDY_TYPES}
                  onChange={setStudyType}
                  disabled={busy}
                  placeholder={isEditing ? 'Не выбрано' : undefined}
                />

                <StudyFieldSelect
                  label="Кассета"
                  value={cassette}
                  options={XRAY_CASSETTES}
                  onChange={setCassette}
                  disabled={busy}
                  placeholder="Не выбрано"
                />
                <StudyFieldSelect
                  label="Количество исследований"
                  value={studyCount}
                  options={STUDY_COUNT_OPTIONS}
                  onChange={setStudyCount}
                  disabled={busy}
                  placeholder={isEditing ? 'Не выбрано' : undefined}
                />

                <label className="flex flex-col gap-1">
                  <span className={labelClassName}>Доза облучения</span>
                  <input
                    type="text"
                    value={radiationDose}
                    inputMode="decimal"
                    disabled={busy}
                    placeholder="например, 0.520"
                    onChange={(event) => setRadiationDose(maskDose(event.target.value))}
                    className={inputClassName}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className={labelClassName}>Направил</span>
                  <PatientXrayReferredByPicker
                    value={referredBy}
                    onChange={setReferredBy}
                    disabled={busy}
                  />
                </label>
              </div>

              <footer
                className={
                  'flex shrink-0 items-center gap-2 border-t border-neutral-100 px-4 py-3 ' +
                  (isEditing ? 'justify-between' : 'justify-end')
                }
              >
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    disabled={busy}
                    className={deleteButtonClassName}
                  >
                    Удалить исследование
                  </button>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={busy}
                    className={cancelButtonClassName}
                  >
                    Отмена
                  </button>
                  <button type="submit" disabled={!canSubmit} className={submitButtonClassName}>
                    {saving ? 'Сохранение…' : isEditing ? 'Сохранить' : 'Добавить'}
                  </button>
                </div>
              </footer>
            </form>
          </div>
        </div>,
        document.body
      )}

      {confirmingDelete && (
        <ConfirmDialog
          title="Удалить исследование?"
          text="Исследование будет удалено из базы вместе с описанием и заключением, без возможности восстановления."
          confirmLabel="Удалить"
          pendingLabel="Удаление…"
          pending={deleting}
          onConfirm={() => void handleDelete()}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}

      <Toast toast={toast} />
    </>
  )
}
