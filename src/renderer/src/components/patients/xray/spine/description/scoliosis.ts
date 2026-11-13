export const SCOLIOSIS_NORMAL_DESCRIPTION = 'Ось позвоночника не искривлена.'

export const SCOLIOSIS_DIRECTIONS = ['Право', 'Лево'] as const

export type ScoliosisDirection = (typeof SCOLIOSIS_DIRECTIONS)[number]

export const SCOLIOSIS_TORSION_DEGREES = ['Незначительная', 'Умеренная', 'Выраженная'] as const

export type ScoliosisTorsion = (typeof SCOLIOSIS_TORSION_DEGREES)[number]

const DIRECTION_ADVERBS: Record<ScoliosisDirection, string> = {
  Право: 'вправо',
  Лево: 'влево'
}

const TORSION_ADJECTIVES: Record<ScoliosisTorsion, string> = {
  Незначительная: 'незначительная',
  Умеренная: 'умеренная',
  Выраженная: 'выраженная'
}

export interface ScoliosisNote {
  direction: ScoliosisDirection
  first: string
  last: string
  apex: string
  cobbAngle: number | null
  torsion: ScoliosisTorsion | null
}

const formatCobbAngle = (angle: number): string => String(angle).replace('.', ',')

export function scoliosisDescription(note: ScoliosisNote): string {
  const deviation =
    note.cobbAngle === null
      ? ''
      : ` и уровнем отклонения ${formatCobbAngle(note.cobbAngle)}° по методу Кобба`
  const torsion =
    note.torsion === null
      ? ''
      : `, определяется ${TORSION_ADJECTIVES[note.torsion]} торсия позвонков на высоте изгиба`

  return (
    `Ось позвоночника С-образно искривлена ${DIRECTION_ADVERBS[note.direction]} ` +
    `на уровне ${note.first}–${note.last} с высотой изгиба в ${note.apex}${deviation}${torsion}.`
  )
}

export interface ScoliosisArc {
  direction: ScoliosisDirection
  cobbAngle: number | null
  torsion: ScoliosisTorsion | null
}

export interface SScoliosisNote {
  first: string
  last: string
  upper: ScoliosisArc
  lower: ScoliosisArc
}

function arcDescription(caption: string, arc: ScoliosisArc): string {
  const deviation =
    arc.cobbAngle === null
      ? ''
      : ` с углом отклонения ${formatCobbAngle(arc.cobbAngle)}° по методу Кобба`
  const torsion =
    arc.torsion === null
      ? ''
      : `, отмечается ${TORSION_ADJECTIVES[arc.torsion]} торсия позвонков на высоте изгиба`

  return `${caption} дуга отклонена ${DIRECTION_ADVERBS[arc.direction]}${deviation}${torsion}`
}

export function sScoliosisDescription(note: SScoliosisNote): string {
  return (
    `Ось позвоночника S-образно искривлена на уровне ${note.first}–${note.last}; ` +
    `${arcDescription('Верхняя', note.upper)}; ${arcDescription('Нижняя', note.lower)}.`
  )
}
