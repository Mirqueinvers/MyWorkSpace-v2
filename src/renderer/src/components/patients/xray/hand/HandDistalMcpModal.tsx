import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  HAND_JOINT_SPACE_GRADE_OPTIONS,
  HAND_JOINT_SPACE_NORMAL_DESCRIPTION,
  HAND_JOINT_SPACE_POINT_IDS,
  HAND_JOINT_SPACE_POINT_PLACES,
  handJointSpaceDescription,
  type HandJointSpaceGrade,
  type HandJointSpacePointNote
} from './description/jointSpace'
import {
  HAND_JOINT_SURFACE_GRADE_OPTIONS,
  handJointSurfacesDescription,
  type HandJointSurfaceGrade,
  type HandJointSurfaceNote
} from './description/jointSurfaces'
import {
  HAND_OSTEOPHYTE_OPTIONS,
  handOsteophytesDescription,
  type HandOsteophyteNote,
  type HandOsteophyteSize
} from './description/osteophytes'
import {
  HAND_CYST_OPTIONS,
  handCystsDescription,
  type HandCystNote,
  type HandCystSize
} from './description/cysts'
import {
  HAND_DEVIATION_DEGREES,
  HAND_DEVIATION_DIRECTIONS,
  handDeviationsDescription,
  type HandDeviationDegree,
  type HandDeviationDirection,
  type HandDeviationNote
} from './description/deviations'
import {
  HAND_BONE_DESTRUCTION_OPTIONS,
  HAND_OSTEOPOROSIS_OPTIONS,
  HAND_SOFT_TISSUES_OPTIONS,
  handGeneralDescription,
  toggleOsteoporosisOption,
  type HandBoneDestruction,
  type HandOsteoporosisOption,
  type HandSoftTissues
} from './description/general'
import HandJointMarker, {
  type HandMarkerGrade,
  type HandMarkerMode,
  type HandMarkerSectionMarks
} from './HandJointMarker'
import handImage from '../../../../assets/hand/hand.jpg'

interface HandDistalMcpModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

type HandMarkerPointId =
  | 'rightSecond'
  | 'rightThird'
  | 'rightFourth'
  | 'rightFifth'
  | 'leftSecond'
  | 'leftThird'
  | 'leftFourth'
  | 'leftFifth'

type HandMarkerPointMarks = Record<HandMarkerPointId, HandMarkerSectionMarks>

const EMPTY_SECTION_MARKS: HandMarkerSectionMarks = {
  'Суставные щели': null,
  'Суставные поверхности': null,
  Остеофиты: null,
  Кисты: null,
  Девиация: null,
  'Степень девиации': null
}

const EMPTY_HAND_MARKER_MARKS: HandMarkerPointMarks = {
  rightSecond: EMPTY_SECTION_MARKS,
  rightThird: EMPTY_SECTION_MARKS,
  rightFourth: EMPTY_SECTION_MARKS,
  rightFifth: EMPTY_SECTION_MARKS,
  leftSecond: EMPTY_SECTION_MARKS,
  leftThird: EMPTY_SECTION_MARKS,
  leftFourth: EMPTY_SECTION_MARKS,
  leftFifth: EMPTY_SECTION_MARKS
}

interface HandMarkerPoint {
  point: HandMarkerPointId
  label: string
  position: string
  align?: 'start' | 'end'
}

// Anchors are offsets from the middle of each half of the picture, one per joint: the II distal
// interphalangeal joint sits 5.5 cm down and 2.2 cm inward, the III 6.3 cm down and 8 mm outward, the IV
// 5.3 cm down and 3.15 cm outward, the V 3.3 cm down and 4.95 cm outward. One marker carries every
// section of its joint. Literal classes on purpose: Tailwind cannot resolve a class name built at
// runtime.
const HAND_MARKER_POINTS: readonly HandMarkerPoint[] = [
  {
    point: 'rightSecond',
    label: 'Дистальный межфаланговый сустав II пальца правой кисти',
    position: 'top-[calc(50%_+_5.5cm)] left-[calc(25%_+_1.8cm)]'
  },
  {
    point: 'rightThird',
    label: 'Дистальный межфаланговый сустав III пальца правой кисти',
    position: 'top-[calc(50%_+_6.3cm)] left-[calc(25%_-_8mm)]'
  },
  {
    point: 'rightFourth',
    label: 'Дистальный межфаланговый сустав IV пальца правой кисти',
    position: 'top-[calc(50%_+_5.3cm)] left-[calc(25%_-_3.15cm)]'
  },
  {
    point: 'rightFifth',
    label: 'Дистальный межфаланговый сустав V пальца правой кисти',
    position: 'top-[calc(50%_+_3.3cm)] left-[calc(25%_-_4.95cm)]'
  },
  {
    point: 'leftSecond',
    label: 'Дистальный межфаланговый сустав II пальца левой кисти',
    position: 'top-[calc(50%_+_5.5cm)] left-[calc(75%_-_1.8cm)]',
    align: 'end'
  },
  {
    point: 'leftThird',
    label: 'Дистальный межфаланговый сустав III пальца левой кисти',
    position: 'top-[calc(50%_+_6.3cm)] left-[calc(75%_+_8mm)]',
    align: 'end'
  },
  {
    point: 'leftFourth',
    label: 'Дистальный межфаланговый сустав IV пальца левой кисти',
    position: 'top-[calc(50%_+_5.3cm)] left-[calc(75%_+_3.15cm)]',
    align: 'end'
  },
  {
    point: 'leftFifth',
    label: 'Дистальный межфаланговый сустав V пальца левой кисти',
    position: 'top-[calc(50%_+_3.3cm)] left-[calc(75%_+_4.95cm)]',
    align: 'end'
  }
]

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

const DEFAULT_BONE_DESTRUCTION: HandBoneDestruction = 'Не выявлены'

const DEFAULT_SOFT_TISSUES: HandSoftTissues = 'Не изменены'

const choiceButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1 text-xs leading-none whitespace-nowrap ' +
  'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 font-medium text-white'
    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')

interface ChoiceGroupProps<T extends string> {
  caption: string
  options: readonly T[]
  isPicked: (option: T) => boolean
  onToggle: (option: T) => void
}

function ChoiceGroup<T extends string>({
  caption,
  options,
  isPicked,
  onToggle
}: ChoiceGroupProps<T>): React.JSX.Element {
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
            aria-pressed={isPicked(option)}
            onClick={() => onToggle(option)}
            className={choiceButtonClassName(isPicked(option))}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function HandDistalMcpModal({
  onAddText,
  onClose
}: HandDistalMcpModalProps): React.JSX.Element {
  const [marks, setMarks] = useState<HandMarkerPointMarks>(EMPTY_HAND_MARKER_MARKS)
  const [boneDestruction, setBoneDestruction] =
    useState<HandBoneDestruction>(DEFAULT_BONE_DESTRUCTION)
  const [osteoporosis, setOsteoporosis] = useState<readonly HandOsteoporosisOption[]>([])
  const [softTissues, setSoftTissues] = useState<HandSoftTissues>(DEFAULT_SOFT_TISSUES)

  const toggleOsteoporosis = (option: HandOsteoporosisOption): void => {
    setOsteoporosis((current) => toggleOsteoporosisOption(current, option))
  }

  const setMark = (
    section: HandMarkerMode,
    point: HandMarkerPointId,
    grade: HandMarkerGrade | null
  ): void => {
    setMarks((current) => ({ ...current, [point]: { ...current[point], [section]: grade } }))
  }

  // A joint holds one mark per section in the same slot, so each section reads back only its own
  // grades.
  const isJointSpaceGrade = (grade: HandMarkerGrade): grade is HandJointSpaceGrade =>
    HAND_JOINT_SPACE_GRADE_OPTIONS.some((option) => option === grade)

  const isJointSurfaceGrade = (grade: HandMarkerGrade): grade is HandJointSurfaceGrade =>
    HAND_JOINT_SURFACE_GRADE_OPTIONS.some((option) => option === grade)

  const isOsteophyteSize = (grade: HandMarkerGrade): grade is HandOsteophyteSize =>
    HAND_OSTEOPHYTE_OPTIONS.some((option) => option === grade)

  const isCystSize = (grade: HandMarkerGrade): grade is HandCystSize =>
    HAND_CYST_OPTIONS.some((option) => option === grade)

  const isDeviationDirection = (grade: HandMarkerGrade): grade is HandDeviationDirection =>
    HAND_DEVIATION_DIRECTIONS.some((option) => option === grade)

  const isDeviationDegree = (grade: HandMarkerGrade): grade is HandDeviationDegree =>
    HAND_DEVIATION_DEGREES.some((option) => option === grade)

  const addDescription = (): void => {
    const jointSpaceNotes = HAND_JOINT_SPACE_POINT_IDS.flatMap(
      (point): HandJointSpacePointNote[] => {
        const grade = marks[point]['Суставные щели']
        if (grade === null || !isJointSpaceGrade(grade)) return []
        return [{ ...HAND_JOINT_SPACE_POINT_PLACES[point], grade }]
      }
    )

    const jointSurfaceNotes = HAND_JOINT_SPACE_POINT_IDS.flatMap(
      (point): HandJointSurfaceNote[] => {
        const grade = marks[point]['Суставные поверхности']
        if (grade === null || !isJointSurfaceGrade(grade)) return []
        return [{ ...HAND_JOINT_SPACE_POINT_PLACES[point], grade }]
      }
    )

    const osteophyteNotes = HAND_JOINT_SPACE_POINT_IDS.flatMap((point): HandOsteophyteNote[] => {
      const size = marks[point]['Остеофиты']
      if (size === null || !isOsteophyteSize(size)) return []
      return [{ ...HAND_JOINT_SPACE_POINT_PLACES[point], size }]
    })

    const cystNotes = HAND_JOINT_SPACE_POINT_IDS.flatMap((point): HandCystNote[] => {
      const size = marks[point]['Кисты']
      if (size === null || !isCystSize(size)) return []
      return [{ ...HAND_JOINT_SPACE_POINT_PLACES[point], size }]
    })

    const deviationNotes = HAND_JOINT_SPACE_POINT_IDS.flatMap((point): HandDeviationNote[] => {
      const direction = marks[point]['Девиация']
      const degree = marks[point]['Степень девиации']
      const pickedDirection =
        direction !== null && isDeviationDirection(direction) ? direction : null
      const pickedDegree = degree !== null && isDeviationDegree(degree) ? degree : null

      if (pickedDirection === null && pickedDegree === null) return []

      return [
        {
          ...HAND_JOINT_SPACE_POINT_PLACES[point],
          direction: pickedDirection,
          degree: pickedDegree
        }
      ]
    })

    // A marked section speaks for itself; while no joint is marked the window still adds the normal
    // joint-space phrase it has always added, right after the card's sentences.
    const sectionDescriptions = [
      ...(jointSpaceNotes.length > 0 ? [handJointSpaceDescription(jointSpaceNotes)] : []),
      ...(jointSurfaceNotes.length > 0 ? [handJointSurfacesDescription(jointSurfaceNotes)] : []),
      ...(osteophyteNotes.length > 0 ? [handOsteophytesDescription(osteophyteNotes)] : []),
      ...(cystNotes.length > 0 ? [handCystsDescription(cystNotes)] : []),
      ...(deviationNotes.length > 0 ? [handDeviationsDescription(deviationNotes)] : [])
    ]

    onAddText(
      [
        ...handGeneralDescription({ boneDestruction, osteoporosis, softTissues }),
        ...(sectionDescriptions.length > 0
          ? sectionDescriptions
          : [HAND_JOINT_SPACE_NORMAL_DESCRIPTION])
      ].join(' ')
    )
    onClose()
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Дистальные МФС"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание в текстовое поле"
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            onClick={onClose}
            className={`ml-auto ${closeButtonClassName}`}
          >
            ✕
          </button>
        </header>

        <div className="relative flex min-h-0 flex-1">
          <div className="absolute top-6 left-1/2 z-20 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2.5 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg shadow-neutral-900/10">
            <ChoiceGroup
              caption="Костно-деструктивные изменения"
              options={HAND_BONE_DESTRUCTION_OPTIONS}
              isPicked={(option) => option === boneDestruction}
              onToggle={setBoneDestruction}
            />
            <ChoiceGroup
              caption="Остеопороз"
              options={HAND_OSTEOPOROSIS_OPTIONS}
              isPicked={(option) => osteoporosis.includes(option)}
              onToggle={toggleOsteoporosis}
            />
            <ChoiceGroup
              caption="Параартикулярные ткани"
              options={HAND_SOFT_TISSUES_OPTIONS}
              isPicked={(option) => option === softTissues}
              onToggle={setSoftTissues}
            />
          </div>

          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>

          {/* Mirrored copy of the same shot: the right hand next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правой кисти"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${handImage})` }}
            />
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левой кисти"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${handImage})` }}
            />
          </div>

          {HAND_MARKER_POINTS.map(({ point, label, position, align = 'start' }) => (
            <HandJointMarker
              key={point}
              label={label}
              marks={marks[point]}
              onChange={(section, grade) => setMark(section, point, grade)}
              className={position}
              align={align}
            />
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
