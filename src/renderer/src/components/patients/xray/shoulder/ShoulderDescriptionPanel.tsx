import { useEffect, useState } from 'react'
import NormalDescriptionButton from '../common/NormalDescriptionButton'
import ParaarticularTissuesButton from '../common/ParaarticularTissuesButton'
import ShoulderAcJointModal from './ShoulderAcJointModal'
import ShoulderCystsModal from './ShoulderCystsModal'
import ShoulderGeneralModal from './ShoulderGeneralModal'
import ShoulderJointSpaceModal from './ShoulderJointSpaceModal'
import ShoulderJointSurfacesModal from './ShoulderJointSurfacesModal'
import ShoulderOsteophytesModal from './ShoulderOsteophytesModal'
import {
  SHOULDER_NORMAL_DESCRIPTION,
  SHOULDER_NORMAL_DIAGNOSIS,
  SHOULDER_PARAARTICULAR_TISSUES_PHRASE
} from './description/normal'

export interface ShoulderDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function ShoulderDescriptionPanel({
  onAddText,
  onSetDiagnosis,
  onStackedOpenChange
}: ShoulderDescriptionPanelProps): React.JSX.Element {
  const [generalOpen, setGeneralOpen] = useState(false)
  const [acJointOpen, setAcJointOpen] = useState(false)
  const [jointSpaceOpen, setJointSpaceOpen] = useState(false)
  const [jointSurfacesOpen, setJointSurfacesOpen] = useState(false)
  const [osteophytesOpen, setOsteophytesOpen] = useState(false)
  const [cystsOpen, setCystsOpen] = useState(false)

  const stackedOpen =
    generalOpen ||
    acJointOpen ||
    jointSpaceOpen ||
    jointSurfacesOpen ||
    osteophytesOpen ||
    cystsOpen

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
          Суставная щель
        </button>
        <button
          type="button"
          onClick={() => setJointSurfacesOpen(true)}
          className={buttonClassName}
        >
          Суставные поверхности
        </button>
        <button type="button" onClick={() => setOsteophytesOpen(true)} className={buttonClassName}>
          Остеофиты
        </button>
        <button type="button" onClick={() => setCystsOpen(true)} className={buttonClassName}>
          Кисты
        </button>
        <button type="button" onClick={() => setAcJointOpen(true)} className={buttonClassName}>
          АКС
        </button>

        <ParaarticularTissuesButton
          phrase={SHOULDER_PARAARTICULAR_TISSUES_PHRASE}
          onAddText={onAddText}
        />

        <NormalDescriptionButton
          description={SHOULDER_NORMAL_DESCRIPTION}
          diagnosis={SHOULDER_NORMAL_DIAGNOSIS}
          onAddText={onAddText}
          onSetDiagnosis={onSetDiagnosis}
        />
      </div>

      {generalOpen && (
        <ShoulderGeneralModal onAddText={onAddText} onClose={() => setGeneralOpen(false)} />
      )}

      {acJointOpen && (
        <ShoulderAcJointModal onAddText={onAddText} onClose={() => setAcJointOpen(false)} />
      )}

      {jointSpaceOpen && (
        <ShoulderJointSpaceModal onAddText={onAddText} onClose={() => setJointSpaceOpen(false)} />
      )}

      {jointSurfacesOpen && (
        <ShoulderJointSurfacesModal
          onAddText={onAddText}
          onClose={() => setJointSurfacesOpen(false)}
        />
      )}

      {osteophytesOpen && (
        <ShoulderOsteophytesModal onAddText={onAddText} onClose={() => setOsteophytesOpen(false)} />
      )}

      {cystsOpen && (
        <ShoulderCystsModal onAddText={onAddText} onClose={() => setCystsOpen(false)} />
      )}
    </>
  )
}
