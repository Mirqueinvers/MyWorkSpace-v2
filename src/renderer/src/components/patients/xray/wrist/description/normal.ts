import { wristGeneralDescription } from './general'
import { WRIST_JOINT_SPACE_NORMAL_DESCRIPTION } from './jointSpace'
import { WRIST_JOINT_SURFACE_NORMAL_DESCRIPTION } from './jointSurfaces'

export const WRIST_PARAARTICULAR_TISSUES_PHRASE =
  'Параартикулярные мягкие ткани не имеют рентген-позитивных признаков изменений.'

// The general window builds the same phrase from the picks it opens on, which is the norm.
const WRIST_GENERAL_NORMAL = wristGeneralDescription({
  projection: 'Прямая',
  boneDestruction: 'Не выявлены',
  congruence: 'Не нарушена',
  osteoporosis: null
})

const WRIST_NORMAL_PHRASE = [
  WRIST_GENERAL_NORMAL,
  WRIST_JOINT_SPACE_NORMAL_DESCRIPTION,
  WRIST_JOINT_SURFACE_NORMAL_DESCRIPTION,
  WRIST_PARAARTICULAR_TISSUES_PHRASE
].join('\n')

// The norm is a whole conclusion, so the block starts one blank line below the text above it.
export const WRIST_NORMAL_DESCRIPTION = `\n${WRIST_NORMAL_PHRASE}`

export const WRIST_NORMAL_DIAGNOSIS =
  'Рентген-признаков патологических изменений лучезапястных суставов не обнаружено.'
