import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { JOINT_SPACE_DESCRIPTIONS, jointSpaceDescription } from './description/jointSpace'
import { type JointSpacePointNote, type JointSpacePointPlace } from './description/common'
import MarkerSelect from '../../../ui/MarkerSelect'
import kneeLeftImage from '../../../../assets/knee/knee-left.jpg'
import kneeRightImage from '../../../../assets/knee/knee-right.jpg'

interface PatientXrayKneeJointSpaceModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

const jointSpacePointTop = 'top-[calc(56%_-_0.8cm)]'

type JointSpaceDescription = (typeof JOINT_SPACE_DESCRIPTIONS)[number]

const PROCESS_CHARACTERS = ['Симметричный', 'Асимметричный'] as const
const NARROWING_CHARACTERS = ['Равномерно', 'Неравномерно'] as const

type ProcessCharacter = (typeof PROCESS_CHARACTERS)[number]
type NarrowingCharacter = (typeof NARROWING_CHARACTERS)[number]

const DEFAULT_PROCESS_CHARACTER: ProcessCharacter = 'Симметричный'
const DEFAULT_NARROWING_CHARACTER: NarrowingCharacter = 'Неравномерно'

type JointSpacePointId = 'leftLateral' | 'leftMedial' | 'rightMedial' | 'rightLateral'

type JointSpacePoints = Record<JointSpacePointId, JointSpaceDescription | null>

const EMPTY_JOINT_SPACE_POINTS: JointSpacePoints = {
  leftLateral: null,
  leftMedial: null,
  rightMedial: null,
  rightLateral: null
}

const JOINT_SPACE_POINT_PLACES: Record<JointSpacePointId, JointSpacePointPlace> = {
  leftLateral: { joint: 'left', side: 'lateral' },
  leftMedial: { joint: 'left', side: 'medial' },
  rightMedial: { joint: 'right', side: 'medial' },
  rightLateral: { joint: 'right', side: 'lateral' }
}

const JOINT_SPACE_POINT_IDS: readonly JointSpacePointId[] = [
  'rightLateral',
  'rightMedial',
  'leftMedial',
  'leftLateral'
]

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

interface CharacterChoiceProps<T extends string> {
  caption: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
}

function CharacterChoice<T extends string>({
  caption,
  options,
  value,
  onChange
}: CharacterChoiceProps<T>): React.JSX.Element {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className="flex flex-col gap-1">
      <span id={captionId} className="text-[0.62rem] leading-none text-neutral-500">
        {caption}
      </span>
      <div className="flex gap-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={choiceButtonClassName(option === value)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function PatientXrayKneeJointSpaceModal({
  onAddText,
  onClose
}: PatientXrayKneeJointSpaceModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [jointSpace, setJointSpace] = useState<JointSpacePoints>(EMPTY_JOINT_SPACE_POINTS)

  const [processCharacter, setProcessCharacter] =
    useState<ProcessCharacter>(DEFAULT_PROCESS_CHARACTER)
  const [narrowingCharacter, setNarrowingCharacter] = useState<NarrowingCharacter>(
    DEFAULT_NARROWING_CHARACTER
  )

  const setPointDescription = (
    point: JointSpacePointId,
    description: JointSpaceDescription | null
  ): void => {
    setJointSpace((current) => ({ ...current, [point]: description }))
  }

  const hasDescribedPoints = JOINT_SPACE_POINT_IDS.some((point) => jointSpace[point] !== null)

  const addDescription = (): void => {
    const notes = JOINT_SPACE_POINT_IDS.flatMap((point): JointSpacePointNote[] => {
      const description = jointSpace[point]
      return description === null ? [] : [{ ...JOINT_SPACE_POINT_PLACES[point], description }]
    })

    if (notes.length === 0) return

    onAddText(
      jointSpaceDescription(notes, { process: processCharacter, narrowing: narrowingCharacter })
    )
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставная щель коленных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание суставной щели в текстовое поле"
            disabled={!hasDescribedPoints}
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

        <div className="relative flex min-h-0 flex-1">
          <div className="absolute top-6 left-1/2 z-20 flex w-full max-w-xs -translate-x-1/2 flex-col gap-2.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg shadow-neutral-900/10">
            <CharacterChoice
              caption="Характер процесса"
              options={PROCESS_CHARACTERS}
              value={processCharacter}
              onChange={setProcessCharacter}
            />
            <CharacterChoice
              caption="Характер сужения"
              options={NARROWING_CHARACTERS}
              value={narrowingCharacter}
              onChange={setNarrowingCharacter}
            />
          </div>

          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого коленного сустава"
              className="h-full bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${kneeLeftImage})` }}
            />
            <MarkerSelect
              label="Правая латеральная точка суставной щели"
              options={JOINT_SPACE_DESCRIPTIONS}
              value={jointSpace.rightLateral}
              onChange={(description) => setPointDescription('rightLateral', description)}
              className={`${jointSpacePointTop} left-1/3`}
            />
            <MarkerSelect
              label="Правая медиальная точка суставной щели"
              options={JOINT_SPACE_DESCRIPTIONS}
              value={jointSpace.rightMedial}
              onChange={(description) => setPointDescription('rightMedial', description)}
              className={`${jointSpacePointTop} left-2/3`}
              align="end"
            />
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого коленного сустава"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${kneeRightImage})` }}
            />
            <MarkerSelect
              label="Левая медиальная точка суставной щели"
              options={JOINT_SPACE_DESCRIPTIONS}
              value={jointSpace.leftMedial}
              onChange={(description) => setPointDescription('leftMedial', description)}
              className={`${jointSpacePointTop} left-1/3`}
              align="end"
            />
            <MarkerSelect
              label="Левая латеральная точка суставной щели"
              options={JOINT_SPACE_DESCRIPTIONS}
              value={jointSpace.leftLateral}
              onChange={(description) => setPointDescription('leftLateral', description)}
              className={`${jointSpacePointTop} left-2/3`}
              align="end"
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
