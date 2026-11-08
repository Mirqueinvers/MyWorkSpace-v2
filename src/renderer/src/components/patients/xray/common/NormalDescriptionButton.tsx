import DescriptionPhraseButton from './DescriptionPhraseButton'

interface NormalDescriptionButtonProps {
  /** A whole conclusion block, so it already starts with the blank line that separates it from above. */
  description: string
  diagnosis: string
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
}

export default function NormalDescriptionButton({
  description,
  diagnosis,
  onAddText,
  onSetDiagnosis
}: NormalDescriptionButtonProps): React.JSX.Element {
  const addNormal = (text: string): void => {
    onAddText(text)
    onSetDiagnosis(diagnosis)
  }

  return <DescriptionPhraseButton caption="Норма" phrase={description} onAddText={addNormal} />
}
