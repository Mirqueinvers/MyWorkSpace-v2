import { DISC_SPACES_NORMAL_DESCRIPTION } from './discs'
import { ENDPLATE_NORMAL_DESCRIPTION } from './endplates'
import { KYPHOSIS_DESCRIPTIONS } from './kyphosis'
import { LISTHESIS_NORMAL_DESCRIPTION } from './listhesis'
import { LORDOSIS_DESCRIPTIONS } from './lordosis'
import { PARAVERTEBRAL_DESCRIPTIONS } from './paravertebral'
import { SCOLIOSIS_NORMAL_DESCRIPTION } from './scoliosis'

const normalDescription = (findings: readonly string[]): string =>
  [
    ...findings,
    DISC_SPACES_NORMAL_DESCRIPTION,
    ENDPLATE_NORMAL_DESCRIPTION,
    LISTHESIS_NORMAL_DESCRIPTION,
    PARAVERTEBRAL_DESCRIPTIONS['Норма']
  ].join('\n')

const normalDiagnosis = (department: string): string =>
  'Рентгенологических признаков костно-травматических, деструктивных и ' +
  `дегенеративно-дистрофических изменений ${department} не выявлено.`

// The cervical study offers neither a scoliosis window nor a curvature plaque, so its norm opens
// with the disc spaces.
export const CERVICAL_SPINE_NORMAL_DESCRIPTION = normalDescription([])

export const SPINE_NORMAL_DESCRIPTION = normalDescription([
  SCOLIOSIS_NORMAL_DESCRIPTION,
  LORDOSIS_DESCRIPTIONS['Не изменен']
])

export const THORACIC_SPINE_NORMAL_DESCRIPTION = normalDescription([
  SCOLIOSIS_NORMAL_DESCRIPTION,
  KYPHOSIS_DESCRIPTIONS['Не изменен']
])

export const THORACOLUMBAR_SPINE_NORMAL_DESCRIPTION = normalDescription([
  SCOLIOSIS_NORMAL_DESCRIPTION,
  KYPHOSIS_DESCRIPTIONS['Не изменен'],
  LORDOSIS_DESCRIPTIONS['Не изменен']
])

export const CERVICAL_SPINE_NORMAL_DIAGNOSIS = normalDiagnosis('шейного отдела позвоночника')

export const SPINE_NORMAL_DIAGNOSIS = normalDiagnosis('поясничного отдела позвоночника')

export const THORACIC_SPINE_NORMAL_DIAGNOSIS = normalDiagnosis('грудного отдела позвоночника')

export const THORACOLUMBAR_SPINE_NORMAL_DIAGNOSIS = normalDiagnosis(
  'грудного и поясничного отделов позвоночника'
)
