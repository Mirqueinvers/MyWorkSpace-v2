import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AC_JOINT_CONGRUENCE_OPTIONS,
  AC_JOINT_CYST_OPTIONS,
  AC_JOINT_INITIAL_MARKS,
  AC_JOINT_OSTEOPHYTE_OPTIONS,
  AC_JOINT_SPACE_OPTIONS,
  AC_JOINT_SURFACE_OPTIONS,
  acJointDescription,
  type AcJointMarks,
  type AcJointSideCharacteristics
} from './description/acJoint'

interface ShoulderAcJointModalProps {
  onAddText: (text: string) => void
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
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

// The caption straddles the top border, so each group reads as one boxed block with its own title.
const boxClassName =
  'relative flex flex-col gap-1.5 rounded-lg border border-black px-2.5 pt-3 pb-2.5'

const captionClassName =
  'absolute top-0 left-2 -translate-y-1/2 bg-white px-1 text-sm leading-none font-semibold ' +
  'text-neutral-600'

interface ChoiceBoxProps {
  caption: string
  children: React.ReactNode
}

function ChoiceBox({ caption, children }: ChoiceBoxProps): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className={boxClassName}>
      <span id={captionId} className={captionClassName}>
        {caption}
      </span>
      {children}
    </div>
  )
}

interface ChoiceGroupProps<T extends string> {
  caption: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  /** Long picks do not fit one row: they pair up, an odd list giving the first pick a whole row. */
  paired?: boolean
}

function ChoiceGroup<T extends string>({
  caption,
  options,
  value,
  onChange,
  paired = false
}: ChoiceGroupProps<T>): React.JSX.Element {
  const spanFirst = paired && options.length % 2 === 1

  return (
    <ChoiceBox caption={caption}>
      <div className={paired ? 'grid grid-cols-2 gap-1' : 'flex gap-1'}>
        {options.map((option, index) => {
          const isPicked = option === value
          const spanClassName = spanFirst && index === 0 ? ' col-span-2' : ''
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isPicked}
              onClick={() => onChange(option)}
              className={`${choiceButtonClassName(isPicked)}${spanClassName}`}
            >
              {option}
            </button>
          )
        })}
      </div>
    </ChoiceBox>
  )
}

interface MultiChoiceGroupProps<T extends string> {
  caption: string
  options: readonly T[]
  values: readonly T[]
  onChange: (values: readonly T[]) => void
}

function MultiChoiceGroup<T extends string>({
  caption,
  options,
  values,
  onChange
}: MultiChoiceGroupProps<T>): React.JSX.Element {
  const toggle = (option: T): void => {
    onChange(
      values.includes(option) ? values.filter((value) => value !== option) : [...values, option]
    )
  }

  return (
    <ChoiceBox caption={caption}>
      <div className="grid grid-cols-2 gap-1">
        {options.map((option) => {
          const isPicked = values.includes(option)
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isPicked}
              onClick={() => toggle(option)}
              className={choiceButtonClassName(isPicked)}
            >
              {option}
            </button>
          )
        })}
      </div>
    </ChoiceBox>
  )
}

interface AcJointSideControlsProps {
  mark: 'R' | 'L'
  /** The right joint of the window carries its mark on the left edge, the left joint on the right one. */
  markAtEnd: boolean
  value: AcJointSideCharacteristics
  onChange: (value: AcJointSideCharacteristics) => void
}

function AcJointSideControls({
  mark,
  markAtEnd,
  value,
  onChange
}: AcJointSideControlsProps): React.JSX.Element {
  const update = (patch: Partial<AcJointSideCharacteristics>): void =>
    onChange({ ...value, ...patch })

  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <span
        aria-hidden="true"
        className={`text-2xl leading-none font-semibold text-neutral-900 ${markAtEnd ? 'self-end' : 'self-start'}`}
      >
        {mark}
      </span>
      <ChoiceGroup
        caption="Конгруэнтность"
        options={AC_JOINT_CONGRUENCE_OPTIONS}
        value={value.congruence}
        onChange={(congruence) => update({ congruence })}
      />
      <ChoiceGroup
        caption="Суставная щель"
        options={AC_JOINT_SPACE_OPTIONS}
        value={value.jointSpace}
        onChange={(jointSpace) => update({ jointSpace })}
        paired
      />
      <ChoiceGroup
        caption="Суставные поверхности"
        options={AC_JOINT_SURFACE_OPTIONS}
        value={value.surface}
        onChange={(surface) => update({ surface })}
        paired
      />
      <MultiChoiceGroup
        caption="Остеофиты"
        options={AC_JOINT_OSTEOPHYTE_OPTIONS}
        values={value.osteophytes}
        onChange={(osteophytes) => update({ osteophytes })}
      />
      <MultiChoiceGroup
        caption="Кисты"
        options={AC_JOINT_CYST_OPTIONS}
        values={value.cysts}
        onChange={(cysts) => update({ cysts })}
      />
    </div>
  )
}

export default function ShoulderAcJointModal({
  onAddText,
  onClose
}: ShoulderAcJointModalProps): React.JSX.Element {
  const [marks, setMarks] = useState<AcJointMarks>(AC_JOINT_INITIAL_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const addDescription = (): void => {
    onAddText(acJointDescription(marks))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Акромиально-ключичные суставы"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание акромиально-ключичных суставов в текстовое поле"
            onClick={addDescription}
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

        {/* No picture in this window: the black R/L marks are all that tells the halves apart. */}
        <div className="flex min-h-0 flex-1">
          <section
            role="group"
            aria-label="Правый акромиально-ключичный сустав"
            className="flex min-h-0 w-1/2 flex-col items-center overflow-y-auto border-r border-neutral-200 p-4"
          >
            <AcJointSideControls
              mark="R"
              markAtEnd={false}
              value={marks.right}
              onChange={(right) => setMarks((current) => ({ ...current, right }))}
            />
          </section>

          <section
            role="group"
            aria-label="Левый акромиально-ключичный сустав"
            className="flex min-h-0 w-1/2 flex-col items-center overflow-y-auto p-4"
          >
            <AcJointSideControls
              mark="L"
              markAtEnd
              value={marks.left}
              onChange={(left) => setMarks((current) => ({ ...current, left }))}
            />
          </section>
        </div>
      </div>
    </div>,
    document.body
  )
}
