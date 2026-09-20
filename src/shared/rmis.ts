/**
 * Ссылки на РМИС: адрес, шаблоны трёх ссылок и разбор id пациента.
 *
 * В базе по пациенту хранится только числовой id РМИС (`rmis_patient_id`): остальное
 * в ссылках — константа. Так сделано потому, что v1 хранила ссылку целиком, введённую
 * вручную, и в каждой строке лежал один и тот же текст на ~1.8 КБ: состояние списка
 * услуг (организация, период, колонки таблицы) плюс сам id. Здесь это разделено:
 * адрес и слепок состояния — константы из rmis-links.json, id — данные пациента.
 *
 * Шаблоны собраны из реальных ссылок базы v1 (см. scripts/build-rmis-links.mjs) и
 * воспроизводят их байт в байт — это проверяет `npm run db:inspect-rmis`.
 * Если РМИС сменит адрес или параметры ссылок, правится только rmis-links.json
 * (скриптом `npm run db:rmis-links`) и этот модуль: id пациентов в базе не меняются.
 */

import rmisLinks from './rmis-links.json'

/** Адрес РМИС, в котором собраны шаблоны ссылок. */
export const RMIS_BASE_URL = rmisLinks.baseUrl

/**
 * Путь списка услуг, который открывается при возврате из формы создания услуги.
 * Обычно '/services'.
 */
const RMIS_SERVICES_PATH = rmisLinks.servicesPath

/**
 * Слепок состояния списка услуг (base64 JSON): организация, период и колонки таблицы,
 * выбранные в РМИС в момент, когда ссылку скопировали из браузера.
 */
const RMIS_SERVICES_STATE = rmisLinks.servicesState

/** Hash с открытой панелью «Услуги» — стоит в ссылке и внутри её backUrl. */
const RMIS_SERVICES_PANEL_HASH = rmisLinks.servicesPanelHash

/** Ссылка «вернуться в список услуг» вместе со слепком состояния. */
const RMIS_SERVICES_BACK = `${RMIS_SERVICES_PATH}#${RMIS_SERVICES_STATE}`

/**
 * Ключи трёх ссылок: их же используют подписи кнопок в карточке пациента
 * (см. PatientCard).
 */
export type RmisLinkKind = 'service' | 'card' | 'bca'

/** Готовые адреса для кнопок карточки пациента. */
export type RmisLinks = Record<RmisLinkKind, string>

/**
 * id пациента в РМИС — только цифры, без ведущего нуля. В данных встречались 5–7 знаков;
 * ограничение сверху (9 знаков) защищает от вставки в поле чего-то длинного вместо id.
 */
const RMIS_PATIENT_ID = /^[1-9]\d{0,8}$/

/** Значение id в параметрах ссылки: value=…, label=… или сегмент пути /patient/<id>/. */
const RMIS_ID_IN_PARAMS = /[?&#](?:value|label)=(\d+)/
const RMIS_ID_IN_PATH = /\/(?:patient|service)\/(\d+)(?:\/|$)/

/** Проверяет строку на «это уже id»: цифры без ведущего нуля, 1–9 знаков. */
function isValidRmisPatientId(value: string): boolean {
  return RMIS_PATIENT_ID.test(value.trim())
}

/**
 * Достаёт id пациента РМИС из того, что ввёл пользователь: сам id или скопированную
 * ссылку (её приносят из браузера как есть). Возвращает null, если id не найден —
 * тогда значение считается незаполненным.
 */
export function parseRmisPatientId(input: string): number | null {
  const value = input.trim()
  if (value.length === 0) return null
  if (isValidRmisPatientId(value)) return Number(value)

  const fromParams = RMIS_ID_IN_PARAMS.exec(value)?.[1]
  const candidate = fromParams ?? RMIS_ID_IN_PATH.exec(value)?.[1]
  return candidate !== undefined && isValidRmisPatientId(candidate) ? Number(candidate) : null
}

/**
 * Собирает три ссылки карточки пациента. id подставляется в тот же вид, в котором
 * он лежал в v1 (в параметре value, в пути и внутри backUrl) — ссылки совпадают
 * с сохранёнными символ в символ.
 */
export function buildRmisLinks(patientId: number): RmisLinks {
  const treeBack = `${RMIS_BASE_URL}/cases/tree?value=${patientId}#${RMIS_SERVICES_PANEL_HASH}`

  return {
    // «Услуга»: создание услуги из общего реестра с возвратом в список услуг.
    service:
      `${RMIS_BASE_URL}/cases/service/new` +
      `?backUrl=${encodeURIComponent(RMIS_SERVICES_BACK)}&value=${patientId}`,
    // «Карта пациента»: дерево случаев пациента.
    card: `${RMIS_BASE_URL}/cases/tree?value=${patientId}`,
    // «БЦА»: создание услуги из карты пациента, во внешнем режиме, с возвратом
    // на карту с открытой панелью «Услуги».
    bca:
      `${RMIS_BASE_URL}/cases/patient/${patientId}/service/new` +
      `?value=${patientId}&backUrl=${encodeURIComponent(treeBack)}` +
      `&external=true#${RMIS_SERVICES_PANEL_HASH}`
  }
}
