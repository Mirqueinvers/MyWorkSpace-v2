import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  OSTEOPHYTE_SIZES,
  OSTEOPHYTE_TUBERCLE_STATES,
  osteophyteDescription,
  osteophyteTubercleDescription,
  type OsteophyteNote,
  type OsteophytePointPlace,
  type OsteophyteSize,
  type OsteophyteTubercleNote,
  type OsteophyteTubercleState
} from './description/osteophytes'
import MarkerSelect from '../../../ui/MarkerSelect'
import kneeLeftImage from '../../../../assets/knee/knee-left.jpg'
import kneeRightImage from '../../../../assets/knee/knee-right.jpg'

interface PatientXrayKneeOsteophytesModalProps {
  /**
   * Phrase of the described margins and tubercles: the window reports the text and nothing else — the
   * field it lands in belongs to the detail window (PatientXrayStudyDetailModal), which appends it to
   * its own state.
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
 * The eight margins of the window: both bones of both joints, each on the lateral and the medial side.
 * A margin is named by the joint it belongs to — the patient's side — and not by the half it is drawn
 * on: the right joint occupies the left half of the picture (front view), so its margins come first.
 */
type OsteophytePointId =
  | 'rightLateralFemur'
  | 'rightMedialFemur'
  | 'rightLateralTibia'
  | 'rightMedialTibia'
  | 'leftMedialFemur'
  | 'leftLateralFemur'
  | 'leftMedialTibia'
  | 'leftLateralTibia'

type OsteophytePoints = Record<OsteophytePointId, OsteophyteSize | null>

/** Nothing described yet: a fresh window starts with eight unmarked margins. */
const EMPTY_OSTEOPHYTE_POINTS: OsteophytePoints = {
  rightLateralFemur: null,
  rightMedialFemur: null,
  rightLateralTibia: null,
  rightMedialTibia: null,
  leftMedialFemur: null,
  leftLateralFemur: null,
  leftMedialTibia: null,
  leftLateralTibia: null
}

/** The state is keyed by the margin, the phrase is built from this place — description/osteophytes.ts. */
const OSTEOPHYTE_POINT_PLACES: Record<OsteophytePointId, OsteophytePointPlace> = {
  rightLateralFemur: { joint: 'right', side: 'lateral', level: 'above' },
  rightMedialFemur: { joint: 'right', side: 'medial', level: 'above' },
  rightLateralTibia: { joint: 'right', side: 'lateral', level: 'below' },
  rightMedialTibia: { joint: 'right', side: 'medial', level: 'below' },
  leftMedialFemur: { joint: 'left', side: 'medial', level: 'above' },
  leftLateralFemur: { joint: 'left', side: 'lateral', level: 'above' },
  leftMedialTibia: { joint: 'left', side: 'medial', level: 'below' },
  leftLateralTibia: { joint: 'left', side: 'lateral', level: 'below' }
}

/** The eight margins the window reports, in the order it draws them: the right joint on the left. */
const OSTEOPHYTE_POINT_IDS: readonly OsteophytePointId[] = [
  'rightLateralFemur',
  'rightMedialFemur',
  'rightLateralTibia',
  'rightMedialTibia',
  'leftMedialFemur',
  'leftLateralFemur',
  'leftMedialTibia',
  'leftLateralTibia'
]

/**
 * Rows of the markers: the joint line of the joint space window (56 % − 0.8 cm) moved 0.8 cm up for the
 * femur and 0.8 cm down for the tibia, so the two rows of one-centimetre circles stay apart by a hair
 * and the osteophytes of the condyles, right above and below the joint line, are read on the picture
 * itself. `cm` keeps the distance physical, so the rows do not drift when the window is resized.
 */
const femurRowTop = 'top-[calc(56%_-_1.6cm)]'
const tibiaRowTop = 'top-[56%]'

/**
 * Columns of the markers: the anchors of the joint space window (1/3 and 2/3 of a half) moved 0.5 cm
 * away from the middle of the joint, where the marginal osteophytes sit.
 */
const leftMarginColumn = 'left-[calc(33.333%_-_0.5cm)]'
const rightMarginColumn = 'left-[calc(66.667%_+_0.5cm)]'

/** The tibia row of both halves is spread 0.3 cm further out than the femur row. */
const leftTibiaMarginColumn = 'left-[calc(33.333%_-_0.8cm)]'
const rightTibiaMarginColumn = 'left-[calc(66.667%_+_0.8cm)]'

/**
 * The row of the intercondylar tubercles: the middle of a half, 0.6 cm below the femur row — the eminence
 * rises between the condyles, so its marker sits between the two margins of the joint and under them.
 */
const tubercleTop = 'top-[calc(56%_-_1cm)]'
const tubercleColumn = 'left-1/2'

/** The two tubercle points, one per joint: the state of its intercondylar eminence, not a size. */
type OsteophyteTuberclePointId = 'right' | 'left'

type OsteophyteTubercles = Record<OsteophyteTuberclePointId, OsteophyteTubercleState | null>

/** Nothing described yet: a fresh window starts with both pairs of tubercles unmarked. */
const EMPTY_OSTEOPHYTE_TUBERCLES: OsteophyteTubercles = {
  right: null,
  left: null
}

/** The right joint first, because it is the one drawn on the left half of the picture. */
const OSTEOPHYTE_TUBERCLE_POINT_IDS: readonly OsteophyteTuberclePointId[] = ['right', 'left']

interface OsteophyteMarginMarkerProps {
  /** Which of the eight margins the marker describes. */
  point: OsteophytePointId
  /** Russian name of the margin for assistive tech: «правого латерального мыщелка бедренной кости». */
  caption: string
  /** Column on the half of the picture (see the column constants above). */
  horizontal: string
  /** The row: the femur above the joint line, the tibia below it. */
  vertical: string
  /** Which way the list grows, so none of them is clipped by the window. */
  align: 'start' | 'end'
  value: OsteophyteSize | null
  onChange: (point: OsteophytePointId, size: OsteophyteSize | null) => void
}

/** One margin of a joint: a marker the size of a joint space point, with the sizes in its list. */
function OsteophyteMarginMarker({
  point,
  caption,
  horizontal,
  vertical,
  align,
  value,
  onChange
}: OsteophyteMarginMarkerProps): React.JSX.Element {
  return (
    <MarkerSelect
      label={`Краевой остеофит ${caption}`}
      options={OSTEOPHYTE_SIZES}
      value={value}
      onChange={(size) => onChange(point, size)}
      className={`${vertical} ${horizontal}`}
      align={align}
    />
  )
}

interface OsteophyteTubercleMarkerProps {
  /** Which of the two joints the marker describes. */
  point: OsteophyteTuberclePointId
  /** Russian name of the joint for assistive tech: «правого коленного сустава». */
  caption: string
  /** Which way the list grows: towards the middle of the window, so it stays in the picture area. */
  align: 'start' | 'end'
  value: OsteophyteTubercleState | null
  onChange: (point: OsteophyteTuberclePointId, state: OsteophyteTubercleState | null) => void
}

/** The intercondylar tubercles of one joint: a marker of the same size, in the middle of its half. */
function OsteophyteTubercleMarker({
  point,
  caption,
  align,
  value,
  onChange
}: OsteophyteTubercleMarkerProps): React.JSX.Element {
  return (
    <MarkerSelect
      label={`Бугорки межмыщелковых возвышений ${caption}`}
      options={OSTEOPHYTE_TUBERCLE_STATES}
      value={value}
      onChange={(state) => onChange(point, state)}
      className={`${tubercleTop} ${tubercleColumn}`}
      align={align}
    />
  )
}

/**
 * Window of the osteophytes of the knee joints: the third window opened from the fourth quarter of the
 * detail window (PatientXrayStudyDetailModal), next to «Суставная щель» and «Суставные поверхности»,
 * and built the same way — it stacks on top of the detail window (z-[60] over its z-50), repeats its
 * size and hands the phrase it has built up through onAddText.
 *
 * Eight margins are marked, not four: both bones of each joint — the femur above the joint line and the
 * tibia below it — and both margins of each of them, so every osteophyte gets a size of its own. The
 * markers keep the one-centimetre size of the joint space points and sit a little higher, or lower, and
 * a little further out than them: that is where the osteophytes of the condyles are.
 *
 * The two markers in the middle of the halves describe the intercondylar tubercles of each joint — a
 * state, not a size — and their sentence closes the phrase, after the osteophytes.
 */
export default function PatientXrayKneeOsteophytesModal({
  onAddText,
  onClose
}: PatientXrayKneeOsteophytesModalProps): React.JSX.Element {
  // Escape closes the window; the detail window under it steps aside while this one is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // The sizes and the tubercle states belong to the window, as everything else here does: the study
  // stores none of them, so a reopened window starts empty — only the phrase built from them travels
  // up, once, through onAddText.
  const [osteophytes, setOsteophytes] = useState<OsteophytePoints>(EMPTY_OSTEOPHYTE_POINTS)
  const [tubercles, setTubercles] = useState<OsteophyteTubercles>(EMPTY_OSTEOPHYTE_TUBERCLES)

  const setMarginSize = (point: OsteophytePointId, size: OsteophyteSize | null): void => {
    setOsteophytes((current) => ({ ...current, [point]: size }))
  }

  const setTubercleState = (
    point: OsteophyteTuberclePointId,
    state: OsteophyteTubercleState | null
  ): void => {
    setTubercles((current) => ({ ...current, [point]: state }))
  }

  /** At least one margin or one pair of tubercles is described: only then is there anything to add. */
  const hasDescribedPoints =
    OSTEOPHYTE_POINT_IDS.some((point) => osteophytes[point] !== null) ||
    OSTEOPHYTE_TUBERCLE_POINT_IDS.some((point) => tubercles[point] !== null)

  /**
   * «Добавить»: the described margins become the phrase of the description (osteophyteDescription), the
   * tubercles always follow it in a sentence of their own (osteophyteTubercleDescription), and the text
   * goes to the detail window, after which this window closes — it is in the field underneath. The phrase
   * never comes out empty: the button is disabled while nothing is described (see addButtonClassName).
   */
  const addDescription = (): void => {
    const notes = OSTEOPHYTE_POINT_IDS.flatMap((point): OsteophyteNote[] => {
      const description = osteophytes[point]
      return description === null ? [] : [{ ...OSTEOPHYTE_POINT_PLACES[point], description }]
    })
    const tubercleNotes = OSTEOPHYTE_TUBERCLE_POINT_IDS.flatMap(
      (point): OsteophyteTubercleNote[] => {
        const description = tubercles[point]
        return description === null ? [] : [{ joint: point, description }]
      }
    )

    const text = [osteophyteDescription(notes), osteophyteTubercleDescription(tubercleNotes)]
      .filter((part) => part.length > 0)
      .join(' ')

    if (text.length === 0) return

    onAddText(text)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Остеофиты коленных суставов"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      {/* The backdrop is dimming only: under this window lies a window whose fields may already be
          filled in, and a stray click must not take the step away. */}
      {/* The size repeats the detail window: a step of the same flow must not read as a hint. */}
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        {/* «Добавить» takes the left edge of the bar, mr-auto pushes the «✕» to the right one. It is
            disabled while nothing is picked: an empty phrase would only leave a blank line. */}
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание остеофитов в текстовое поле"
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

        {/* A front view puts the patient's right side on the viewer's left, so R marks the left corner
            and L the right one. Both are decorative: each half is named by its picture. */}
        <div className="relative flex min-h-0 flex-1">
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Each half carries four margins of its joint: the femur row above the joint line and the
              tibia row below it, each with the lateral and the medial margin, and between the two upper
              ones the marker of the intercondylar tubercles. The lateral side of the right joint faces
              the outer edge of the half and its medial side the middle of the window, while on the left
              half it is the medial margin of the left joint that lies nearer the middle — hence the two
              columns mirrored across the centre line, as in the windows next to this one. Every list
              opens inwards, because the window's overflow-hidden would clip one growing outwards. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правого коленного сустава"
              className="h-full bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${kneeLeftImage})` }}
            />
            <OsteophyteMarginMarker
              point="rightLateralFemur"
              caption="правого латерального мыщелка бедренной кости"
              horizontal={leftMarginColumn}
              vertical={femurRowTop}
              align="start"
              value={osteophytes.rightLateralFemur}
              onChange={setMarginSize}
            />
            <OsteophyteMarginMarker
              point="rightMedialFemur"
              caption="правого медиального мыщелка бедренной кости"
              horizontal={rightMarginColumn}
              vertical={femurRowTop}
              align="end"
              value={osteophytes.rightMedialFemur}
              onChange={setMarginSize}
            />
            <OsteophyteMarginMarker
              point="rightLateralTibia"
              caption="правого латерального мыщелка большеберцовой кости"
              horizontal={leftTibiaMarginColumn}
              vertical={tibiaRowTop}
              align="start"
              value={osteophytes.rightLateralTibia}
              onChange={setMarginSize}
            />
            <OsteophyteMarginMarker
              point="rightMedialTibia"
              caption="правого медиального мыщелка большеберцовой кости"
              horizontal={rightTibiaMarginColumn}
              vertical={tibiaRowTop}
              align="end"
              value={osteophytes.rightMedialTibia}
              onChange={setMarginSize}
            />
            <OsteophyteTubercleMarker
              point="right"
              caption="правого коленного сустава"
              align="start"
              value={tubercles.right}
              onChange={setTubercleState}
            />
          </div>

          {/* The line marks the border between the joints: without it two pictures of the same tone
              would read as one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левого коленного сустава"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${kneeRightImage})` }}
            />
            <OsteophyteMarginMarker
              point="leftMedialFemur"
              caption="левого медиального мыщелка бедренной кости"
              horizontal={leftMarginColumn}
              vertical={femurRowTop}
              align="end"
              value={osteophytes.leftMedialFemur}
              onChange={setMarginSize}
            />
            <OsteophyteMarginMarker
              point="leftLateralFemur"
              caption="левого латерального мыщелка бедренной кости"
              horizontal={rightMarginColumn}
              vertical={femurRowTop}
              align="end"
              value={osteophytes.leftLateralFemur}
              onChange={setMarginSize}
            />
            <OsteophyteMarginMarker
              point="leftMedialTibia"
              caption="левого медиального мыщелка большеберцовой кости"
              horizontal={leftTibiaMarginColumn}
              vertical={tibiaRowTop}
              align="end"
              value={osteophytes.leftMedialTibia}
              onChange={setMarginSize}
            />
            <OsteophyteMarginMarker
              point="leftLateralTibia"
              caption="левого латерального мыщелка большеберцовой кости"
              horizontal={rightTibiaMarginColumn}
              vertical={tibiaRowTop}
              align="end"
              value={osteophytes.leftLateralTibia}
              onChange={setMarginSize}
            />
            <OsteophyteTubercleMarker
              point="left"
              caption="левого коленного сустава"
              align="end"
              value={tubercles.left}
              onChange={setTubercleState}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
