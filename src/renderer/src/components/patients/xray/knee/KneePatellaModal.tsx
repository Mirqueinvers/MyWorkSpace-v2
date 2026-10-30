import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { JOINT_SPACE_DESCRIPTIONS } from './description/jointSpace'
import { OSTEOPHYTE_SIZES, type OsteophyteSize } from './description/osteophytes'
import {
  patellaJointSpaceDescription,
  patellaJointSurfaceDescription,
  patellaOsteophyteDescription,
  type PatellaJointSpaceNote,
  type PatellaJointSurfaceNote,
  type PatellaOsteophyteNote,
  type PatellaOsteophytePointPlace
} from './description/patella'
import {
  SURFACE_SCLEROSIS_DESCRIPTIONS,
  type SurfaceSclerosisDescription
} from './description/jointSurfaces'
import { type JointSpacePointPlace } from './description/common'
import MarkerSelect from '../../../ui/MarkerSelect'
import patellaImage from '../../../../assets/knee/patella.jpg'

interface KneePatellaModalProps {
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

const upperPolePositionLeftHalf = 'top-[calc(50%_-_4cm)] left-[calc(50%_-_1cm)]'
const upperPolePositionRightHalf = 'top-[calc(50%_-_4cm)] left-[calc(50%_+_1cm)]'
const lowerPolePositionLeftHalf = 'top-[calc(50%_+_5.8cm)] left-[calc(50%_-_2.5cm)]'
const lowerPolePositionRightHalf = 'top-[calc(50%_+_5.8cm)] left-[calc(50%_+_2.5cm)]'

const jointSpacePositionLeftHalf = 'top-1/2 left-[calc(50%_+_0.6cm)]'
const jointSpacePositionRightHalf = 'top-1/2 left-[calc(50%_-_0.6cm)]'

// Half a centimetre further out than the joint-space marker: 0.6 cm + 0.5 cm from the centre.
const jointSurfacePositionLeftHalf = 'top-1/2 left-[calc(50%_-_0.7cm)]'
const jointSurfacePositionRightHalf = 'top-1/2 left-[calc(50%_+_0.7cm)]'

type PatellaOsteophytePointId = 'rightUpper' | 'rightLower' | 'leftUpper' | 'leftLower'

type PatellaOsteophytePoints = Record<PatellaOsteophytePointId, OsteophyteSize | null>

const EMPTY_PATELLA_POINTS: PatellaOsteophytePoints = {
  rightUpper: null,
  rightLower: null,
  leftUpper: null,
  leftLower: null
}

const PATELLA_POINT_PLACES: Record<PatellaOsteophytePointId, PatellaOsteophytePointPlace> = {
  rightUpper: { joint: 'right', pole: 'upper' },
  rightLower: { joint: 'right', pole: 'lower' },
  leftUpper: { joint: 'left', pole: 'upper' },
  leftLower: { joint: 'left', pole: 'lower' }
}

const PATELLA_POINT_IDS: readonly PatellaOsteophytePointId[] = [
  'rightUpper',
  'rightLower',
  'leftUpper',
  'leftLower'
]

type PatellaJointSpaceDescription = (typeof JOINT_SPACE_DESCRIPTIONS)[number]

type PatellaJointSpacePoints = Record<
  JointSpacePointPlace['joint'],
  PatellaJointSpaceDescription | null
>

const EMPTY_PATELLA_JOINT_SPACE: PatellaJointSpacePoints = { left: null, right: null }

type PatellaJointSurfacePoints = Record<
  JointSpacePointPlace['joint'],
  SurfaceSclerosisDescription | null
>

const EMPTY_PATELLA_JOINT_SURFACES: PatellaJointSurfacePoints = { left: null, right: null }

const PATELLA_JOINTS: readonly JointSpacePointPlace['joint'][] = ['left', 'right']

interface PatellaOsteophyteMarkerProps {
  point: PatellaOsteophytePointId
  caption: string
  position: string
  align: 'start' | 'end'
  value: OsteophyteSize | null
  onChange: (point: PatellaOsteophytePointId, size: OsteophyteSize | null) => void
}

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

export default function KneePatellaModal({
  onAddText,
  onClose
}: KneePatellaModalProps): React.JSX.Element {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [osteophytes, setOsteophytes] = useState<PatellaOsteophytePoints>(EMPTY_PATELLA_POINTS)

  const [jointSpace, setJointSpace] = useState<PatellaJointSpacePoints>(EMPTY_PATELLA_JOINT_SPACE)

  const [jointSurfaces, setJointSurfaces] = useState<PatellaJointSurfacePoints>(
    EMPTY_PATELLA_JOINT_SURFACES
  )

  const setPoleSize = (point: PatellaOsteophytePointId, size: OsteophyteSize | null): void => {
    setOsteophytes((current) => ({ ...current, [point]: size }))
  }

  const setJointSpaceValue = (
    joint: JointSpacePointPlace['joint'],
    description: PatellaJointSpaceDescription | null
  ): void => {
    setJointSpace((current) => ({ ...current, [joint]: description }))
  }

  const setJointSurfaceValue = (
    joint: JointSpacePointPlace['joint'],
    description: SurfaceSclerosisDescription | null
  ): void => {
    setJointSurfaces((current) => ({ ...current, [joint]: description }))
  }

  const hasDescribedPoints =
    PATELLA_JOINTS.some((joint) => jointSpace[joint] !== null) ||
    PATELLA_JOINTS.some((joint) => jointSurfaces[joint] !== null) ||
    PATELLA_POINT_IDS.some((point) => osteophytes[point] !== null)

  const addDescription = (): void => {
    const jointSpaceNotes = PATELLA_JOINTS.flatMap((joint): PatellaJointSpaceNote[] => {
      const description = jointSpace[joint]
      return description === null ? [] : [{ joint, description }]
    })
    const jointSurfaceNotes = PATELLA_JOINTS.flatMap((joint): PatellaJointSurfaceNote[] => {
      const description = jointSurfaces[joint]
      return description === null ? [] : [{ joint, description }]
    })
    const osteophyteNotes = PATELLA_POINT_IDS.flatMap((point): PatellaOsteophyteNote[] => {
      const description = osteophytes[point]
      return description === null ? [] : [{ ...PATELLA_POINT_PLACES[point], description }]
    })

    const phrase = [
      patellaJointSpaceDescription(jointSpaceNotes),
      patellaJointSurfaceDescription(jointSurfaceNotes),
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
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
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
              aria-label="Рентгенограмма правого надколенника"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${patellaImage})` }}
            />
            <MarkerSelect
              label="Суставная щель правого надколенника"
              options={JOINT_SPACE_DESCRIPTIONS}
              value={jointSpace.right}
              onChange={(description) => setJointSpaceValue('right', description)}
              className={jointSpacePositionLeftHalf}
            />
            <MarkerSelect
              label="Суставная поверхность правого надколенника"
              options={SURFACE_SCLEROSIS_DESCRIPTIONS}
              value={jointSurfaces.right}
              onChange={(description) => setJointSurfaceValue('right', description)}
              className={jointSurfacePositionLeftHalf}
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
              className={jointSpacePositionRightHalf}
              align="end"
            />
            <MarkerSelect
              label="Суставная поверхность левого надколенника"
              options={SURFACE_SCLEROSIS_DESCRIPTIONS}
              value={jointSurfaces.left}
              onChange={(description) => setJointSurfaceValue('left', description)}
              className={jointSurfacePositionRightHalf}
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
