import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { JOINT_SPACE_DESCRIPTIONS } from './description/jointSpace'
import { OSTEOPHYTE_SIZES, type OsteophyteSize } from './description/osteophytes'
import {
  patellaJointSpaceDescription,
  patellaOsteophyteDescription,
  type PatellaJointSpaceNote,
  type PatellaOsteophyteNote,
  type PatellaOsteophytePointPlace
} from './description/patella'
import { type JointSpacePointPlace } from './description/common'
import MarkerSelect from '../../../ui/MarkerSelect'
import patellaImage from '../../../../assets/knee/patella.jpg'

interface PatientXrayKneePatellaModalProps {
  /**
   * Phrase of the marks: the window reports the text and nothing else — the field it lands in belongs
   * to the detail window (PatientXrayStudyDetailModal), which appends it to its own state.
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
 * Anchors of the markers on the axial radiograph, in `cm` so the distance stays physical: the upper
 * pole 3 cm above the middle of the picture, the lower one 5 cm below it and 2 cm off the middle,
 * mirrored across the centre of a half because the two halves are one picture mirrored.
 */
const upperPolePositionLeftHalf = 'top-[calc(50%_-_4cm)] left-[calc(50%_-_1cm)]'
const upperPolePositionRightHalf = 'top-[calc(50%_-_4cm)] left-[calc(50%_+_1cm)]'
const lowerPolePositionLeftHalf = 'top-[calc(50%_+_5.8cm)] left-[calc(50%_-_2.5cm)]'
const lowerPolePositionRightHalf = 'top-[calc(50%_+_5.8cm)] left-[calc(50%_+_2.5cm)]'

/**
 * Anchor of the joint space circle: the centre of the half, because the patellofemoral gap lies between
 * the poles, and the marker frame pulls the circle back by half of its own size, so the pair of classes
 * puts its centre — not its corner — on that point.
 */
const jointSpacePosition = 'top-1/2 left-1/2'

/**
 * The four points of the window: the upper and the lower pole of each patella. A point is named by the
 * joint it belongs to — the patient's side — and not by the half it is drawn on: the right patella
 * occupies the left half of the picture (front view), so its points come first.
 */
type PatellaOsteophytePointId = 'rightUpper' | 'rightLower' | 'leftUpper' | 'leftLower'

type PatellaOsteophytePoints = Record<PatellaOsteophytePointId, OsteophyteSize | null>

/** Nothing described yet: a fresh window starts with four unmarked poles. */
const EMPTY_PATELLA_POINTS: PatellaOsteophytePoints = {
  rightUpper: null,
  rightLower: null,
  leftUpper: null,
  leftLower: null
}

/** The state is keyed by the pole, the phrase is built from this place — description/patella.ts. */
const PATELLA_POINT_PLACES: Record<PatellaOsteophytePointId, PatellaOsteophytePointPlace> = {
  rightUpper: { joint: 'right', pole: 'upper' },
  rightLower: { joint: 'right', pole: 'lower' },
  leftUpper: { joint: 'left', pole: 'upper' },
  leftLower: { joint: 'left', pole: 'lower' }
}

/** The four poles the window reports, in the order it draws them: the right patella on the left half. */
const PATELLA_POINT_IDS: readonly PatellaOsteophytePointId[] = [
  'rightUpper',
  'rightLower',
  'leftUpper',
  'leftLower'
]

/** The narrowing written on a joint space circle: the four degrees of the knee joints window. */
type PatellaJointSpaceDescription = (typeof JOINT_SPACE_DESCRIPTIONS)[number]

/**
 * The two joint space circles of the window, keyed by the patella they belong to — the patient's side,
 * as everything else here. One circle per patella: the patellofemoral gap is a single gap, unlike the
 * medial and lateral points of the knee joints.
 */
type PatellaJointSpacePoints = Record<
  JointSpacePointPlace['joint'],
  PatellaJointSpaceDescription | null
>

/** Nothing described yet: a fresh window starts with both gaps unmarked. */
const EMPTY_PATELLA_JOINT_SPACE: PatellaJointSpacePoints = { left: null, right: null }

/** The two gaps in the order the phrase writes them: the left patella first, as in the other windows. */
const PATELLA_JOINT_SPACE_JOINTS: readonly JointSpacePointPlace['joint'][] = ['left', 'right']

interface PatellaOsteophyteMarkerProps {
  /** Which of the four poles the marker describes. */
  point: PatellaOsteophytePointId
  /** Russian name of the pole for assistive tech: «верхнего полюса правого надколенника». */
  caption: string
  /** Where the marker sits on its half (see the position constants above). */
  position: string
  /** Which way the list grows, so none of them is clipped by the window. */
  align: 'start' | 'end'
  value: OsteophyteSize | null
  onChange: (point: PatellaOsteophytePointId, size: OsteophyteSize | null) => void
}

/** One pole of a patella: a marker the size of a joint space point, listing the osteophyte sizes. */
function PatellaOsteophyteMarker({
  point,
  caption,
  position,
  align,
  value,
  onChange
}: PatellaOsteophyteMarkerProps): React.JSX.Element {
  return (
    <MarkerSelect
      label={`Краевой остеофит ${caption}`}
      options={OSTEOPHYTE_SIZES}
      value={value}
      onChange={(size) => onChange(point, size)}
      className={position}
      align={align}
    />
  )
}

/**
 * Window of the patella: opened by the «Надколенник» button in the fourth quarter of the detail window
 * (PatientXrayStudyDetailModal) and stacked over it like the joint space, surfaces and osteophytes
 * windows. It repeats their size and their bar, because a step of the same flow must not read as a
 * hint.
 *
 * The body is the two pictures with six markers over them: the joint space of each patella in the
 * middle of its half — described with the four degrees of the knee joints window — and the upper and
 * the lower pole of each patella, described with the osteophyte sizes of the neighbouring «Остеофиты»
 * window. «Добавить» turns the marks into the phrase of the description (patellaJointSpaceDescription,
 * patellaOsteophyteDescription) and hands it to the detail window, which appends it to its field — the
 * field is the only place the text lives.
 */
export default function PatientXrayKneePatellaModal({
  onAddText,
  onClose
}: PatientXrayKneePatellaModalProps): React.JSX.Element {
  // Escape closes the window — the detail window under it steps aside while this one is open (its
  // effect checks the same flag), so one press closes one window.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // The sizes belong to the window, as in the osteophytes window: the study stores none of them, so a
  // reopened window starts empty.
  const [osteophytes, setOsteophytes] = useState<PatellaOsteophytePoints>(EMPTY_PATELLA_POINTS)

  // The two gaps belong to the window as well: the study stores neither, and only the phrase built from
  // them travels up, once, through onAddText.
  const [jointSpace, setJointSpace] = useState<PatellaJointSpacePoints>(EMPTY_PATELLA_JOINT_SPACE)

  const setPoleSize = (point: PatellaOsteophytePointId, size: OsteophyteSize | null): void => {
    setOsteophytes((current) => ({ ...current, [point]: size }))
  }

  const setJointSpaceValue = (
    joint: JointSpacePointPlace['joint'],
    description: PatellaJointSpaceDescription | null
  ): void => {
    setJointSpace((current) => ({ ...current, [joint]: description }))
  }

  /** At least one circle or pole is marked: only then is there anything to add to the field underneath. */
  const hasDescribedPoints =
    PATELLA_JOINT_SPACE_JOINTS.some((joint) => jointSpace[joint] !== null) ||
    PATELLA_POINT_IDS.some((point) => osteophytes[point] !== null)

  /**
   * «Добавить»: the marked circles and poles become the phrase of the description and go to the detail
   * window, after which this window closes — the text it has just produced is in the field underneath.
   * The gaps are written before the contour, as a report reads: the joint space first, the osteophytes
   * after it. The phrase never comes out empty: the button is disabled while nothing is marked.
   */
  const addDescription = (): void => {
    const jointSpaceNotes = PATELLA_JOINT_SPACE_JOINTS.flatMap((joint): PatellaJointSpaceNote[] => {
      const description = jointSpace[joint]
      return description === null ? [] : [{ joint, description }]
    })
    const osteophyteNotes = PATELLA_POINT_IDS.flatMap((point): PatellaOsteophyteNote[] => {
      const description = osteophytes[point]
      return description === null ? [] : [{ ...PATELLA_POINT_PLACES[point], description }]
    })

    const phrase = [
      patellaJointSpaceDescription(jointSpaceNotes),
      patellaOsteophyteDescription(osteophyteNotes)
    ]
      .filter((sentence) => sentence !== '')
      .join(' ')

    if (phrase === '') return

    onAddText(phrase)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Надколенник"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      {/* The backdrop is dimming only: Escape and «✕» are the ways out, as in the other windows of
          the flow. The size repeats the detail window (h-[48rem] / max-w-[72rem]); in a small app
          window the visible size is set by the backdrop's p-4. */}
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        {/* The bar holds «Добавить» and the «✕»: the window has nothing to name itself by — the button
            that opened it already named it. «Добавить» is the only way the window writes into the
            detail window underneath, so it takes the left edge of the bar, where the eye starts
            reading, and mr-auto pushes the «✕» to the right edge. */}
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание надколенника в текстовое поле"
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

        {/* The two halves are backgrounds rather than <img> elements, as in the joint space window: a
            background is clipped to the half and scales with it. The left picture is the same file
            mirrored (-scale-x-100), which is what gives the second knee. */}
        <div className="relative flex min-h-0 flex-1">
          {/* Lateralisation of the picture area: decorative — each half is named by its aria-label. */}
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Each half carries the middle circle of its patella and its two poles: the joint space sits in
              the centre of the area, the upper pole in the middle of the picture and the lower one below
              and aside, mirrored across the centre of the half like the pictures themselves. Every list
              opens inwards, because the window's overflow-hidden would clip one growing outwards. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого надколенника"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${patellaImage})` }}
            />
            <MarkerSelect
              label="Суставная щель правого надколенника"
              options={JOINT_SPACE_DESCRIPTIONS}
              value={jointSpace.right}
              onChange={(description) => setJointSpaceValue('right', description)}
              className={jointSpacePosition}
            />
            <PatellaOsteophyteMarker
              point="rightUpper"
              caption="верхнего полюса правого надколенника"
              position={upperPolePositionRightHalf}
              align="start"
              value={osteophytes.rightUpper}
              onChange={setPoleSize}
            />
            <PatellaOsteophyteMarker
              point="rightLower"
              caption="нижнего полюса правого надколенника"
              position={lowerPolePositionLeftHalf}
              align="start"
              value={osteophytes.rightLower}
              onChange={setPoleSize}
            />
          </div>
          {/* The line marks the border between the halves: two pictures of the same tone would
              otherwise read as one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого надколенника"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${patellaImage})` }}
            />
            <MarkerSelect
              label="Суставная щель левого надколенника"
              options={JOINT_SPACE_DESCRIPTIONS}
              value={jointSpace.left}
              onChange={(description) => setJointSpaceValue('left', description)}
              className={jointSpacePosition}
              align="end"
            />
            <PatellaOsteophyteMarker
              point="leftUpper"
              caption="верхнего полюса левого надколенника"
              position={upperPolePositionLeftHalf}
              align="end"
              value={osteophytes.leftUpper}
              onChange={setPoleSize}
            />
            <PatellaOsteophyteMarker
              point="leftLower"
              caption="нижнего полюса левого надколенника"
              position={lowerPolePositionRightHalf}
              align="end"
              value={osteophytes.leftLower}
              onChange={setPoleSize}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
