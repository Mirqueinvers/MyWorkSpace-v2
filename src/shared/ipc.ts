/**
 * Контракт обмена между main, preload и renderer.
 *
 * Это единственный источник правды по типам IPC: main и renderer импортируют типы
 * (`import type` — при сборке они стираются), а preload дополнительно проверяется
 * компилятором на соответствие `Api`.
 *
 * Здесь же лежат значения, которые нужны сразу нескольким процессам: время
 * уведомления по умолчанию и список вариантов повторения. У процессов нет общего
 * рантайма, поэтому модуль попадает в каждую сборку отдельно — дублей в исходниках
 * при этом не возникает.
 */

/** Время уведомления по умолчанию ('HH:MM'), если пользователь не заполнил поле. */
export const DEFAULT_REMINDER_TIME = '08:00'

/**
 * Варианты повторения напоминания. В БД хранятся строками: у SQLite нет enum,
 * тип закрывает это на уровне TypeScript.
 */
export const REMINDER_REPEATS = ['NONE', 'DAILY', 'MONTHLY', 'YEARLY', 'FIRST_WORKDAY'] as const
export type ReminderRepeat = (typeof REMINDER_REPEATS)[number]

/** Напоминание в том виде, в котором его получает renderer. */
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

/** Входные данные от renderer при добавлении напоминания. */
export interface ReminderInput {
  text: string
  date: string
  time?: string | null
  repeat?: ReminderRepeat | null
}

export interface RemindersApi {
  list: () => Promise<ReminderDto[]>
  add: (input: ReminderInput) => Promise<ReminderDto>
  delete: (id: string) => Promise<void>
  /** Подписка на изменение набора напоминаний; возвращает функцию отписки. */
  onChanged: (listener: () => void) => () => void
}

/** Управление окном из кастомного titlebar. */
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
  /** id пациента в РМИС; null — не заполнен (кнопки РМИС в карточке неактивны). */
  rmisPatientId: number | null
}

export interface PatientSearchResult {
  /** Всего совпадений, может быть больше, чем в items. */
  total: number
  items: PatientDto[]
}

/** Данные карточки пациента, которые можно изменить в модальном окне. */
export interface PatientUpdateInput {
  lastName: string
  firstName: string
  patronymic: string
  /** Дата рождения в формате ДД.ММ.ГГГГ; пустая строка — дата неизвестна. */
  birthDate: string
  address: string
  /**
   * id пациента в РМИС: цифры или ссылка, скопированная из браузера (id из неё
   * достаёт main); пустая строка — очистить поле.
   */
  rmisPatientId: string
}

export interface PatientsApi {
  /** Ищет по ФИО и дате рождения; все слова запроса должны совпасть. */
  search: (query: string) => Promise<PatientSearchResult>
  /** Сколько пациентов в базе (0 — данные из v1 ещё не перенесены). */
  count: () => Promise<number>
  /** Сохраняет правки карточки и возвращает пациента в актуальном виде. */
  update: (id: number, input: PatientUpdateInput) => Promise<PatientDto>
}

/** Полный API, который preload отдаёт в renderer как window.api. */
export interface Api {
  windowControls: WindowControlsApi
  reminders: RemindersApi
  patients: PatientsApi
}
