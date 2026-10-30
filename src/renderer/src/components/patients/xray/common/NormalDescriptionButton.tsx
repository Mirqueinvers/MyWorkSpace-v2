import DescriptionPhraseButton from './DescriptionPhraseButton'

interface NormalDescriptionButtonProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
}

// The phrase names both knee joints, so another joint needs its own normal button.
const NORMAL_PHRASE = [
  'На представленных рентгенограммах обоих коленных суставов костно-деструктивных и ' +
    'костно-травматических изменений не выявлено. Конгруэнтность суставных поверхностей ' +
    'не нарушена.',
  'Рентгенологические суставные щели симметричны, равномерной высоты, не сужены.',
  'Суставные поверхности ровные, чёткие, без признаков деформации.',
  'Параартикулярные ткани не имеют рентгено-позитивных признаков изменений.'
].join('\n')

// The norm is a whole conclusion, so the block starts one blank line below the text above it.
const NORMAL_BLOCK = `\n${NORMAL_PHRASE}`

const NORMAL_DIAGNOSIS =
  'Рентген-признаков патологических изменений коленных суставов не обнаружено.'

export default function NormalDescriptionButton({
  onAddText,
  onSetDiagnosis
}: NormalDescriptionButtonProps): React.JSX.Element {
  const addNormal = (text: string): void => {
    onAddText(text)
    onSetDiagnosis(NORMAL_DIAGNOSIS)
  }

  return <DescriptionPhraseButton caption="Норма" phrase={NORMAL_BLOCK} onAddText={addNormal} />
}
