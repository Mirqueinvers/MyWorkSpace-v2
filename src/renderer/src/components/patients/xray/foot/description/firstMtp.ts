export const FOOT_FIRST_MTP_SIDES = ['right', 'left'] as const

export type FootFirstMtpSide = (typeof FOOT_FIRST_MTP_SIDES)[number]

export const FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Резко'
] as const

export type FootFirstMtpJointSpaceGrade = (typeof FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS)[number]

export const JOINT_SPACE_ADVERBS: Record<FootFirstMtpJointSpaceGrade, string> = {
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

export type SclerosisGrade = Exclude<FootFirstMtpJointSurfaceGrade, 'Эрозии'>

export const SCLEROSIS_ADJECTIVES: Record<SclerosisGrade, string> = {
  Незначительно: 'незначительный',
  Умеренно: 'умеренный',
  Выраженно: 'выраженный'
}

export const FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS = [
  'Мелкие (до 0.5 мм)',
  'Умеренные (до 1-1.5 мм)',
  'Крупные (до 2-2.5 мм)',
  'Массивные, деформирующие (3 мм и более)'
] as const

export type FootFirstMtpOsteophyteSize = (typeof FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS)[number]

/** The short form the block speaks with: `мелкие краевые остеофиты`, no millimetres. */
export const OSTEOPHYTE_ADJECTIVES: Record<FootFirstMtpOsteophyteSize, string> = {
  'Мелкие (до 0.5 мм)': 'мелкие',
  'Умеренные (до 1-1.5 мм)': 'умеренные',
  'Крупные (до 2-2.5 мм)': 'крупные',
  'Массивные, деформирующие (3 мм и более)': 'массивные деформирующие'
}

export const FOOT_FIRST_MTP_CYST_OPTIONS = [
  'Мелкие (до 2 мм)',
  'Средние (2-3 мм)',
  'Крупные (более 3 мм)'
] as const

export type FootFirstMtpCystSize = (typeof FOOT_FIRST_MTP_CYST_OPTIONS)[number]

export const FOOT_FIRST_MTP_DEVIATION_DIRECTIONS = ['Вальгусная', 'Варусная'] as const

export type FootFirstMtpDeviationDirection = (typeof FOOT_FIRST_MTP_DEVIATION_DIRECTIONS)[number]

export const DEVIATION_DIRECTION_LABELS: Record<FootFirstMtpDeviationDirection, string> = {
  Вальгусная: 'вальгусная',
  Варусная: 'варусная'
}

export const FOOT_FIRST_MTP_DEVIATION_DEGREES = ['Легкая', 'Умеренная', 'Выраженная'] as const

export type FootFirstMtpDeviationDegree = (typeof FOOT_FIRST_MTP_DEVIATION_DEGREES)[number]

export const DEVIATION_DEGREE_LABELS: Record<FootFirstMtpDeviationDegree, string> = {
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

/** One joint per foot, so the heading names both of them and the block compares the sides. */
const LEVEL_LABEL = 'Плюснефаланговые суставы I пальцев'

const LEVEL_NORMAL_DESCRIPTION =
  `${LEVEL_LABEL}: суставные щели равномерной высоты, не сужены. ` +
  'Замыкательные пластинки не изменены.'

const SIDE_ADVERBS: Record<FootFirstMtpSide, string> = { right: 'справа', left: 'слева' }

/** Mid-sentence `справа` and the same words opening a sentence. */
const SIDE_STARTS: Record<FootFirstMtpSide, string> = { right: 'Справа', left: 'Слева' }

const NO_FINDINGS = 'без рентгенологических изменений'

export const EROSION_SINGULAR =
  'центральная субхондральная эрозия с деформацией суставной поверхности'

export const EROSION_PLURAL =
  'центральные субхондральные эрозии с деформацией суставных поверхностей'

const CYSTS_IN_HEADS = 'единичные субхондральные кисты в головках первых плюсневых костей'

/** What one side holds, in the shape the two templates read it. */
interface FootFirstMtpSideSigns {
  jointSpace: FootFirstMtpJointSpaceGrade | null
  sclerosis: SclerosisGrade | null
  erosion: boolean
  osteophytes: FootFirstMtpOsteophyteSize | null
  cysts: boolean
  direction: FootFirstMtpDeviationDirection | null
  degree: FootFirstMtpDeviationDegree | null
}

const sideSigns = (notes: FootFirstMtpNotes, side: FootFirstMtpSide): FootFirstMtpSideSigns => {
  const jointSpace = notes.jointSpace.find((note) => note.side === side)
  const surfaces = notes.jointSurfaces.filter((note) => note.side === side)
  const sclerosis = surfaces.find(
    (note): note is FootFirstMtpJointSurfaceNote & { grade: SclerosisGrade } =>
      note.grade !== 'Эрозии'
  )
  const deviation = notes.deviations.find((note) => note.side === side)

  return {
    jointSpace: jointSpace?.grade ?? null,
    sclerosis: sclerosis?.grade ?? null,
    erosion: surfaces.some((note) => note.grade === 'Эрозии'),
    osteophytes: notes.osteophytes.find((note) => note.side === side)?.size ?? null,
    cysts: notes.cysts.some((note) => note.side === side),
    direction: deviation?.direction ?? null,
    degree: deviation?.degree ?? null
  }
}

const hasSigns = (signs: FootFirstMtpSideSigns): boolean =>
  signs.jointSpace !== null ||
  signs.sclerosis !== null ||
  signs.erosion ||
  signs.osteophytes !== null ||
  signs.cysts ||
  signs.direction !== null ||
  signs.degree !== null

/** Cysts count as one sign whatever their size: the block names them without millimetres. */
const sameSigns = (right: FootFirstMtpSideSigns, left: FootFirstMtpSideSigns): boolean =>
  right.jointSpace === left.jointSpace &&
  right.sclerosis === left.sclerosis &&
  right.erosion === left.erosion &&
  right.osteophytes === left.osteophytes &&
  right.cysts === left.cysts &&
  right.direction === left.direction &&
  right.degree === left.degree

const pickedSide = <Value>(
  right: Value | null,
  left: Value | null
): { side: FootFirstMtpSide; value: Value } | null => {
  if (right !== null) return { side: 'right', value: right }
  if (left !== null) return { side: 'left', value: left }
  return null
}

/** One slot per side, so a side carries either a sclerosis degree or the erosions, never both. */
const surfaceKind = (signs: FootFirstMtpSideSigns): 'erosion' | SclerosisGrade | null =>
  signs.erosion ? 'erosion' : signs.sclerosis

export const sclerosisPhrase = (grade: SclerosisGrade): string =>
  `${SCLEROSIS_ADJECTIVES[grade]} субхондральный склероз замыкательных пластинок`

export const osteophytePhrase = (size: FootFirstMtpOsteophyteSize): string =>
  `${OSTEOPHYTE_ADJECTIVES[size]} краевые остеофиты`

/** `выраженная вальгусная`, `вальгусная` or `выраженная` — whatever the joint marks. */
export const deviationPhrase = (
  direction: FootFirstMtpDeviationDirection | null,
  degree: FootFirstMtpDeviationDegree | null
): string =>
  [
    degree === null ? null : DEVIATION_DEGREE_LABELS[degree],
    direction === null ? null : DEVIATION_DIRECTION_LABELS[direction]
  ]
    .filter((label) => label !== null)
    .join(' ')

const deviationWords = (signs: FootFirstMtpSideSigns): string =>
  deviationPhrase(signs.direction, signs.degree)

interface FootFirstMtpFinding {
  text: string
  plural: boolean
}

const joinWithAnd = (items: readonly string[]): string =>
  items.length <= 1
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} и ${items[items.length - 1]}`

/**
 * Both joints reading alike: one sentence names the side once (`с обеих сторон`), the findings follow
 * it as a single list — `… сужены; определяются умеренный склероз, мелкие остеофиты и кисты`.
 */
const symmetricDescription = (signs: FootFirstMtpSideSigns): string => {
  const parts: string[] = []

  if (signs.jointSpace !== null) {
    parts.push(
      `с обеих сторон суставные щели неравномерно ${JOINT_SPACE_ADVERBS[signs.jointSpace]} сужены`
    )
  }

  const findings: FootFirstMtpFinding[] = []
  const kind = surfaceKind(signs)

  if (kind === 'erosion') {
    findings.push({ text: EROSION_PLURAL, plural: true })
  } else if (kind !== null) {
    findings.push({ text: sclerosisPhrase(kind), plural: false })
  }

  if (signs.osteophytes !== null) {
    findings.push({ text: osteophytePhrase(signs.osteophytes), plural: true })
  }

  if (signs.cysts) findings.push({ text: CYSTS_IN_HEADS, plural: true })

  const deviation = deviationWords(signs)
  if (deviation !== '') {
    findings.push({ text: `${deviation} девиация основных фаланг`, plural: false })
  }

  if (findings.length > 0) {
    const verb = findings.length > 1 || findings[0].plural ? 'определяются' : 'определяется'
    parts.push(`${verb} ${joinWithAnd(findings.map((finding) => finding.text))}`)
  }

  return `${parts.join('; ')}.`
}

const jointSpaceSentence = (
  right: FootFirstMtpSideSigns,
  left: FootFirstMtpSideSigns
): string | null => {
  const only = pickedSide(right.jointSpace, left.jointSpace)

  if (only === null) return null

  if (right.jointSpace !== null && left.jointSpace !== null) {
    return right.jointSpace === left.jointSpace
      ? `С обеих сторон суставные щели неравномерно ${JOINT_SPACE_ADVERBS[right.jointSpace]} сужены`
      : 'Суставные щели обеих стоп неравномерно сужены — ' +
          `${JOINT_SPACE_ADVERBS[right.jointSpace]} справа, ` +
          `${JOINT_SPACE_ADVERBS[left.jointSpace]} слева`
  }

  return (
    `${SIDE_STARTS[only.side]} суставная щель неравномерно ` +
    `${JOINT_SPACE_ADVERBS[only.value]} сужена`
  )
}

const surfaceSentence = (
  right: FootFirstMtpSideSigns,
  left: FootFirstMtpSideSigns
): string | null => {
  const rightKind = surfaceKind(right)
  const leftKind = surfaceKind(left)

  if (rightKind === null && leftKind === null) return null
  if (rightKind === 'erosion' && leftKind === 'erosion') {
    return `С обеих сторон определяются ${EROSION_PLURAL}`
  }
  if (rightKind === 'erosion') return `${SIDE_STARTS.right} определяется ${EROSION_SINGULAR}`
  if (leftKind === 'erosion') return `${SIDE_STARTS.left} определяется ${EROSION_SINGULAR}`
  if (rightKind === null && leftKind !== null) {
    return `${SIDE_STARTS.left} определяется ${sclerosisPhrase(leftKind)}`
  }
  if (leftKind === null && rightKind !== null) {
    return `${SIDE_STARTS.right} определяется ${sclerosisPhrase(rightKind)}`
  }
  if (rightKind === null || leftKind === null) return null

  return rightKind === leftKind
    ? `С обеих сторон определяется ${sclerosisPhrase(rightKind)}`
    : 'Определяется субхондральный склероз замыкательных пластинок — ' +
        `${SCLEROSIS_ADJECTIVES[rightKind]} справа, ${SCLEROSIS_ADJECTIVES[leftKind]} слева`
}

const osteophyteSentence = (
  right: FootFirstMtpSideSigns,
  left: FootFirstMtpSideSigns
): string | null => {
  const only = pickedSide(right.osteophytes, left.osteophytes)

  if (only === null) return null

  if (right.osteophytes !== null && left.osteophytes !== null) {
    return right.osteophytes === left.osteophytes
      ? `С обеих сторон определяются ${osteophytePhrase(right.osteophytes)}`
      : 'По краям суставных поверхностей определяются краевые остеофиты: ' +
          `${OSTEOPHYTE_ADJECTIVES[right.osteophytes]} справа, ` +
          `${OSTEOPHYTE_ADJECTIVES[left.osteophytes]} слева`
  }

  return `${SIDE_STARTS[only.side]} определяются ${osteophytePhrase(only.value)}`
}

const cystSentence = (right: FootFirstMtpSideSigns, left: FootFirstMtpSideSigns): string | null => {
  if (right.cysts && left.cysts) {
    return (
      'В головках первых плюсневых костей с обеих сторон визуализируются единичные ' +
      'субхондральные кисты'
    )
  }
  if (right.cysts) {
    return (
      `В головке I плюсневой кости ${SIDE_ADVERBS.right} визуализируются единичные ` +
      'субхондральные кисты'
    )
  }
  if (left.cysts) {
    return (
      `В головке I плюсневой кости ${SIDE_ADVERBS.left} визуализируются единичные ` +
      'субхондральные кисты'
    )
  }

  return null
}

const deviationSideSentence = (side: FootFirstMtpSide, signs: FootFirstMtpSideSigns): string =>
  `${SIDE_STARTS[side]} определяется ${deviationWords(signs)} девиация основной фаланги`

const deviationSentence = (
  right: FootFirstMtpSideSigns,
  left: FootFirstMtpSideSigns
): string | null => {
  const rightWords = deviationWords(right)
  const leftWords = deviationWords(left)

  if (rightWords === '' && leftWords === '') return null

  if (rightWords !== '' && leftWords !== '') {
    if (rightWords === leftWords) {
      return `С обеих сторон определяется ${rightWords} девиация основных фаланг`
    }
    if (
      right.direction !== null &&
      right.direction === left.direction &&
      right.degree !== null &&
      left.degree !== null
    ) {
      return (
        `Определяется ${DEVIATION_DIRECTION_LABELS[right.direction]} девиация основных фаланг — ` +
        `${DEVIATION_DEGREE_LABELS[right.degree]} справа, ` +
        `${DEVIATION_DEGREE_LABELS[left.degree]} слева`
      )
    }

    return 'Девиация основных фаланг: ' + `${rightWords} справа, ${leftWords} слева`
  }

  return rightWords === ''
    ? deviationSideSentence('left', left)
    : deviationSideSentence('right', right)
}

/** The sides read differently: one sentence per finding, each naming the side it speaks about. */
const asymmetricDescription = (
  right: FootFirstMtpSideSigns,
  left: FootFirstMtpSideSigns
): string => {
  const sentences = [
    jointSpaceSentence(right, left),
    surfaceSentence(right, left),
    osteophyteSentence(right, left),
    cystSentence(right, left),
    deviationSentence(right, left)
  ].filter((sentence): sentence is string => sentence !== null)

  if (!hasSigns(right)) sentences.push(`${SIDE_STARTS.right} — ${NO_FINDINGS}`)
  if (!hasSigns(left)) sentences.push(`${SIDE_STARTS.left} — ${NO_FINDINGS}`)

  return `${sentences.join('. ')}.`
}

const lowerFirstLetter = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1)

export function footFirstMtpDescription(notes: FootFirstMtpNotes): string {
  const right = sideSigns(notes, 'right')
  const left = sideSigns(notes, 'left')

  if (!hasSigns(right) && !hasSigns(left)) return LEVEL_NORMAL_DESCRIPTION

  const body = sameSigns(right, left)
    ? symmetricDescription(right)
    : asymmetricDescription(right, left)

  return `${LEVEL_LABEL}: ${lowerFirstLetter(body)}`
}
