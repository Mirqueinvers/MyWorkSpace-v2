import { AC_JOINT_NORMAL_DESCRIPTION } from './acJoint'
import { shoulderGeneralDescription } from './general'
import { SHOULDER_JOINT_SPACE_NORMAL_DESCRIPTION } from './jointSpace'
import { SHOULDER_JOINT_SURFACE_NORMAL_DESCRIPTION } from './jointSurfaces'

export const SHOULDER_PARAARTICULAR_TISSUES_PHRASE =
  'Параартикулярные мягкие ткани не имеют рентген-позитивных признаков изменений.'

// The general window builds the same phrase from the picks it opens on, which is the norm.
const SHOULDER_GENERAL_NORMAL = shoulderGeneralDescription({
  projection: 'Прямая',
  boneDestruction: 'Не выявлены',
  osteoporosis: null,
  congruence: 'Не нарушена'
})

const SHOULDER_NORMAL_PHRASE = [
  SHOULDER_GENERAL_NORMAL,
  SHOULDER_JOINT_SPACE_NORMAL_DESCRIPTION,
  SHOULDER_JOINT_SURFACE_NORMAL_DESCRIPTION,
  AC_JOINT_NORMAL_DESCRIPTION,
  SHOULDER_PARAARTICULAR_TISSUES_PHRASE
].join('\n')

// The norm is a whole conclusion, so the block starts one blank line below the text above it.
export const SHOULDER_NORMAL_DESCRIPTION = `\n${SHOULDER_NORMAL_PHRASE}`

export const SHOULDER_NORMAL_DIAGNOSIS =
  'Рентген-признаков патологических изменений плечевых суставов не обнаружено.'
