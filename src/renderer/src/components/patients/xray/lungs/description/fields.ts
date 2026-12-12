export const LUNG_FIELD_VOLUMES = ['Норма', 'Уменьшен', 'Увеличен'] as const

export type LungFieldVolume = (typeof LUNG_FIELD_VOLUMES)[number]

/** The volume as the sentence spells it, after «объем их …». */
const LUNG_FIELD_VOLUME_WORDS: Record<LungFieldVolume, string> = {
  Норма: 'не изменен',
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

export function lungFieldsDescription(volume: LungFieldVolume): string {
  return `Легочные поля симметричны, объем их ${LUNG_FIELD_VOLUME_WORDS[volume]}.`
}
