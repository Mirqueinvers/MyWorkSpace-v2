import { useEffect, useState } from 'react'
import SinusesModal from './SinusesModal'

export interface SinusesDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function SinusesDescriptionPanel({
  onAddText,
  onStackedOpenChange
}: SinusesDescriptionPanelProps): React.JSX.Element {
  const [sinusesOpen, setSinusesOpen] = useState(false)

  useEffect(() => {
    onStackedOpenChange(sinusesOpen)
  }, [sinusesOpen, onStackedOpenChange])

  return (
    <>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setSinusesOpen(true)} className={buttonClassName}>
          Пазухи
        </button>
      </div>

      {sinusesOpen && <SinusesModal onAddText={onAddText} onClose={() => setSinusesOpen(false)} />}
    </>
  )
}
