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

const femurRowTop = 'top-[calc(56%_-_1.6cm)]'
const tibiaRowTop = 'top-[56%]'

const leftMarginColumn = 'left-[calc(33.333%_-_0.5cm)]'
const rightMarginColumn = 'left-[calc(66.667%_+_0.5cm)]'

const leftTibiaMarginColumn = 'left-[calc(33.333%_-_0.8cm)]'
const rightTibiaMarginColumn = 'left-[calc(66.667%_+_0.8cm)]'

const tubercleTop = 'top-[calc(56%_-_1cm)]'
const tubercleColumn = 'left-1/2'

type OsteophyteTuberclePointId = 'right' | 'left'

type OsteophyteTubercles = Record<OsteophyteTuberclePointId, OsteophyteTubercleState | null>

const EMPTY_OSTEOPHYTE_TUBERCLES: OsteophyteTubercles = {
  right: null,
  left: null
}

const OSTEOPHYTE_TUBERCLE_POINT_IDS: readonly OsteophyteTuberclePointId[] = ['right', 'left']

interface OsteophyteMarginMarkerProps {
  point: OsteophytePointId
  caption: string
  horizontal: string
  vertical: string
  align: 'start' | 'end'
  value: OsteophyteSize | null
  onChange: (point: OsteophytePointId, size: OsteophyteSize | null) => void
}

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
  point: OsteophyteTuberclePointId
  caption: string
  align: 'start' | 'end'
  value: OsteophyteTubercleState | null
  onChange: (point: OsteophyteTuberclePointId, state: OsteophyteTubercleState | null) => void
}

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
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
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

        <div className="relative flex min-h-0 flex-1">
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
