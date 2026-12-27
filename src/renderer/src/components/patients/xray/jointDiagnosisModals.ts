import type { ComponentType } from 'react'
import AnkleDiagnosisModal from './ankle/AnkleDiagnosisModal'
import ElbowDiagnosisModal from './elbow/ElbowDiagnosisModal'
import HipDiagnosisModal from './hip/HipDiagnosisModal'
import KneeDiagnosisModal from './knee/KneeDiagnosisModal'
import ShoulderDiagnosisModal from './shoulder/ShoulderDiagnosisModal'
import SinusesDiagnosisModal from './sinuses/SinusesDiagnosisModal'
import SpineDiagnosisModal, {
  CervicalSpineDiagnosisModal,
  ThoracicSpineDiagnosisModal,
  ThoracolumbarSpineDiagnosisModal
} from './spine/SpineDiagnosisModal'
import WristDiagnosisModal from './wrist/WristDiagnosisModal'

export interface JointDiagnosisModalProps {
  onSetDiagnosis: (text: string) => void
  onClose: () => void
}

export const JOINT_DIAGNOSIS_MODALS: Readonly<
  Partial<Record<string, ComponentType<JointDiagnosisModalProps>>>
> = {
  'Локтевых суставов': ElbowDiagnosisModal,
  'Коленных суставов': KneeDiagnosisModal,
  'Луче-запястных суставов': WristDiagnosisModal,
  'Тазобедренных суставов': HipDiagnosisModal,
  'Плечевых суставов': ShoulderDiagnosisModal,
  'Голеностопных суставов': AnkleDiagnosisModal,
  'Придаточных пазух носа': SinusesDiagnosisModal,
  'Шейный отдел позвоночника': CervicalSpineDiagnosisModal,
  'Грудной отдел позвоночника': ThoracicSpineDiagnosisModal,
  'Грудопоясничный отдел позвоночника': ThoracolumbarSpineDiagnosisModal,
  'Поясничный отдел позвоночника': SpineDiagnosisModal
}
