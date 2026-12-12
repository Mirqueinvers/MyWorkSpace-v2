import { useEffect, useState } from 'react'
import NormalDescriptionButton from '../common/NormalDescriptionButton'
import FootCalcaneusModal from './FootCalcaneusModal'
import FootLongitudinalFlatfootModal from './FootLongitudinalFlatfootModal'
import FootModal from './FootModal'
import { FOOT_NORMAL_DESCRIPTION, FOOT_NORMAL_DIAGNOSIS } from './description/normal'

export interface FootDescriptionPanelProps {
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

export default function FootDescriptionPanel({
  onAddText,
  onSetDiagnosis,
  onStackedOpenChange
}: FootDescriptionPanelProps): React.JSX.Element {
  const [feetOpen, setFeetOpen] = useState(false)
  const [calcaneusOpen, setCalcaneusOpen] = useState(false)
  const [longitudinalFlatfootOpen, setLongitudinalFlatfootOpen] = useState(false)

  const stackedOpen = feetOpen || calcaneusOpen || longitudinalFlatfootOpen

  useEffect(() => {
    onStackedOpenChange(stackedOpen)
  }, [stackedOpen, onStackedOpenChange])

  return (
    <>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setFeetOpen(true)} className={buttonClassName}>
          Стопы
        </button>

        <button type="button" onClick={() => setCalcaneusOpen(true)} className={buttonClassName}>
          Пяточные кости
        </button>

        <button
          type="button"
          onClick={() => setLongitudinalFlatfootOpen(true)}
          className={buttonClassName}
        >
          Продольное плоскостопие
        </button>

        <NormalDescriptionButton
          description={FOOT_NORMAL_DESCRIPTION}
          diagnosis={FOOT_NORMAL_DIAGNOSIS}
          onAddText={onAddText}
          onSetDiagnosis={onSetDiagnosis}
        />
      </div>

      {feetOpen && <FootModal onAddText={onAddText} onClose={() => setFeetOpen(false)} />}

      {calcaneusOpen && (
        <FootCalcaneusModal onAddText={onAddText} onClose={() => setCalcaneusOpen(false)} />
      )}

      {longitudinalFlatfootOpen && (
        <FootLongitudinalFlatfootModal
          onAddText={onAddText}
          onClose={() => setLongitudinalFlatfootOpen(false)}
        />
      )}
    </>
  )
}
