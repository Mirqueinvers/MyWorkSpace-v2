import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PatientDto, PatientInput } from '@shared/ipc'
import { parseRmisPatientId } from '@shared/rmis'
import { maskDisplayDate, toDisplayDateInput, validateDisplayDate } from '../../lib/calendar'
import ConfirmDialog from '../ui/ConfirmDialog'

function validateRmisPatientId(value: string): string | null {
  if (value.trim().length === 0) return null
  return parseRmisPatientId(value) === null
    ? 'Укажите числовой id или вставьте ссылку из РМИС'
    : null
}

function toRmisPatientIdField(raw: string): string {
  const patientId = parseRmisPatientId(raw)
  return patientId === null ? raw : String(patientId)
}

interface PatientFormCommonProps {
  onClose: () => void
  onSaved: (patient: PatientDto) => void
}

type PatientFormModalProps =
  | (PatientFormCommonProps & { mode: 'create' })
  | (PatientFormCommonProps & {
      mode: 'edit'
      patient: PatientDto
      onDeleted: () => void
    })

const labelClassName = 'text-xs font-medium text-neutral-600'
const inputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500'
const cancelButtonClassName =
  'rounded-md px-3 py-1.5 text-sm font-medium text-neutral-600 outline-none transition-colors ' +
  'duration-100 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'
const submitButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'
const deleteButtonClassName =
  'rounded-md px-3 py-1.5 text-sm font-medium text-red-600 outline-none transition-colors ' +
  'duration-100 hover:bg-red-50 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-red-300 ' +
  'disabled:cursor-default disabled:opacity-40'

export default function PatientFormModal(props: PatientFormModalProps): React.JSX.Element {
  const { onClose, onSaved } = props
  const patient = props.mode === 'edit' ? props.patient : null
  const onDeleted = props.mode === 'edit' ? props.onDeleted : null
  const isEditing = patient !== null

  const [lastName, setLastName] = useState(patient?.lastName ?? '')
  const [firstName, setFirstName] = useState(patient?.firstName ?? '')
  const [patronymic, setPatronymic] = useState(patient?.patronymic ?? '')
  const [birthDate, setBirthDate] = useState(() => toDisplayDateInput(patient?.birthDate ?? ''))
  const [address, setAddress] = useState(patient?.address ?? '')
  const [rmisPatientId, setRmisPatientId] = useState(
    patient !== null && patient.rmisPatientId !== null ? String(patient.rmisPatientId) : ''
  )
  const [birthDateTouched, setBirthDateTouched] = useState(false)
  const [rmisPatientIdTouched, setRmisPatientIdTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const busy = saving || deleting

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !busy && !confirmingDelete) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, busy, confirmingDelete])

  const input: PatientInput = {
    lastName: lastName.trim(),
    firstName: firstName.trim(),
    patronymic: patronymic.trim(),
    birthDate,
    address: address.trim(),
    rmisPatientId: rmisPatientId.trim()
  }

  const isDirty =
    patient !== null &&
    (input.lastName !== patient.lastName ||
      input.firstName !== patient.firstName ||
      input.patronymic !== patient.patronymic ||
      input.birthDate !== patient.birthDate ||
      input.address !== patient.address ||
      parseRmisPatientId(input.rmisPatientId) !== patient.rmisPatientId)
  const requiredFieldsFilled =
    input.lastName.length > 0 &&
    input.firstName.length > 0 &&
    input.patronymic.length > 0 &&
    input.birthDate.length > 0

  const birthDateError = validateDisplayDate(birthDate)
  const showBirthDateError = birthDateTouched && birthDateError !== null
  const rmisPatientIdError = validateRmisPatientId(input.rmisPatientId)
  const showRmisPatientIdError = rmisPatientIdTouched && rmisPatientIdError !== null
  const canSubmit = !busy && (isEditing ? isDirty : requiredFieldsFilled)

  const handleDelete = async (): Promise<void> => {
    if (deleting || patient === null || onDeleted === null) return

    setDeleting(true)
    setError(null)
    try {
      await window.api.patients.delete(patient.id)
      onDeleted()
    } catch (cause) {
      console.error('[patients] не удалось удалить пациента:', cause)
      setError('Не удалось удалить пациента. Попробуйте ещё раз.')
      setConfirmingDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (!canSubmit) return

    if (birthDateError !== null || rmisPatientIdError !== null) {
      if (birthDateError !== null) setBirthDateTouched(true)
      if (rmisPatientIdError !== null) setRmisPatientIdTouched(true)
      return
    }

    setSaving(true)
    setError(null)
    try {
      const saved =
        patient === null
          ? await window.api.patients.add(input)
          : await window.api.patients.update(patient.id, input)
      onSaved(saved)
    } catch (cause) {
      console.error(
        `[patients] не удалось ${isEditing ? 'сохранить правки' : 'добавить пациента'}:`,
        cause
      )
      setError(
        isEditing
          ? 'Не удалось сохранить изменения. Попробуйте ещё раз.'
          : 'Не удалось добавить пациента. Попробуйте ещё раз.'
      )
    } finally {
      setSaving(false)
    }
  }

  const patientName =
    patient === null
      ? ''
      : [patient.lastName, patient.firstName, patient.patronymic].filter(Boolean).join(' ')

  return (
    <>
      {createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEditing ? 'Редактирование пациента' : 'Новый пациент'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
          onClick={() => {
            if (!busy) onClose()
          }}
        >
          <div
            className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-4 py-2.5">
              <h3 className="text-xs font-semibold tracking-wide text-neutral-800">
                {isEditing ? 'Редактирование пациента' : 'Новый пациент'}
              </h3>
              <button
                type="button"
                aria-label="Закрыть"
                title="Закрыть"
                disabled={busy}
                onClick={onClose}
                className="flex h-6 w-6 items-center justify-center rounded-md text-sm leading-none text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none disabled:opacity-40"
              >
                ✕
              </button>
            </header>

            <form
              onSubmit={(event) => void handleSubmit(event)}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-3">
                <label className="flex flex-col gap-1">
                  <span className={labelClassName}>Фамилия</span>
                  <input
                    type="text"
                    value={lastName}
                    autoFocus
                    onChange={(event) => setLastName(event.target.value)}
                    className={inputClassName}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className={labelClassName}>Имя</span>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    className={inputClassName}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className={labelClassName}>Отчество</span>
                  <input
                    type="text"
                    value={patronymic}
                    onChange={(event) => setPatronymic(event.target.value)}
                    className={inputClassName}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className={labelClassName}>Дата рождения</span>
                  <input
                    type="text"
                    value={birthDate}
                    inputMode="numeric"
                    placeholder="ДД.ММ.ГГГГ"
                    aria-invalid={showBirthDateError}
                    onChange={(event) => setBirthDate(maskDisplayDate(event.target.value))}
                    onBlur={() => setBirthDateTouched(true)}
                    className={inputClassName}
                  />
                  {showBirthDateError && (
                    <span className="text-xs leading-snug text-red-600">{birthDateError}</span>
                  )}
                </label>

                <label className="flex flex-col gap-1">
                  <span className={labelClassName}>Адрес</span>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    className={`${inputClassName} resize-none`}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className={labelClassName}>ID пациента в РМИС</span>
                  <input
                    type="text"
                    value={rmisPatientId}
                    spellCheck={false}
                    placeholder="например, 986515"
                    aria-invalid={showRmisPatientIdError}
                    onChange={(event) => setRmisPatientId(toRmisPatientIdField(event.target.value))}
                    onBlur={() => setRmisPatientIdTouched(true)}
                    className={inputClassName}
                  />
                  {showRmisPatientIdError && (
                    <span className="text-xs leading-snug text-red-600">{rmisPatientIdError}</span>
                  )}
                </label>

                {error !== null && <p className="text-xs leading-snug text-red-600">{error}</p>}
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
                    Удалить пациента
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
                    {saving ? 'Сохранение…' : 'Сохранить'}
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
          title="Удалить пациента?"
          text={
            patientName.length > 0
              ? `Пациент ${patientName} будет удалён из базы без возможности восстановления.`
              : 'Запись пациента будет удалена из базы без возможности восстановления.'
          }
          confirmLabel="Удалить"
          pendingLabel="Удаление…"
          pending={deleting}
          onConfirm={() => void handleDelete()}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </>
  )
}
