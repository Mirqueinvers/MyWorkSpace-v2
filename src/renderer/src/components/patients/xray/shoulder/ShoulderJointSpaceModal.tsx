import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  SHOULDER_JOINT_SPACE_NARROWING_OPTIONS,
  SHOULDER_JOINT_SPACE_POINT_IDS,
  SHOULDER_JOINT_SPACE_POINT_PLACES,
  shoulderJointSpaceDescription,
  type ShoulderJointSpaceMarks,
  type ShoulderJointSpaceNarrowing,
  type ShoulderJointSpacePointId,
  type ShoulderJointSpacePointNote
} from './description/jointSpace'
import MarkerSelect from '../../../ui/MarkerSelect'
import shoulderImage from '../../../../assets/shoulder/plech.jpg'

interface ShoulderJointSpaceModalProps {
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

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

const imageClassName = 'h-full bg-neutral-100 bg-cover bg-center bg-no-repeat'

interface ShoulderJointSpaceMarker {
  point: ShoulderJointSpacePointId
  label: string
  /** The marker's own anchor inside its half of the window, so each one moves on its own. */
  position: string
  /** The list opens away from the partner marker, which sits on the same vertical line. */
  align: 'start' | 'end'
}

const PROCESS_CHARACTERS = ['Симметричный', 'Асимметричный'] as const
const NARROWING_CHARACTERS = ['Равномерно', 'Неравномерно'] as const

type ProcessCharacter = (typeof PROCESS_CHARACTERS)[number]
type NarrowingCharacter = (typeof NARROWING_CHARACTERS)[number]

const DEFAULT_PROCESS_CHARACTER: ProcessCharacter = 'Симметричный'
const DEFAULT_NARROWING_CHARACTER: NarrowingCharacter = 'Неравномерно'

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

const EMPTY_MARKS: ShoulderJointSpaceMarks = {
  rightUpperLateral: null,
  rightLowerMedial: null,
  leftUpperLateral: null,
  leftLowerMedial: null
}

/**
 * Anchors are tuned by hand against the picture: the two points of a joint space sit on the midline
 * of their half, one centimetre above and below its centre — the upper-lateral edge of the joint
 * space and its lower-medial partner. The halves are mirror images, so their lists open the other way.
 */
const RIGHT_SHOULDER_MARKERS: readonly ShoulderJointSpaceMarker[] = [
  {
    point: 'rightUpperLateral',
    label: 'Правая верхне-латеральная точка суставной щели',
    position: 'top-[calc(50%_-_2.6cm)] left-[calc(50%_-_0.7cm)]',
    align: 'start'
  },
  {
    point: 'rightLowerMedial',
    label: 'Правая нижне-медиальная точка суставной щели',
    position: 'top-[calc(50%_+_0.4cm)] left-[calc(50%_-_0.45cm)]',
    align: 'end'
  }
]

const LEFT_SHOULDER_MARKERS: readonly ShoulderJointSpaceMarker[] = [
  {
    point: 'leftUpperLateral',
    label: 'Левая верхне-латеральная точка суставной щели',
    position: 'top-[calc(50%_-_2.6cm)] left-[calc(50%_+_0.7cm)]',
    align: 'end'
  },
  {
    point: 'leftLowerMedial',
    label: 'Левая нижне-медиальная точка суставной щели',
    position: 'top-[calc(50%_+_0.4cm)] left-[calc(50%_+_0.45cm)]',
    align: 'start'
  }
]

export default function ShoulderJointSpaceModal({
  onAddText,
  onClose
}: ShoulderJointSpaceModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [marks, setMarks] = useState<ShoulderJointSpaceMarks>(EMPTY_MARKS)

  const [processCharacter, setProcessCharacter] =
    useState<ProcessCharacter>(DEFAULT_PROCESS_CHARACTER)
  const [narrowingCharacter, setNarrowingCharacter] = useState<NarrowingCharacter>(
    DEFAULT_NARROWING_CHARACTER
  )

  const setMark = (
    point: ShoulderJointSpacePointId,
    narrowing: ShoulderJointSpaceNarrowing | null
  ): void => {
    setMarks((current) => ({ ...current, [point]: narrowing }))
  }

  const addDescription = (): void => {
    const notes = SHOULDER_JOINT_SPACE_POINT_IDS.flatMap((point): ShoulderJointSpacePointNote[] => {
      const description = marks[point]
      return description === null
        ? []
        : [{ ...SHOULDER_JOINT_SPACE_POINT_PLACES[point], description }]
    })

    onAddText(
      shoulderJointSpaceDescription(notes, {
        process: processCharacter,
        narrowing: narrowingCharacter
      })
    )
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставная щель плечевых суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание суставной щели в текстовое поле"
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

          {/* The left half is the same shot mirrored, so the right shoulder stands next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого плечевого сустава"
              className={`${imageClassName} -scale-x-100 border-r border-neutral-200`}
              style={{ backgroundImage: `url(${shoulderImage})` }}
            />
            {RIGHT_SHOULDER_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={SHOULDER_JOINT_SPACE_NARROWING_OPTIONS}
                value={marks[point]}
                onChange={(narrowing) => setMark(point, narrowing)}
                className={position}
                align={align}
              />
            ))}
          </div>

          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого плечевого сустава"
              className={imageClassName}
              style={{ backgroundImage: `url(${shoulderImage})` }}
            />
            {LEFT_SHOULDER_MARKERS.map(({ point, label, position, align }) => (
              <MarkerSelect
                key={point}
                label={label}
                options={SHOULDER_JOINT_SPACE_NARROWING_OPTIONS}
                value={marks[point]}
                onChange={(narrowing) => setMark(point, narrowing)}
                className={position}
                align={align}
              />
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
