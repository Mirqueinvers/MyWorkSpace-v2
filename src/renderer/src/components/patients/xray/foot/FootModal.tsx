import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  footGeneralDescription,
  toggleOsteoporosisOption,
  type FootBoneDestruction,
  type FootHalluxValgus,
  type FootOsteoporosisOption,
  type FootSoftTissues
} from './description/general'
import FootGeneralMarker from './FootGeneralMarker'
import FootJointMarker from './FootJointMarker'
import footImage from '../../../../assets/foot/foot.jpg'

interface FootModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

interface FootJointPoint {
  label: string
  position: string
}

// Anchors are offsets from the middle of each half of the picture: metatarsophalangeal joints 3.5–4.2 cm
// down from it with the big toe's 4.4 cm inwards, its interphalangeal joint 2.9 cm below; the
// tarsometatarsal ones 6–7 cm further up, sloping towards the lateral edge as the midfoot narrows; over
// them the Chopart pair — talonavicular 3 cm above the third joint, calcaneocuboid 2 cm above the fifth
// and half a centimetre inwards. The mirrored half repeats them on the other side.
// Literal classes on purpose: Tailwind cannot resolve a class name built at runtime.
const FOOT_JOINT_POINTS: readonly FootJointPoint[] = [
  {
    label: 'Плюсне-фаланговый сустав I пальца правой стопы',
    position: 'top-[calc(50%_+_3.5cm)] left-[calc(25%_+_4.4cm)]'
  },
  {
    label: 'Плюсне-фаланговый сустав II пальца правой стопы',
    position: 'top-[calc(50%_+_4.1cm)] left-[calc(25%_+_2cm)]'
  },
  {
    label: 'Плюсне-фаланговый сустав III пальца правой стопы',
    position: 'top-[calc(50%_+_4.2cm)] left-[calc(25%_+_0.4cm)]'
  },
  {
    label: 'Плюсне-фаланговый сустав IV пальца правой стопы',
    position: 'top-[calc(50%_+_3.6cm)] left-[calc(25%_-_1.15cm)]'
  },
  {
    label: 'Плюсне-фаланговый сустав V пальца правой стопы',
    position: 'top-[calc(50%_+_2.4cm)] left-[calc(25%_-_3.2cm)]'
  },
  {
    label: 'Межфаланговый сустав I пальца правой стопы',
    position: 'top-[calc(50%_+_6.4cm)] left-[calc(25%_+_5cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав I пальца правой стопы',
    position: 'top-[calc(50%_-_2.5cm)] left-[calc(25%_+_1.9cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав II пальца правой стопы',
    position: 'top-[calc(50%_-_2.3cm)] left-[calc(25%_-_0.2cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав III пальца правой стопы',
    position: 'top-[calc(50%_-_2.7cm)] left-[calc(25%_-_1.4cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав IV пальца правой стопы',
    position: 'top-[calc(50%_-_3.2cm)] left-[calc(25%_-_2.4cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав V пальца правой стопы',
    position: 'top-[calc(50%_-_4.6cm)] left-[calc(25%_-_3.2cm)]'
  },
  {
    label: 'Таранно-ладьевидный сустав правой стопы',
    position: 'top-[calc(50%_-_5.7cm)] left-[calc(25%_+_0.2cm)]'
  },
  {
    label: 'Пяточно-кубовидный сустав правой стопы',
    position: 'top-[calc(50%_-_6.6cm)] left-[calc(25%_-_2.4cm)]'
  },
  {
    label: 'Плюсне-фаланговый сустав I пальца левой стопы',
    position: 'top-[calc(50%_+_3.5cm)] left-[calc(75%_-_4.4cm)]'
  },
  {
    label: 'Плюсне-фаланговый сустав II пальца левой стопы',
    position: 'top-[calc(50%_+_4.1cm)] left-[calc(75%_-_2cm)]'
  },
  {
    label: 'Плюсне-фаланговый сустав III пальца левой стопы',
    position: 'top-[calc(50%_+_4.2cm)] left-[calc(75%_-_0.4cm)]'
  },
  {
    label: 'Плюсне-фаланговый сустав IV пальца левой стопы',
    position: 'top-[calc(50%_+_3.6cm)] left-[calc(75%_+_1.15cm)]'
  },
  {
    label: 'Плюсне-фаланговый сустав V пальца левой стопы',
    position: 'top-[calc(50%_+_2.4cm)] left-[calc(75%_+_3.2cm)]'
  },
  {
    label: 'Межфаланговый сустав I пальца левой стопы',
    position: 'top-[calc(50%_+_6.4cm)] left-[calc(75%_-_5cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав I пальца левой стопы',
    position: 'top-[calc(50%_-_2.5cm)] left-[calc(75%_-_1.9cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав II пальца левой стопы',
    position: 'top-[calc(50%_-_2.3cm)] left-[calc(75%_+_0.2cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав III пальца левой стопы',
    position: 'top-[calc(50%_-_2.7cm)] left-[calc(75%_+_1.4cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав IV пальца левой стопы',
    position: 'top-[calc(50%_-_3.2cm)] left-[calc(75%_+_2.4cm)]'
  },
  {
    label: 'Предплюсне-плюсневый сустав V пальца левой стопы',
    position: 'top-[calc(50%_-_4.6cm)] left-[calc(75%_+_3.2cm)]'
  },
  {
    label: 'Таранно-ладьевидный сустав левой стопы',
    position: 'top-[calc(50%_-_5.7cm)] left-[calc(75%_-_0.2cm)]'
  },
  {
    label: 'Пяточно-кубовидный сустав левой стопы',
    position: 'top-[calc(50%_-_6.6cm)] left-[calc(75%_+_2.4cm)]'
  }
]

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

const DEFAULT_BONE_DESTRUCTION: FootBoneDestruction = 'Не выявлены'

const DEFAULT_HALLUX_VALGUS: FootHalluxValgus = 'Норма'

const DEFAULT_SOFT_TISSUES: FootSoftTissues = 'Не изменены'

export default function FootModal({ onAddText, onClose }: FootModalProps): React.JSX.Element {
  const [boneDestruction, setBoneDestruction] =
    useState<FootBoneDestruction>(DEFAULT_BONE_DESTRUCTION)
  const [osteoporosis, setOsteoporosis] = useState<readonly FootOsteoporosisOption[]>([])
  const [halluxValgus, setHalluxValgus] = useState<FootHalluxValgus>(DEFAULT_HALLUX_VALGUS)
  const [softTissues, setSoftTissues] = useState<FootSoftTissues>(DEFAULT_SOFT_TISSUES)

  const toggleOsteoporosis = (option: FootOsteoporosisOption): void => {
    setOsteoporosis((current) => toggleOsteoporosisOption(current, option))
  }

  const addDescription = (): void => {
    // The window opens a new part of the protocol, so the block starts one blank line below the text.
    onAddText(
      `\n${footGeneralDescription({
        boneDestruction,
        osteoporosis,
        halluxValgus,
        softTissues
      }).join(' ')}`
    )
    onClose()
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Стопы"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание в текстовое поле"
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            onClick={onClose}
            className={`ml-auto ${closeButtonClassName}`}
          >
            ✕
          </button>
        </header>

        <div className="relative flex min-h-0 flex-1">
          <FootGeneralMarker
            boneDestruction={boneDestruction}
            onBoneDestructionChange={setBoneDestruction}
            osteoporosis={osteoporosis}
            onOsteoporosisToggle={toggleOsteoporosis}
            halluxValgus={halluxValgus}
            onHalluxValgusChange={setHalluxValgus}
            softTissues={softTissues}
            onSoftTissuesChange={setSoftTissues}
            className="top-[calc(1.5rem_+_0.5cm)] left-1/2 z-20"
          />

          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Mirrored copy of the same shot: the right foot next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правой стопы"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-[position:center_calc(50%_-_1cm)] bg-no-repeat"
              style={{ backgroundImage: `url(${footImage})` }}
            />
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левой стопы"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-[position:center_calc(50%_-_1cm)] bg-no-repeat"
              style={{ backgroundImage: `url(${footImage})` }}
            />
          </div>

          {FOOT_JOINT_POINTS.map(({ label, position }) => (
            <FootJointMarker key={label} label={label} className={position} />
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
