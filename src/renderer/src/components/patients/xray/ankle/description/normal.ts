import { ankleGeneralDescription } from './general'
import { ANKLE_JOINT_SPACE_NORMAL_DESCRIPTION } from './jointSpace'
import { ANKLE_JOINT_SURFACE_NORMAL_DESCRIPTION } from './jointSurfaces'

export const ANKLE_PARAARTICULAR_TISSUES_PHRASE =
  'Параартикулярные мягкие ткани не имеют рентген-позитивных признаков изменений.'

// The general window builds the same phrase from the picks it opens on, which is the norm.
const ANKLE_GENERAL_NORMAL = ankleGeneralDescription({
  projection: 'Прямая',
  boneDestruction: 'Не выявлены',
  congruence: 'Не нарушена'
})

const ANKLE_NORMAL_PHRASE = [
  ANKLE_GENERAL_NORMAL,
  ANKLE_JOINT_SPACE_NORMAL_DESCRIPTION,
  ANKLE_JOINT_SURFACE_NORMAL_DESCRIPTION,
  ANKLE_PARAARTICULAR_TISSUES_PHRASE
].join('\n')

// The norm is a whole conclusion, so the block starts one blank line below the text above it.
export const ANKLE_NORMAL_DESCRIPTION = `\n${ANKLE_NORMAL_PHRASE}`

export const ANKLE_NORMAL_DIAGNOSIS =
  'Рентген-признаков патологических изменений голеностопных суставов не обнаружено.'
