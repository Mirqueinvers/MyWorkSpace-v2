import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  XRAY_CASSETTES,
  XRAY_STUDY_AREAS,
  XRAY_STUDY_COUNTS,
  XRAY_STUDY_TYPES,
  type XrayStudyDto
} from '@shared/ipc'
import {
  displayDateToISODate,
  maskDisplayDate,
  toISODateString,
  validateDisplayDate
} from '../../lib/calendar'
import { formatStudyDate } from '../../lib/xray'
import PatientXrayReferredByPicker from './PatientXrayReferredByPicker'

const labelClassName = 'text-xs font-medium text-neutral-600'
const inputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500 ' +
  'disabled:cursor-default disabled:bg-neutral-100'
const selectClassName = `${inputClassName} cursor-pointer`
const cancelButtonClassName =
  'rounded-md px-3 py-1.5 text-sm font-medium text-neutral-600 outline-none transition-colors ' +
  'duration-100 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:opacity-40'
const submitButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

/** Сколько знаков после точки оставляем в дозе: в v1 она записана как «0.520». */
const DOSE_FRACTION_DIGITS = 3

/**
 * Доза — цифры и один разделитель: запятую превращаем в точку, потому что в базе она лежит
 * с точкой («0.520»), а на клавиатуре под рукой русская раскладка. Буквы и знаки единиц
 * измерения отсекаем на вводе: колонка radiation_dose — текст, но текст этот всегда число,
 * и по нему дозу сравнивают между исследованиями.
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
  /** Выбранное значение; '' — ничего не выбрано (вариант-подсказка). */
  value: string
  options: ReadonlyArray<string>
  onChange: (value: string) => void
  disabled: boolean
  /**
   * Подсказка пустого варианта. Без неё селект молча выбрал бы первое значение списка —
   * и в базу ушла бы область или кассета, которых пользователь не выбирал.
   */
  placeholder?: string
}

/** Селект поля исследования: подпись, значение и варианты из общего контракта. */
function StudyFieldSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  placeholder
}: StudyFieldSelectProps): React.JSX.Element {
  return (
    <label className="flex flex-col gap-1">
      <span className={labelClassName}>{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={selectClassName}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

interface PatientXrayStudyFormModalProps {
  /** Пациент, которому заводится исследование. */
  patientId: number
  onClose: () => void
  /** Исследование заведено: раздел карты перечитывает список (PatientTabs). */
  onSaved: (study: XrayStudyDto) => void
}

/**
 * Форма нового рентген-исследования: кнопка «Новое исследование» в навигаторе разделов карты
 * (PatientTabs), поля — те же, что показывает список и карточка исследования. Описания среди
 * полей нет: его пишут по ходу снимка, поэтому новое исследование заводится с пустым
 * описанием — как часть строк, пришедших из v1.
 *
 * Подписи и порядок полей повторяют бланк: сверху дата исследования (по умолчанию сегодня),
 * под ней направительный диагноз, дальше пары — область и вид, кассета и число снимков,
 * доза и «Направил». Значения в базу уходят проверенными: списки берутся из контракта
 * (src/shared/ipc.ts), те же, что рисует форма, а дату и пациента проверяет main.
 *
 * Обязательные — дата, область и кассета: у остальных есть либо разумное значение по
 * умолчанию (вид, число снимков), либо они не обязательны и в v1 (диагноз, доза, направил).
 */
export default function PatientXrayStudyFormModal({
  patientId,
  onClose,
  onSaved
}: PatientXrayStudyFormModalProps): React.JSX.Element {
  // Дата по умолчанию — сегодня: исследование заводят в день снимка, а не задним числом.
  const [studyDate, setStudyDate] = useState(() => formatStudyDate(toISODateString(new Date())))
  const [referralDiagnosis, setReferralDiagnosis] = useState('')
  const [studyArea, setStudyArea] = useState('')
  const [studyType, setStudyType] = useState<string>(XRAY_STUDY_TYPES[0])
  const [cassette, setCassette] = useState('')
  // Число снимков — строкой: значение селекта всегда строка, а число из него собирается
  // на отправке (и проверяется в main по XRAY_STUDY_COUNTS).
  const [studyCount, setStudyCount] = useState('1')
  const [radiationDose, setRadiationDose] = useState('')
  const [referredBy, setReferredBy] = useState('')
  /** Ошибку даты показываем, когда поле покинули: во время набора дата ещё не дописана. */
  const [dateTouched, setDateTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Escape закрывает окно — как в остальных модальных окнах приложения. Пока идёт запись,
  // окно не закрывают: иначе ответ main пришёл бы в снятую форму.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const studyDateError = validateDisplayDate(studyDate)
  const showStudyDateError = dateTouched && studyDateError !== null
  const canSubmit =
    !saving &&
    studyDate.length > 0 &&
    studyDateError === null &&
    studyArea !== '' &&
    cassette !== ''

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (!canSubmit) return

    // Дату разбираем ещё раз: пользователь мог отправить форму, не покидая поле.
    const studyDateISO = displayDateToISODate(studyDate)
    if (studyDateError !== null || studyDateISO === null) {
      setDateTouched(true)
      return
    }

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
      onClick={() => {
        if (!saving) onClose()
      }}
    >
      <div
        className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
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
          {/* Поля идут парами в две колонки, как их читают с бланка; дата и диагноз —
              на всю ширину: у них значение длиннее, чем половина окна. */}
          <div className="no-scrollbar grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto px-4 py-3">
            <label className="col-span-2 flex flex-col gap-1">
              <span className={labelClassName}>Дата исследования</span>
              <input
                type="text"
                value={studyDate}
                inputMode="numeric"
                placeholder="ДД.ММ.ГГГГ"
                autoFocus
                disabled={saving}
                aria-invalid={showStudyDateError}
                onChange={(event) => setStudyDate(maskDisplayDate(event.target.value))}
                onBlur={() => setDateTouched(true)}
                className={inputClassName}
              />
              {showStudyDateError && (
                <span className="text-xs leading-snug text-red-600">{studyDateError}</span>
              )}
            </label>

            <label className="col-span-2 flex flex-col gap-1">
              <span className={labelClassName}>Направительный диагноз</span>
              <input
                type="text"
                value={referralDiagnosis}
                disabled={saving}
                placeholder="например, Перелом правой плечевой кости"
                onChange={(event) => setReferralDiagnosis(event.target.value)}
                className={inputClassName}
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
