import { hipGeneralDescription } from './general'
import { HIP_JOINT_SPACE_NORMAL_DESCRIPTION } from './jointSpace'
import { HIP_JOINT_SURFACE_NORMAL_DESCRIPTION } from './jointSurfaces'
import { PUBIC_SYMPHYSIS_NORMAL_DESCRIPTION } from './pubicSymphysis'

export const HIP_PARAARTICULAR_TISSUES_PHRASE =
  'Параартикулярные ткани не имеют рентгено-позитивных признаков изменений.'

// The general window builds the same phrase from the picks it opens on, which is the norm.
const HIP_GENERAL_NORMAL = hipGeneralDescription({
  projection: 'Прямая',
  boneDestruction: 'Не выявлены',
  congruence: 'Не нарушена',
  headFindings: [],
  endoprosthesis: null
})

const HIP_NORMAL_PHRASE = [
  HIP_GENERAL_NORMAL,
  HIP_JOINT_SPACE_NORMAL_DESCRIPTION,
  HIP_JOINT_SURFACE_NORMAL_DESCRIPTION,
  PUBIC_SYMPHYSIS_NORMAL_DESCRIPTION,
  HIP_PARAARTICULAR_TISSUES_PHRASE
].join('\n')

// The norm is a whole conclusion, so the block starts one blank line below the text above it.
export const HIP_NORMAL_DESCRIPTION = `\n${HIP_NORMAL_PHRASE}`

export const HIP_NORMAL_DIAGNOSIS =
  'Рентген-признаков патологических изменений тазобедренных суставов не обнаружено.'
