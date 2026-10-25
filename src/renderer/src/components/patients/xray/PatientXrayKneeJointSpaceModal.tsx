import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  jointSpaceDescription,
  type JointSpacePointNote,
  type JointSpacePointPlace
} from '../../../lib/xray'
import MarkerSelect from '../../ui/MarkerSelect'
import kneeLeftImage from '../../../assets/knee/knee-left.jpg'
import kneeRightImage from '../../../assets/knee/knee-right.jpg'

interface PatientXrayKneeJointSpaceModalProps {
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

/**
 * «Добавить» in the bar: it commits the described points to the window underneath, so it wears the
 * primary colour of a commit, only shorter than the buttons of the forms (py-1 keeps the bar at the
 * height of the «✕» next to it). Disabled while nothing is described: an empty phrase would only
 * leave a blank line in the field.
 */
const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

/**
 * A lateralisation mark: the plain letter in the corner of the picture area, drawn the way a
 * radiograph carries it. pointer-events-none keeps the letter from swallowing clicks on the half it
 * lies over.
 */
const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

/**
 * Vertical anchor of the points: a little below the middle of the picture (56 % of its height),
 * raised by another 0.8 cm — the gap of the knee joint shows up higher than that line, and the shift
 * is given in `cm`, like the point itself, so it is a physical distance on the screen and not a share
 * of the window that would drift when the window is resized.
 */
const jointSpacePointTop = 'top-[calc(56%_-_0.8cm)]'

/**
 * Descriptions offered for a point of the joint space: the gap is described by the degree of its
 * narrowing, and all four points of both knees share the vocabulary. The strings are user-facing and
 * therefore Russian; they live in this window and not in the marker, because the marker
 * (`components/ui/MarkerSelect.tsx`) knows nothing about joints and is meant for any picture.
 */
const JOINT_SPACE_DESCRIPTIONS = [
  'Незначительно сужена',
  'Умеренно сужена',
  'Выраженно сужена',
  'Резко сужена'
] as const

type JointSpaceDescription = (typeof JOINT_SPACE_DESCRIPTIONS)[number]

/**
 * Characteristics the card over the pictures asks for: how the process affects the two joints and
 * how the gap narrows. The strings are user-facing, therefore Russian; they are the options
 * themselves and nothing else — the group shows every one of them, so a value has no separate label.
 */
const PROCESS_CHARACTERS = ['Симметричный', 'Ассиметричный'] as const
const NARROWING_CHARACTERS = ['Равномерно', 'Неравномерно'] as const

type ProcessCharacter = (typeof PROCESS_CHARACTERS)[number]
type NarrowingCharacter = (typeof NARROWING_CHARACTERS)[number]

/**
 * The card opens on these two: a symmetric process with an unevenly narrowed gap is the picture the
 * window is opened for, so the usual answer needs no click. Both stay in the window's state and open
 * the phrase of the description (jointSpaceDescription) — the study stores neither of them, so a
 * reopened window starts from the defaults again.
 */
const DEFAULT_PROCESS_CHARACTER: ProcessCharacter = 'Симметричный'
const DEFAULT_NARROWING_CHARACTER: NarrowingCharacter = 'Неравномерно'

/**
 * The four points of the window, two per joint. A point is named by the joint it belongs to — the
 * patient's side — and not by the half it is drawn on: the right joint occupies the left half of the
 * picture (front view), so its points come first on screen. The names are only for the state; the
 * Russian labels the user hears are set below, next to the anchors.
 */
type JointSpacePointId = 'leftLateral' | 'leftMedial' | 'rightMedial' | 'rightLateral'

type JointSpacePoints = Record<JointSpacePointId, JointSpaceDescription | null>

/** Nothing described yet: a fresh window starts with four unmarked points. */
const EMPTY_JOINT_SPACE_POINTS: JointSpacePoints = {
  leftLateral: null,
  leftMedial: null,
  rightMedial: null,
  rightLateral: null
}

/**
 * Where each point sits: the joint and the side of its gap. The state is keyed by the point, the phrase
 * («Сужение отмечается в медиальных отделах обоих суставов, …») is built from this pair — lib/xray.ts,
 * jointSpaceDescription.
 */
const JOINT_SPACE_POINT_PLACES: Record<JointSpacePointId, JointSpacePointPlace> = {
  leftLateral: { joint: 'left', side: 'lateral' },
  leftMedial: { joint: 'left', side: 'medial' },
  rightMedial: { joint: 'right', side: 'medial' },
  rightLateral: { joint: 'right', side: 'lateral' }
}

/**
 * The four points listed for the phrase: the right joint first, because it is the one drawn on the
 * left half of the picture. The order is only a listing — the phrase groups the points by the side of
 * the gap itself (`jointSpaceDescription`), and when the two joints have to be described separately it
 * puts the left joint before the right one.
 */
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
  /** Caption of the group, user-facing: «Характер процесса», «Характер сужения». */
  caption: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
}

/**
 * One group of the card over the pictures: the caption, and under it the options in one row with the
 * picked one filled. Toggle buttons with `aria-pressed` rather than a dropdown: the choices are two
 * short words each, and the app keeps such pairs visible (the presets of the time picker and the
 * calendar cells are the same). The caption names the group for assistive tech as well, hence
 * `aria-labelledby` over a second label.
 */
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

/**
 * Window of the joint space of the knee joints: it is opened by the «Суставная щель» button in the
 * fourth quarter of the detail window (PatientXrayStudyDetailModal), and — unlike the area modal,
 * which the detail window replaced — it stacks on top of it: the area chosen a step earlier and the
 * description typed there stay visible under this window. That is why its state lives in the detail
 * window itself instead of travelling up to the study list (PatientXrayStudies), the way the two
 * earlier windows do: a stacked window has no reason to outlive the one it belongs to.
 *
 * The window sets the shape of the next step the way the detail window once set its own: it repeats
 * the size of that window on purpose — a step of the same flow must not read as a hint — and its body
 * shows the two knee images side by side: the right joint on the left half, the left joint on the
 * right one, the way the radiograph itself is read (a front view, so the patient's right side falls on
 * the viewer's left).
 * The described points do not stay behind in the window: «Добавить» in the bar turns them into the
 * phrase of the description (jointSpaceDescription) and hands it to the detail window, which appends
 * it to its multi-line field — that field is the only place the text lives. The answers of the card
 * over the pictures open that phrase, so they leave the window together with the points. z-[60] is
 * what puts this window over the detail window (z-50), exactly as ConfirmDialog stands over the
 * patient form: with equal z-index the order would be left to the DOM.
 */
export default function PatientXrayKneeJointSpaceModal({
  onAddText,
  onClose
}: PatientXrayKneeJointSpaceModalProps): React.JSX.Element {
  // Escape closes the window — as in the app's other modals. The detail window under it listens for
  // the same key, therefore it steps aside while this one is open (its effect checks the same flag):
  // one press closes one window, and the window underneath stays.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // The descriptions belong to the window, as everything else about the joint space does: the study
  // stores none of them, so a reopened window starts empty — and only the phrase built from them
  // travels up, once, through onAddText.
  const [jointSpace, setJointSpace] = useState<JointSpacePoints>(EMPTY_JOINT_SPACE_POINTS)

  // The two characteristics of the card over the pictures: they live next to the points, and, unlike
  // them, always hold a value — the window asks for an answer that is already given. They open the
  // phrase (jointSpaceDescription), so the card writes into the field underneath as well.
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

  /** At least one point is described: only then is there anything to add to the field underneath. */
  const hasDescribedPoints = JOINT_SPACE_POINT_IDS.some((point) => jointSpace[point] !== null)

  /**
   * «Добавить»: the described points become the phrase of the description and go to the detail window,
   * after which this window closes — the text it has just produced is in the field underneath, and the
   * window has nothing left to show over it. The two characteristics of the card open the phrase
   * (jointSpaceDescription), so the answer given there is never lost. The phrase never comes out empty:
   * the button is disabled while no point is described (see addButtonClassName).
   */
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
      {/* The backdrop is dimming only: a click outside no longer closes the window — under this one
          lies a window whose fields may already be filled in, and a stray click must not take the
          step away. Escape and «✕» remain the ways out, as in the neighbouring windows of the flow,
          and the panel has no reason to swallow clicks either. */}
      {/* The size is the size of the detail window (h-[48rem] / max-w-[72rem]): the window is a step
          of the same flow, and both must look alike. max-h-full and w-full are the real limit in a
          small app window: at the default 900 × 670 the visible size is set by the backdrop's p-4,
          not by these rem values. */}
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        {/* The bar holds «Добавить» and the «✕»: the window has nothing to name itself by — the button
            that opened it already named it. «Добавить» is the only way the window writes into the detail
            window underneath, so it takes the left edge of the bar, where the eye starts reading, and
            mr-auto pushes the «✕» to the right edge. */}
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

        {/* The body carries the two knee images as backgrounds: the right joint fills the left half of
            the window, the left joint the right half — the window is read the way the radiograph is, as
            a front view, so the patient's right side falls on the viewer's left. A joint is named by
            the patient's side and not by the half it is drawn on: the labels and the ids of the points
            follow the joint, while the file names of the assets (knee-left / knee-right) follow the
            half. They are backgrounds rather than <img> elements because they only frame the fields
            still to come — a background is clipped to the panel and scales with it, so no absolute
            wrapper or object-fit is needed. bg-cover keeps the aspect ratio of the picture while it
            fills its half; the neutral backdrop shows through only if a half is wider than the
            image's proportions allow. */}
        <div className="relative flex min-h-0 flex-1">
          {/* The card of the characteristics of the process: in the middle of the window and a little
              below its top edge, because the two answers describe both joints at once and belong to
              none of the points — hence a card of its own over the pictures instead of a third value
              in a marker. Both answers open the phrase of the description (jointSpaceDescription), so
              they reach the field underneath together with the marked points. z-20 keeps the card
              above the lists of the points (`z-10`), which unfold further down. */}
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

          {/* Lateralisation of the picture area: a front view puts the patient's right side on the
              viewer's left, so R marks the left corner and L the right one, as on the radiograph.
              Both are decorative — each half is already named by the aria-label of its picture. */}
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Each half is relative because it carries the points of its joint: the two are placed at
              1/3 and 2/3 of the half's width, so they stay on the image when the window is resized.
              The pair is mirrored across the centre line, because the medial side of every joint faces
              the middle of the picture (the midline of the body) and the lateral side the outer edge:
              on the left picture 1/3 is the lateral point of the right joint and 2/3 its medial one,
              on the right picture 1/3 is the medial point of the left joint and 2/3 its lateral one.
              The anchor is all the window decides; the marker itself and its list are
              `components/ui/MarkerSelect.tsx`, while the descriptions offered and the picked ones are
              this window's own.
              The picture is a role="img" element of its own rather than the half itself: the points
              are buttons now, and everything inside role="img" is presentational — a control placed
              there would be invisible to assistive tech.
              Every list opens inwards, towards the middle of the picture: the leftmost point grows
              right (`align="start"`), the other three grow left (`align="end"`). The list is 208 px
              wide, and at the smallest window width a list growing outwards would be clipped by the
              window's `overflow-hidden`. */}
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
          {/* The line marks the border between the joints: without it two pictures of the same
              tone blend into one. */}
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
