import type { ComponentType } from 'react'
import ElbowDiagnosisModal from './elbow/ElbowDiagnosisModal'
import HipDiagnosisModal from './hip/HipDiagnosisModal'
import KneeDiagnosisModal from './knee/KneeDiagnosisModal'
import ShoulderDiagnosisModal from './shoulder/ShoulderDiagnosisModal'

export interface JointDiagnosisModalProps {
  onSetDiagnosis: (text: string) => void
  onClose: () => void
}

export const JOINT_DIAGNOSIS_MODALS: Readonly<
  Partial<Record<string, ComponentType<JointDiagnosisModalProps>>>
> = {
  'Локтевых суставов': ElbowDiagnosisModal,
  'Коленных суставов': KneeDiagnosisModal,
  'Тазобедренных суставов': HipDiagnosisModal,
  'Плечевых суставов': ShoulderDiagnosisModal
}
