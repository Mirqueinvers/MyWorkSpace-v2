import { useEffect, useState } from 'react'
import DescriptionPhraseButton from '../common/DescriptionPhraseButton'
import NormalDescriptionButton from '../common/NormalDescriptionButton'
import KneeGeneralModal from './KneeGeneralModal'
import KneeJointSpaceModal from './KneeJointSpaceModal'
import KneeJointSurfacesModal from './KneeJointSurfacesModal'
import KneeOsteophytesModal from './KneeOsteophytesModal'
import KneePatellaModal from './KneePatellaModal'
import {
  OSGOOD_SCHLATTER_DESCRIPTIONS,
  OSGOOD_SCHLATTER_SIDES,
  type OsgoodSchlatterSide
} from './description/osgoodSchlatter'

export interface KneeDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

const sectionButtonClassName = `${buttonClassName} px-3`

// The three side buttons share one narrow row, so they get a tighter horizontal padding.
const sideButtonClassName = `${buttonClassName} px-2`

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
  const [osgoodSchlatterOpen, setOsgoodSchlatterOpen] = useState(false)

  const stackedOpen =
    generalOpen || jointSpaceOpen || jointSurfacesOpen || osteophytesOpen || patellaOpen

  useEffect(() => {
    onStackedOpenChange(stackedOpen)
  }, [stackedOpen, onStackedOpenChange])

  const addOsgoodSchlatter = (side: OsgoodSchlatterSide): void => {
    const { conclusion, diagnosis } = OSGOOD_SCHLATTER_DESCRIPTIONS[side]
    // A whole conclusion starts a blank line below the text above it, as in NormalDescriptionButton.
    onAddText(`\n${conclusion}`)
    onSetDiagnosis(diagnosis)
  }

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

        {/* The wrapper keeps the toggle and its unfolding row one item of the gap-2 column above,
            so a folded row leaves no stray gap behind. */}
        <div className="flex flex-col">
          <button
            type="button"
            aria-expanded={osgoodSchlatterOpen}
            onClick={() => setOsgoodSchlatterOpen((open) => !open)}
            className={sectionButtonClassName}
          >
            Осгуда-Шляттера
          </button>
          {/* `0fr` → `1fr` is what makes the row grow smoothly; the inner `overflow-hidden` clips the
              buttons while the grid row is still shorter than they are. */}
          <div
            aria-hidden={!osgoodSchlatterOpen}
            inert={!osgoodSchlatterOpen}
            className={`grid transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ${
              osgoodSchlatterOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="grid grid-cols-3 gap-2 pt-2">
                {OSGOOD_SCHLATTER_SIDES.map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => addOsgoodSchlatter(side)}
                    className={sideButtonClassName}
                  >
                    {side}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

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
