import type { ComponentType } from 'react'
import HipDiagnosisModal from './hip/HipDiagnosisModal'
import KneeDiagnosisModal from './knee/KneeDiagnosisModal'

export interface JointDiagnosisModalProps {
  onSetDiagnosis: (text: string) => void
  onClose: () => void
}

export const JOINT_DIAGNOSIS_MODALS: Readonly<
  Partial<Record<string, ComponentType<JointDiagnosisModalProps>>>
> = {
  'Коленных суставов': KneeDiagnosisModal,
  'Тазобедренных суставов': HipDiagnosisModal
}
