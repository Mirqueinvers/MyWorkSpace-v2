import type { ComponentType } from 'react'
import AnkleDescriptionPanel from './ankle/AnkleDescriptionPanel'
import ElbowDescriptionPanel from './elbow/ElbowDescriptionPanel'
import FootDescriptionPanel from './foot/FootDescriptionPanel'
import HandDescriptionPanel from './hand/HandDescriptionPanel'
import HipDescriptionPanel from './hip/HipDescriptionPanel'
import KneeDescriptionPanel from './knee/KneeDescriptionPanel'
import SpineDescriptionPanel, {
  CervicalSpineDescriptionPanel,
  ThoracicSpineDescriptionPanel,
  ThoracolumbarSpineDescriptionPanel
} from './spine/SpineDescriptionPanel'
import WristDescriptionPanel from './wrist/WristDescriptionPanel'

export interface JointDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

export const JOINT_DESCRIPTION_PANELS: Readonly<
  Partial<Record<string, ComponentType<JointDescriptionPanelProps>>>
> = {
  'Коленных суставов': KneeDescriptionPanel,
  'Голеностопных суставов': AnkleDescriptionPanel,
  Кистей: HandDescriptionPanel,
  Стоп: FootDescriptionPanel,
  'Тазобедренных суставов': HipDescriptionPanel,
  'Луче-запястных суставов': WristDescriptionPanel,
  'Локтевых суставов': ElbowDescriptionPanel,
  'Поясничный отдел позвоночника': SpineDescriptionPanel,
  'Грудной отдел позвоночника': ThoracicSpineDescriptionPanel,
  'Грудопоясничный отдел позвоночника': ThoracolumbarSpineDescriptionPanel,
  'Шейный отдел позвоночника': CervicalSpineDescriptionPanel
}
