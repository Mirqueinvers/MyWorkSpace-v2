import { useEffect, useState } from 'react'
import ParaarticularTissuesButton from '../common/ParaarticularTissuesButton'
import ElbowCystsModal from './ElbowCystsModal'
import ElbowGeneralModal from './ElbowGeneralModal'
import ElbowJointSpaceModal from './ElbowJointSpaceModal'
import ElbowJointSurfacesModal from './ElbowJointSurfacesModal'
import ElbowOsteophytesModal from './ElbowOsteophytesModal'

export interface ElbowDescriptionPanelProps {
  onAddText: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

const PARAARTICULAR_TISSUES_PHRASE =
  'Параартикулярные мягкие ткани не имеют рентген-позитивных признаков изменений.'

export default function ElbowDescriptionPanel({
  onAddText,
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

        <ParaarticularTissuesButton phrase={PARAARTICULAR_TISSUES_PHRASE} onAddText={onAddText} />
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
