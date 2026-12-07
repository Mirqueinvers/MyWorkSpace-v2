import { useEffect, useState } from 'react'
import ElbowGeneralModal from './ElbowGeneralModal'

export interface ElbowDescriptionPanelProps {
  onAddText: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function ElbowDescriptionPanel({
  onAddText,
  onStackedOpenChange
}: ElbowDescriptionPanelProps): React.JSX.Element {
  const [generalOpen, setGeneralOpen] = useState(false)

  useEffect(() => {
    onStackedOpenChange(generalOpen)
  }, [generalOpen, onStackedOpenChange])

  return (
    <>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setGeneralOpen(true)} className={buttonClassName}>
          Общее
        </button>
      </div>

      {generalOpen && (
        <ElbowGeneralModal onAddText={onAddText} onClose={() => setGeneralOpen(false)} />
      )}
    </>
  )
}
