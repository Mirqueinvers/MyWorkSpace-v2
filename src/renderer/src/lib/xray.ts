/**
 * Помощники вкладки «Рентген» (components/patients/PatientXrayStudies.tsx и
 * PatientXrayStudyModal.tsx): список и карточка исследования показывают одни и те же
 * значения, поэтому преобразования вынесены сюда — так они не разъезжаются.
 */

/** Дата исследования из базы ('YYYY-MM-DD') → «ДД.ММ.ГГГГ»; иной формат вернём как есть. */
const STUDY_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export function formatStudyDate(value: string): string {
  const match = STUDY_DATE.exec(value)
  return match === null ? value : `${match[3]}.${match[2]}.${match[1]}`
}

/**
 * Значение поля для показа: пустое заменяем прочерком. В v1 часть полей не заполнялась,
 * а пустая ячейка в таблице читается как «сломалось», а не как «данных нет».
 */
export function fieldValue(value: string): string {
  return value.trim().length === 0 ? '—' : value
}
