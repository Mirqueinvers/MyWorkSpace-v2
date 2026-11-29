import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  HAND_JOINT_SPACE_GRADE_OPTIONS,
  HAND_JOINT_SPACE_POINT_IDS,
  HAND_JOINT_SPACE_POINT_PLACES,
  handJointSpaceDescription,
  type HandJointLevel,
  type HandMarkedLevel,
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
  handGeneralDescription,
  toggleOsteoporosisOption,
  type HandBoneDestruction,
  type HandOsteoporosisOption,
  type HandSoftTissues
} from './description/general'
import { HAND_DISTAL_MCP_NORMAL_DESCRIPTION } from './description/normal'
import HandGeneralMarker from './HandGeneralMarker'
import HandJointMarker, {
  type HandMarkerGrade,
  type HandMarkerMode,
  type HandMarkerPlacement,
  type HandMarkerSectionMarks
} from './HandJointMarker'
import handImage from '../../../../assets/hand/hand.jpg'

interface HandDistalMcpModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

type HandMarkerPointId =
  | 'rightFirst'
  | 'rightSecond'
  | 'rightThird'
  | 'rightFourth'
  | 'rightFifth'
  | 'leftFirst'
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
  rightFirst: EMPTY_SECTION_MARKS,
  rightSecond: EMPTY_SECTION_MARKS,
  rightThird: EMPTY_SECTION_MARKS,
  rightFourth: EMPTY_SECTION_MARKS,
  rightFifth: EMPTY_SECTION_MARKS,
  leftFirst: EMPTY_SECTION_MARKS,
  leftSecond: EMPTY_SECTION_MARKS,
  leftThird: EMPTY_SECTION_MARKS,
  leftFourth: EMPTY_SECTION_MARKS,
  leftFifth: EMPTY_SECTION_MARKS
}

type HandLevelMarkerMarks = Record<HandMarkedLevel, HandMarkerPointMarks>

const EMPTY_LEVEL_MARKER_MARKS: HandLevelMarkerMarks = {
  ДМФС: EMPTY_HAND_MARKER_MARKS,
  ПМФС: EMPTY_HAND_MARKER_MARKS,
  ПФС: EMPTY_HAND_MARKER_MARKS,
  'МФС I': EMPTY_HAND_MARKER_MARKS,
  'ЗПС I': EMPTY_HAND_MARKER_MARKS,
  ЛЗС: EMPTY_HAND_MARKER_MARKS
}

/** The radiocarpal joints are described by their joint space and their closing plates only. */
const HAND_WRIST_SECTIONS: readonly HandMarkerMode[] = ['Суставные щели', 'Суставные поверхности']

interface HandMarkerPoint {
  level: HandMarkedLevel
  point: HandMarkerPointId
  label: string
  position: string
  align?: 'start' | 'end'
  /** `up` for every joint but the thumb's, which sit above the picture's middle. */
  placement?: HandMarkerPlacement
  sections?: readonly HandMarkerMode[]
}

// Anchors are offsets from the middle of each half of the picture, one per joint: the II distal
// interphalangeal joint sits 5.5 cm down and 1.8 cm inward, the III 6.3 cm down and 8 mm outward, the
// IV 5.3 cm down and 3.15 cm outward, the V 3.3 cm down and 4.95 cm outward; every proximal joint lies
// 2 cm above the distal one of the same finger, every metacarpal 3 cm above the proximal one, the
// I metacarpal 4 cm above and 4 cm inward of the II, the I interphalangeal joint 1.5 cm down and
// 1.5 cm outward of that metacarpal one, the I carpometacarpal joint 1.5 cm up and 2.7 cm towards
// the fingers, and the radiocarpal one 1.5 cm further up and 2 cm outward of that. One marker carries
// every section of its joint, or the few the joint holds.
// Literal classes on purpose: Tailwind cannot resolve a class name built at runtime.
const HAND_MARKER_POINTS: readonly HandMarkerPoint[] = [
  {
    level: 'МФС I',
    point: 'rightFirst',
    label: 'Межфаланговый сустав I пальца правой кисти',
    position: 'top-[calc(50%_-_1cm)] left-[calc(25%_+_5.3cm)]',
    placement: 'down'
  },
  {
    level: 'ДМФС',
    point: 'rightSecond',
    label: 'Дистальный межфаланговый сустав II пальца правой кисти',
    position: 'top-[calc(50%_+_5.5cm)] left-[calc(25%_+_1.8cm)]'
  },
  {
    level: 'ДМФС',
    point: 'rightThird',
    label: 'Дистальный межфаланговый сустав III пальца правой кисти',
    position: 'top-[calc(50%_+_6.3cm)] left-[calc(25%_-_8mm)]'
  },
  {
    level: 'ДМФС',
    point: 'rightFourth',
    label: 'Дистальный межфаланговый сустав IV пальца правой кисти',
    position: 'top-[calc(50%_+_5.3cm)] left-[calc(25%_-_3.15cm)]'
  },
  {
    level: 'ДМФС',
    point: 'rightFifth',
    label: 'Дистальный межфаланговый сустав V пальца правой кисти',
    position: 'top-[calc(50%_+_3.3cm)] left-[calc(25%_-_4.95cm)]'
  },
  {
    level: 'ДМФС',
    point: 'leftSecond',
    label: 'Дистальный межфаланговый сустав II пальца левой кисти',
    position: 'top-[calc(50%_+_5.5cm)] left-[calc(75%_-_1.8cm)]',
    align: 'end'
  },
  {
    level: 'ДМФС',
    point: 'leftThird',
    label: 'Дистальный межфаланговый сустав III пальца левой кисти',
    position: 'top-[calc(50%_+_6.3cm)] left-[calc(75%_+_8mm)]',
    align: 'end'
  },
  {
    level: 'ДМФС',
    point: 'leftFourth',
    label: 'Дистальный межфаланговый сустав IV пальца левой кисти',
    position: 'top-[calc(50%_+_5.3cm)] left-[calc(75%_+_3.15cm)]',
    align: 'end'
  },
  {
    level: 'ДМФС',
    point: 'leftFifth',
    label: 'Дистальный межфаланговый сустав V пальца левой кисти',
    position: 'top-[calc(50%_+_3.3cm)] left-[calc(75%_+_4.95cm)]',
    align: 'end'
  },
  {
    level: 'МФС I',
    point: 'leftFirst',
    label: 'Межфаланговый сустав I пальца левой кисти',
    position: 'top-[calc(50%_-_1cm)] left-[calc(75%_-_5.3cm)]',
    align: 'end',
    placement: 'down'
  },
  {
    level: 'ПМФС',
    point: 'rightSecond',
    label: 'Проксимальный межфаланговый сустав II пальца правой кисти',
    position: 'top-[calc(50%_+_3.8cm)] left-[calc(25%_+_1.5cm)]'
  },
  {
    level: 'ПМФС',
    point: 'rightThird',
    label: 'Проксимальный межфаланговый сустав III пальца правой кисти',
    position: 'top-[calc(50%_+_4.3cm)] left-[calc(25%_-_8mm)]'
  },
  {
    level: 'ПМФС',
    point: 'rightFourth',
    label: 'Проксимальный межфаланговый сустав IV пальца правой кисти',
    position: 'top-[calc(50%_+_3.4cm)] left-[calc(25%_-_2.7cm)]'
  },
  {
    level: 'ПМФС',
    point: 'rightFifth',
    label: 'Проксимальный межфаланговый сустав V пальца правой кисти',
    position: 'top-[calc(50%_+_2cm)] left-[calc(25%_-_4.35cm)]'
  },
  {
    level: 'ПМФС',
    point: 'leftSecond',
    label: 'Проксимальный межфаланговый сустав II пальца левой кисти',
    position: 'top-[calc(50%_+_3.8cm)] left-[calc(75%_-_1.5cm)]',
    align: 'end'
  },
  {
    level: 'ПМФС',
    point: 'leftThird',
    label: 'Проксимальный межфаланговый сустав III пальца левой кисти',
    position: 'top-[calc(50%_+_4.3cm)] left-[calc(75%_+_8mm)]',
    align: 'end'
  },
  {
    level: 'ПМФС',
    point: 'leftFourth',
    label: 'Проксимальный межфаланговый сустав IV пальца левой кисти',
    position: 'top-[calc(50%_+_3.4cm)] left-[calc(75%_+_2.7cm)]',
    align: 'end'
  },
  {
    level: 'ПМФС',
    point: 'leftFifth',
    label: 'Проксимальный межфаланговый сустав V пальца левой кисти',
    position: 'top-[calc(50%_+_2cm)] left-[calc(75%_+_4.35cm)]',
    align: 'end'
  },
  {
    level: 'ПФС',
    point: 'rightFirst',
    label: 'Пястно-фаланговый сустав I пальца правой кисти',
    position: 'top-[calc(50%_-_2.6cm)] left-[calc(25%_+_3.8cm)]',
    placement: 'down'
  },
  {
    level: 'ПФС',
    point: 'rightSecond',
    label: 'Пястно-фаланговый сустав II пальца правой кисти',
    position: 'top-[calc(50%_+_1.05cm)] left-[calc(25%_+_0.8cm)]'
  },
  {
    level: 'ПФС',
    point: 'rightThird',
    label: 'Пястно-фаланговый сустав III пальца правой кисти',
    position: 'top-[calc(50%_+_1.1cm)] left-[calc(25%_-_9mm)]'
  },
  {
    level: 'ПФС',
    point: 'rightFourth',
    label: 'Пястно-фаланговый сустав IV пальца правой кисти',
    position: 'top-[calc(50%_+_0.53cm)] left-[calc(25%_-_2.2cm)]'
  },
  {
    level: 'ПФС',
    point: 'rightFifth',
    label: 'Пястно-фаланговый сустав V пальца правой кисти',
    position: 'top-[calc(50%_-_0.15cm)] left-[calc(25%_-_3.45cm)]'
  },
  {
    level: 'ПФС',
    point: 'leftFirst',
    label: 'Пястно-фаланговый сустав I пальца левой кисти',
    position: 'top-[calc(50%_-_2.6cm)] left-[calc(75%_-_3.8cm)]',
    align: 'end',
    placement: 'down'
  },
  {
    level: 'ПФС',
    point: 'leftSecond',
    label: 'Пястно-фаланговый сустав II пальца левой кисти',
    position: 'top-[calc(50%_+_1.05cm)] left-[calc(75%_-_0.8cm)]',
    align: 'end'
  },
  {
    level: 'ПФС',
    point: 'leftThird',
    label: 'Пястно-фаланговый сустав III пальца левой кисти',
    position: 'top-[calc(50%_+_1.1cm)] left-[calc(75%_+_9mm)]',
    align: 'end'
  },
  {
    level: 'ПФС',
    point: 'leftFourth',
    label: 'Пястно-фаланговый сустав IV пальца левой кисти',
    position: 'top-[calc(50%_+_0.53cm)] left-[calc(75%_+_2.2cm)]',
    align: 'end'
  },
  {
    level: 'ПФС',
    point: 'leftFifth',
    label: 'Пястно-фаланговый сустав V пальца левой кисти',
    position: 'top-[calc(50%_-_0.15cm)] left-[calc(75%_+_3.45cm)]',
    align: 'end'
  },
  {
    level: 'ЗПС I',
    point: 'rightFirst',
    label: 'Запястно-пястный сустав I пальца правой кисти',
    position: 'top-[calc(50%_-_4.1cm)] left-[calc(25%_+_1.1cm)]',
    placement: 'down'
  },
  {
    level: 'ЗПС I',
    point: 'leftFirst',
    label: 'Запястно-пястный сустав I пальца левой кисти',
    position: 'top-[calc(50%_-_4.1cm)] left-[calc(75%_-_1.1cm)]',
    align: 'end',
    placement: 'down'
  },
  {
    level: 'ЛЗС',
    point: 'rightFirst',
    label: 'Луче-запястный сустав правой кисти',
    position: 'top-[calc(50%_-_5.6cm)] left-[calc(25%_-_0.9cm)]',
    placement: 'down',
    sections: HAND_WRIST_SECTIONS
  },
  {
    level: 'ЛЗС',
    point: 'leftFirst',
    label: 'Луче-запястный сустав левой кисти',
    position: 'top-[calc(50%_-_5.6cm)] left-[calc(75%_+_0.9cm)]',
    align: 'end',
    placement: 'down',
    sections: HAND_WRIST_SECTIONS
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

interface HandSectionNotes {
  jointSpace: HandJointSpacePointNote[]
  jointSurfaces: HandJointSurfaceNote[]
  osteophytes: HandOsteophyteNote[]
  cysts: HandCystNote[]
  deviations: HandDeviationNote[]
}

/** Everything but the joint space: its sentence carries the level and opens the block. */
const sectionSentences = (
  { jointSurfaces, osteophytes, cysts, deviations }: HandSectionNotes,
  level: HandJointLevel
): string[] => [
  ...(jointSurfaces.length > 0 ? [handJointSurfacesDescription(jointSurfaces, level)] : []),
  ...(osteophytes.length > 0 ? [handOsteophytesDescription(osteophytes)] : []),
  ...(cysts.length > 0 ? [handCystsDescription(cysts, level)] : []),
  ...(deviations.length > 0 ? [handDeviationsDescription(deviations, level)] : [])
]

const DEFAULT_BONE_DESTRUCTION: HandBoneDestruction = 'Не выявлены'

const DEFAULT_SOFT_TISSUES: HandSoftTissues = 'Не изменены'

export default function HandDistalMcpModal({
  onAddText,
  onClose
}: HandDistalMcpModalProps): React.JSX.Element {
  const [marks, setMarks] = useState<HandLevelMarkerMarks>(EMPTY_LEVEL_MARKER_MARKS)
  const [boneDestruction, setBoneDestruction] =
    useState<HandBoneDestruction>(DEFAULT_BONE_DESTRUCTION)
  const [osteoporosis, setOsteoporosis] = useState<readonly HandOsteoporosisOption[]>([])
  const [softTissues, setSoftTissues] = useState<HandSoftTissues>(DEFAULT_SOFT_TISSUES)

  const toggleOsteoporosis = (option: HandOsteoporosisOption): void => {
    setOsteoporosis((current) => toggleOsteoporosisOption(current, option))
  }

  const setMark = (
    level: HandMarkedLevel,
    point: HandMarkerPointId,
    section: HandMarkerMode,
    grade: HandMarkerGrade | null
  ): void => {
    setMarks((current) => ({
      ...current,
      [level]: { ...current[level], [point]: { ...current[level][point], [section]: grade } }
    }))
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

  const levelNotes = (level: HandMarkedLevel): HandSectionNotes => {
    const levelMarks = marks[level]

    const jointSpace = HAND_JOINT_SPACE_POINT_IDS.flatMap((point): HandJointSpacePointNote[] => {
      const grade = levelMarks[point]['Суставные щели']
      if (grade === null || !isJointSpaceGrade(grade)) return []
      return [{ ...HAND_JOINT_SPACE_POINT_PLACES[point], grade }]
    })

    const jointSurfaces = HAND_JOINT_SPACE_POINT_IDS.flatMap((point): HandJointSurfaceNote[] => {
      const grade = levelMarks[point]['Суставные поверхности']
      if (grade === null || !isJointSurfaceGrade(grade)) return []
      return [{ ...HAND_JOINT_SPACE_POINT_PLACES[point], grade }]
    })

    const osteophytes = HAND_JOINT_SPACE_POINT_IDS.flatMap((point): HandOsteophyteNote[] => {
      const size = levelMarks[point]['Остеофиты']
      if (size === null || !isOsteophyteSize(size)) return []
      return [{ ...HAND_JOINT_SPACE_POINT_PLACES[point], size }]
    })

    const cysts = HAND_JOINT_SPACE_POINT_IDS.flatMap((point): HandCystNote[] => {
      const size = levelMarks[point]['Кисты']
      if (size === null || !isCystSize(size)) return []
      return [{ ...HAND_JOINT_SPACE_POINT_PLACES[point], size }]
    })

    const deviations = HAND_JOINT_SPACE_POINT_IDS.flatMap((point): HandDeviationNote[] => {
      const direction = levelMarks[point]['Девиация']
      const degree = levelMarks[point]['Степень девиации']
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

    return { jointSpace, jointSurfaces, osteophytes, cysts, deviations }
  }

  const addDescription = (): void => {
    const distal = levelNotes('ДМФС')

    const distalSentences = [
      ...(distal.jointSpace.length > 0
        ? [handJointSpaceDescription(distal.jointSpace, 'ДМФС')]
        : []),
      ...sectionSentences(distal, 'ДМФС')
    ]

    // The proximal levels and the thumb's own groups repeat the sections under their own «level: …»
    // sentence, and only once one of their joints is marked, so a window left on the distal joints
    // alone still gets its own block.
    const levelLine = (level: HandJointLevel): string | null => {
      const notes = levelNotes(level)
      const sentences = sectionSentences(notes, level)

      return notes.jointSpace.length === 0 && sentences.length === 0
        ? null
        : [handJointSpaceDescription(notes.jointSpace, level), ...sentences].join(' ')
    }
    const proximalLine = levelLine('ПМФС')
    const metacarpalLine = levelLine('ПФС')
    const thumbLine = levelLine('МФС I')
    const carpalLine = levelLine('ЗПС I')

    // The radiocarpal pair always reports both of its sections, so a marked joint space never leaves
    // the closing plates unmentioned.
    const wrist = levelNotes('ЛЗС')
    const wristLine =
      wrist.jointSpace.length === 0 && wrist.jointSurfaces.length === 0
        ? null
        : [
            handJointSpaceDescription(wrist.jointSpace, 'ЛЗС'),
            handJointSurfacesDescription(wrist.jointSurfaces, 'ЛЗС')
          ].join(' ')

    // The window opens a new part of the protocol, so the general findings start one blank line below
    // the existing text and each joint level takes a line of its own.
    onAddText(
      [
        `\n${handGeneralDescription({ boneDestruction, osteoporosis, softTissues }).join(' ')}`,
        distalSentences.length > 0 ? distalSentences.join(' ') : HAND_DISTAL_MCP_NORMAL_DESCRIPTION,
        ...(proximalLine === null ? [] : [proximalLine]),
        ...(metacarpalLine === null ? [] : [metacarpalLine]),
        ...(thumbLine === null ? [] : [thumbLine]),
        ...(carpalLine === null ? [] : [carpalLine]),
        ...(wristLine === null ? [] : [wristLine])
      ].join('\n')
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
          <HandGeneralMarker
            boneDestruction={boneDestruction}
            onBoneDestructionChange={setBoneDestruction}
            osteoporosis={osteoporosis}
            onOsteoporosisToggle={toggleOsteoporosis}
            softTissues={softTissues}
            onSoftTissuesChange={setSoftTissues}
            className="top-[calc(1.5rem_+_0.5cm)] left-1/2 z-20"
          />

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

          {HAND_MARKER_POINTS.map(
            ({ level, point, label, position, align = 'start', placement = 'up', sections }) => (
              <HandJointMarker
                key={`${level}-${point}`}
                label={label}
                marks={marks[level][point]}
                onChange={(section, grade) => setMark(level, point, section, grade)}
                className={position}
                align={align}
                placement={placement}
                sections={sections}
              />
            )
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
