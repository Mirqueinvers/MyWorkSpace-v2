import { THORACOLUMBOSACRAL_VERTEBRAE } from '../vertebrae'

export const ENDPLATE_SCLEROSIS_SEVERITIES = [
  'Слабо выраженный',
  'Умеренный',
  'Выраженный'
] as const

export type EndplateSclerosisSeverity = (typeof ENDPLATE_SCLEROSIS_SEVERITIES)[number]

export const ENDPLATE_SEVERITIES = ['Норма', ...ENDPLATE_SCLEROSIS_SEVERITIES] as const

export type EndplateSeverity = (typeof ENDPLATE_SEVERITIES)[number]

export const SCHMORL_NODES_TAB = 'Грыжи Шморля' as const

export type EndplateTab = EndplateSeverity | typeof SCHMORL_NODES_TAB

export const SCHMORL_PLATES = ['Верхняя', 'Нижняя'] as const

export type SchmorlPlate = (typeof SCHMORL_PLATES)[number]

export const ENDPLATE_NORMAL_DESCRIPTION =
  'Замыкательные пластинки тел позвонков ровные, четкие, без признаков субхондрального склероза.'

const SCLEROSIS_NOUN = 'субхондральный склероз смежных замыкательных пластинок тел '

export interface EndplateSclerosisNote {
  severity: EndplateSclerosisSeverity
  /** Indices in the `THORACOLUMBOSACRAL_VERTEBRAE` scheme, in any order. */
  picked: readonly number[]
}

export interface SchmorlNode {
  /** Index in the `THORACOLUMBOSACRAL_VERTEBRAE` scheme. */
  index: number
  plate: SchmorlPlate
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

/** Every severity with picked vertebrae becomes one comma-separated clause of a single sentence. */
export function endplateSclerosisDescription(notes: readonly EndplateSclerosisNote[]): string {
  const clauses = ENDPLATE_SCLEROSIS_SEVERITIES.flatMap((severity) => {
    const note = notes.find((candidate) => candidate.severity === severity)
    if (note === undefined || note.picked.length === 0) return []

    return [
      `${severity.toLocaleLowerCase('ru')} ${SCLEROSIS_NOUN}${levelsOf(note.picked).join(', ')}`
    ]
  })

  return `Отмечается ${clauses.join(', ')}.`
}

const PLATE_GENITIVES: Record<SchmorlPlate, string> = {
  Верхняя: 'верхней',
  Нижняя: 'нижней'
}

/** Both plates of one vertebra read as one plural item: `верхней и нижней … пластинок`. */
function schmorlItemOf(index: number, plates: readonly SchmorlPlate[]): string {
  const vertebra = THORACOLUMBOSACRAL_VERTEBRAE[index].label

  if (plates.length > 1) {
    return `верхней и нижней замыкательных пластинок тела ${vertebra} позвонка`
  }

  return `${PLATE_GENITIVES[plates[0]]} замыкательной пластинки тела ${vertebra} позвонка`
}

/** One vertebra becomes one item of the sentence, laid out in the order of the scheme. */
export function schmorlNodesDescription(nodes: readonly SchmorlNode[]): string {
  const items = THORACOLUMBOSACRAL_VERTEBRAE.flatMap((_, index): string[] => {
    const plates = SCHMORL_PLATES.filter((plate) =>
      nodes.some((node) => node.index === index && node.plate === plate)
    )

    return plates.length === 0 ? [] : [schmorlItemOf(index, plates)]
  })

  return items.length === 1
    ? `Определяется локальное полуовальное вдавление (узел Шморля) ${items[0]}.`
    : `Определяются локальные полуовальные вдавления (узлы Шморля) ${items.join(', ')}.`
}

/** Sclerosis comes first, then the nodes; the norm stands in when neither is described. */
export function endplateDescription(
  sclerosis: readonly EndplateSclerosisNote[],
  nodes: readonly SchmorlNode[]
): string {
  const sclerosisText = sclerosis.some((note) => note.picked.length > 0)
    ? endplateSclerosisDescription(sclerosis)
    : undefined
  const nodesText = nodes.length === 0 ? undefined : schmorlNodesDescription(nodes)

  if (sclerosisText !== undefined && nodesText !== undefined) {
    return `${sclerosisText} ${nodesText}`
  }

  return sclerosisText ?? nodesText ?? ENDPLATE_NORMAL_DESCRIPTION
}
