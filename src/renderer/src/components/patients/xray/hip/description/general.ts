export const HIP_BONE_DESTRUCTION_OPTIONS = ['Не выявлены', 'Выявлены'] as const
export const HIP_CONGRUENCE_OPTIONS = [
  'Не нарушена',
  'Подвывих справа',
  'Вывих справа',
  'Подвывих слева',
  'Вывих слева'
] as const
export const HIP_HEAD_SPHERICITY_OPTIONS = [
  'Норма',
  'Уплощена сверху справа',
  'Уплощена сверху слева',
  'Деформирована справа',
  'Деформирована слева'
] as const

export type HipBoneDestruction = (typeof HIP_BONE_DESTRUCTION_OPTIONS)[number]
export type HipCongruence = (typeof HIP_CONGRUENCE_OPTIONS)[number]
export type HipHeadSphericity = (typeof HIP_HEAD_SPHERICITY_OPTIONS)[number]

export interface HipGeneralCharacteristics {
  boneDestruction: HipBoneDestruction
  congruence: HipCongruence
  headSphericity: HipHeadSphericity
}

const HIP_GENERAL_PREAMBLE = 'На представленных рентгенограммах обоих тазобедренных суставов'

const HIP_BONE_DESTRUCTION_CLAUSES: Record<HipBoneDestruction, string> = {
  'Не выявлены': 'костно-деструктивных и костно-травматических изменений не выявлено.',
  Выявлены: 'определяются костно-деструктивные и костно-травматические изменения.'
}

const HIP_CONGRUENCE_FINDINGS: Record<HipCongruence, string | null> = {
  'Не нарушена': null,
  'Подвывих справа': 'определяется подвывих правого тазобедренного сустава.',
  'Вывих справа': 'определяется вывих правого тазобедренного сустава.',
  'Подвывих слева': 'определяется подвывих левого тазобедренного сустава.',
  'Вывих слева': 'определяется вывих левого тазобедренного сустава.'
}

const HIP_HEAD_SPHERICITY_SENTENCES: Record<HipHeadSphericity, string> = {
  Норма: 'Сферичность головок бедренных костей не нарушена.',
  'Уплощена сверху справа': 'Сферичность головки правой бедренной кости уплощена сверху.',
  'Уплощена сверху слева': 'Сферичность головки левой бедренной кости уплощена сверху.',
  'Деформирована справа': 'Головка правой бедренной кости деформирована.',
  'Деформирована слева': 'Головка левой бедренной кости деформирована.'
}

function hipCongruenceSentence(congruence: HipCongruence): string {
  const finding = HIP_CONGRUENCE_FINDINGS[congruence]
  if (finding === null) return 'Конгруэнтность суставных поверхностей не нарушена.'
  return `Конгруэнтность суставных поверхностей нарушена: ${finding}`
}

export function hipGeneralDescription(characteristics: HipGeneralCharacteristics): string {
  const { boneDestruction, congruence, headSphericity } = characteristics

  return [
    `${HIP_GENERAL_PREAMBLE} ${HIP_BONE_DESTRUCTION_CLAUSES[boneDestruction]}`,
    hipCongruenceSentence(congruence),
    HIP_HEAD_SPHERICITY_SENTENCES[headSphericity]
  ].join(' ')
}
