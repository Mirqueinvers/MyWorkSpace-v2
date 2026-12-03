import DescriptionPhraseButton from './DescriptionPhraseButton'

interface ParaarticularTissuesButtonProps {
  /** Each joint words the soft tissues a little differently, so the panel passes the sentence. */
  phrase: string
  onAddText: (text: string) => void
}

export default function ParaarticularTissuesButton({
  phrase,
  onAddText
}: ParaarticularTissuesButtonProps): React.JSX.Element {
  return (
    <DescriptionPhraseButton
      caption="Параартикулярные ткани"
      phrase={phrase}
      onAddText={onAddText}
    />
  )
}
