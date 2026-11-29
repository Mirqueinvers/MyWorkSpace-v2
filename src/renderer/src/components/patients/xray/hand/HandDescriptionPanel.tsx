import { useEffect, useState } from 'react'
import DescriptionPhraseButton from '../common/DescriptionPhraseButton'
import HandDistalMcpModal from './HandDistalMcpModal'
import { HAND_NORMAL_DESCRIPTION } from './description/normal'

interface HandDescriptionPanelProps {
  onAddText: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function HandDescriptionPanel({
  onAddText,
  onStackedOpenChange
}: HandDescriptionPanelProps): React.JSX.Element {
  const [distalMcpOpen, setDistalMcpOpen] = useState(false)

  useEffect(() => {
    onStackedOpenChange(distalMcpOpen)
  }, [distalMcpOpen, onStackedOpenChange])

  return (
    <>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setDistalMcpOpen(true)} className={buttonClassName}>
          Группы
        </button>

        <DescriptionPhraseButton
          caption="Норма"
          phrase={HAND_NORMAL_DESCRIPTION}
          onAddText={onAddText}
        />
      </div>

      {distalMcpOpen && (
        <HandDistalMcpModal onAddText={onAddText} onClose={() => setDistalMcpOpen(false)} />
      )}
    </>
  )
}
