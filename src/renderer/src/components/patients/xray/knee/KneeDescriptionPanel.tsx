import { useEffect, useState } from 'react'
import DescriptionPhraseButton from '../common/DescriptionPhraseButton'
import NormalDescriptionButton from '../common/NormalDescriptionButton'
import KneeGeneralModal from './KneeGeneralModal'
import KneeJointSpaceModal from './KneeJointSpaceModal'
import KneeJointSurfacesModal from './KneeJointSurfacesModal'
import KneeOsteophytesModal from './KneeOsteophytesModal'
import KneePatellaModal from './KneePatellaModal'

export interface KneeDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const sectionButtonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

const PARAARTICULAR_TISSUES_PHRASE =
  'Параартикулярные ткани не имеют рентгено-позитивных признаков изменений.'

export default function KneeDescriptionPanel({
  onAddText,
  onSetDiagnosis,
  onStackedOpenChange
}: KneeDescriptionPanelProps): React.JSX.Element {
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
        <DescriptionPhraseButton
          caption="Параартикулярные ткани"
          phrase={PARAARTICULAR_TISSUES_PHRASE}
          onAddText={onAddText}
        />
        <NormalDescriptionButton onAddText={onAddText} onSetDiagnosis={onSetDiagnosis} />
      </div>

      {generalOpen && (
        <KneeGeneralModal onAddText={onAddText} onClose={() => setGeneralOpen(false)} />
      )}

      {jointSpaceOpen && (
        <KneeJointSpaceModal onAddText={onAddText} onClose={() => setJointSpaceOpen(false)} />
      )}

      {jointSurfacesOpen && (
        <KneeJointSurfacesModal onAddText={onAddText} onClose={() => setJointSurfacesOpen(false)} />
      )}

      {osteophytesOpen && (
        <KneeOsteophytesModal onAddText={onAddText} onClose={() => setOsteophytesOpen(false)} />
      )}

      {patellaOpen && (
        <KneePatellaModal onAddText={onAddText} onClose={() => setPatellaOpen(false)} />
      )}
    </>
  )
}
