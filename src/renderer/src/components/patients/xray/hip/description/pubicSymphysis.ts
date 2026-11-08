export const PUBIC_SYMPHYSIS_SYMMETRY_OPTIONS = ['Симметрично', 'Асимметрично'] as const
export const PUBIC_SYMPHYSIS_JOINT_SPACE_OPTIONS = [
  'Равномерной высоты',
  'Расширена',
  'Незначительно сужена',
  'Умеренно сужена',
  'Выраженно сужена'
] as const
export const PUBIC_SYMPHYSIS_SURFACE_OPTIONS = [
  'Не изменены',
  'Незначительно склерозированы',
  'Умеренно склерозированы',
  'Выраженно склерозированы'
] as const
export const PUBIC_SYMPHYSIS_OSTEOPHYTE_OPTIONS = ['По верхнему краю', 'По нижнему краю'] as const

export type PubicSymphysisSymmetry = (typeof PUBIC_SYMPHYSIS_SYMMETRY_OPTIONS)[number]
export type PubicSymphysisJointSpace = (typeof PUBIC_SYMPHYSIS_JOINT_SPACE_OPTIONS)[number]
export type PubicSymphysisSurface = (typeof PUBIC_SYMPHYSIS_SURFACE_OPTIONS)[number]
export type PubicSymphysisOsteophyteEdge = (typeof PUBIC_SYMPHYSIS_OSTEOPHYTE_OPTIONS)[number]

// The picks the window opens on: together they read as the norm, so they double as its wording.
export const PUBIC_SYMPHYSIS_DEFAULT_SYMMETRY: PubicSymphysisSymmetry = 'Симметрично'
export const PUBIC_SYMPHYSIS_DEFAULT_JOINT_SPACE: PubicSymphysisJointSpace = 'Равномерной высоты'
export const PUBIC_SYMPHYSIS_DEFAULT_SURFACE: PubicSymphysisSurface = 'Не изменены'

export const PUBIC_SYMPHYSIS_NORMAL_DESCRIPTION = 'Лонное сочленение без особенностей.'

export interface PubicSymphysisCharacteristics {
  symmetry: PubicSymphysisSymmetry
  jointSpace: PubicSymphysisJointSpace
  surface: PubicSymphysisSurface
  /** Both edges can carry osteophytes, so this is a set of picks; empty means none. */
  osteophyteEdges: readonly PubicSymphysisOsteophyteEdge[]
}

const PUBIC_SYMPHYSIS_SYMMETRY_LABELS: Record<PubicSymphysisSymmetry, string> = {
  Симметрично: 'симметрично',
  Асимметрично: 'асимметрично'
}

const PUBIC_SYMPHYSIS_JOINT_SPACE_LABELS: Record<PubicSymphysisJointSpace, string> = {
  'Равномерной высоты': 'суставная щель равномерной высоты',
  Расширена: 'суставная щель расширена',
  'Незначительно сужена': 'суставная щель незначительно сужена',
  'Умеренно сужена': 'суставная щель умеренно сужена',
  'Выраженно сужена': 'суставная щель выраженно сужена'
}

// The sclerosis degrees read as the adjective of the "субхондральный склероз" clause; null keeps the
// neutral wording of the norm.
const PUBIC_SYMPHYSIS_SCLEROSIS_DEGREES: Record<PubicSymphysisSurface, string | null> = {
  'Не изменены': null,
  'Незначительно склерозированы': 'незначительный',
  'Умеренно склерозированы': 'умеренный',
  'Выраженно склерозированы': 'выраженный'
}

const PUBIC_SYMPHYSIS_EDGE_PHRASES: Record<PubicSymphysisOsteophyteEdge, string> = {
  'По верхнему краю': 'по верхнему краю',
  'По нижнему краю': 'по нижнему краю'
}

const PUBIC_SYMPHYSIS_BOTH_EDGES_PHRASE = 'по верхнему и нижнему краям'

function pubicSymphysisSurfaceClause(surface: PubicSymphysisSurface): string {
  const degree = PUBIC_SYMPHYSIS_SCLEROSIS_DEGREES[surface]
  if (degree === null) return 'суставные поверхности не изменены'
  return `отмечается ${degree} субхондральный склероз суставных поверхностей`
}

function pubicSymphysisOsteophyteClause(
  edges: readonly PubicSymphysisOsteophyteEdge[]
): string | null {
  if (edges.length === 0) return null

  const place =
    edges.length === PUBIC_SYMPHYSIS_OSTEOPHYTE_OPTIONS.length
      ? PUBIC_SYMPHYSIS_BOTH_EDGES_PHRASE
      : PUBIC_SYMPHYSIS_EDGE_PHRASES[edges[0]]

  return `определяются краевые остеофиты ${place}`
}

export function pubicSymphysisDescription(characteristics: PubicSymphysisCharacteristics): string {
  const { symmetry, jointSpace, surface, osteophyteEdges } = characteristics

  const isNorm =
    symmetry === PUBIC_SYMPHYSIS_DEFAULT_SYMMETRY &&
    jointSpace === PUBIC_SYMPHYSIS_DEFAULT_JOINT_SPACE &&
    surface === PUBIC_SYMPHYSIS_DEFAULT_SURFACE &&
    osteophyteEdges.length === 0
  if (isNorm) return PUBIC_SYMPHYSIS_NORMAL_DESCRIPTION

  // One sentence of comma-separated clauses; only the opening clause names the joint.
  const clauses = [
    `Лонное сочленение ${PUBIC_SYMPHYSIS_SYMMETRY_LABELS[symmetry]}`,
    PUBIC_SYMPHYSIS_JOINT_SPACE_LABELS[jointSpace],
    pubicSymphysisSurfaceClause(surface)
  ]

  const osteophytes = pubicSymphysisOsteophyteClause(osteophyteEdges)
  if (osteophytes !== null) clauses.push(osteophytes)

  return `${clauses.join(', ')}.`
}
