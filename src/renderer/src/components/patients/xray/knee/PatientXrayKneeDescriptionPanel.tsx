import { useEffect, useState } from 'react'
import PatientXrayKneeGeneralModal from './PatientXrayKneeGeneralModal'
import PatientXrayKneeJointSpaceModal from './PatientXrayKneeJointSpaceModal'
import PatientXrayKneeJointSurfacesModal from './PatientXrayKneeJointSurfacesModal'
import PatientXrayKneeOsteophytesModal from './PatientXrayKneeOsteophytesModal'
import PatientXrayKneePatellaModal from './PatientXrayKneePatellaModal'

export interface PatientXrayKneeDescriptionPanelProps {
  onAddText: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const sectionButtonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function PatientXrayKneeDescriptionPanel({
  onAddText,
  onStackedOpenChange
}: PatientXrayKneeDescriptionPanelProps): React.JSX.Element {
  const [generalOpen, setGeneralOpen] = useState(false)
  const [jointSpaceOpen, setJointSpaceOpen] = useState(false)
  const [jointSurfacesOpen, setJointSurfacesOpen] = useState(false)
  const [osteophytesOpen, setOsteophytesOpen] = useState(false)
  const [patellaOpen, setPatellaOpen] = useState(false)

  const stackedOpen =
    generalOpen || jointSpaceOpen || jointSurfacesOpen || osteophytesOpen || patellaOpen

  useEffect(() => {
    onStackedOpenChange(stackedOpen)
  }, [stackedOpen, onStackedOpenChange])

  return (
    <>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setGeneralOpen(true)}
          className={sectionButtonClassName}
        >
          Общее
        </button>
        <button
          type="button"
          onClick={() => setJointSpaceOpen(true)}
          className={sectionButtonClassName}
        >
          Суставная щель
        </button>
        <button
          type="button"
          onClick={() => setJointSurfacesOpen(true)}
          className={sectionButtonClassName}
        >
          Суставные поверхности
        </button>
        <button
          type="button"
          onClick={() => setOsteophytesOpen(true)}
          className={sectionButtonClassName}
        >
          Остеофиты
        </button>
        <button
          type="button"
          onClick={() => setPatellaOpen(true)}
          className={sectionButtonClassName}
        >
          Надколенник
        </button>
      </div>

      {generalOpen && (
        <PatientXrayKneeGeneralModal onAddText={onAddText} onClose={() => setGeneralOpen(false)} />
      )}

      {jointSpaceOpen && (
        <PatientXrayKneeJointSpaceModal
          onAddText={onAddText}
          onClose={() => setJointSpaceOpen(false)}
        />
      )}

      {jointSurfacesOpen && (
        <PatientXrayKneeJointSurfacesModal
          onAddText={onAddText}
          onClose={() => setJointSurfacesOpen(false)}
        />
      )}

      {osteophytesOpen && (
        <PatientXrayKneeOsteophytesModal
          onAddText={onAddText}
          onClose={() => setOsteophytesOpen(false)}
        />
      )}

      {patellaOpen && (
        <PatientXrayKneePatellaModal onAddText={onAddText} onClose={() => setPatellaOpen(false)} />
      )}
    </>
  )
}
