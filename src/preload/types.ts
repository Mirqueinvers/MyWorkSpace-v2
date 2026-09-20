export type ReminderRepeat = 'NONE' | 'DAILY' | 'MONTHLY' | 'YEARLY' | 'FIRST_WORKDAY'

export interface ReminderDto {
  id: string
  text: string
  /** Выбранная пользователем дата, YYYY-MM-DD (по местному времени). */
  date: string
  /** 'HH:MM' по местному времени (всегда заполнено). */
  time: string
  repeat: ReminderRepeat
  /** Следующая дата+время срабатывания (ISO). */
  nextAt: string
  /** Когда напоминание реально сработало (уведомление показано), ISO или null. */
  firedAt: string | null
  createdAt: string
}

export interface ReminderInput {
  text: string
  date: string
  time?: string | null
  repeat?: ReminderRepeat | null
}

export interface RemindersApi {
  /** Время уведомления по умолчанию ('HH:MM'), если пользователь не заполнил поле. */
  defaultTime: '08:00'
  list: () => Promise<ReminderDto[]>
  add: (input: ReminderInput) => Promise<ReminderDto>
  delete: (id: string) => Promise<void>
  onChanged: (listener: () => void) => () => void
}

export interface WindowControlsApi {
  minimize: () => void
  toggleMaximize: () => void
  close: () => void
  isMaximized: () => Promise<boolean>
  onMaximizedChange: (listener: (isMaximized: boolean) => void) => () => void
}

/** Пациент из таблицы xray_patients (данные перенесены из v1). */
export interface PatientDto {
  id: number
  lastName: string
  firstName: string
  patronymic: string
  /** Дата рождения в формате ДД.ММ.ГГГГ. */
  birthDate: string
  address: string
}

export interface PatientSearchResult {
  /** Всего совпадений, может быть больше, чем в items. */
  total: number
  items: PatientDto[]
}

export interface PatientsApi {
  /** Ищет по ФИО и дате рождения; все слова запроса должны совпасть. */
  search: (query: string) => Promise<PatientSearchResult>
  /** Сколько пациентов в базе (0 — данные из v1 ещё не перенесены). */
  count: () => Promise<number>
}

export interface Api {
  windowControls: WindowControlsApi
  reminders: RemindersApi
  patients: PatientsApi
}
