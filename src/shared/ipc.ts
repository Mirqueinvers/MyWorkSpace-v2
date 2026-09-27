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

/** Пациент из таблицы patients; данные из v1 приносит разовый перенос. */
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

/** Данные пациента из формы: используются и при создании, и при правке карточки. */
export interface PatientInput {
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
  /** Создаёт пациента и возвращает его в том же виде, что отдаёт поиск. */
  add: (input: PatientInput) => Promise<PatientDto>
  /** Сохраняет правки карточки и возвращает пациента в актуальном виде. */
  update: (id: number, input: PatientInput) => Promise<PatientDto>
  /** Удаляет пациента: вызывается из правки карточки после подтверждения. */
  delete: (id: number) => Promise<void>
}

/**
 * Рентгенологическое исследование из таблицы xray_studies — то, что показывает вкладка
 * «Рентген» в карте пациента. Данные приносит разовый перенос из v1, поэтому строки не
 * создаются и не правятся из интерфейса: это чтение.
 */
export interface XrayStudyDto {
  id: number
  patientId: number
  /** Дата исследования 'YYYY-MM-DD'; пустая строка — дата не заполнена. */
  studyDate: string
  /** Вид исследования: «Рентген», «Урография». */
  studyType: string
  /** Область исследования: «Верхние конечности», «Органы грудной клетки». */
  studyArea: string
  /** Размер кассеты: «30х40». */
  cassette: string
  /** Число снимков. */
  studyCount: number
  /** Доза текстом, как в v1: «0.520». */
  radiationDose: string
  /** Кто направил: «Терапевт», «Хирург». */
  referredBy: string
  /** Направительный диагноз: «Перел пр плеч пр лопат». */
  referralDiagnosis: string
  /** Описание исследования вместе с заключением, многострочный текст; '' — не заполнено. */
  description: string
}

export interface XrayApi {
  /** Исследования пациента, свежие сверху (по дате исследования). */
  studies: (patientId: number) => Promise<XrayStudyDto[]>
  /** Сколько исследований в базе (0 — данные из v1 ещё не перенесены). */
  count: () => Promise<number>
}

/** Полный API, который preload отдаёт в renderer как window.api. */
export interface Api {
  windowControls: WindowControlsApi
  reminders: RemindersApi
  patients: PatientsApi
  xray: XrayApi
}
