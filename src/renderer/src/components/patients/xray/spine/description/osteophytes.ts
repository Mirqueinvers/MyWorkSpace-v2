import { vertebraLevels } from '../vertebrae'

export const OSTEOPHYTE_SURFACES = ['Передние', 'Задние', 'Боковые'] as const

export type OsteophyteSurface = (typeof OSTEOPHYTE_SURFACES)[number]

export const OSTEOPHYTE_SIZES = [
  'Мелкие (1-3 мм)',
  'Умеренные (3-5 мм)',
  'Массивные (более 5 мм)'
] as const

export type OsteophyteSize = (typeof OSTEOPHYTE_SIZES)[number]

export const SPONDYLOSIS_GROUP = 'Спондилез'

export type OsteophyteGroup = OsteophyteSize | typeof SPONDYLOSIS_GROUP

export const OSTEOPHYTE_GROUPS: readonly OsteophyteGroup[] = [
  ...OSTEOPHYTE_SIZES,
  SPONDYLOSIS_GROUP
]

export const SPONDYLOSIS_SURFACES = ['Спереди', 'Боковые поверхности', 'Справа', 'Слева'] as const

export type SpondylosisSurface = (typeof SPONDYLOSIS_SURFACES)[number]

export const SPONDYLOSIS_CLOSURES = ['Без смыкания', 'Со смыканием'] as const

export type SpondylosisClosure = (typeof SPONDYLOSIS_CLOSURES)[number]

const SIZE_ADJECTIVES: Record<OsteophyteSize, string> = {
  'Мелкие (1-3 мм)': 'мелкие',
  'Умеренные (3-5 мм)': 'умеренные',
  'Массивные (более 5 мм)': 'массивные'
}

const SURFACE_PLACES: Record<OsteophyteSurface, string> = {
  Передние: 'по передним поверхностям',
  Задние: 'по задним поверхностям',
  Боковые: 'по боковым поверхностям'
}

const SPONDYLOSIS_SURFACE_PLACES: Record<SpondylosisSurface, string> = {
  Спереди: 'по передним поверхностям',
  'Боковые поверхности': 'по боковым поверхностям',
  Справа: 'по правым поверхностям',
  Слева: 'по левым поверхностям'
}

const SPONDYLOSIS_CLOSURE_PHRASES: Record<SpondylosisClosure, string> = {
  'Без смыкания': 'без их смыкания',
  'Со смыканием': 'с их смыканием'
}

export interface OsteophyteNote {
  size: OsteophyteSize
  surface: OsteophyteSurface
  /** Indices in the `THORACOLUMBOSACRAL_VERTEBRAE` scheme, in any order. */
  picked: readonly number[]
}

export interface SpondylosisNote {
  surface: SpondylosisSurface
  closure: SpondylosisClosure
  /** Indices in the `THORACOLUMBOSACRAL_VERTEBRAE` scheme, in any order. */
  picked: readonly number[]
}

/** A size names its first surface, the rest of them follow as `выраженные по …`. */
function sizePhrases(notes: readonly OsteophyteNote[]): string[] {
  return OSTEOPHYTE_SIZES.flatMap((size) => {
    const places = OSTEOPHYTE_SURFACES.flatMap((surface) => {
      const note = notes.find(
        (candidate) => candidate.size === size && candidate.surface === surface
      )

      return note === undefined || note.picked.length === 0
        ? []
        : [{ surface, levels: vertebraLevels(note.picked) }]
    })

    if (places.length === 0) return []

    const [first, ...rest] = places

    return [
      `${SIZE_ADJECTIVES[size]} краевые костные разрастания ${SURFACE_PLACES[first.surface]} ` +
        `тел ${first.levels.join(', ')} позвонков` +
        rest
          .map(
            (place) =>
              `, выраженные ${SURFACE_PLACES[place.surface]} тел ${place.levels.join(', ')} позвонков`
          )
          .join('')
    ]
  })
}

function spondylosisPhrases(notes: readonly SpondylosisNote[]): string[] {
  return SPONDYLOSIS_SURFACES.flatMap((surface) =>
    SPONDYLOSIS_CLOSURES.flatMap((closure) => {
      const note = notes.find(
        (candidate) => candidate.surface === surface && candidate.closure === closure
      )

      return note === undefined || note.picked.length === 0
        ? []
        : [
            'массивные клювовидные костные разрастания огибающие межпозвонковые диски ' +
              `${SPONDYLOSIS_CLOSURE_PHRASES[closure]} ${SPONDYLOSIS_SURFACE_PLACES[surface]} ` +
              `тел ${vertebraLevels(note.picked).join(', ')} позвонков`
          ]
    })
  )
}

/**
 * Spondylosis keeps the singular verb the legacy description used — a lone spondylosis group opens
 * the sentence with «Определяется».
 */
export function osteophytesDescription(
  notes: readonly OsteophyteNote[],
  spondylosis: readonly SpondylosisNote[]
): string | undefined {
  const sizes = sizePhrases(notes)
  const spondylosisPlaces = spondylosisPhrases(spondylosis)

  if (sizes.length === 0 && spondylosisPlaces.length === 0) return undefined
  if (sizes.length === 0) return `Определяется ${spondylosisPlaces.join(', определяется ')}.`

  const spondylosisTail =
    spondylosisPlaces.length === 0
      ? ''
      : `, определяется ${spondylosisPlaces.join(', определяется ')}`

  return `Определяются ${sizes.join(', ')}${spondylosisTail}.`
}
