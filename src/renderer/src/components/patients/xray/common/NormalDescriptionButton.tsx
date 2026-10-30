import DescriptionPhraseButton from './DescriptionPhraseButton'

interface NormalDescriptionButtonProps {
  onAddText: (text: string) => void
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

export default function NormalDescriptionButton({
  onAddText
}: NormalDescriptionButtonProps): React.JSX.Element {
  return <DescriptionPhraseButton caption="Норма" phrase={NORMAL_PHRASE} onAddText={onAddText} />
}
