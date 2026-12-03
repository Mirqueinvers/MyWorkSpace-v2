import {
  JOINT_SPACE_ADVERBS,
  osteophytePhrase,
  sclerosisPhrase,
  type FootFirstMtpOsteophyteSize
} from './firstMtp'
import type {
  TalonavicularJointSpaceGrade,
  TalonavicularNotes,
  TalonavicularOsteophyteSize,
  TalonavicularSurfaceGrade
} from './talonavicular'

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
  'На представленных рентгенограммах костно-травматических и деструктивных изменений не выявлено. ' +
  'Соотношение костей предплюсны и плюсны правильное.'

const JOINT_SPACE_NORMAL =
  'Суставные щели в таранно-ладьевидных и других суставах предплюсны прослеживаются отчетливо, не сужены.'

const SURFACES_NORMAL = 'Замыкательные пластинки четкие, ровные'

const OSTEOPHYTES_NORMAL = 'краевых костных разрастаний не выявлено'

const OSTEOPHYTES_NORMAL_SENTENCE = 'Краевых костных разрастаний не выявлено.'

const SIDE_GENITIVES: Record<FlatfootSide, string> = { right: 'правой', left: 'левой' }

/** The talonavicular joint speaks without millimetres, so the three window sizes map onto the joint scale. */
const OSTEOPHYTE_SIZES: Record<TalonavicularOsteophyteSize, FootFirstMtpOsteophyteSize> = {
  Мелкие: 'Мелкие (до 0.5 мм)',
  Умеренные: 'Умеренные (до 1-1.5 мм)',
  Массивные: 'Массивные, деформирующие (3 мм и более)'
}

type PlaceCase = 'genitive' | 'prepositional'

const JOINT_NAMES: Record<PlaceCase, { one: string; many: string }> = {
  genitive: { one: 'таранно-ладьевидного сустава', many: 'таранно-ладьевидных суставов' },
  prepositional: { one: 'таранно-ладьевидном суставе', many: 'таранно-ладьевидных суставах' }
}

/** `таранно-ладьевидного сустава правой стопы`, `таранно-ладьевидных суставов обеих стоп`. */
const jointPlace = (sides: readonly FlatfootSide[], placeCase: PlaceCase): string => {
  const bothFeet = sides.length === FLATFOOT_SIDES.length
  const names = JOINT_NAMES[placeCase]
  const feet = bothFeet ? 'обеих стоп' : `${SIDE_GENITIVES[sides[0]]} стопы`

  return `${bothFeet ? names.many : names.one} ${feet}`
}

const jointSpaceSentence = (
  sides: readonly FlatfootSide[],
  grade: TalonavicularJointSpaceGrade
): string =>
  `Суставные щели в ${jointPlace(sides, 'prepositional')} ${JOINT_SPACE_ADVERBS[grade]} сужены.`

const surfacesSentence = (
  sides: readonly FlatfootSide[],
  grade: TalonavicularSurfaceGrade
): string => `Определяется ${sclerosisPhrase(grade)} ${jointPlace(sides, 'genitive')}.`

const osteophytesSentence = (
  sides: readonly FlatfootSide[],
  size: TalonavicularOsteophyteSize
): string =>
  `По краям суставных поверхностей ${jointPlace(sides, 'genitive')} ` +
  `определяются ${osteophytePhrase(OSTEOPHYTE_SIZES[size])}.`

/** The sides holding the same pick, merged: the same finding of both feet reads as one place. */
function clauseSides<Value>(
  values: FlatfootValues,
  pick: (foot: FlatfootFootValues) => Value | null
): Map<Value, FlatfootSide[]> {
  const groups = new Map<Value, FlatfootSide[]>()

  for (const side of FLATFOOT_SIDES) {
    const value = pick(values[side])
    if (value === null) continue

    const sides = groups.get(value)
    if (sides === undefined) groups.set(value, [side])
    else sides.push(side)
  }

  return groups
}

function clauseSentences<Value>(
  groups: Map<Value, FlatfootSide[]>,
  sentence: (sides: readonly FlatfootSide[], value: Value) => string
): string[] {
  return [...groups.entries()].map(([value, sides]) => sentence(sides, value))
}

const measureText = (value: number): string => String(value).replace('.', ',')

function footLine(foot: FlatfootFootValues): string | null {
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

function jointSentences(values: FlatfootValues): string[] {
  const jointSpace = clauseSides(values, (foot) => foot.jointSpace)
  const surfaces = clauseSides(values, (foot) => foot.surfaces)
  const osteophytes = clauseSides(values, (foot) => foot.osteophytes)

  const sentences =
    jointSpace.size === 0 ? [JOINT_SPACE_NORMAL] : clauseSentences(jointSpace, jointSpaceSentence)

  if (surfaces.size === 0 && osteophytes.size === 0) {
    sentences.push(`${SURFACES_NORMAL}, ${OSTEOPHYTES_NORMAL}.`)

    return sentences
  }

  sentences.push(
    ...(surfaces.size === 0
      ? [`${SURFACES_NORMAL}.`]
      : clauseSentences(surfaces, surfacesSentence)),
    ...(osteophytes.size === 0
      ? [OSTEOPHYTES_NORMAL_SENTENCE]
      : clauseSentences(osteophytes, osteophytesSentence))
  )

  return sentences
}

export function flatfootDescription(values: FlatfootValues): string {
  const footLines = FLATFOOT_SIDES.flatMap((side) => {
    const line = footLine(values[side])

    return line === null ? [] : [`${FLATFOOT_SIDE_LABELS[side]}: ${line}`]
  })

  // One line per foot, the hindfoot findings sharing the closing line of the block.
  return [INTRO_TEXT, ...footLines, jointSentences(values).join(' ')].join('\n')
}
