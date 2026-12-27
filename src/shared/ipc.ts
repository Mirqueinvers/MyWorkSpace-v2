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
 * Варианты полей исследования — те же строки, что лежали в базе v1: перенос идёт «байт в
 * байт», а список группирует и показывает значения как есть, поэтому «почти такие же»
 * формулировки завести нельзя.
 *
 * Списки общие для процессов: renderer рисует из них селекты формы исследования
 * (components/patients/xray/PatientXrayStudyFormModal.tsx), main по ним же проверяет запись
 * и правку (addXrayStudy и updateXrayStudy в src/main/xray.ts) — так варианты формы и
 * допустимые значения не разъезжаются.
 *
 * «Область» начинается со значений v1 (порядок — от частых к редким), за ними идут
 * подразделы, которые добавила форма нового исследования (Кисти, Коленные суставы, Ребра…):
 * каждый стоит сразу за своей областью, поэтому селект читается сверху вниз, а main
 * принимает их наравне с v1. Кассеты — с кириллической «х»: в источнике встречаются и
 * латинские «30x40», но колонку смешивать алфавитами незачем, а кириллических строк в базе
 * больше.
 */
export const XRAY_STUDY_AREAS = [
  'Органы грудной клетки',
  'Верхние конечности',
  'Кисти',
  'Лучезапястные суставы',
  'Локтевые суставы',
  'Плечевые суставы',
  'Нижние конечности',
  'Коленные суставы',
  'Голеностопные суставы',
  'Стопы',
  'Пяточные кости',
  'Шейный отдел позвоночника',
  'Грудной отдел позвоночника',
  'Поясничный отдел позвоночника',
  'Тазобедренные суставы',
  'Ребра и грудина',
  'Ребра',
  'Грудина',
  'Череп, гол. мозг, ЧЛО',
  'ППН',
  'Череп',
  'Кости носа',
  'Нижняя челюсть',
  'Органы брюшной полости',
  'Почки, мочевыводящая система'
] as const

/** Вид исследования. */
export const XRAY_STUDY_TYPES = ['Рентген', 'Урография'] as const

/** Размер кассеты в сантиметрах. */
export const XRAY_CASSETTES = ['13х18', '18х24', '24х30', '30х40', '35х35'] as const

/**
 * Сколько снимков делают за исследование — варианты формы. В v1 встречаются и большие
 * значения (12, 21), но их писал журнал рентгена, а в форме это осознанный выбор из немногих.
 */
export const XRAY_STUDY_COUNTS = [1, 2, 3, 4, 5, 6] as const

/**
 * Рентгенологическое исследование из таблицы xray_studies — то, что показывает вкладка
 * «Рентген» в карте пациента. Строки приходят разовым переносом из v1 (`npm run db:import`,
 * там их писал журнал рентгена) и из формы «Новое исследование» (кнопка в навигаторе
 * разделов карты). Поля строки правит та же форма в режиме правки (карандаш в строке
 * списка), описание — окно исследования.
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

/**
 * Данные исследования из формы «Новое исследование»: то, что renderer отправляет в main.
 * Описания здесь нет — его заполняют по ходу снимка в журнале рентгена, а в форме такого
 * поля нет (новое исследование заводится без описания — как часть строк, пришедших из v1).
 */
export interface XrayStudyInput {
  /** Пациент, которому заводится исследование. */
  patientId: number
  /** Дата исследования 'YYYY-MM-DD' (в форме — ДД.ММ.ГГГГ, в базу идёт ISO-форма). */
  studyDate: string
  /** Направительный диагноз, заполняется сокращениями: «Перел пр плеч пр лопат». Пусто — не заполнен. */
  referralDiagnosis: string
  /** Область исследования; значение из XRAY_STUDY_AREAS. */
  studyArea: string
  /** Вид исследования; значение из XRAY_STUDY_TYPES. */
  studyType: string
  /** Размер кассеты; значение из XRAY_CASSETTES. */
  cassette: string
  /** Число снимков; значение из XRAY_STUDY_COUNTS. */
  studyCount: number
  /** Доза текстом, как в v1: «0.520». Пусто — не заполнена. */
  radiationDose: string
  /** Кто направил: «Терапевт», «Хирург». Пусто — не заполнено. */
  referredBy: string
}

/**
 * Правка исследования из той же формы: поля снимка без пациента — исследование остаётся за
 * тем, кому заведено. Описания здесь тоже нет: оно правится в окне исследования
 * (xray:update-description), и сохранение формы его не трогает.
 */
export type XrayStudyUpdateInput = Omit<XrayStudyInput, 'patientId'>

export interface XrayApi {
  /** Исследования пациента, свежие сверху (по дате исследования). */
  studies: (patientId: number) => Promise<XrayStudyDto[]>
  /** Сколько исследований в базе (0 — данные из v1 ещё не перенесены). */
  count: () => Promise<number>
  /**
   * Кто направлял исследования раньше — уникальные непустые значения колонки referred_by
   * по всей базе (не только по этому пациенту): подсказки поля «Направил». Список растёт
   * сам собой — каждое заведённое исследование добавляет в него своё значение.
   */
  referredBy: () => Promise<string[]>
  /** Заводит исследование пациенту и возвращает созданную строку. */
  add: (input: XrayStudyInput) => Promise<XrayStudyDto>
  /** Сохраняет поля исследования (описание не трогает) и возвращает обновлённую строку. */
  update: (id: number, input: XrayStudyUpdateInput) => Promise<XrayStudyDto>
  /** Удаляет исследование вместе с описанием: вызывается из правки после подтверждения. */
  delete: (id: number) => Promise<void>
  /**
   * Сохраняет описание исследования и возвращает обновлённую строку. Текст приходит целиком
   * вместе с заключением — в том виде, в каком его держит колонка description.
   */
  updateDescription: (id: number, description: string) => Promise<XrayStudyDto>
}

/** Полный API, который preload отдаёт в renderer как window.api. */
export interface Api {
  windowControls: WindowControlsApi
  reminders: RemindersApi
  patients: PatientsApi
  xray: XrayApi
}
