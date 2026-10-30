/**
 * Choices of the general window: the bone destruction, the congruence of the articular surfaces, a tibial
 * subluxation and its side, and a prosthesis. The strings are the buttons' own, so a renamed option is
 * renamed here once.
 */
export const KNEE_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const KNEE_CONGRUENCE_OPTIONS = ['Не нарушена', 'Вальгусная (Х)', 'Варусная (О)'] as const
export const KNEE_SUBLUXATION_OPTIONS = ['Медиальный', 'Латеральный'] as const
export const KNEE_SIDE_OPTIONS = ['Справа', 'Слева'] as const
export const KNEE_ENDOPROSTHESIS_OPTIONS = ['Справа', 'Слева', 'С двух сторон'] as const

export type KneeBoneDestruction = (typeof KNEE_BONE_DESTRUCTION_OPTIONS)[number]
export type KneeCongruence = (typeof KNEE_CONGRUENCE_OPTIONS)[number]
export type KneeSubluxation = (typeof KNEE_SUBLUXATION_OPTIONS)[number]
export type KneeSide = (typeof KNEE_SIDE_OPTIONS)[number]
export type KneeEndoprosthesis = (typeof KNEE_ENDOPROSTHESIS_OPTIONS)[number]

/**
 * The answers of the general window: the first two open on the norm, while `null` means nothing was
 * picked — the phrase then says nothing about the subluxation, its side or the prosthesis.
 */
export interface KneeGeneralCharacteristics {
  boneDestruction: KneeBoneDestruction
  congruence: KneeCongruence
  subluxation: KneeSubluxation | null
  side: KneeSide | null
  endoprosthesis: KneeEndoprosthesis | null
}

/** Every phrase of the window opens with this, whichever answer the bone destruction got. */
const KNEE_GENERAL_PREAMBLE = 'На представленных рентгенограммах обоих коленных суставов'

const KNEE_BONE_DESTRUCTION_CLAUSES: Record<KneeBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const KNEE_CONGRUENCE_SENTENCE = 'Конгруэнтность суставных поверхностей не нарушена.'

/** The deformity as the dative after «по … типу»; `null` — the surfaces meet as they should. */
const KNEE_DEFORMITY_TYPES: Record<KneeCongruence, string | null> = {
  'Не нарушена': null,
  'Вальгусная (Х)': 'вальгусному',
  'Варусная (О)': 'варусному'
}

/** The side of the subluxation as the genitive after «признаки … подвывиха». */
const KNEE_SUBLUXATION_ADJECTIVES: Record<KneeSubluxation, string> = {
  Медиальный: 'медиального',
  Латеральный: 'латерального'
}

/** The side as the adverb closing the sentence about the joint («… костей справа.»). */
const KNEE_SIDE_ADVERBS: Record<KneeSide, string> = {
  Справа: 'справа',
  Слева: 'слева'
}

/** A prosthesis gets a sentence of its own instead of a label: the joint in the genitive after «эндопротез». */
const KNEE_ENDOPROSTHESIS_JOINTS: Record<KneeEndoprosthesis, string> = {
  Справа: 'правого коленного сустава',
  Слева: 'левого коленного сустава',
  'С двух сторон': 'обоих коленных суставов'
}

const KNEE_ENDOPROSTHESIS_FINDINGS =
  'признаков миграции или нарушения целостности металлоконструкции не выявлено.'

/**
 * The line a prosthesis ends the phrase with: it names the knee still left to describe, so the per-knee
 * phrases of the other windows are appended under it.
 */
const KNEE_ENDOPROSTHESIS_HEADINGS: Record<KneeEndoprosthesis, string> = {
  Справа: 'Левый коленный сустав:',
  Слева: 'Правый коленный сустав:',
  'С двух сторон': 'Правый коленный сустав:'
}

/**
 * The sentence about the joint as a whole: the deformity and the subluxation share it and the picked side
 * closes it. With neither the congruence answer is repeated as the norm.
 */
function kneeJointSentence(
  deformityType: string | null,
  subluxationAdjective: string | null,
  side: string | null
): string {
  const sideSuffix = side === null ? '' : ` ${side}`

  if (deformityType !== null && subluxationAdjective !== null) {
    return (
      `Определяется деформация коленных суставов по ${deformityType} типу и признаки ` +
      `${subluxationAdjective} подвывиха большеберцовой кости${sideSuffix}.`
    )
  }

  if (deformityType !== null) {
    return `Определяется деформация коленных суставов по ${deformityType} типу${sideSuffix}.`
  }

  if (subluxationAdjective !== null) {
    return `Определяются признаки ${subluxationAdjective} подвывиха большеберцовой кости${sideSuffix}.`
  }

  return KNEE_CONGRUENCE_SENTENCE
}

/**
 * The phrase of the general window: the preamble with the bone destruction, the joint itself and a picked
 * prosthesis last, followed by the line that opens the other knee. It never comes out empty, because the
 * first two answers open on their defaults.
 */
export function kneeGeneralDescription(characteristics: KneeGeneralCharacteristics): string {
  const { boneDestruction, congruence, subluxation, side, endoprosthesis } = characteristics

  const phrase = [
    `${KNEE_GENERAL_PREAMBLE} ${KNEE_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    kneeJointSentence(
      KNEE_DEFORMITY_TYPES[congruence],
      subluxation === null ? null : KNEE_SUBLUXATION_ADJECTIVES[subluxation],
      side === null ? null : KNEE_SIDE_ADVERBS[side]
    )
  ].join(' ')

  if (endoprosthesis === null) return phrase

  return (
    `${phrase} Определяется эндопротез ${KNEE_ENDOPROSTHESIS_JOINTS[endoprosthesis]}, ` +
    `${KNEE_ENDOPROSTHESIS_FINDINGS}\n${KNEE_ENDOPROSTHESIS_HEADINGS[endoprosthesis]}`
  )
}
