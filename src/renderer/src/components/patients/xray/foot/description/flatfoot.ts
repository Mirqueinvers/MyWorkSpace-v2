import { JOINT_SPACE_ADVERBS, sclerosisPhrase } from './firstMtp'
import type { TalonavicularNotes, TalonavicularOsteophyteSize } from './talonavicular'

export const FLATFOOT_SIDES = ['right', 'left'] as const

export type FlatfootSide = (typeof FLATFOOT_SIDES)[number]

export const FLATFOOT_SIDE_LABELS: Record<FlatfootSide, string> = {
  right: 'Правая стопа',
  left: 'Левая стопа'
}

export const FLATFOOT_DEGREES = ['normal', 'first', 'second', 'third'] as const

export type FlatfootDegree = (typeof FLATFOOT_DEGREES)[number]

export const FLATFOOT_DEGREE_LABELS: Record<FlatfootDegree, string> = {
  normal: 'Норма',
  first: 'I степень',
  second: 'II степень',
  third: 'III степень'
}

export const FLATFOOT_DEGREE_SENTENCES: Record<FlatfootDegree, string> = {
  normal: 'Соответствует норме.',
  first: 'Соответствует I степени плоскостопия.',
  second: 'Соответствует II степени плоскостопия.',
  third: 'Соответствует III степени плоскостопия.'
}

export interface FlatfootDegreeRow {
  degree: FlatfootDegree
  angleRange: string
  heightRange: string
}

// The radiology reference table: the arch angle (УСС) and the arch height (ВСС) are rated separately,
// so every row carries the range of both.
export const FLATFOOT_DEGREE_ROWS: readonly FlatfootDegreeRow[] = [
  { degree: 'normal', angleRange: '125–130°', heightRange: '> 35 мм (36–39 мм)' },
  { degree: 'first', angleRange: '131–140°', heightRange: '25–35 мм' },
  { degree: 'second', angleRange: '141–155°', heightRange: '17–24 мм' },
  { degree: 'third', angleRange: '> 155°', heightRange: '< 17 мм' }
]

const NORMAL_MAX_ANGLE = 130
const FIRST_MAX_ANGLE = 140
const SECOND_MAX_ANGLE = 155

const NORMAL_MIN_HEIGHT = 35
const FIRST_MIN_HEIGHT = 25
const SECOND_MIN_HEIGHT = 17

/** What one foot of the window holds: the two measurements as typed plus the hindfoot picks. */
export interface FlatfootFootValues extends TalonavicularNotes {
  angle: string
  height: string
}

type FlatfootValues = Record<FlatfootSide, FlatfootFootValues>

const measurement = (raw: string): number | null => {
  const value = Number.parseFloat(raw)
  return Number.isFinite(value) ? value : null
}

export function flatfootDegreeByAngle(raw: string): FlatfootDegree | null {
  const angle = measurement(raw)
  if (angle === null) return null
  if (angle <= NORMAL_MAX_ANGLE) return 'normal'
  if (angle <= FIRST_MAX_ANGLE) return 'first'
  if (angle <= SECOND_MAX_ANGLE) return 'second'
  return 'third'
}

export function flatfootDegreeByHeight(raw: string): FlatfootDegree | null {
  const height = measurement(raw)
  if (height === null) return null
  if (height > NORMAL_MIN_HEIGHT) return 'normal'
  if (height >= FIRST_MIN_HEIGHT) return 'first'
  if (height >= SECOND_MIN_HEIGHT) return 'second'
  return 'third'
}

const INTRO_TEXT =
  'На представленных рентгенограммах обеих стоп, выполненных в боковой проекции, костно-травматических и деструктивных изменений не выявлено. ' +
  'Соотношение костей предплюсны и плюсны правильное.'

const NORMAL_JOINT_LINE =
  'Суставные щели в таранно-ладьевидных и других суставах предплюсны прослеживаются отчетливо, ' +
  'не сужены. Суставные поверхности четкие, ровные, краевых костных разрастаний не выявлено.'

const OSTEOPHYTE_ADJECTIVES: Record<TalonavicularOsteophyteSize, { one: string; many: string }> = {
  Мелкие: { one: 'мелкий', many: 'мелкие' },
  Умеренные: { one: 'умеренный', many: 'умеренные' },
  Массивные: { one: 'массивный', many: 'массивные' }
}

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1)

const measureText = (value: number): string => String(value).replace('.', ',')

function measurementLine(foot: FlatfootFootValues): string | null {
  const angle = measurement(foot.angle)
  const height = measurement(foot.height)
  const parts: string[] = []

  if (angle !== null) parts.push(`угол продольного свода составляет ${measureText(angle)}°`)
  if (height !== null) parts.push(`высота продольного свода — ${measureText(height)} мм`)
  if (parts.length === 0) return null

  // The parenthetical rates the arch by its angle alone, as the reference table does.
  const degree = flatfootDegreeByAngle(foot.angle)
  const rated = degree === null ? '' : ` (${FLATFOOT_DEGREE_SENTENCES[degree]})`

  return `${parts.join(', ')}.${rated}`
}

const measuredLines = (values: FlatfootValues): string[] =>
  FLATFOOT_SIDES.flatMap((side) => {
    const line = measurementLine(values[side])

    return line === null ? [] : [`${FLATFOOT_SIDE_LABELS[side]}: ${line}`]
  })

/** The finding of one foot reads in the singular; the same finding of both feet, in the plural. */
function jointClauses(foot: FlatfootFootValues, bothFeet: boolean): string[] {
  const clauses: string[] = []

  if (foot.jointSpace !== null) {
    const adverb = JOINT_SPACE_ADVERBS[foot.jointSpace]
    clauses.push(
      bothFeet
        ? `суставные щели таранно-ладьевидных суставов обеих стоп ${adverb} сужены`
        : `суставная щель таранно-ладьевидного сустава ${adverb} сужена`
    )
  }

  if (foot.surfaces !== null) clauses.push(`определяется ${sclerosisPhrase(foot.surfaces)}`)

  if (foot.osteophytes !== null) {
    const size = OSTEOPHYTE_ADJECTIVES[foot.osteophytes]
    clauses.push(
      bothFeet
        ? `по тыльному краю ладьевидных костей определяются ${size.many} краевые остеофиты`
        : `по тыльному краю ладьевидной кости определяется ${size.one} краевой остеофит`
    )
  }

  return clauses
}

function jointLine(foot: FlatfootFootValues, bothFeet: boolean): string | null {
  const clauses = jointClauses(foot, bothFeet)

  return clauses.length === 0 ? null : `${capitalize(clauses.join(', '))}.`
}

const hasJointPicks = (foot: FlatfootFootValues): boolean =>
  foot.jointSpace !== null || foot.surfaces !== null || foot.osteophytes !== null

/** Both feet marked the same way: their findings read as one sentence about both feet. */
const isSymmetric = (values: FlatfootValues): boolean =>
  hasJointPicks(values.right) &&
  values.right.jointSpace === values.left.jointSpace &&
  values.right.surfaces === values.left.surfaces &&
  values.right.osteophytes === values.left.osteophytes

export function flatfootDescription(values: FlatfootValues): string {
  if (isSymmetric(values)) {
    return [INTRO_TEXT, ...measuredLines(values), jointLine(values.right, true)]
      .filter((line) => line !== null)
      .join('\n')
  }

  // An asymmetric finding belongs to its own foot, so it follows that foot's measurements.
  const lines: string[] = [INTRO_TEXT]

  for (const side of FLATFOOT_SIDES) {
    const foot = values[side]
    const measured = measurementLine(foot)
    const joint = jointLine(foot, false)

    if (measured !== null) lines.push(`${FLATFOOT_SIDE_LABELS[side]}: ${measured}`)

    if (joint === null) continue
    if (measured === null) lines.push(`${FLATFOOT_SIDE_LABELS[side]}: ${lowerFirst(joint)}`)
    else lines.push(joint)
  }

  if (!hasJointPicks(values.right) && !hasJointPicks(values.left)) lines.push(NORMAL_JOINT_LINE)

  return lines.join('\n')
}
