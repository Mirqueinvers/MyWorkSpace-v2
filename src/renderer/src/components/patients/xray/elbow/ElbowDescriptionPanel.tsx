import { useEffect, useState } from 'react'
import NormalDescriptionButton from '../common/NormalDescriptionButton'
import ParaarticularTissuesButton from '../common/ParaarticularTissuesButton'
import {
  ELBOW_NORMAL_DESCRIPTION,
  ELBOW_NORMAL_DIAGNOSIS,
  ELBOW_PARAARTICULAR_TISSUES_PHRASE
} from './description/normal'
import ElbowCystsModal from './ElbowCystsModal'
import ElbowGeneralModal from './ElbowGeneralModal'
import ElbowJointSpaceModal from './ElbowJointSpaceModal'
import ElbowJointSurfacesModal from './ElbowJointSurfacesModal'
import ElbowOsteophytesModal from './ElbowOsteophytesModal'

export interface ElbowDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function ElbowDescriptionPanel({
  onAddText,
  onSetDiagnosis,
  onStackedOpenChange
}: ElbowDescriptionPanelProps): React.JSX.Element {
  const [generalOpen, setGeneralOpen] = useState(false)
  const [jointSpaceOpen, setJointSpaceOpen] = useState(false)
  const [jointSurfacesOpen, setJointSurfacesOpen] = useState(false)
  const [cystsOpen, setCystsOpen] = useState(false)
  const [osteophytesOpen, setOsteophytesOpen] = useState(false)

  const stackedOpen =
    generalOpen || jointSpaceOpen || jointSurfacesOpen || cystsOpen || osteophytesOpen

  useEffect(() => {
    onStackedOpenChange(stackedOpen)
  }, [stackedOpen, onStackedOpenChange])

  return (
    <>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setGeneralOpen(true)} className={buttonClassName}>
          Общее
        </button>
        <button type="button" onClick={() => setJointSpaceOpen(true)} className={buttonClassName}>
          Суставные щели
        </button>
        <button
          type="button"
          onClick={() => setJointSurfacesOpen(true)}
          className={buttonClassName}
        >
          Суставные поверхности
        </button>
        <button type="button" onClick={() => setCystsOpen(true)} className={buttonClassName}>
          Кисты
        </button>
        <button type="button" onClick={() => setOsteophytesOpen(true)} className={buttonClassName}>
          Остеофиты
        </button>

        <ParaarticularTissuesButton
          phrase={ELBOW_PARAARTICULAR_TISSUES_PHRASE}
          onAddText={onAddText}
        />

        <NormalDescriptionButton
          description={ELBOW_NORMAL_DESCRIPTION}
          diagnosis={ELBOW_NORMAL_DIAGNOSIS}
          onAddText={onAddText}
          onSetDiagnosis={onSetDiagnosis}
        />
      </div>

      {generalOpen && (
        <ElbowGeneralModal onAddText={onAddText} onClose={() => setGeneralOpen(false)} />
      )}

      {jointSpaceOpen && (
        <ElbowJointSpaceModal onAddText={onAddText} onClose={() => setJointSpaceOpen(false)} />
      )}

      {jointSurfacesOpen && (
        <ElbowJointSurfacesModal
          onAddText={onAddText}
          onClose={() => setJointSurfacesOpen(false)}
        />
      )}

      {cystsOpen && <ElbowCystsModal onAddText={onAddText} onClose={() => setCystsOpen(false)} />}

      {osteophytesOpen && (
        <ElbowOsteophytesModal onAddText={onAddText} onClose={() => setOsteophytesOpen(false)} />
      )}
    </>
  )
}
