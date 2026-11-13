const SPINE_COLUMN_INTRO =
  'На представленных рентгенограммах пояснично-крестцового отдела позвоночника ' +
  'костно-травматических и костно-деструктивных изменений не выявлено.'

export function spineColumnDescription(first: string, last: string): string {
  const level = first === last ? first : `${first}–${last}`
  return `${SPINE_COLUMN_INTRO}\nПозвоночный столб визуализируется на уровне ${level}.`
}
