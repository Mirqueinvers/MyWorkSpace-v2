import type { ComponentType } from 'react'
import PatientXrayKneeDescriptionPanel from './knee/PatientXrayKneeDescriptionPanel'

export interface JointDescriptionPanelProps {
  onAddText: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

export const JOINT_DESCRIPTION_PANELS: Readonly<
  Partial<Record<string, ComponentType<JointDescriptionPanelProps>>>
> = {
  'Коленных суставов': PatientXrayKneeDescriptionPanel
}
