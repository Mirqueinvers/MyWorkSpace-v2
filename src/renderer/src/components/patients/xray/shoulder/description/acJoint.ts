export const AC_JOINT_CONGRUENCE_OPTIONS = ['Не изменена', 'Нарушена'] as const
export const AC_JOINT_SPACE_OPTIONS = [
  'Не сужена',
  'Незначительно сужена',
  'Умеренно сужена',
  'Выраженно сужена',
  'Резко сужена'
] as const
export const AC_JOINT_SURFACE_OPTIONS = [
  'Не изменены',
  'Незначительно склерозированы',
  'Умеренно склерозированы',
  'Выраженно склерозированы'
] as const
export const AC_JOINT_OSTEOPHYTE_OPTIONS = [
  'Верхний край ключицы',
  'Нижний край ключицы',
  'Верхний край акромиона',
  'Нижний край акромиона'
] as const
export const AC_JOINT_CYST_OPTIONS = ['Акромиона', 'Акромиального конца ключицы'] as const

export type AcJointCongruence = (typeof AC_JOINT_CONGRUENCE_OPTIONS)[number]
export type AcJointSpace = (typeof AC_JOINT_SPACE_OPTIONS)[number]
export type AcJointSurface = (typeof AC_JOINT_SURFACE_OPTIONS)[number]
export type AcJointOsteophyte = (typeof AC_JOINT_OSTEOPHYTE_OPTIONS)[number]
export type AcJointCyst = (typeof AC_JOINT_CYST_OPTIONS)[number]

export type AcJointSide = 'right' | 'left'

// The picks the window opens on: together they read as the norm, so they double as its wording.
export const AC_JOINT_DEFAULT_CONGRUENCE: AcJointCongruence = 'Не изменена'
export const AC_JOINT_DEFAULT_SPACE: AcJointSpace = 'Не сужена'
export const AC_JOINT_DEFAULT_SURFACE: AcJointSurface = 'Не изменены'

export const NO_AC_JOINT_OSTEOPHYTES: readonly AcJointOsteophyte[] = []
export const NO_AC_JOINT_CYSTS: readonly AcJointCyst[] = []

export interface AcJointSideCharacteristics {
  congruence: AcJointCongruence
  jointSpace: AcJointSpace
  surface: AcJointSurface
  /** Both edges of both bones can carry osteophytes, so this is a set of picks; empty means none. */
  osteophytes: readonly AcJointOsteophyte[]
  cysts: readonly AcJointCyst[]
}

export type AcJointMarks = Record<AcJointSide, AcJointSideCharacteristics>

export const AC_JOINT_INITIAL_MARKS: AcJointMarks = {
  right: {
    congruence: AC_JOINT_DEFAULT_CONGRUENCE,
    jointSpace: AC_JOINT_DEFAULT_SPACE,
    surface: AC_JOINT_DEFAULT_SURFACE,
    osteophytes: NO_AC_JOINT_OSTEOPHYTES,
    cysts: NO_AC_JOINT_CYSTS
  },
  left: {
    congruence: AC_JOINT_DEFAULT_CONGRUENCE,
    jointSpace: AC_JOINT_DEFAULT_SPACE,
    surface: AC_JOINT_DEFAULT_SURFACE,
    osteophytes: NO_AC_JOINT_OSTEOPHYTES,
    cysts: NO_AC_JOINT_CYSTS
  }
}

export const AC_JOINT_NORMAL_DESCRIPTION = 'Акромиально-ключичные суставы без особенностей.'

const AC_JOINT_SIDE_LABELS: Record<AcJointSide, string> = {
  right: 'Правый акромиально-ключичный сустав',
  left: 'Левый акромиально-ключичный сустав'
}

const AC_JOINT_SIDES: readonly AcJointSide[] = ['right', 'left']

const AC_JOINT_CONGRUENCE_CLAUSES: Record<AcJointCongruence, string> = {
  'Не изменена': 'конгруэнтность не нарушена',
  Нарушена: 'конгруэнтность нарушена'
}

const AC_JOINT_SPACE_CLAUSES: Record<AcJointSpace, string> = {
  'Не сужена': 'суставная щель не сужена',
  'Незначительно сужена': 'суставная щель незначительно сужена',
  'Умеренно сужена': 'суставная щель умеренно сужена',
  'Выраженно сужена': 'суставная щель выраженно сужена',
  'Резко сужена': 'суставная щель резко сужена'
}

const AC_JOINT_SURFACE_CLAUSES: Record<AcJointSurface, string> = {
  'Не изменены': 'суставные поверхности не изменены',
  'Незначительно склерозированы':
    'определяется незначительный субхондральный склероз суставных поверхностей',
  'Умеренно склерозированы': 'определяется умеренный субхондральный склероз суставных поверхностей',
  'Выраженно склерозированы':
    'определяется выраженный субхондральный склероз суставных поверхностей'
}

const AC_JOINT_OSTEOPHYTE_EDGES: Record<AcJointOsteophyte, string> = {
  'Верхний край ключицы': 'верхнему краю ключицы',
  'Нижний край ключицы': 'нижнему краю ключицы',
  'Верхний край акромиона': 'верхнему краю акромиона',
  'Нижний край акромиона': 'нижнему краю акромиона'
}

const AC_JOINT_CYST_PLACES: Record<AcJointCyst, string> = {
  Акромиона: 'акромиона',
  'Акромиального конца ключицы': 'акромиального конца ключицы'
}

const acJointOsteophytePart = (osteophytes: readonly AcJointOsteophyte[]): string | null => {
  const picked = AC_JOINT_OSTEOPHYTE_OPTIONS.filter((option) => osteophytes.includes(option))
  if (picked.length === 0) return null

  const edges = picked.map((option) => AC_JOINT_OSTEOPHYTE_EDGES[option]).join(' и ')
  return `краевые остеофиты по ${edges}`
}

const acJointCystPart = (cysts: readonly AcJointCyst[]): string | null => {
  const picked = AC_JOINT_CYST_OPTIONS.filter((option) => cysts.includes(option))
  if (picked.length === 0) return null

  const places = picked.map((option) => AC_JOINT_CYST_PLACES[option]).join(' и ')
  return `кисты ${places}`
}

const isAcJointNorm = (characteristics: AcJointSideCharacteristics): boolean =>
  characteristics.congruence === AC_JOINT_DEFAULT_CONGRUENCE &&
  characteristics.jointSpace === AC_JOINT_DEFAULT_SPACE &&
  characteristics.surface === AC_JOINT_DEFAULT_SURFACE &&
  characteristics.osteophytes.length === 0 &&
  characteristics.cysts.length === 0

/** One sentence per joint: the clauses after the colon stay lowercase, like the picks themselves. */
function acJointSideSentence(
  side: AcJointSide,
  characteristics: AcJointSideCharacteristics
): string {
  if (isAcJointNorm(characteristics)) return `${AC_JOINT_SIDE_LABELS[side]} без особенностей.`

  const clauses = [
    AC_JOINT_CONGRUENCE_CLAUSES[characteristics.congruence],
    AC_JOINT_SPACE_CLAUSES[characteristics.jointSpace],
    AC_JOINT_SURFACE_CLAUSES[characteristics.surface]
  ]

  const osteophytes = acJointOsteophytePart(characteristics.osteophytes)
  const cysts = acJointCystPart(characteristics.cysts)
  const findings = [osteophytes, cysts].filter((part): part is string => part !== null)
  if (findings.length > 0) clauses.push(`определяются ${findings.join(', ')}`)

  return `${AC_JOINT_SIDE_LABELS[side]}: ${clauses.join(', ')}.`
}

// Each joint reads on its own line: the two sides are separate statements, not one paragraph.
export function acJointDescription(marks: AcJointMarks): string {
  if (AC_JOINT_SIDES.every((side) => isAcJointNorm(marks[side]))) {
    return AC_JOINT_NORMAL_DESCRIPTION
  }

  return AC_JOINT_SIDES.map((side) => acJointSideSentence(side, marks[side])).join('\n')
}
