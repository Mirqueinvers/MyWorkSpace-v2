import type { SpineSection } from '../section'

const COLUMN_INTROS: Record<SpineSection, string> = {
  lumbar:
    'На представленных рентгенограммах пояснично-крестцового отдела позвоночника ' +
    'костно-травматических и костно-деструктивных изменений не выявлено.',
  thoracic:
    'На представленных рентгенограммах грудного отдела позвоночника ' +
    'костно-травматических и костно-деструктивных изменений не выявлено.',
  thoracolumbar:
    'На представленных рентгенограммах грудопоясничного отдела позвоночника ' +
    'костно-травматических и костно-деструктивных изменений не выявлено.'
}

export function spineColumnDescription(section: SpineSection, first: string, last: string): string {
  const level = first === last ? first : `${first}–${last}`
  return `${COLUMN_INTROS[section]}\nПозвоночный столб визуализируется на уровне ${level}.`
}
