import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  SPINE_DIAGNOSIS_DEFAULT,
  SPINE_LISTHESIS_DEGREES,
  SPINE_LISTHESIS_OPTIONS,
  SPINE_OSTEOCHONDROSIS_GRADES,
  SPINE_SCOLIOSIS_SHAPES,
  SPINE_SCOLIOSIS_SIDES,
  SPINE_SEGMENTS,
  SPINE_VERTEBRA_LABELS,
  spineDiagnosis,
  type SpineDiagnosis,
  type SpineListhesisDegree,
  type SpineListhesisKind,
  type SpineOsteochondrosisGrade,
  type SpineScoliosisShape,
  type SpineScoliosisSide
} from './diagnosis'
import type { SpineSection } from './section'

export interface SpineDiagnosisModalProps {
  section?: SpineSection
  onSetDiagnosis: (text: string) => void
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1.5 text-sm leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

const groupRowClassName = 'flex flex-col gap-1.5 py-3.5'
const groupCaptionClassName = 'text-xs font-medium text-neutral-600'

const selectFieldClassName = 'flex min-w-0 flex-1 flex-col gap-1'
const selectLabelClassName = 'text-xs text-neutral-500'
const selectClassName =
  'w-full min-w-0 rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300'

interface GroupProps {
  caption: string
  children: React.ReactNode
}

function Group({ caption, children }: GroupProps): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className={groupRowClassName}>
      <span id={captionId} className={groupCaptionClassName}>
        {caption}
      </span>
      <div className="flex gap-2">{children}</div>
    </div>
  )
}

interface ChoiceProps<T extends string> {
  options: readonly T[]
  value: T | null
  onPick: (option: T) => void
}

function Choices<T extends string>({ options, value, onPick }: ChoiceProps<T>): React.JSX.Element {
  return (
    <>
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
    </>
  )
}

interface SelectFieldProps<T extends string> {
  label: string
  options: readonly T[]
  value: T | null
  onChange: (value: T | null) => void
}

function SelectField<T extends string>({
  label,
  options,
  value,
  onChange
}: SelectFieldProps<T>): React.JSX.Element {
  return (
    <label className={selectFieldClassName}>
      <span className={selectLabelClassName}>{label}</span>
      <select
        value={value ?? ''}
        onChange={(event) =>
          onChange(options.find((option) => option === event.target.value) ?? null)
        }
        className={selectClassName}
      >
        <option value="">Не выбран</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

function pickOrClear<T>(current: T | null, option: T): T | null {
  return current === option ? null : option
}

export default function SpineDiagnosisModal({
  section = 'lumbar',
  onSetDiagnosis,
  onClose
}: SpineDiagnosisModalProps): React.JSX.Element {
  const [diagnosis, setDiagnosis] = useState<SpineDiagnosis>(SPINE_DIAGNOSIS_DEFAULT)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const patch = (change: (current: SpineDiagnosis) => Partial<SpineDiagnosis>): void =>
    setDiagnosis((current) => ({ ...current, ...change(current) }))

  const pickOsteochondrosis = (grade: SpineOsteochondrosisGrade): void =>
    patch(() => ({ osteochondrosis: grade }))

  const pickListhesisKind = (kind: SpineListhesisKind | null): void =>
    patch((current) => ({ listhesis: { ...current.listhesis, kind } }))

  const pickListhesisVertebra = (vertebra: string | null): void =>
    patch((current) => ({ listhesis: { ...current.listhesis, vertebra } }))

  const pickListhesisDegree = (degree: SpineListhesisDegree | null): void =>
    patch((current) => ({ listhesis: { ...current.listhesis, degree } }))

  const pickSchmorlFrom = (from: string | null): void =>
    patch((current) => ({ schmorl: { ...current.schmorl, from } }))

  const pickSchmorlTo = (to: string | null): void =>
    patch((current) => ({ schmorl: { ...current.schmorl, to } }))

  const pickScoliosisShape = (shape: SpineScoliosisShape): void =>
    patch((current) => ({
      scoliosis: { ...current.scoliosis, shape: pickOrClear(current.scoliosis.shape, shape) }
    }))

  const pickScoliosisSide = (side: SpineScoliosisSide): void =>
    patch((current) => ({
      scoliosis: { ...current.scoliosis, side: pickOrClear(current.scoliosis.side, side) }
    }))

  const addDiagnosis = (): void => {
    onSetDiagnosis(spineDiagnosis(diagnosis, section))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Заключение: позвоночник"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить заключение в поле ввода"
            onClick={addDiagnosis}
            className={`mr-auto ${addButtonClassName}`}
          >
            Добавить
          </button>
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

        <div className="no-scrollbar flex min-h-0 flex-1 flex-col divide-y divide-neutral-100 overflow-y-auto px-4">
          <Group caption="Остеохондроз">
            <Choices
              options={SPINE_OSTEOCHONDROSIS_GRADES}
              value={diagnosis.osteochondrosis}
              onPick={pickOsteochondrosis}
            />
          </Group>

          <Group caption="Дегенеративно-дистрофические изменения">
            <button
              type="button"
              aria-pressed={diagnosis.spondylosis}
              onClick={() => patch((current) => ({ spondylosis: !current.spondylosis }))}
              className={choiceButtonClassName(diagnosis.spondylosis)}
            >
              Деформирующий спондилез
            </button>
            <button
              type="button"
              aria-pressed={diagnosis.spondyloarthrosis}
              onClick={() =>
                patch((current) => ({ spondyloarthrosis: !current.spondyloarthrosis }))
              }
              className={choiceButtonClassName(diagnosis.spondyloarthrosis)}
            >
              Спондилоартроз
            </button>
          </Group>

          <Group caption="Листез">
            <SelectField
              label="Вид"
              options={SPINE_LISTHESIS_OPTIONS}
              value={diagnosis.listhesis.kind}
              onChange={pickListhesisKind}
            />
            <SelectField
              label="Позвонок"
              options={SPINE_VERTEBRA_LABELS}
              value={diagnosis.listhesis.vertebra}
              onChange={pickListhesisVertebra}
            />
            <SelectField
              label="Степень"
              options={SPINE_LISTHESIS_DEGREES}
              value={diagnosis.listhesis.degree}
              onChange={pickListhesisDegree}
            />
          </Group>

          <Group caption="Нестабильность">
            <SelectField
              label="Сегмент"
              options={SPINE_SEGMENTS}
              value={diagnosis.instability}
              onChange={(segment) => patch(() => ({ instability: segment }))}
            />
          </Group>

          <Group caption="Грыжи Шморля">
            <SelectField
              label="От"
              options={SPINE_VERTEBRA_LABELS}
              value={diagnosis.schmorl.from}
              onChange={pickSchmorlFrom}
            />
            <SelectField
              label="До"
              options={SPINE_VERTEBRA_LABELS}
              value={diagnosis.schmorl.to}
              onChange={pickSchmorlTo}
            />
          </Group>

          <Group caption="Сколиоз">
            <Choices
              options={SPINE_SCOLIOSIS_SHAPES}
              value={diagnosis.scoliosis.shape}
              onPick={pickScoliosisShape}
            />
          </Group>

          <Group caption="Сторона сколиоза">
            <Choices
              options={SPINE_SCOLIOSIS_SIDES}
              value={diagnosis.scoliosis.side}
              onPick={pickScoliosisSide}
            />
          </Group>
        </div>
      </div>
    </div>,
    document.body
  )
}

export function CervicalSpineDiagnosisModal(props: SpineDiagnosisModalProps): React.JSX.Element {
  return <SpineDiagnosisModal {...props} section="cervical" />
}

export function ThoracicSpineDiagnosisModal(props: SpineDiagnosisModalProps): React.JSX.Element {
  return <SpineDiagnosisModal {...props} section="thoracic" />
}

export function ThoracolumbarSpineDiagnosisModal(
  props: SpineDiagnosisModalProps
): React.JSX.Element {
  return <SpineDiagnosisModal {...props} section="thoracolumbar" />
}
