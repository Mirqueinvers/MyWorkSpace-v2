import { useEffect, useState } from 'react'
import NormalDescriptionButton from '../common/NormalDescriptionButton'
import ParaarticularTissuesButton from '../common/ParaarticularTissuesButton'
import {
  WRIST_NORMAL_DESCRIPTION,
  WRIST_NORMAL_DIAGNOSIS,
  WRIST_PARAARTICULAR_TISSUES_PHRASE
} from './description/normal'
import WristGeneralModal from './WristGeneralModal'
import WristJointSpaceModal from './WristJointSpaceModal'
import WristJointSurfacesModal from './WristJointSurfacesModal'
import WristCystsModal from './WristCystsModal'
import WristOsteophytesModal from './WristOsteophytesModal'

export interface WristDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function WristDescriptionPanel({
  onAddText,
  onSetDiagnosis,
  onStackedOpenChange
}: WristDescriptionPanelProps): React.JSX.Element {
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
          phrase={WRIST_PARAARTICULAR_TISSUES_PHRASE}
          onAddText={onAddText}
        />

        <NormalDescriptionButton
          description={WRIST_NORMAL_DESCRIPTION}
          diagnosis={WRIST_NORMAL_DIAGNOSIS}
          onAddText={onAddText}
          onSetDiagnosis={onSetDiagnosis}
        />
      </div>

      {generalOpen && (
        <WristGeneralModal onAddText={onAddText} onClose={() => setGeneralOpen(false)} />
      )}

      {jointSpaceOpen && (
        <WristJointSpaceModal onAddText={onAddText} onClose={() => setJointSpaceOpen(false)} />
      )}

      {jointSurfacesOpen && (
        <WristJointSurfacesModal
          onAddText={onAddText}
          onClose={() => setJointSurfacesOpen(false)}
        />
      )}

      {cystsOpen && <WristCystsModal onAddText={onAddText} onClose={() => setCystsOpen(false)} />}

      {osteophytesOpen && (
        <WristOsteophytesModal onAddText={onAddText} onClose={() => setOsteophytesOpen(false)} />
      )}
    </>
  )
}
