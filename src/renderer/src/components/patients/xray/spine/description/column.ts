export function spineColumnDescription(first: string, last: string): string {
  const level = first === last ? first : `${first}–${last}`
  return `Позвоночный столб визуализируется на уровне ${level}.`
}
