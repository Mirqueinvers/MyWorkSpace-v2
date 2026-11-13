import { useEffect, useState } from 'react'
import {
  LORDOSIS_DESCRIPTIONS,
  LORDOSIS_VARIANTS,
  type LordosisVariant
} from './description/lordosis'
import SpineColumnModal from './SpineColumnModal'
import SpineEndplatesModal from './SpineEndplatesModal'
import SpineIntervertebralDiscsModal from './SpineIntervertebralDiscsModal'
import SpineListhesisModal from './SpineListhesisModal'
import SpineOsteophytesModal from './SpineOsteophytesModal'
import SpineScoliosisModal from './SpineScoliosisModal'

export interface SpineDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

// The four lordosis buttons share two narrow columns, so they get a tighter horizontal padding.
const lordosisButtonClassName = `${buttonClassName} px-2`

export default function SpineDescriptionPanel({
  onAddText,
  onStackedOpenChange
}: SpineDescriptionPanelProps): React.JSX.Element {
  const [columnOpen, setColumnOpen] = useState(false)
  const [discsOpen, setDiscsOpen] = useState(false)
  const [endplatesOpen, setEndplatesOpen] = useState(false)
  const [osteophytesOpen, setOsteophytesOpen] = useState(false)
  const [scoliosisOpen, setScoliosisOpen] = useState(false)
  const [lordosisOpen, setLordosisOpen] = useState(false)
  const [listhesisOpen, setListhesisOpen] = useState(false)

  const stackedOpen =
    columnOpen || discsOpen || endplatesOpen || osteophytesOpen || scoliosisOpen || listhesisOpen

  useEffect(() => {
    onStackedOpenChange(stackedOpen)
  }, [stackedOpen, onStackedOpenChange])

  const addLordosis = (variant: LordosisVariant): void => {
    onAddText(LORDOSIS_DESCRIPTIONS[variant])
    setLordosisOpen(false)
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setColumnOpen(true)} className={buttonClassName}>
          Позвоночный столб
        </button>

        <button type="button" onClick={() => setScoliosisOpen(true)} className={buttonClassName}>
          Сколиоз
        </button>
        <div className="flex flex-col">
          <button
            type="button"
            aria-expanded={lordosisOpen}
            onClick={() => setLordosisOpen((open) => !open)}
            className={buttonClassName}
          >
            Лордоз
          </button>
          <div
            aria-hidden={!lordosisOpen}
            inert={!lordosisOpen}
            className={`grid transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ${
              lordosisOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="grid grid-cols-2 gap-2 pt-2">
                {LORDOSIS_VARIANTS.map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => addLordosis(variant)}
                    className={lordosisButtonClassName}
                  >
                    {variant}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <button type="button" onClick={() => setDiscsOpen(true)} className={buttonClassName}>
          Межпозвонковые диски
        </button>
        <button type="button" onClick={() => setEndplatesOpen(true)} className={buttonClassName}>
          Замыкательные пластинки
        </button>
        <button type="button" onClick={() => setOsteophytesOpen(true)} className={buttonClassName}>
          Остеофиты
        </button>
        <button type="button" onClick={() => setListhesisOpen(true)} className={buttonClassName}>
          Листез
        </button>
      </div>

      {columnOpen && (
        <SpineColumnModal onAddText={onAddText} onClose={() => setColumnOpen(false)} />
      )}

      {discsOpen && (
        <SpineIntervertebralDiscsModal onAddText={onAddText} onClose={() => setDiscsOpen(false)} />
      )}

      {endplatesOpen && (
        <SpineEndplatesModal onAddText={onAddText} onClose={() => setEndplatesOpen(false)} />
      )}

      {osteophytesOpen && (
        <SpineOsteophytesModal onAddText={onAddText} onClose={() => setOsteophytesOpen(false)} />
      )}

      {scoliosisOpen && (
        <SpineScoliosisModal onAddText={onAddText} onClose={() => setScoliosisOpen(false)} />
      )}

      {listhesisOpen && (
        <SpineListhesisModal onAddText={onAddText} onClose={() => setListhesisOpen(false)} />
      )}
    </>
  )
}
