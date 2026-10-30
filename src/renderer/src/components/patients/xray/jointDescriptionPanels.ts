import type { ComponentType } from 'react'
import PatientXrayKneeDescriptionPanel from './knee/PatientXrayKneeDescriptionPanel'

export interface JointDescriptionPanelProps {
  /** Phrase a window has built: the field it lands in belongs to the detail window. */
  onAddText: (text: string) => void
  /** Whether one of the panel's windows stands over the detail window. */
  onStackedOpenChange: (open: boolean) => void
}

/**
 * What stands in the fourth quarter of the detail window (PatientXrayStudyDetailModal), by the area
 * the study was opened for. An area without a row leaves the quarter empty, as it always did, so a
 * new joint is a folder of its own plus a row here.
 *
 * The keys are the captions the area modal gives its buttons (STUDY_AREA_PLACEHOLDERS in
 * PatientXrayStudyAreaModal): the flow passes the choice on as text, so there is no id to match the
 * two by — a renamed area has to be renamed here as well.
 */
export const JOINT_DESCRIPTION_PANELS: Readonly<
  Partial<Record<string, ComponentType<JointDescriptionPanelProps>>>
> = {
  'Коленных суставов': PatientXrayKneeDescriptionPanel
}
