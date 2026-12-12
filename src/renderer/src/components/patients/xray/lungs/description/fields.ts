export const LUNG_FIELD_VOLUMES = ['Норма', 'Уменьшен', 'Увеличен'] as const

export type LungFieldVolume = (typeof LUNG_FIELD_VOLUMES)[number]

export type LungFieldSide = 'right' | 'left'

export const LUNG_FIELD_SIDES: readonly LungFieldSide[] = ['right', 'left']

/** The volume of one lung; both stay «Норма» until a plaque over a lung field says otherwise. */
export interface LungFieldVolumes {
  right: LungFieldVolume
  left: LungFieldVolume
}

export const DEFAULT_LUNG_FIELD_VOLUMES: LungFieldVolumes = { right: 'Норма', left: 'Норма' }

/** The side as its plaque and the sentence name it. */
export const LUNG_FIELD_SIDE_NAMES: Record<LungFieldSide, string> = {
  right: 'Правое легкое',
  left: 'Левое легкое'
}

const LUNG_FIELD_SIDE_GENITIVES: Record<LungFieldSide, string> = {
  right: 'правого',
  left: 'левого'
}

/** The volume as the sentence spells it: «обычного объема» closes the phrase of two normal lungs. */
const LUNG_FIELD_VOLUME_WORDS: Record<LungFieldVolume, string> = {
  Норма: 'обычного объема',
  Уменьшен: 'уменьшен',
  Увеличен: 'увеличен'
}

/** What a reduced or an enlarged volume stands for — the note the «?» beside those two options unfolds. */
export const LUNG_FIELD_VOLUME_HINTS: Partial<Record<LungFieldVolume, string>> = {
  Уменьшен:
    'Ателектаз (обтурационный или компрессионный), Фиброз / Цирроз легкого (посттуберкулезный, ' +
    'постлучевой), Состояние после операции (лобэктомия, пульмонэктомия), Гипоплазия легкого / доли.',
  Увеличен:
    'Диффузная эмфизема легких (ХОБЛ), Клапанное вздутие (инородное тело бронха, опухоль с ' +
    'клапанным механизмом), Компенсаторная (викарная) эмфизема, Напряженный пневмоторакс ' +
    '(и гигантские буллы).'
}

export function lungFieldsDescription(volumes: LungFieldVolumes): string {
  const { right, left } = volumes

  if (right === 'Норма' && left === 'Норма') {
    return `Легочные поля симметричны, ${LUNG_FIELD_VOLUME_WORDS[right]}.`
  }

  // Both lungs changed the same way: one clause covers the pair.
  if (right === left) {
    return `Объем правого и левого легкого ${LUNG_FIELD_VOLUME_WORDS[right]} за счет`
  }

  const clauses = LUNG_FIELD_SIDES.filter((side) => volumes[side] !== 'Норма').map(
    (side) => `${LUNG_FIELD_SIDE_GENITIVES[side]} легкого ${LUNG_FIELD_VOLUME_WORDS[volumes[side]]}`
  )

  // «за счет» is left open on purpose: the radiologist names the cause in the text field.
  return `Объем ${clauses.join(', объем ')} за счет`
}
