import { THORACOLUMBOSACRAL_VERTEBRAE } from '../vertebrae'

export const LISTHESIS_KINDS = ['Антелистез', 'Ретролистез', 'Латеролистез'] as const

export type ListhesisKind = (typeof LISTHESIS_KINDS)[number]

export const LISTHESIS_SIDES = ['Вправо', 'Влево'] as const

export type ListhesisSide = (typeof LISTHESIS_SIDES)[number]

/** The lateral kind is split by side, so every entry keeps its own degree and segment. */
export const LISTHESIS_GROUPS = [
  { kind: 'Антелистез', side: null },
  { kind: 'Ретролистез', side: null },
  { kind: 'Латеролистез', side: 'Вправо' },
  { kind: 'Латеролистез', side: 'Влево' }
] as const

export const LISTHESIS_DEGREES = ['Менее 1/4', '1/4', '1/2', '2/3'] as const

export type ListhesisDegree = (typeof LISTHESIS_DEGREES)[number]

export const LISTHESIS_NORMAL_DESCRIPTION =
  'Смещения тел позвонков в сагиттальной и фронтальной плоскостях не определяется.'

const SIDE_ADJECTIVES: Record<ListhesisSide, string> = {
  Вправо: 'правосторонний',
  Влево: 'левосторонний'
}

export interface ListhesisNote {
  kind: ListhesisKind
  /** Only the lateral kind carries a side. */
  side: ListhesisSide | null
  degree: ListhesisDegree
  /** Indices in the `THORACOLUMBOSACRAL_VERTEBRAE` scheme; `upper` lies above `lower`. */
  upper: number
  lower: number
}

function notePhrase(note: ListhesisNote): string {
  const kind = note.kind.toLocaleLowerCase('ru')
  const named = note.side === null ? kind : `${SIDE_ADJECTIVES[note.side]} ${kind}`
  const upper = THORACOLUMBOSACRAL_VERTEBRAE[note.upper].label
  const lower = THORACOLUMBOSACRAL_VERTEBRAE[note.lower].label
  const amount = note.degree.toLocaleLowerCase('ru')

  return `${named} тела ${upper} позвонка относительно тела ${lower} на величину ${amount} тела позвонка`
}

/** Every described group becomes one comma-separated clause of a single sentence. */
export function listhesisDescription(notes: readonly ListhesisNote[]): string | undefined {
  return notes.length === 0 ? undefined : `Определяется ${notes.map(notePhrase).join(', ')}.`
}
