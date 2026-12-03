import { useEffect, useState } from 'react'
import DescriptionPhraseButton from '../common/DescriptionPhraseButton'
import AnkleGeneralModal from './AnkleGeneralModal'
import AnkleJointSpaceModal from './AnkleJointSpaceModal'
import AnkleJointSurfacesModal from './AnkleJointSurfacesModal'
import AnkleOsteophytesModal from './AnkleOsteophytesModal'

export interface AnkleDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

const PARAARTICULAR_TISSUES_PHRASE =
  'Параартикулярные мягкие ткани не имеют рентген-позитивных признаков изменений.'

export default function AnkleDescriptionPanel({
  onAddText,
  onStackedOpenChange
}: AnkleDescriptionPanelProps): React.JSX.Element {
  const [generalOpen, setGeneralOpen] = useState(false)
  const [jointSpaceOpen, setJointSpaceOpen] = useState(false)
  const [jointSurfacesOpen, setJointSurfacesOpen] = useState(false)
  const [osteophytesOpen, setOsteophytesOpen] = useState(false)

  const stackedOpen = generalOpen || jointSpaceOpen || jointSurfacesOpen || osteophytesOpen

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

        <DescriptionPhraseButton
          caption="Параартикулярные ткани"
          phrase={PARAARTICULAR_TISSUES_PHRASE}
          onAddText={onAddText}
        />
      </div>

      {generalOpen && (
        <AnkleGeneralModal onAddText={onAddText} onClose={() => setGeneralOpen(false)} />
      )}

      {jointSpaceOpen && (
        <AnkleJointSpaceModal onAddText={onAddText} onClose={() => setJointSpaceOpen(false)} />
      )}

      {jointSurfacesOpen && (
        <AnkleJointSurfacesModal
          onAddText={onAddText}
          onClose={() => setJointSurfacesOpen(false)}
        />
      )}

      {osteophytesOpen && (
        <AnkleOsteophytesModal onAddText={onAddText} onClose={() => setOsteophytesOpen(false)} />
      )}
    </>
  )
}
