/**
 * Разбор и сборка ссылок РМИС для служебных скриптов (scripts/*).
 *
 * Скрипты запускаются обычным Node.js и не могут импортировать TypeScript, поэтому
 * правила здесь продублированы. Эталон — `src/shared/rmis.ts`: правки вносить в оба
 * места, иначе проверка `npm run db:inspect-rmis` перестанет ловить расхождения.
 */

/**
 * id пациента в РМИС — только цифры, без ведущего нуля. В данных v1 встречались 5–7
 * знаков; ограничение сверху (9 знаков) защищает от того, что в поле попадёт не id.
 */
const RMIS_PATIENT_ID = /^[1-9]\d{0,8}$/

/** Значение id в параметрах ссылки: value=… или label=…. */
const RMIS_ID_IN_PARAMS = /[?&#](?:value|label)=(\d+)/

/** Значение id в сегменте пути: /patient/<id>/ или /service/<id>/. */
const RMIS_ID_IN_PATH = /\/(?:patient|service)\/(\d+)(?:\/|$)/

/** Значение параметра backUrl в том виде, в котором его увидит браузер. */
export function readBackUrl(url) {
  const match = /[?&]backUrl=([^&]+)/.exec(url)
  if (!match) return null
  try {
    return decodeURIComponent(match[1])
  } catch {
    return null
  }
}

/** Проверяет строку на «это уже id». */
export function isValidRmisPatientId(value) {
  return RMIS_PATIENT_ID.test(value.trim())
}

/**
 * Достаёт id пациента из ссылки (сначала параметры, затем путь).
 * Возвращает число или null, если id в ссылке нет.
 */
export function readRmisPatientId(url) {
  const value = url.trim()
  if (isValidRmisPatientId(value)) return Number(value)

  const candidate = RMIS_ID_IN_PARAMS.exec(value)?.[1] ?? RMIS_ID_IN_PATH.exec(value)?.[1]
  return candidate !== undefined && RMIS_PATIENT_ID.test(candidate) ? Number(candidate) : null
}

/**
 * Собирает три ссылки карточки пациента по константам из src/shared/rmis-links.json.
 * patientId приходит числом: id из ссылки уже разобран.
 */
export function buildRmisLinks(links, patientId) {
  const { baseUrl, servicesPath, servicesState, servicesPanelHash } = links
  const treeBack = `${baseUrl}/cases/tree?value=${patientId}#${servicesPanelHash}`

  return {
    service:
      `${baseUrl}/cases/service/new` +
      `?backUrl=${encodeURIComponent(`${servicesPath}#${servicesState}`)}&value=${patientId}`,
    card: `${baseUrl}/cases/tree?value=${patientId}`,
    bca:
      `${baseUrl}/cases/patient/${patientId}/service/new` +
      `?value=${patientId}&backUrl=${encodeURIComponent(treeBack)}` +
      `&external=true#${servicesPanelHash}`
  }
}
