import type { XrayStudyDto } from '../shared/ipc'
import { getPrisma } from './db'

/** Поля исследования, которые уходят в renderer (состав описан в XrayStudyDto). */
const STUDY_FIELDS = {
  id: true,
  patientId: true,
  referralDiagnosis: true,
  studyArea: true,
  studyType: true,
  cassette: true,
  studyCount: true,
  radiationDose: true,
  referredBy: true,
  studyDate: true,
  description: true
} as const

/**
 * Рентгенологические исследования пациента для вкладки «Рентген» в карте — свежие сверху.
 *
 * Таблица только на чтение: строки приносит разовый перенос из v1 (`npm run db:import`),
 * приложение их показывает. Сортировка по study_date и id, а не по created_at: дата
 * исследования вводится вручную и может отличаться от момента заведения строки
 * (в источнике такие расхождения есть).
 *
 * Пустой ответ означает одно из двух — у пациента нет исследований или переноса ещё не
 * было; различить помогает countXrayStudies.
 */
export async function listXrayStudies(patientId: number): Promise<XrayStudyDto[]> {
  // id приходит из renderer: некорректный просто не имеет строк, а не роняет запрос.
  if (!Number.isInteger(patientId) || patientId <= 0) return []

  return getPrisma().xrayStudy.findMany({
    where: { patientId },
    select: STUDY_FIELDS,
    orderBy: [{ studyDate: 'desc' }, { id: 'desc' }]
  })
}

/** Сколько исследований в базе: 0 — данные из v1 ещё не перенесены. */
export async function countXrayStudies(): Promise<number> {
  return getPrisma().xrayStudy.count()
}
