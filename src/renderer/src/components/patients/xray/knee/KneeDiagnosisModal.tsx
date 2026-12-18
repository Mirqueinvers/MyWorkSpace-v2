import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  KNEE_ARTHROSIS_GRADES,
  KNEE_DEVIATION_OPTIONS,
  KNEE_DIAGNOSIS_DEFAULT,
  KNEE_DIAGNOSIS_GROUPS,
  KNEE_OSTEOPOROSIS_OPTIONS,
  kneeDiagnosis,
  type KneeArthrosisGrade,
  type KneeDeviation,
  type KneeDiagnosis,
  type KneeDiagnosisGroup,
  type KneeOsteoporosis,
  type KneeSideGrades
} from './diagnosis'

interface KneeDiagnosisModalProps {
  onSetDiagnosis: (text: string) => void
  onClose: () => void
}

type KneeSide = keyof KneeSideGrades

const SIDE_SECTIONS: readonly { side: KneeSide; mark: string; title: string }[] = [
  { side: 'right', mark: 'R', title: 'Правый коленный сустав' },
  { side: 'left', mark: 'L', title: 'Левый коленный сустав' }
]

const GROUP_CAPTIONS: Record<KneeDiagnosisGroup, string> = {
  gonarthrosis: 'Артроз',
  patellofemoral: 'Артроз пателлофеморального сустава'
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

const lateralisationMarkClassName =
  'flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-neutral-100 text-sm ' +
  'leading-none font-semibold text-neutral-500'

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1.5 text-sm leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

const groupRowClassName = 'flex flex-col gap-1.5 py-3.5'
const groupCaptionClassName = 'text-xs font-medium text-neutral-600'

interface OptionGroupProps<T extends string> {
  caption: string
  options: readonly T[]
  value: T | null
  onPick: (option: T) => void
}

function OptionGroup<T extends string>({
  caption,
  options,
  value,
  onPick
}: OptionGroupProps<T>): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className={groupRowClassName}>
      <span id={captionId} className={groupCaptionClassName}>
        {caption}
      </span>
      <div className="flex gap-1">
        {options.map((option) => {
          const isPicked = option === value
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isPicked}
              onClick={() => onPick(option)}
              className={choiceButtonClassName(isPicked)}
            >
              {option}
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface EndoprosthesisGroupProps {
  value: boolean
  onToggle: () => void
}

function EndoprosthesisGroup({ value, onToggle }: EndoprosthesisGroupProps): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className={groupRowClassName}>
      <span id={captionId} className={groupCaptionClassName}>
        Эндопротезирование
      </span>
      <div className="flex gap-1">
        <button
          type="button"
          aria-pressed={value}
          onClick={onToggle}
          className={choiceButtonClassName(value)}
        >
          Эндопротез
        </button>
      </div>
    </div>
  )
}

export default function KneeDiagnosisModal({
  onSetDiagnosis,
  onClose
}: KneeDiagnosisModalProps): React.JSX.Element {
  const [diagnosis, setDiagnosis] = useState<KneeDiagnosis>(KNEE_DIAGNOSIS_DEFAULT)

  // Escape closes the window; the detail window under it steps aside while this one is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const pickGrade = (
    group: KneeDiagnosisGroup,
    side: KneeSide,
    grade: KneeArthrosisGrade
  ): void => {
    setDiagnosis((current) => ({
      ...current,
      grades: {
        ...current.grades,
        [group]: { ...current.grades[group], [side]: grade }
      }
    }))
  }

  const toggleEndoprosthesis = (side: KneeSide): void => {
    setDiagnosis((current) => ({
      ...current,
      endoprosthesis: { ...current.endoprosthesis, [side]: !current.endoprosthesis[side] }
    }))
  }

  const toggleDeviation = (side: KneeSide, option: KneeDeviation): void => {
    setDiagnosis((current) => ({
      ...current,
      deviation: {
        ...current.deviation,
        [side]: current.deviation[side] === option ? null : option
      }
    }))
  }

  const toggleOsteoporosis = (side: KneeSide, option: KneeOsteoporosis): void => {
    setDiagnosis((current) => ({
      ...current,
      osteoporosis: {
        ...current.osteoporosis,
        [side]: current.osteoporosis[side] === option ? null : option
      }
    }))
  }

  const addDiagnosis = (): void => {
    onSetDiagnosis(kneeDiagnosis(diagnosis))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Заключение: коленные суставы"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить заключение в поле ввода"
            onClick={addDiagnosis}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <h3 className="mr-auto text-xs font-semibold tracking-wide text-neutral-800">
            Заключение: коленные суставы
          </h3>
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            onClick={onClose}
            className={closeButtonClassName}
          >
            ✕
          </button>
        </header>

        <div className="flex min-h-0 flex-1">
          {SIDE_SECTIONS.map(({ side, mark, title }, index) => (
            <section
              key={side}
              aria-label={title}
              className={
                'flex min-h-0 w-1/2 flex-col' + (index === 0 ? '' : ' border-l border-neutral-100')
              }
            >
              <div className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
                <span aria-hidden="true" className={lateralisationMarkClassName}>
                  {mark}
                </span>
                <h4 className="text-sm font-medium text-neutral-900">{title}</h4>
              </div>

              <div className="no-scrollbar flex min-h-0 flex-1 flex-col divide-y divide-neutral-100 overflow-y-auto px-4">
                {KNEE_DIAGNOSIS_GROUPS.map((group) => (
                  <OptionGroup
                    key={group}
                    caption={GROUP_CAPTIONS[group]}
                    options={KNEE_ARTHROSIS_GRADES}
                    value={diagnosis.grades[group][side]}
                    onPick={(grade) => pickGrade(group, side, grade)}
                  />
                ))}
                <EndoprosthesisGroup
                  value={diagnosis.endoprosthesis[side]}
                  onToggle={() => toggleEndoprosthesis(side)}
                />
                <OptionGroup
                  caption="Девиация"
                  options={KNEE_DEVIATION_OPTIONS}
                  value={diagnosis.deviation[side]}
                  onPick={(option) => toggleDeviation(side, option)}
                />
                <OptionGroup
                  caption="Остеопороз"
                  options={KNEE_OSTEOPOROSIS_OPTIONS}
                  value={diagnosis.osteoporosis[side]}
                  onPick={(option) => toggleOsteoporosis(side, option)}
                />
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
