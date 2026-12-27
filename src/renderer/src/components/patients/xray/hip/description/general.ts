export const HIP_PROJECTION_OPTIONS = ['Прямая', 'Правый в прямой', 'Левый в прямой'] as const
export const HIP_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const HIP_CONGRUENCE_OPTIONS = [
  'Не нарушена',
  'Подвывих справа',
  'Подвывих слева',
  'Вывих справа',
  'Вывих слева'
] as const
export const HIP_HEAD_SPHERICITY_OPTIONS = [
  'Уплощена сверху справа',
  'Уплощена сверху слева',
  'Деформирована справа',
  'Деформирована слева'
] as const
export const HIP_ENDOPROSTHESIS_OPTIONS = ['Справа', 'Слева', 'С двух сторон'] as const

export type HipProjection = (typeof HIP_PROJECTION_OPTIONS)[number]
export type HipBoneDestruction = (typeof HIP_BONE_DESTRUCTION_OPTIONS)[number]
export type HipCongruence = (typeof HIP_CONGRUENCE_OPTIONS)[number]
export type HipHeadFinding = (typeof HIP_HEAD_SPHERICITY_OPTIONS)[number]
export type HipEndoprosthesis = (typeof HIP_ENDOPROSTHESIS_OPTIONS)[number]

export interface HipGeneralCharacteristics {
  projection: HipProjection
  boneDestruction: HipBoneDestruction
  congruence: HipCongruence
  /** Flattening and deformation combine, so this is a set of picks; empty means the norm. */
  headFindings: readonly HipHeadFinding[]
  endoprosthesis: HipEndoprosthesis | null
}

// A one-joint projection describes that hip only, so the preamble drops "обоих".
const HIP_GENERAL_PREAMBLES: Record<HipProjection, string> = {
  Прямая:
    'На представленных рентгенограммах обоих тазобедренных суставов, выполненных в прямой проекции',
  'Правый в прямой':
    'На представленных рентгенограммах правого тазобедренного сустава, выполненных в прямой проекции',
  'Левый в прямой':
    'На представленных рентгенограммах левого тазобедренного сустава, выполненных в прямой проекции'
}

const HIP_BONE_DESTRUCTION_CLAUSES: Record<HipBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const HIP_CONGRUENCE_FINDINGS: Record<HipCongruence, string | null> = {
  'Не нарушена': null,
  'Подвывих справа': 'определяется подвывих правого тазобедренного сустава.',
  'Подвывих слева': 'определяется подвывих левого тазобедренного сустава.',
  'Вывих справа': 'определяется вывих правого тазобедренного сустава.',
  'Вывих слева': 'определяется вывих левого тазобедренного сустава.'
}

type HipHeadSide = 'right' | 'left'
type HipHeadKind = 'flattened' | 'deformed'

const HIP_HEAD_SIDES: readonly HipHeadSide[] = ['right', 'left']
const HIP_HEAD_KINDS: readonly HipHeadKind[] = ['flattened', 'deformed']

const HIP_HEAD_FINDING_PARTS: Record<HipHeadFinding, { side: HipHeadSide; kind: HipHeadKind }> = {
  'Уплощена сверху справа': { side: 'right', kind: 'flattened' },
  'Уплощена сверху слева': { side: 'left', kind: 'flattened' },
  'Деформирована справа': { side: 'right', kind: 'deformed' },
  'Деформирована слева': { side: 'left', kind: 'deformed' }
}

const HIP_HEAD_KIND_NOUNS: Record<HipHeadKind, string> = {
  flattened: 'уплощение',
  deformed: 'деформация'
}

// Only the flattening is tied to the upper pole.
const HIP_HEAD_KIND_TAILS: Record<HipHeadKind, string> = {
  flattened: ' в верхнем полюсе',
  deformed: ''
}

const HIP_HEAD_SIDE_SUBJECTS: Record<HipHeadSide, string> = {
  right: 'головки правой бедренной кости',
  left: 'головки левой бедренной кости'
}

const HIP_HEAD_BOTH_SIDES_SUBJECT = 'головок обоих бедренных костей'

const HIP_ENDOPROSTHESIS_JOINTS: Record<HipEndoprosthesis, string> = {
  Справа: 'правого тазобедренного сустава',
  Слева: 'левого тазобедренного сустава',
  'С двух сторон': 'обоих тазобедренных суставов'
}

const HIP_ENDOPROSTHESIS_FINDINGS =
  'признаков миграции или нарушения целостности металлоконструкции не выявлено.'

const HIP_ENDOPROSTHESIS_HEADINGS: Record<HipEndoprosthesis, string> = {
  Справа: 'Левый тазобедренный сустав:',
  Слева: 'Правый тазобедренный сустав:',
  'С двух сторон': 'Правый тазобедренный сустав:'
}

// A single-side prosthesis leaves only the opposite head to describe; null keeps both heads.
const HIP_ENDOPROSTHESIS_OPPOSITE_SIDES: Record<HipEndoprosthesis, HipHeadSide | null> = {
  Справа: 'left',
  Слева: 'right',
  'С двух сторон': null
}

function hipCongruenceSentence(congruence: HipCongruence): string {
  const finding = HIP_CONGRUENCE_FINDINGS[congruence]
  if (finding === null) return 'Конгруэнтность суставных поверхностей не нарушена.'
  return `Конгруэнтность суставных поверхностей нарушена: ${finding}`
}

function hipSphericityNormSentence(oppositeSide: HipHeadSide | null): string {
  if (oppositeSide === null) return 'Сферичность головок бедренных костей не нарушена.'
  return `Сферичность ${HIP_HEAD_SIDE_SUBJECTS[oppositeSide]} не нарушена.`
}

function hipHeadSphericitySentence(
  findings: readonly HipHeadFinding[],
  endoprosthesis: HipEndoprosthesis | null
): string {
  const sidesByKind: Partial<Record<HipHeadKind, readonly HipHeadSide[]>> = {}

  for (const finding of findings) {
    const { side, kind } = HIP_HEAD_FINDING_PARTS[finding]
    const sides = sidesByKind[kind] ?? []
    if (!sides.includes(side)) sidesByKind[kind] = [...sides, side]
  }

  const clauses = HIP_HEAD_KINDS.filter((kind) => sidesByKind[kind] !== undefined).map((kind) => {
    const sides = sidesByKind[kind] ?? []
    const subject =
      sides.length === HIP_HEAD_SIDES.length
        ? HIP_HEAD_BOTH_SIDES_SUBJECT
        : HIP_HEAD_SIDE_SUBJECTS[sides[0]]
    return `${HIP_HEAD_KIND_NOUNS[kind]} ${subject}${HIP_HEAD_KIND_TAILS[kind]}`
  })

  if (clauses.length === 0) {
    const oppositeSide =
      endoprosthesis === null ? null : HIP_ENDOPROSTHESIS_OPPOSITE_SIDES[endoprosthesis]
    return hipSphericityNormSentence(oppositeSide)
  }

  return `Определяется ${clauses.join(' и ')}.`
}

export function hipGeneralDescription(characteristics: HipGeneralCharacteristics): string {
  const { projection, boneDestruction, congruence, headFindings, endoprosthesis } = characteristics

  const phrase = [
    `${HIP_GENERAL_PREAMBLES[projection]}, ${HIP_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    hipCongruenceSentence(congruence),
    hipHeadSphericitySentence(headFindings, endoprosthesis)
  ].join(' ')

  if (endoprosthesis === null) return phrase

  return (
    `${phrase} Определяется эндопротез ${HIP_ENDOPROSTHESIS_JOINTS[endoprosthesis]}, ` +
    `${HIP_ENDOPROSTHESIS_FINDINGS}\n${HIP_ENDOPROSTHESIS_HEADINGS[endoprosthesis]}`
  )
}
