import { useEffect, useState } from 'react'
import DescriptionPhraseButton from '../common/DescriptionPhraseButton'
import NormalDescriptionButton from '../common/NormalDescriptionButton'
import ParaarticularTissuesButton from '../common/ParaarticularTissuesButton'
import {
  HIP_NORMAL_DESCRIPTION,
  HIP_NORMAL_DIAGNOSIS,
  HIP_PARAARTICULAR_TISSUES_PHRASE
} from './description/normal'
import HipGeneralModal from './HipGeneralModal'
import HipJointSpaceModal from './HipJointSpaceModal'
import HipJointSurfacesModal from './HipJointSurfacesModal'
import HipOsteophytesModal from './HipOsteophytesModal'
import HipPubicSymphysisModal from './HipPubicSymphysisModal'

export interface HipDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

const PHLEBOLITHS_PHRASE = 'В проекции органов малого таза определяются тени флеболитов.'

export default function HipDescriptionPanel({
  onAddText,
  onSetDiagnosis,
  onStackedOpenChange
}: HipDescriptionPanelProps): React.JSX.Element {
  const [generalOpen, setGeneralOpen] = useState(false)
  const [jointSpaceOpen, setJointSpaceOpen] = useState(false)
  const [jointSurfacesOpen, setJointSurfacesOpen] = useState(false)
  const [osteophytesOpen, setOsteophytesOpen] = useState(false)
  const [pubicSymphysisOpen, setPubicSymphysisOpen] = useState(false)

  const stackedOpen =
    generalOpen || jointSpaceOpen || jointSurfacesOpen || osteophytesOpen || pubicSymphysisOpen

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
        <button
          type="button"
          onClick={() => setPubicSymphysisOpen(true)}
          className={buttonClassName}
        >
          Лонное сочленение
        </button>

        <DescriptionPhraseButton
          caption="Флеболиты"
          phrase={PHLEBOLITHS_PHRASE}
          onAddText={onAddText}
        />

        <ParaarticularTissuesButton
          phrase={HIP_PARAARTICULAR_TISSUES_PHRASE}
          onAddText={onAddText}
        />

        <NormalDescriptionButton
          description={HIP_NORMAL_DESCRIPTION}
          diagnosis={HIP_NORMAL_DIAGNOSIS}
          onAddText={onAddText}
          onSetDiagnosis={onSetDiagnosis}
        />
      </div>

      {generalOpen && (
        <HipGeneralModal onAddText={onAddText} onClose={() => setGeneralOpen(false)} />
      )}

      {jointSpaceOpen && (
        <HipJointSpaceModal onAddText={onAddText} onClose={() => setJointSpaceOpen(false)} />
      )}

      {jointSurfacesOpen && (
        <HipJointSurfacesModal onAddText={onAddText} onClose={() => setJointSurfacesOpen(false)} />
      )}

      {osteophytesOpen && (
        <HipOsteophytesModal onAddText={onAddText} onClose={() => setOsteophytesOpen(false)} />
      )}

      {pubicSymphysisOpen && (
        <HipPubicSymphysisModal
          onAddText={onAddText}
          onClose={() => setPubicSymphysisOpen(false)}
        />
      )}
    </>
  )
}
