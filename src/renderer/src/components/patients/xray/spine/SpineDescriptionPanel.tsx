import { useEffect, useState } from 'react'
import SpineColumnModal from './SpineColumnModal'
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

export default function SpineDescriptionPanel({
  onAddText,
  onStackedOpenChange
}: SpineDescriptionPanelProps): React.JSX.Element {
  const [columnOpen, setColumnOpen] = useState(false)
  const [scoliosisOpen, setScoliosisOpen] = useState(false)

  const stackedOpen = columnOpen || scoliosisOpen

  useEffect(() => {
    onStackedOpenChange(stackedOpen)
  }, [stackedOpen, onStackedOpenChange])

  return (
    <>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setColumnOpen(true)} className={buttonClassName}>
          Позвоночный столб
        </button>
        <button type="button" onClick={() => setScoliosisOpen(true)} className={buttonClassName}>
          Сколиоз
        </button>
      </div>

      {columnOpen && (
        <SpineColumnModal onAddText={onAddText} onClose={() => setColumnOpen(false)} />
      )}

      {scoliosisOpen && (
        <SpineScoliosisModal onAddText={onAddText} onClose={() => setScoliosisOpen(false)} />
      )}
    </>
  )
}
