import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  jointSurfaceDescription,
  type JointSpacePointNote,
  type JointSpacePointPlace
} from '../../../lib/xray'
import MarkerSelect from '../../ui/MarkerSelect'
import kneeLeftImage from '../../../assets/knee/knee-left.jpg'
import kneeRightImage from '../../../assets/knee/knee-right.jpg'

interface PatientXrayKneeJointSurfacesModalProps {
  /**
   * Phrase of the described points: the window reports the text and nothing else — the field it lands
   * in belongs to the detail window (PatientXrayStudyDetailModal), which appends it to its own state.
   */
  onAddText: (text: string) => void
  /** Close the window: Escape and its own «✕». The backdrop is dimming only. */
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/** «Добавить» in the bar: the primary colour of a commit, kept at the height of the «✕» next to it. */
const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

/** A lateralisation mark: the plain letter in the corner of the picture area, as a radiograph has it. */
const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

/**
 * Anchor of the points: the joint line, a little below the middle of the picture (56 %), raised by
 * 0.8 cm — the same place the joint space window marks, so both windows point at the same line.
 */
const jointSurfacePointTop = 'top-[calc(56%_-_0.8cm)]'

/**
 * Degrees of sclerosis offered for one point of the surfaces. The strings are user-facing and
 * therefore Russian; the flow hands a pick over as text, so the phrase builder (jointSurfaceDescription
 * in lib/xray.ts) works from these very strings.
 */
const SURFACE_SCLEROSIS_DESCRIPTIONS = [
  'Незначительно склерозированы',
  'Умеренно склерозированы',
  'Выраженно склерозированы',
  'Грубо склерозированы'
] as const

type SurfaceSclerosisDescription = (typeof SURFACE_SCLEROSIS_DESCRIPTIONS)[number]

/**
 * The card over the pictures asks for the symmetry of the process and nothing else: a surface has no
 * height to narrow, so the window keeps only the first group of the joint space card.
 */
const PROCESS_CHARACTERS = ['Симметричный', 'Ассиметричный'] as const

type ProcessCharacter = (typeof PROCESS_CHARACTERS)[number]

/** A symmetric process is the picture the window is opened for, so it needs no click. */
const DEFAULT_PROCESS_CHARACTER: ProcessCharacter = 'Симметричный'

/** The four points of the window, two per joint — the same places the joint space window marks. */
type JointSurfacePointId = 'leftLateral' | 'leftMedial' | 'rightMedial' | 'rightLateral'

type JointSurfacePoints = Record<JointSurfacePointId, SurfaceSclerosisDescription | null>

/** Nothing described yet: a fresh window starts with four unmarked points. */
const EMPTY_JOINT_SURFACE_POINTS: JointSurfacePoints = {
  leftLateral: null,
  leftMedial: null,
  rightMedial: null,
  rightLateral: null
}

const JOINT_SURFACE_POINT_PLACES: Record<JointSurfacePointId, JointSpacePointPlace> = {
  leftLateral: { joint: 'left', side: 'lateral' },
  leftMedial: { joint: 'left', side: 'medial' },
  rightMedial: { joint: 'right', side: 'medial' },
  rightLateral: { joint: 'right', side: 'lateral' }
}

/** The right joint first, because it is the one drawn on the left half of the picture. */
const JOINT_SURFACE_POINT_IDS: readonly JointSurfacePointId[] = [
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

interface ProcessChoiceProps {
  /** Caption of the group, user-facing: «Характер процесса». */
  caption: string
  options: readonly ProcessCharacter[]
  value: ProcessCharacter
  onChange: (value: ProcessCharacter) => void
}

/**
 * The card of the window: the caption, and under it the options in one row with the picked one filled.
 * Toggle buttons with `aria-pressed` rather than a dropdown, as in the joint space window.
 */
function ProcessChoice({
  caption,
  options,
  value,
  onChange
}: ProcessChoiceProps): React.JSX.Element {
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

/**
 * Window of the articular surfaces of the knee joints: the second window opened from the fourth
 * quarter of the detail window (PatientXrayStudyDetailModal), next to «Суставная щель», and built the
 * same way — it stacks on top of the detail window (z-[60] over its z-50), repeats its size and hands
 * the phrase it has built up through onAddText.
 *
 * The points mark the degree of sclerosis of a surface, so an unmarked point is a surface without
 * sclerosis: the phrase reads it as «не изменены».
 */
export default function PatientXrayKneeJointSurfacesModal({
  onAddText,
  onClose
}: PatientXrayKneeJointSurfacesModalProps): React.JSX.Element {
  // Escape closes the window; the detail window under it steps aside while this one is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [surfaces, setSurfaces] = useState<JointSurfacePoints>(EMPTY_JOINT_SURFACE_POINTS)

  // Unlike the points, the symmetry always holds a value: the window asks for an answer already given.
  const [processCharacter, setProcessCharacter] =
    useState<ProcessCharacter>(DEFAULT_PROCESS_CHARACTER)

  const setPointDescription = (
    point: JointSurfacePointId,
    description: SurfaceSclerosisDescription | null
  ): void => {
    setSurfaces((current) => ({ ...current, [point]: description }))
  }

  /** At least one point is described: only then is there anything to add to the field underneath. */
  const hasDescribedPoints = JOINT_SURFACE_POINT_IDS.some((point) => surfaces[point] !== null)

  /**
   * «Добавить»: the described points become the phrase of the description (jointSurfaceDescription)
   * and go to the detail window, after which this window closes — the text it has just produced is in
   * the field underneath.
   */
  const addDescription = (): void => {
    const notes = JOINT_SURFACE_POINT_IDS.flatMap((point): JointSpacePointNote[] => {
      const description = surfaces[point]
      return description === null ? [] : [{ ...JOINT_SURFACE_POINT_PLACES[point], description }]
    })

    if (notes.length === 0) return

    onAddText(jointSurfaceDescription(notes, { process: processCharacter }))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Суставные поверхности коленных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      {/* The backdrop is dimming only: under this window lies a window whose fields may already be
          filled in, and a stray click must not take the step away. */}
      {/* The size repeats the detail window: a step of the same flow must not read as a hint. */}
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        {/* «Добавить» takes the left edge of the bar, mr-auto pushes the «✕» to the right one. It is
            disabled while nothing is described: an empty phrase would only leave a blank line. */}
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание суставных поверхностей в текстовое поле"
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
          {/* The card sits over the pictures because its answer describes both joints at once and
              belongs to none of the points. */}
          <div className="absolute top-6 left-1/2 z-20 flex w-full max-w-xs -translate-x-1/2 flex-col gap-2.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg shadow-neutral-900/10">
            <ProcessChoice
              caption="Характер процесса"
              options={PROCESS_CHARACTERS}
              value={processCharacter}
              onChange={setProcessCharacter}
            />
          </div>

          {/* A front view puts the patient's right side on the viewer's left, so R marks the left
              corner and L the right one. Both are decorative: each half is named by its picture. */}
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Each half carries the points of its joint at 1/3 and 2/3 of its width. Every list opens
              inwards, because the window's overflow-hidden would clip one growing outwards. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого коленного сустава"
              className="h-full bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${kneeLeftImage})` }}
            />
            <MarkerSelect
              label="Правая латеральная точка суставной поверхности"
              options={SURFACE_SCLEROSIS_DESCRIPTIONS}
              value={surfaces.rightLateral}
              onChange={(description) => setPointDescription('rightLateral', description)}
              className={`${jointSurfacePointTop} left-1/3`}
            />
            <MarkerSelect
              label="Правая медиальная точка суставной поверхности"
              options={SURFACE_SCLEROSIS_DESCRIPTIONS}
              value={surfaces.rightMedial}
              onChange={(description) => setPointDescription('rightMedial', description)}
              className={`${jointSurfacePointTop} left-2/3`}
              align="end"
            />
          </div>
          {/* The line marks the border between the joints: without it two pictures of the same tone
              blend into one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого коленного сустава"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${kneeRightImage})` }}
            />
            <MarkerSelect
              label="Левая медиальная точка суставной поверхности"
              options={SURFACE_SCLEROSIS_DESCRIPTIONS}
              value={surfaces.leftMedial}
              onChange={(description) => setPointDescription('leftMedial', description)}
              className={`${jointSurfacePointTop} left-1/3`}
              align="end"
            />
            <MarkerSelect
              label="Левая латеральная точка суставной поверхности"
              options={SURFACE_SCLEROSIS_DESCRIPTIONS}
              value={surfaces.leftLateral}
              onChange={(description) => setPointDescription('leftLateral', description)}
              className={`${jointSurfacePointTop} left-2/3`}
              align="end"
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
