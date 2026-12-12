/** Deviations the picture offers; the two C-shaped ones say which side the septum bends to. */
export const NASAL_SEPTUM_DEVIATIONS = ['Право', 'Лево', 'S-образно'] as const

export type NasalSeptumMark = (typeof NASAL_SEPTUM_DEVIATIONS)[number]

const DEVIATION_WORDINGS: Record<NasalSeptumMark, string> = {
  Право: 'Носовая перегородка С-образно искривлена вправо.',
  Лево: 'Носовая перегородка С-образно искривлена влево.',
  'S-образно': 'Носовая перегородка S-образно искривлена.'
}

/** A straight septum is dictated too: it is part of every description of the picture. */
const NORMAL_WORDING = 'Носовая перегородка не искривлена.'

/** The one sentence the septum adds to the description. */
export function nasalSeptumDescription(mark: NasalSeptumMark | null): string {
  return mark === null ? NORMAL_WORDING : DEVIATION_WORDINGS[mark]
}
