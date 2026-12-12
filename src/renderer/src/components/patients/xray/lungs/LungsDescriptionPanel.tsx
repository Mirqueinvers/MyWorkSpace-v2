import { useEffect, useState } from 'react'
import LungFieldsModal from './LungFieldsModal'

interface LungsDescriptionPanelProps {
  onAddText: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function LungsDescriptionPanel({
  onAddText,
  onStackedOpenChange
}: LungsDescriptionPanelProps): React.JSX.Element {
  const [lungFieldsOpen, setLungFieldsOpen] = useState(false)

  useEffect(() => {
    onStackedOpenChange(lungFieldsOpen)
  }, [lungFieldsOpen, onStackedOpenChange])

  return (
    <>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setLungFieldsOpen(true)} className={buttonClassName}>
          Легочные поля
        </button>
      </div>

      {lungFieldsOpen && (
        <LungFieldsModal onAddText={onAddText} onClose={() => setLungFieldsOpen(false)} />
      )}
    </>
  )
}
