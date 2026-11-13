import { DISC_SPACES_NORMAL_DESCRIPTION } from './discs'
import { ENDPLATE_NORMAL_DESCRIPTION } from './endplates'
import { KYPHOSIS_DESCRIPTIONS } from './kyphosis'
import { LISTHESIS_NORMAL_DESCRIPTION } from './listhesis'
import { LORDOSIS_DESCRIPTIONS } from './lordosis'
import { PARAVERTEBRAL_DESCRIPTIONS } from './paravertebral'
import { SCOLIOSIS_NORMAL_DESCRIPTION } from './scoliosis'

const normalDescription = (curvatures: readonly string[]): string =>
  [
    SCOLIOSIS_NORMAL_DESCRIPTION,
    ...curvatures,
    DISC_SPACES_NORMAL_DESCRIPTION,
    ENDPLATE_NORMAL_DESCRIPTION,
    LISTHESIS_NORMAL_DESCRIPTION,
    PARAVERTEBRAL_DESCRIPTIONS['Норма']
  ].join('\n')

const normalDiagnosis = (department: string): string =>
  'Рентгенологических признаков костно-травматических, деструктивных и ' +
  `дегенеративно-дистрофических изменений ${department} не выявлено.`

export const SPINE_NORMAL_DESCRIPTION = normalDescription([LORDOSIS_DESCRIPTIONS['Не изменен']])

export const THORACIC_SPINE_NORMAL_DESCRIPTION = normalDescription([
  KYPHOSIS_DESCRIPTIONS['Не изменен']
])

export const THORACOLUMBAR_SPINE_NORMAL_DESCRIPTION = normalDescription([
  KYPHOSIS_DESCRIPTIONS['Не изменен'],
  LORDOSIS_DESCRIPTIONS['Не изменен']
])

export const SPINE_NORMAL_DIAGNOSIS = normalDiagnosis('поясничного отдела позвоночника')

export const THORACIC_SPINE_NORMAL_DIAGNOSIS = normalDiagnosis('грудного отдела позвоночника')

export const THORACOLUMBAR_SPINE_NORMAL_DIAGNOSIS = normalDiagnosis(
  'грудного и поясничного отделов позвоночника'
)
