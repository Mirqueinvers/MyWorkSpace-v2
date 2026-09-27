import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PatientDto, PatientInput } from '@shared/ipc'
import { parseRmisPatientId } from '@shared/rmis'
import { getDaysInMonth } from '../../lib/calendar'

/** Дата рождения в том виде, в каком её показывает карточка: ДД.ММ.ГГГГ. */
const BIRTH_DATE = /^(\d{2})\.(\d{2})\.(\d{4})$/

/** Дата в БД без разделителей: восемь цифр «09111983». */
const DIGITS_BIRTH_DATE = /^\d{8}$/

/** Оставляет в вводе только цифры и расставляет точки: «12101990» → «12.10.1990». */
function maskBirthDate(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}.${digits.slice(2)}`
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`
}

/** Значение поля даты: восемь цифр из БД разворачиваем в ДД.ММ.ГГГГ, остальное — как есть. */
function toBirthDateInput(raw: string): string {
  return DIGITS_BIRTH_DATE.test(raw) ? maskBirthDate(raw) : raw
}

/** Текст ошибки для даты рождения или null, если дата корректна либо не заполнена. */
function validateBirthDate(value: string): string | null {
  if (value.length === 0) return null

  const match = BIRTH_DATE.exec(value)
  if (match === null) return 'Формат даты: ДД.ММ.ГГГГ'

  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  // Заодно отсекаем 31.02 и подобное — «Такой даты не существует».
  if (month < 1 || month > 12 || day < 1 || day > getDaysInMonth(year, month)) {
    return 'Такой даты не существует'
  }

  return null
}

/**
 * Текст ошибки для поля «id пациента в РМИС» или null, если значение корректно либо
 * не заполнено. Принимаем и голый id, и ссылку из браузера: id из неё достаёт
 * parseRmisPatientId — ту же проверку повторяет main перед записью в базу.
 */
function validateRmisPatientId(value: string): string | null {
  if (value.trim().length === 0) return null
  return parseRmisPatientId(value) === null
    ? 'Укажите числовой id или вставьте ссылку из РМИС'
    : null
}

/**
 * Приводит содержимое поля к одному id: ссылку из РМИС вставляют целиком, а в поле
 * должен остаться только id — иначе в нём висела бы ссылка на ~1.8 КБ.
 *
 * Если id в строке не распознан, значение не трогаем: иначе нельзя было бы набрать
 * цифры по одной или исправить опечатку. Такое значение подсветит валидация.
 */
function toRmisPatientIdField(raw: string): string {
  const patientId = parseRmisPatientId(raw)
  return patientId === null ? raw : String(patientId)
}

interface PatientFormCommonProps {
  onClose: () => void
  /** Сохранение прошло: карточка показывает данные, а выдача поиска — новую строку. */
  onSaved: (patient: PatientDto) => void
}

/**
 * Модальное окно открывается в двух случаях: правка карточки пациента
 * (иконка карандаша) и создание нового (кнопка «Добавить пациента» в пустой выдаче
 * поиска). Поля, маски и проверки у них общие, различаются заголовок, признак
 * «можно сохранять» и вызываемый метод.
 */
type PatientFormModalProps =
  | (PatientFormCommonProps & { mode: 'create' })
  | (PatientFormCommonProps & { mode: 'edit'; patient: PatientDto })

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

/** Модальное окно формы пациента: ФИО, дата рождения, адрес и id пациента в РМИС. */
export default function PatientFormModal(props: PatientFormModalProps): React.JSX.Element {
  const { onClose, onSaved } = props
  const patient = props.mode === 'edit' ? props.patient : null
  const isEditing = patient !== null

  const [lastName, setLastName] = useState(patient?.lastName ?? '')
  const [firstName, setFirstName] = useState(patient?.firstName ?? '')
  const [patronymic, setPatronymic] = useState(patient?.patronymic ?? '')
  const [birthDate, setBirthDate] = useState(() => toBirthDateInput(patient?.birthDate ?? ''))
  const [address, setAddress] = useState(patient?.address ?? '')
  // Поле показывает id числом и само «съедает» вставленную ссылку (см.
  // toRmisPatientIdField): в v1 в этой колонке лежала ссылка целиком.
  const [rmisPatientId, setRmisPatientId] = useState(
    patient !== null && patient.rmisPatientId !== null ? String(patient.rmisPatientId) : ''
  )
  /** Показываем ошибку даты только после того, как поле покинули или пытались сохранить. */
  const [birthDateTouched, setBirthDateTouched] = useState(false)
  /** То же для поля РМИС: подсвечиваем его после ухода из поля или попытки сохранить. */
  const [rmisPatientIdTouched, setRmisPatientIdTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Escape закрывает окно, как и в списке запланированных напоминаний.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const input: PatientInput = {
    lastName: lastName.trim(),
    firstName: firstName.trim(),
    patronymic: patronymic.trim(),
    birthDate,
    address: address.trim(),
    rmisPatientId: rmisPatientId.trim()
  }

  // При правке пустое сохранение бессмысленно: кнопка оживает только после реальной
  // правки. При создании — после заполнения обязательных полей (ФИО и дата рождения),
  // адрес и id РМИС необязательны.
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

  const birthDateError = validateBirthDate(birthDate)
  const showBirthDateError = birthDateTouched && birthDateError !== null
  const rmisPatientIdError = validateRmisPatientId(input.rmisPatientId)
  const showRmisPatientIdError = rmisPatientIdTouched && rmisPatientIdError !== null
  const canSubmit = !saving && (isEditing ? isDirty : requiredFieldsFilled)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (!canSubmit) return

    // Дату и id проверяем повторно: пользователь мог отправить форму, не покидая поле.
    if (birthDateError !== null || rmisPatientIdError !== null) {
      if (birthDateError !== null) setBirthDateTouched(true)
      if (rmisPatientIdError !== null) setRmisPatientIdTouched(true)
      return
    }

    setSaving(true)
    setError(null)
    try {
      // Пациент создаётся или сохраняется в собственной таблице v2 (main/patients.ts).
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

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Редактирование пациента' : 'Новый пациент'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      onClick={() => {
        if (!saving) onClose()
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
            disabled={saving}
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
                onChange={(event) => setBirthDate(maskBirthDate(event.target.value))}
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

          <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-neutral-100 px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className={cancelButtonClassName}
            >
              Отмена
            </button>
            <button type="submit" disabled={!canSubmit} className={submitButtonClassName}>
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
          </footer>
        </form>
      </div>
    </div>,
    document.body
  )
}
