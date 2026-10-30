interface DescriptionPhraseButtonProps {
  caption: string
  phrase: string
  onAddText: (text: string) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function DescriptionPhraseButton({
  caption,
  phrase,
  onAddText
}: DescriptionPhraseButtonProps): React.JSX.Element {
  return (
    <button type="button" onClick={() => onAddText(phrase)} className={buttonClassName}>
      {caption}
    </button>
  )
}
