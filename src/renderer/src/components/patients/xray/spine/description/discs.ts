import { THORACOLUMBOSACRAL_VERTEBRAE } from '../vertebrae'

export const DISC_SPACES_SEVERITIES = ['Норма', 'Умеренно', 'Выраженно', 'Резко'] as const

export type DiscSpacesSeverity = (typeof DISC_SPACES_SEVERITIES)[number]

/** The severities that narrow the space, so only they carry a direction and a level. */
export type DiscSpacesNarrowing = Exclude<DiscSpacesSeverity, 'Норма'>

export const DISC_SPACES_NARROWINGS: readonly DiscSpacesNarrowing[] = [
  'Умеренно',
  'Выраженно',
  'Резко'
]

export const DISC_SPACES_NORMAL_DESCRIPTION =
  'Высота рентгеновских межпозвонковых пространств на всем протяжении сохранена.'

export const DISC_DIRECTIONS = ['Равномерно', 'Спереди', 'Сзади', 'Справа', 'Слева'] as const

export type DiscDirection = (typeof DISC_DIRECTIONS)[number]

const NARROWING_ADVERBS: Record<DiscSpacesNarrowing, string> = {
  Умеренно: 'умеренно',
  Выраженно: 'выраженно',
  Резко: 'резко'
}

/** `null` — the narrowing covers the whole segment, so there is no department to name. */
const DIRECTION_DEPARTMENTS: Record<DiscDirection, string | null> = {
  Равномерно: null,
  Спереди: 'в передних отделах',
  Сзади: 'в задних отделах',
  Справа: 'в правых отделах',
  Слева: 'в левых отделах'
}

const DISC_SPACES_INTRO = 'Высота рентгеновских межпозвонковых пространств '

export interface DiscSpacesNote {
  severity: DiscSpacesNarrowing
  direction: DiscDirection
  /** Indices in the `THORACOLUMBOSACRAL_VERTEBRAE` scheme, in any order. */
  picked: readonly number[]
}

/** Neighbouring picked vertebrae read as one interval: `Th5–Th10`, then `L2`. */
function levelsOf(picked: readonly number[]): string[] {
  const sorted = [...new Set(picked)].sort((left, right) => left - right)
  const levels: string[] = []
  let firstInInterval = 0

  for (let index = 0; index < sorted.length; index += 1) {
    const next = sorted[index + 1]
    if (next !== undefined && next === sorted[index] + 1) continue

    const firstLabel = THORACOLUMBOSACRAL_VERTEBRAE[sorted[firstInInterval]].label
    const lastLabel = THORACOLUMBOSACRAL_VERTEBRAE[sorted[index]].label
    levels.push(firstLabel === lastLabel ? firstLabel : `${firstLabel}–${lastLabel}`)
    firstInInterval = index + 1
  }

  return levels
}

function placeLabel(note: DiscSpacesNote): string {
  const levels = levelsOf(note.picked)
  const segments = levels.length === 1 && !levels[0].includes('–') ? 'сегмента' : 'сегментов'
  const department = DIRECTION_DEPARTMENTS[note.direction]

  return department === null
    ? `на уровне ${levels.join(', ')} ${segments}`
    : `${department} ${levels.join(', ')} ${segments}`
}

const joinParts = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

/** Every severity that has picked vertebrae becomes one clause of a single sentence. */
export function discSpacesDescription(notes: readonly DiscSpacesNote[]): string {
  const clauses = DISC_SPACES_NARROWINGS.flatMap((severity) => {
    const places = DISC_DIRECTIONS.flatMap((direction) => {
      const note = notes.find(
        (candidate) => candidate.severity === severity && candidate.direction === direction
      )
      return note === undefined || note.picked.length === 0 ? [] : [placeLabel(note)]
    })

    return places.length === 0 ? [] : [`${NARROWING_ADVERBS[severity]} сужена ${joinParts(places)}`]
  })

  return `${DISC_SPACES_INTRO}${clauses.join(', ')}.`
}
