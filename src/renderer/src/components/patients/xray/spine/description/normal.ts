import { DISC_SPACES_NORMAL_DESCRIPTION } from './discs'
import { ENDPLATE_NORMAL_DESCRIPTION } from './endplates'
import { LISTHESIS_NORMAL_DESCRIPTION } from './listhesis'
import { LORDOSIS_DESCRIPTIONS } from './lordosis'
import { PARAVERTEBRAL_DESCRIPTIONS } from './paravertebral'
import { SCOLIOSIS_NORMAL_DESCRIPTION } from './scoliosis'

export const SPINE_NORMAL_DESCRIPTION = [
  SCOLIOSIS_NORMAL_DESCRIPTION,
  LORDOSIS_DESCRIPTIONS['Не изменен'],
  DISC_SPACES_NORMAL_DESCRIPTION,
  ENDPLATE_NORMAL_DESCRIPTION,
  LISTHESIS_NORMAL_DESCRIPTION,
  PARAVERTEBRAL_DESCRIPTIONS['Норма']
].join('\n')

export const SPINE_NORMAL_DIAGNOSIS =
  'Рентгенологических признаков костно-травматических, деструктивных и ' +
  'дегенеративно-дистрофических изменений поясничного отдела позвоночника не выявлено.'
