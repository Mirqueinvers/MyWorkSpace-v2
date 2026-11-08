import type { ComponentType } from 'react'
import HipDescriptionPanel from './hip/HipDescriptionPanel'
import KneeDescriptionPanel from './knee/KneeDescriptionPanel'

export interface JointDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

export const JOINT_DESCRIPTION_PANELS: Readonly<
  Partial<Record<string, ComponentType<JointDescriptionPanelProps>>>
> = {
  'Коленных суставов': KneeDescriptionPanel,
  'Тазобедренных суставов': HipDescriptionPanel
}
