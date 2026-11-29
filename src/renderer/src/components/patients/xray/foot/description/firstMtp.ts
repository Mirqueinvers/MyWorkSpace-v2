export const FOOT_FIRST_MTP_SIDES = ['right', 'left'] as const

export type FootFirstMtpSide = (typeof FOOT_FIRST_MTP_SIDES)[number]

export const FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Резко'
] as const

export type FootFirstMtpJointSpaceGrade = (typeof FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS)[number]

const JOINT_SPACE_ADVERBS: Record<FootFirstMtpJointSpaceGrade, string> = {
  Незначительно: 'незначительно',
  Умеренно: 'умеренно',
  Выраженно: 'выраженно',
  Резко: 'резко'
}

export const FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Эрозии'
] as const

export type FootFirstMtpJointSurfaceGrade = (typeof FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS)[number]

type SclerosisGrade = Exclude<FootFirstMtpJointSurfaceGrade, 'Эрозии'>

const SCLEROSIS_ADJECTIVES: Record<SclerosisGrade, string> = {
  Незначительно: 'незначительный',
  Умеренно: 'умеренный',
  Выраженно: 'выраженный'
}

/** Genitive forms for `на фоне … субхондрального склероза`. */
const SCLEROSIS_GENITIVES: Record<SclerosisGrade, string> = {
  Незначительно: 'незначительного',
  Умеренно: 'умеренного',
  Выраженно: 'выраженного'
}

export const FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS = [
  'Мелкие (до 0.5 мм)',
  'Умеренные (до 1-1.5 мм)',
  'Крупные (до 2-2.5 мм)',
  'Массивные, деформирующие (3 мм и более)'
] as const

export type FootFirstMtpOsteophyteSize = (typeof FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS)[number]

const OSTEOPHYTE_SIZE_LABELS: Record<FootFirstMtpOsteophyteSize, string> = {
  'Мелкие (до 0.5 мм)': 'мелкие (до 0,5 мм)',
  'Умеренные (до 1-1.5 мм)': 'умеренные (до 1–1,5 мм)',
  'Крупные (до 2-2.5 мм)': 'крупные (до 2–2,5 мм)',
  'Массивные, деформирующие (3 мм и более)': 'массивные, деформирующие (3 мм и более)'
}

export const FOOT_FIRST_MTP_CYST_OPTIONS = [
  'Мелкие (до 2 мм)',
  'Средние (2-3 мм)',
  'Крупные (более 3 мм)'
] as const

export type FootFirstMtpCystSize = (typeof FOOT_FIRST_MTP_CYST_OPTIONS)[number]

const CYST_SIZE_LABELS: Record<FootFirstMtpCystSize, string> = {
  'Мелкие (до 2 мм)': 'мелкие (до 2 мм)',
  'Средние (2-3 мм)': 'средние (2–3 мм)',
  'Крупные (более 3 мм)': 'крупные (более 3 мм)'
}

export const FOOT_FIRST_MTP_DEVIATION_DIRECTIONS = ['Вальгусная', 'Варусная'] as const

export type FootFirstMtpDeviationDirection = (typeof FOOT_FIRST_MTP_DEVIATION_DIRECTIONS)[number]

const DEVIATION_DIRECTION_LABELS: Record<FootFirstMtpDeviationDirection, string> = {
  Вальгусная: 'вальгусная',
  Варусная: 'варусная'
}

export const FOOT_FIRST_MTP_DEVIATION_DEGREES = ['Легкая', 'Умеренная', 'Выраженная'] as const

export type FootFirstMtpDeviationDegree = (typeof FOOT_FIRST_MTP_DEVIATION_DEGREES)[number]

const DEVIATION_DEGREE_LABELS: Record<FootFirstMtpDeviationDegree, string> = {
  Легкая: 'легкая',
  Умеренная: 'умеренная',
  Выраженная: 'выраженная'
}

export interface FootFirstMtpJointSpaceNote {
  side: FootFirstMtpSide
  grade: FootFirstMtpJointSpaceGrade
}

export interface FootFirstMtpJointSurfaceNote {
  side: FootFirstMtpSide
  grade: FootFirstMtpJointSurfaceGrade
}

export interface FootFirstMtpOsteophyteNote {
  side: FootFirstMtpSide
  size: FootFirstMtpOsteophyteSize
}

export interface FootFirstMtpCystNote {
  side: FootFirstMtpSide
  size: FootFirstMtpCystSize
}

export interface FootFirstMtpDeviationNote {
  side: FootFirstMtpSide
  direction: FootFirstMtpDeviationDirection | null
  degree: FootFirstMtpDeviationDegree | null
}

export interface FootFirstMtpNotes {
  jointSpace: readonly FootFirstMtpJointSpaceNote[]
  jointSurfaces: readonly FootFirstMtpJointSurfaceNote[]
  osteophytes: readonly FootFirstMtpOsteophyteNote[]
  cysts: readonly FootFirstMtpCystNote[]
  deviations: readonly FootFirstMtpDeviationNote[]
}

/** One joint per foot, so the heading names both of them and the block speaks about a side. */
const LEVEL_LABEL = 'Плюсне-фаланговые суставы I пальцев'

const LEVEL_NORMAL_DESCRIPTION =
  `${LEVEL_LABEL}: суставные щели равномерной высоты, не сужены. ` +
  'Замыкательные пластинки не изменены.'

const SIDE_ADVERBS: Record<FootFirstMtpSide, string> = { right: 'справа', left: 'слева' }

const NO_FINDINGS = 'без рентгенологических изменений'

const jointSpacePhrase = (grade: FootFirstMtpJointSpaceGrade): string =>
  `суставная щель ${JOINT_SPACE_ADVERBS[grade]} неравномерно сужена`

const onSide = <Note extends { side: FootFirstMtpSide }>(
  notes: readonly Note[],
  side: FootFirstMtpSide
): readonly Note[] => notes.filter((note) => note.side === side)

/**
 * «Эрозии» is not a sclerosis degree: it is described as an addition to the sclerosis, the background
 * being the highest degree marked on that side (severe when no degree is picked at all).
 */
const jointSurfacePhrase = (
  note: FootFirstMtpJointSurfaceNote,
  sideNotes: readonly FootFirstMtpJointSurfaceNote[]
): string => {
  if (note.grade !== 'Эрозии') {
    return `${SCLEROSIS_ADJECTIVES[note.grade]} субхондральный склероз замыкательных пластинок`
  }

  const grades = FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS.filter(
    (option): option is SclerosisGrade =>
      option !== 'Эрозии' && sideNotes.some((picked) => picked.grade === option)
  )

  return (
    'центральная субхондральная эрозия с деформацией суставной поверхности на фоне ' +
    `${SCLEROSIS_GENITIVES[grades[grades.length - 1] ?? 'Выраженно']} субхондрального склероза`
  )
}

const deviationPhrase = (note: FootFirstMtpDeviationNote): string => {
  const labels = [
    note.degree === null ? null : DEVIATION_DEGREE_LABELS[note.degree],
    note.direction === null ? null : DEVIATION_DIRECTION_LABELS[note.direction]
  ].filter((label) => label !== null)

  return `${labels.join(' ')} девиация основной фаланги`
}

interface SideFinding {
  text: string
  plural: boolean
}

/** `суставная щель умеренно неравномерно сужена, определяются …`; empty for a side nothing marks. */
const sideBody = (notes: FootFirstMtpNotes, side: FootFirstMtpSide): string => {
  const jointSpace = onSide(notes.jointSpace, side)
    .map((note) => jointSpacePhrase(note.grade))
    .join(', ')

  const surfaces = onSide(notes.jointSurfaces, side)

  const findings: SideFinding[] = [
    ...surfaces.map((note) => ({
      text: jointSurfacePhrase(note, surfaces),
      plural: false
    })),
    ...onSide(notes.osteophytes, side).map((note) => ({
      text: `${OSTEOPHYTE_SIZE_LABELS[note.size]} краевые остеофиты`,
      plural: true
    })),
    ...onSide(notes.cysts, side).map((note) => ({
      text:
        `${CYST_SIZE_LABELS[note.size]} субхондральные очаги кистовидной перестройки ` +
        'в головке плюсневой кости',
      plural: true
    })),
    ...onSide(notes.deviations, side)
      .filter((note) => note.direction !== null || note.degree !== null)
      .map((note) => ({ text: deviationPhrase(note), plural: false }))
  ]

  const findingsText =
    findings.length === 0
      ? ''
      : `${findings.length > 1 || findings[0].plural ? 'определяются' : 'определяется'} ` +
        findings.map((finding) => finding.text).join(', ')

  return [jointSpace, findingsText].filter((part) => part !== '').join(', ')
}

export function footFirstMtpDescription(notes: FootFirstMtpNotes): string {
  const marked =
    notes.jointSpace.length +
      notes.jointSurfaces.length +
      notes.osteophytes.length +
      notes.cysts.length +
      notes.deviations.length >
    0
  if (!marked) return LEVEL_NORMAL_DESCRIPTION

  const bodies = FOOT_FIRST_MTP_SIDES.map((side) => sideBody(notes, side))

  // The two sides reading alike are named once: `справа и слева суставная щель …`.
  const sideParts =
    bodies[0] === bodies[1] && bodies[0] !== ''
      ? [`${SIDE_ADVERBS.right} и ${SIDE_ADVERBS.left} ${bodies[0]}`]
      : FOOT_FIRST_MTP_SIDES.map((side, index) => {
          const body = bodies[index]

          return body === ''
            ? `${SIDE_ADVERBS[side]} — ${NO_FINDINGS}`
            : `${SIDE_ADVERBS[side]} ${body}`
        })

  return `${LEVEL_LABEL}: ${sideParts.join('; ')}.`
}
