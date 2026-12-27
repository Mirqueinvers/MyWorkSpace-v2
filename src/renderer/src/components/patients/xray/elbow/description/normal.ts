import { elbowGeneralDescription } from './general'
import { ELBOW_JOINT_SPACE_NORMAL_DESCRIPTION } from './jointSpace'
import { ELBOW_JOINT_SURFACE_NORMAL_DESCRIPTION } from './jointSurfaces'

export const ELBOW_PARAARTICULAR_TISSUES_PHRASE =
  'Параартикулярные мягкие ткани не имеют рентген-позитивных признаков изменений.'

// The general window builds the same phrase from the picks it opens on, which is the norm.
const ELBOW_GENERAL_NORMAL = elbowGeneralDescription({
  projection: 'Прямая',
  boneDestruction: 'Не выявлены',
  congruence: 'Не нарушена',
  osteoporosis: null
})

const ELBOW_NORMAL_PHRASE = [
  ELBOW_GENERAL_NORMAL,
  ELBOW_JOINT_SPACE_NORMAL_DESCRIPTION,
  ELBOW_JOINT_SURFACE_NORMAL_DESCRIPTION,
  ELBOW_PARAARTICULAR_TISSUES_PHRASE
].join('\n')

// The norm is a whole conclusion, so the block starts one blank line below the text above it.
export const ELBOW_NORMAL_DESCRIPTION = `\n${ELBOW_NORMAL_PHRASE}`

export const ELBOW_NORMAL_DIAGNOSIS =
  'Рентген-признаков патологических изменений локтевых суставов не обнаружено.'
