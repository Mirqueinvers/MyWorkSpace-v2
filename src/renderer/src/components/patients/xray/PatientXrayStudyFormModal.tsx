import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  XRAY_CASSETTES,
  XRAY_STUDY_AREAS,
  XRAY_STUDY_COUNTS,
  XRAY_STUDY_TYPES,
  type XrayStudyDto
} from '@shared/ipc'
import { startOfDayLocal, toISODateString } from '../../../lib/calendar'
import PatientXrayReferredByPicker from './PatientXrayReferredByPicker'
import DatePicker from '../../ui/DatePicker'
import Select from '../../ui/Select'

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

/** How many digits after the decimal point the dose keeps: v1 stores it as «0.520». */
const DOSE_FRACTION_DIGITS = 3

/**
 * The dose is digits and one separator: a comma becomes a dot, because the DB keeps it with a dot
 * («0.520») while the keyboard at hand is the Russian layout. Letters and unit signs are cut off on
 * input: the radiation_dose column is text, but that text is always a number, and doses are
 * compared between studies by it.
 */
function maskDose(raw: string): string {
  const [whole, ...rest] = raw
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '')
    .split('.')
  if (rest.length === 0) return whole
  return `${whole}.${rest.join('').slice(0, DOSE_FRACTION_DIGITS)}`
}

interface StudyFieldSelectProps {
  label: string
  /** Selected value; '' means nothing is chosen (that is the hint option). */
  value: string
  options: ReadonlyArray<string>
  onChange: (value: string) => void
  disabled: boolean
  /**
   * Hint of the empty option. Without it the select would silently pick the first value of the
   * list — and an area or a cassette the user never chose would go to the DB.
   */
  placeholder?: string
}

/** Study field select: the label, the value and the options come from the shared contract. */
function StudyFieldSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  placeholder
}: StudyFieldSelectProps): React.JSX.Element {
  // The hint of the empty option is an ordinary option with the value '': Select has no separate
  // "nothing chosen" mode, the value is always really chosen.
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

interface PatientXrayStudyFormModalProps {
  /** Patient the study is created for. */
  patientId: number
  onClose: () => void
  /** The study is created: the card section re-reads the list (PatientTabs). */
  onSaved: (study: XrayStudyDto) => void
}

/**
 * The form of a new X-ray study: the «Новое исследование» button in the card's section navigator
 * (PatientTabs), the fields are the same as the columns of the study list. There is no description
 * among the fields: it is written as the shot goes, therefore a new study is created with an empty
 * description — like the rows that came from v1.
 *
 * The captions and the order of the fields repeat the form: the study date comes first — it is
 * chosen with the calendar (today by default), the referral diagnosis sits under it, then the pairs
 * — area and type, cassette and shot count, dose and «Направил». The values reach the DB verified:
 * the lists come from the contract (src/shared/ipc.ts), the very ones the form draws, while the
 * date and the patient are checked by main.
 *
 * Date, area and cassette are mandatory: the date is always chosen (the calendar never leaves the
 * field empty), the others either have a sensible default (type, shot count) or are optional in v1
 * too (diagnosis, dose, referred by).
 */
export default function PatientXrayStudyFormModal({
  patientId,
  onClose,
  onSaved
}: PatientXrayStudyFormModalProps): React.JSX.Element {
  // Today by default: a study is created on the day of the shot, not retroactively.
  const [studyDate, setStudyDate] = useState(() => startOfDayLocal(new Date()))
  const [referralDiagnosis, setReferralDiagnosis] = useState('')
  const [studyArea, setStudyArea] = useState('')
  const [studyType, setStudyType] = useState<string>(XRAY_STUDY_TYPES[0])
  const [cassette, setCassette] = useState('')
  // The shot count is a string: a select value is always a string, and the number is assembled from
  // it on submit (and checked in main against XRAY_STUDY_COUNTS).
  const [studyCount, setStudyCount] = useState('1')
  const [radiationDose, setRadiationDose] = useState('')
  const [referredBy, setReferredBy] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Escape closes the window — as in the app's other modal windows. While the write is in flight
  // the window is not closed: otherwise main's answer would arrive into a dismantled form.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  // The date is chosen with the calendar, so it always exists: there is no check like the one for a
  // masked field — all that is left is to make sure an area and a cassette are chosen.
  const canSubmit = !saving && studyArea !== '' && cassette !== ''

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (!canSubmit) return

    const studyDateISO = toISODateString(studyDate)

    setSaving(true)
    setError(null)
    try {
      const saved = await window.api.xray.add({
        patientId,
        studyDate: studyDateISO,
        referralDiagnosis: referralDiagnosis.trim(),
        studyArea,
        studyType,
        cassette,
        studyCount: Number(studyCount),
        radiationDose: radiationDose.trim(),
        referredBy: referredBy.trim()
      })
      onSaved(saved)
    } catch (cause) {
      console.error('[xray] не удалось добавить исследование:', cause)
      setError('Не удалось добавить исследование. Попробуйте ещё раз.')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Новое исследование"
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
    >
      {/* The backdrop is dimming only: a click outside no longer closes the window — a half-filled
          form must not be lost to a stray click. Escape, «Отмена» and «✕» stay the ways out, and
          none of them works while saving; the panel swallows nothing either. */}
      <div className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-4 py-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-neutral-800">
            Новое исследование
          </h3>
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            disabled={saving}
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
          {/* The fields go in pairs in two columns, the way they are read from the form; the date
              and the diagnosis take the full width — their value is longer than half a window. */}
          <div className="no-scrollbar grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto px-4 py-3">
            <div className="col-span-2 flex flex-col gap-1">
              <span className={labelClassName}>Дата исследования</span>
              <DatePicker value={studyDate} onSelect={setStudyDate} disabled={saving} />
            </div>

            {/* The diagnosis is written with abbreviations and is longer than an input line — the
                field is two rows tall, like «Адрес» in the patient form; the example hint was
                dropped, it only got in the way. */}
            <label className="col-span-2 flex flex-col gap-1">
              <span className={labelClassName}>Направительный диагноз</span>
              <textarea
                rows={2}
                value={referralDiagnosis}
                disabled={saving}
                onChange={(event) => setReferralDiagnosis(event.target.value)}
                className={`${inputClassName} resize-none`}
              />
            </label>

            <StudyFieldSelect
              label="Область исследования"
              value={studyArea}
              options={XRAY_STUDY_AREAS}
              onChange={setStudyArea}
              disabled={saving}
              placeholder="Не выбрано"
            />
            <StudyFieldSelect
              label="Тип исследования"
              value={studyType}
              options={XRAY_STUDY_TYPES}
              onChange={setStudyType}
              disabled={saving}
            />

            <StudyFieldSelect
              label="Кассета"
              value={cassette}
              options={XRAY_CASSETTES}
              onChange={setCassette}
              disabled={saving}
              placeholder="Не выбрано"
            />
            <StudyFieldSelect
              label="Количество исследований"
              value={studyCount}
              options={XRAY_STUDY_COUNTS.map(String)}
              onChange={setStudyCount}
              disabled={saving}
            />

            <label className="flex flex-col gap-1">
              <span className={labelClassName}>Доза облучения</span>
              <input
                type="text"
                value={radiationDose}
                inputMode="decimal"
                disabled={saving}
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
                disabled={saving}
              />
            </label>

            {error !== null && (
              <p className="col-span-2 text-xs leading-snug text-red-600">{error}</p>
            )}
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
              {saving ? 'Сохранение…' : 'Добавить'}
            </button>
          </footer>
        </form>
      </div>
    </div>,
    document.body
  )
}
