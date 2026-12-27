import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  footGeneralDescription,
  toggleOsteoporosisOption,
  type FootBoneDestruction,
  type FootHalluxValgus,
  type FootOsteoporosisOption,
  type FootProjection,
  type FootSoftTissues
} from './description/general'
import {
  FOOT_FIRST_MTP_CYST_OPTIONS,
  FOOT_FIRST_MTP_DEVIATION_DEGREES,
  FOOT_FIRST_MTP_DEVIATION_DIRECTIONS,
  FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS,
  FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS,
  FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS,
  FOOT_FIRST_MTP_SIDES,
  footFirstMtpDescription,
  type FootFirstMtpCystNote,
  type FootFirstMtpCystSize,
  type FootFirstMtpDeviationDegree,
  type FootFirstMtpDeviationDirection,
  type FootFirstMtpDeviationNote,
  type FootFirstMtpJointSurfaceGrade,
  type FootFirstMtpJointSurfaceNote,
  type FootFirstMtpJointSpaceGrade,
  type FootFirstMtpJointSpaceNote,
  type FootFirstMtpNotes,
  type FootFirstMtpOsteophyteNote,
  type FootFirstMtpOsteophyteSize,
  type FootFirstMtpSide
} from './description/firstMtp'
import FootFirstMtpMarker, {
  type FootFirstMtpMarkerGrade,
  type FootFirstMtpMarkerMode,
  type FootFirstMtpSectionMarks
} from './FootFirstMtpMarker'
import {
  FOOT_OTHER_MTP_POINT_IDS,
  FOOT_OTHER_MTP_POINT_PLACES,
  footOtherMtpDescription,
  type FootMtpNotePlace,
  type FootOtherMtpCystNote,
  type FootOtherMtpDeviationNote,
  type FootOtherMtpJointSurfaceNote,
  type FootOtherMtpJointSpaceNote,
  type FootOtherMtpNotes,
  type FootOtherMtpOsteophyteNote,
  type FootOtherMtpPointId
} from './description/otherMtp'
import {
  FOOT_LISFRANC_POINT_IDS,
  FOOT_LISFRANC_POINT_PLACES,
  footLisfrancDescription,
  type FootLisfrancCystNote,
  type FootLisfrancJointSpaceNote,
  type FootLisfrancJointSurfaceNote,
  type FootLisfrancNotes,
  type FootLisfrancOsteophyteNote,
  type FootLisfrancPointId
} from './description/lisfranc'
import {
  FOOT_TARSAL_POINT_IDS,
  FOOT_TARSAL_POINT_PLACES,
  footTarsalDescription,
  type FootTarsalCystNote,
  type FootTarsalJointSpaceNote,
  type FootTarsalJointSurfaceNote,
  type FootTarsalNotes,
  type FootTarsalOsteophyteNote,
  type FootTarsalPointId
} from './description/tarsal'
import FootGeneralMarker from './FootGeneralMarker'
import FootJointMarker from './FootJointMarker'
import footImage from '../../../../assets/foot/foot.jpg'

interface FootModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

interface FootJointPoint {
  label: string
  position: string
}

interface FootFirstMtpPoint {
  side: FootFirstMtpSide
  label: string
  position: string
  align: 'start' | 'end'
}

// The first metatarsophalangeal joints take a marker of their own, one that unfolds the section
// panel: the same anchors as the rest, the panel unfolding towards the middle of the window.
const FOOT_FIRST_MTP_POINTS: readonly FootFirstMtpPoint[] = [
  {
    side: 'right',
    label: 'Плюсне-фаланговый сустав I пальца правой стопы',
    position: 'top-[calc(50%_+_3.5cm)] left-[calc(25%_+_4.4cm)]',
    align: 'start'
  },
  {
    side: 'left',
    label: 'Плюсне-фаланговый сустав I пальца левой стопы',
    position: 'top-[calc(50%_+_3.5cm)] left-[calc(75%_-_4.4cm)]',
    align: 'end'
  }
]

interface FootOtherMtpPoint extends FootMtpNotePlace {
  point: FootOtherMtpPointId
  label: string
  position: string
  align: 'start' | 'end'
}

// The II–V metatarsophalangeal joints: 2.4–4.2 cm below the middle of their half and fanned outwards,
// each with the panel of its own — the group's text is gathered from all eight joints.
// Literal classes on purpose: Tailwind cannot resolve a class name built at runtime.
const FOOT_OTHER_MTP_POINTS: readonly FootOtherMtpPoint[] = [
  {
    ...FOOT_OTHER_MTP_POINT_PLACES.rightSecond,
    point: 'rightSecond',
    label: 'Плюсне-фаланговый сустав II пальца правой стопы',
    position: 'top-[calc(50%_+_4.1cm)] left-[calc(25%_+_2cm)]',
    align: 'start'
  },
  {
    ...FOOT_OTHER_MTP_POINT_PLACES.rightThird,
    point: 'rightThird',
    label: 'Плюсне-фаланговый сустав III пальца правой стопы',
    position: 'top-[calc(50%_+_4.2cm)] left-[calc(25%_+_0.4cm)]',
    align: 'start'
  },
  {
    ...FOOT_OTHER_MTP_POINT_PLACES.rightFourth,
    point: 'rightFourth',
    label: 'Плюсне-фаланговый сустав IV пальца правой стопы',
    position: 'top-[calc(50%_+_3.6cm)] left-[calc(25%_-_1.15cm)]',
    align: 'start'
  },
  {
    ...FOOT_OTHER_MTP_POINT_PLACES.rightFifth,
    point: 'rightFifth',
    label: 'Плюсне-фаланговый сустав V пальца правой стопы',
    position: 'top-[calc(50%_+_2.4cm)] left-[calc(25%_-_3.2cm)]',
    align: 'start'
  },
  {
    ...FOOT_OTHER_MTP_POINT_PLACES.leftSecond,
    point: 'leftSecond',
    label: 'Плюсне-фаланговый сустав II пальца левой стопы',
    position: 'top-[calc(50%_+_4.1cm)] left-[calc(75%_-_2cm)]',
    align: 'end'
  },
  {
    ...FOOT_OTHER_MTP_POINT_PLACES.leftThird,
    point: 'leftThird',
    label: 'Плюсне-фаланговый сустав III пальца левой стопы',
    position: 'top-[calc(50%_+_4.2cm)] left-[calc(75%_-_0.4cm)]',
    align: 'end'
  },
  {
    ...FOOT_OTHER_MTP_POINT_PLACES.leftFourth,
    point: 'leftFourth',
    label: 'Плюсне-фаланговый сустав IV пальца левой стопы',
    position: 'top-[calc(50%_+_3.6cm)] left-[calc(75%_+_1.15cm)]',
    align: 'end'
  },
  {
    ...FOOT_OTHER_MTP_POINT_PLACES.leftFifth,
    point: 'leftFifth',
    label: 'Плюсне-фаланговый сустав V пальца левой стопы',
    position: 'top-[calc(50%_+_2.4cm)] left-[calc(75%_+_3.2cm)]',
    align: 'end'
  }
]

// The ten tarsometatarsal joints: 2.3–4.6 cm above the middle of their half, sloping towards the
// lateral edge as the midfoot narrows, each with the panel of its own — the group's text is gathered
// from all ten. Their anchors sit above the middle of the picture, so their panels unfold downwards.
// Literal classes on purpose: Tailwind cannot resolve a class name built at runtime.
const FOOT_LISFRANC_POINTS: readonly FootLisfrancPoint[] = [
  {
    point: 'rightFirst',
    label: 'Предплюсне-плюсневый сустав I пальца правой стопы',
    position: 'top-[calc(50%_-_2.5cm)] left-[calc(25%_+_1.9cm)]',
    align: 'start'
  },
  {
    point: 'rightSecond',
    label: 'Предплюсне-плюсневый сустав II пальца правой стопы',
    position: 'top-[calc(50%_-_2.3cm)] left-[calc(25%_-_0.2cm)]',
    align: 'start'
  },
  {
    point: 'rightThird',
    label: 'Предплюсне-плюсневый сустав III пальца правой стопы',
    position: 'top-[calc(50%_-_2.7cm)] left-[calc(25%_-_1.4cm)]',
    align: 'start'
  },
  {
    point: 'rightFourth',
    label: 'Предплюсне-плюсневый сустав IV пальца правой стопы',
    position: 'top-[calc(50%_-_3.2cm)] left-[calc(25%_-_2.4cm)]',
    align: 'start'
  },
  {
    point: 'rightFifth',
    label: 'Предплюсне-плюсневый сустав V пальца правой стопы',
    position: 'top-[calc(50%_-_4.6cm)] left-[calc(25%_-_3.2cm)]',
    align: 'start'
  },
  {
    point: 'leftFirst',
    label: 'Предплюсне-плюсневый сустав I пальца левой стопы',
    position: 'top-[calc(50%_-_2.5cm)] left-[calc(75%_-_1.9cm)]',
    align: 'end'
  },
  {
    point: 'leftSecond',
    label: 'Предплюсне-плюсневый сустав II пальца левой стопы',
    position: 'top-[calc(50%_-_2.3cm)] left-[calc(75%_+_0.2cm)]',
    align: 'end'
  },
  {
    point: 'leftThird',
    label: 'Предплюсне-плюсневый сустав III пальца левой стопы',
    position: 'top-[calc(50%_-_2.7cm)] left-[calc(75%_+_1.4cm)]',
    align: 'end'
  },
  {
    point: 'leftFourth',
    label: 'Предплюсне-плюсневый сустав IV пальца левой стопы',
    position: 'top-[calc(50%_-_3.2cm)] left-[calc(75%_+_2.4cm)]',
    align: 'end'
  },
  {
    point: 'leftFifth',
    label: 'Предплюсне-плюсневый сустав V пальца левой стопы',
    position: 'top-[calc(50%_-_4.6cm)] left-[calc(75%_+_3.2cm)]',
    align: 'end'
  }
]

interface FootLisfrancPoint {
  point: FootLisfrancPointId
  label: string
  position: string
  align: 'start' | 'end'
}

interface FootTarsalPoint {
  point: FootTarsalPointId
  label: string
  position: string
  align: 'start' | 'end'
}

// The two hindfoot joints above the Lisfranc group: the talonavicular one 0.9 cm above the third
// tarsometatarsal joint, near the middle of the picture, and the calcaneocuboid one 2 cm above the
// fifth, half a centimetre outwards. Their anchors sit high above the picture, so their panels unfold
// downwards. Literal classes on purpose: Tailwind cannot resolve a class name built at runtime.
const FOOT_TARSAL_POINTS: readonly FootTarsalPoint[] = [
  {
    point: 'rightTalonavicular',
    label: 'Таранно-ладьевидный сустав правой стопы',
    position: 'top-[calc(50%_-_5.7cm)] left-[calc(25%_+_0.2cm)]',
    align: 'start'
  },
  {
    point: 'rightCalcaneocuboid',
    label: 'Пяточно-кубовидный сустав правой стопы',
    position: 'top-[calc(50%_-_6.6cm)] left-[calc(25%_-_2.4cm)]',
    align: 'start'
  },
  {
    point: 'leftTalonavicular',
    label: 'Таранно-ладьевидный сустав левой стопы',
    position: 'top-[calc(50%_-_5.7cm)] left-[calc(75%_-_0.2cm)]',
    align: 'end'
  },
  {
    point: 'leftCalcaneocuboid',
    label: 'Пяточно-кубовидный сустав левой стопы',
    position: 'top-[calc(50%_-_6.6cm)] left-[calc(75%_+_2.4cm)]',
    align: 'end'
  }
]

// Anchors are offsets from the middle of each half of the picture: the big toe's interphalangeal joint
// 2.9 cm below it. The metatarsophalangeal, tarsometatarsal and tarsal joints have markers of their own
// (see FOOT_FIRST_MTP_POINTS, FOOT_OTHER_MTP_POINTS, FOOT_LISFRANC_POINTS and FOOT_TARSAL_POINTS). The
// mirrored half repeats the anchor on the other side.
// Literal classes on purpose: Tailwind cannot resolve a class name built at runtime.
const FOOT_JOINT_POINTS: readonly FootJointPoint[] = [
  {
    label: 'Межфаланговый сустав I пальца правой стопы',
    position: 'top-[calc(50%_+_6.4cm)] left-[calc(25%_+_5cm)]'
  },
  {
    label: 'Межфаланговый сустав I пальца левой стопы',
    position: 'top-[calc(50%_+_6.4cm)] left-[calc(75%_-_5cm)]'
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

const DEFAULT_PROJECTION: FootProjection = 'Прямая'
const DEFAULT_BONE_DESTRUCTION: FootBoneDestruction = 'Не выявлены'

const DEFAULT_HALLUX_VALGUS: FootHalluxValgus = 'Норма'

const DEFAULT_SOFT_TISSUES: FootSoftTissues = 'Не изменены'

const EMPTY_FIRST_MTP_MARKS: FootFirstMtpSectionMarks = {
  'Суставные щели': null,
  'Суставные поверхности': null,
  Остеофиты: null,
  Кисты: null,
  Девиация: null,
  'Степень девиации': null
}

const EMPTY_FIRST_MTP_SIDE_MARKS: Record<FootFirstMtpSide, FootFirstMtpSectionMarks> = {
  right: EMPTY_FIRST_MTP_MARKS,
  left: EMPTY_FIRST_MTP_MARKS
}

const EMPTY_OTHER_MTP_MARKS: Record<FootOtherMtpPointId, FootFirstMtpSectionMarks> = {
  rightSecond: EMPTY_FIRST_MTP_MARKS,
  rightThird: EMPTY_FIRST_MTP_MARKS,
  rightFourth: EMPTY_FIRST_MTP_MARKS,
  rightFifth: EMPTY_FIRST_MTP_MARKS,
  leftSecond: EMPTY_FIRST_MTP_MARKS,
  leftThird: EMPTY_FIRST_MTP_MARKS,
  leftFourth: EMPTY_FIRST_MTP_MARKS,
  leftFifth: EMPTY_FIRST_MTP_MARKS
}

const EMPTY_LISFRANC_MARKS: Record<FootLisfrancPointId, FootFirstMtpSectionMarks> = {
  rightFirst: EMPTY_FIRST_MTP_MARKS,
  rightSecond: EMPTY_FIRST_MTP_MARKS,
  rightThird: EMPTY_FIRST_MTP_MARKS,
  rightFourth: EMPTY_FIRST_MTP_MARKS,
  rightFifth: EMPTY_FIRST_MTP_MARKS,
  leftFirst: EMPTY_FIRST_MTP_MARKS,
  leftSecond: EMPTY_FIRST_MTP_MARKS,
  leftThird: EMPTY_FIRST_MTP_MARKS,
  leftFourth: EMPTY_FIRST_MTP_MARKS,
  leftFifth: EMPTY_FIRST_MTP_MARKS
}

const EMPTY_TARSAL_MARKS: Record<FootTarsalPointId, FootFirstMtpSectionMarks> = {
  rightTalonavicular: EMPTY_FIRST_MTP_MARKS,
  rightCalcaneocuboid: EMPTY_FIRST_MTP_MARKS,
  leftTalonavicular: EMPTY_FIRST_MTP_MARKS,
  leftCalcaneocuboid: EMPTY_FIRST_MTP_MARKS
}

// A section holds its own grades in the same slot, so each pick is read back through its own list.
const isJointSpaceGrade = (
  grade: FootFirstMtpMarkerGrade | null
): grade is FootFirstMtpJointSpaceGrade =>
  grade !== null && FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS.some((option) => option === grade)

const isJointSurfaceGrade = (
  grade: FootFirstMtpMarkerGrade | null
): grade is FootFirstMtpJointSurfaceGrade =>
  grade !== null && FOOT_FIRST_MTP_JOINT_SURFACE_OPTIONS.some((option) => option === grade)

const isOsteophyteSize = (
  grade: FootFirstMtpMarkerGrade | null
): grade is FootFirstMtpOsteophyteSize =>
  grade !== null && FOOT_FIRST_MTP_OSTEOPHYTE_OPTIONS.some((option) => option === grade)

const isCystSize = (grade: FootFirstMtpMarkerGrade | null): grade is FootFirstMtpCystSize =>
  grade !== null && FOOT_FIRST_MTP_CYST_OPTIONS.some((option) => option === grade)

const isDeviationDirection = (
  grade: FootFirstMtpMarkerGrade | null
): grade is FootFirstMtpDeviationDirection =>
  grade !== null && FOOT_FIRST_MTP_DEVIATION_DIRECTIONS.some((option) => option === grade)

const isDeviationDegree = (
  grade: FootFirstMtpMarkerGrade | null
): grade is FootFirstMtpDeviationDegree =>
  grade !== null && FOOT_FIRST_MTP_DEVIATION_DEGREES.some((option) => option === grade)

export default function FootModal({ onAddText, onClose }: FootModalProps): React.JSX.Element {
  const [projection, setProjection] = useState<FootProjection>(DEFAULT_PROJECTION)
  const [boneDestruction, setBoneDestruction] =
    useState<FootBoneDestruction>(DEFAULT_BONE_DESTRUCTION)
  const [osteoporosis, setOsteoporosis] = useState<readonly FootOsteoporosisOption[]>([])
  const [halluxValgus, setHalluxValgus] = useState<FootHalluxValgus>(DEFAULT_HALLUX_VALGUS)
  const [softTissues, setSoftTissues] = useState<FootSoftTissues>(DEFAULT_SOFT_TISSUES)
  const [firstMtpMarks, setFirstMtpMarks] = useState<
    Record<FootFirstMtpSide, FootFirstMtpSectionMarks>
  >(EMPTY_FIRST_MTP_SIDE_MARKS)
  const [otherMtpMarks, setOtherMtpMarks] =
    useState<Record<FootOtherMtpPointId, FootFirstMtpSectionMarks>>(EMPTY_OTHER_MTP_MARKS)
  const [lisfrancMarks, setLisfrancMarks] =
    useState<Record<FootLisfrancPointId, FootFirstMtpSectionMarks>>(EMPTY_LISFRANC_MARKS)
  const [tarsalMarks, setTarsalMarks] =
    useState<Record<FootTarsalPointId, FootFirstMtpSectionMarks>>(EMPTY_TARSAL_MARKS)

  const toggleOsteoporosis = (option: FootOsteoporosisOption): void => {
    setOsteoporosis((current) => toggleOsteoporosisOption(current, option))
  }

  const setFirstMtpMark = (
    side: FootFirstMtpSide,
    section: FootFirstMtpMarkerMode,
    grade: FootFirstMtpMarkerGrade | null
  ): void => {
    setFirstMtpMarks((current) => ({
      ...current,
      [side]: { ...current[side], [section]: grade }
    }))
  }

  const setOtherMtpMark = (
    point: FootOtherMtpPointId,
    section: FootFirstMtpMarkerMode,
    grade: FootFirstMtpMarkerGrade | null
  ): void => {
    setOtherMtpMarks((current) => ({
      ...current,
      [point]: { ...current[point], [section]: grade }
    }))
  }

  const setLisfrancMark = (
    point: FootLisfrancPointId,
    section: FootFirstMtpMarkerMode,
    grade: FootFirstMtpMarkerGrade | null
  ): void => {
    setLisfrancMarks((current) => ({
      ...current,
      [point]: { ...current[point], [section]: grade }
    }))
  }

  const setTarsalMark = (
    point: FootTarsalPointId,
    section: FootFirstMtpMarkerMode,
    grade: FootFirstMtpMarkerGrade | null
  ): void => {
    setTarsalMarks((current) => ({
      ...current,
      [point]: { ...current[point], [section]: grade }
    }))
  }

  const firstMtpNotes = (): FootFirstMtpNotes => {
    const jointSpace: FootFirstMtpJointSpaceNote[] = []
    const jointSurfaces: FootFirstMtpJointSurfaceNote[] = []
    const osteophytes: FootFirstMtpOsteophyteNote[] = []
    const cysts: FootFirstMtpCystNote[] = []
    const deviations: FootFirstMtpDeviationNote[] = []

    for (const side of FOOT_FIRST_MTP_SIDES) {
      const marks = firstMtpMarks[side]

      if (isJointSpaceGrade(marks['Суставные щели'])) {
        jointSpace.push({ side, grade: marks['Суставные щели'] })
      }
      if (isJointSurfaceGrade(marks['Суставные поверхности'])) {
        jointSurfaces.push({ side, grade: marks['Суставные поверхности'] })
      }
      if (isOsteophyteSize(marks['Остеофиты'])) {
        osteophytes.push({ side, size: marks['Остеофиты'] })
      }
      if (isCystSize(marks['Кисты'])) cysts.push({ side, size: marks['Кисты'] })

      const direction = marks['Девиация']
      const degree = marks['Степень девиации']
      const pickedDirection = isDeviationDirection(direction) ? direction : null
      const pickedDegree = isDeviationDegree(degree) ? degree : null

      if (pickedDirection !== null || pickedDegree !== null) {
        deviations.push({ side, direction: pickedDirection, degree: pickedDegree })
      }
    }

    return { jointSpace, jointSurfaces, osteophytes, cysts, deviations }
  }

  const otherMtpNotes = (): FootOtherMtpNotes => {
    const jointSpace: FootOtherMtpJointSpaceNote[] = []
    const jointSurfaces: FootOtherMtpJointSurfaceNote[] = []
    const osteophytes: FootOtherMtpOsteophyteNote[] = []
    const cysts: FootOtherMtpCystNote[] = []
    const deviations: FootOtherMtpDeviationNote[] = []

    for (const point of FOOT_OTHER_MTP_POINT_IDS) {
      const place = FOOT_OTHER_MTP_POINT_PLACES[point]
      const marks = otherMtpMarks[point]

      if (isJointSpaceGrade(marks['Суставные щели'])) {
        jointSpace.push({ ...place, grade: marks['Суставные щели'] })
      }
      if (isJointSurfaceGrade(marks['Суставные поверхности'])) {
        jointSurfaces.push({ ...place, grade: marks['Суставные поверхности'] })
      }
      if (isOsteophyteSize(marks['Остеофиты'])) {
        osteophytes.push({ ...place, size: marks['Остеофиты'] })
      }
      if (isCystSize(marks['Кисты'])) cysts.push({ ...place, size: marks['Кисты'] })

      const direction = marks['Девиация']
      const degree = marks['Степень девиации']
      const pickedDirection = isDeviationDirection(direction) ? direction : null
      const pickedDegree = isDeviationDegree(degree) ? degree : null

      if (pickedDirection !== null || pickedDegree !== null) {
        deviations.push({ ...place, direction: pickedDirection, degree: pickedDegree })
      }
    }

    return { jointSpace, jointSurfaces, osteophytes, cysts, deviations }
  }

  const lisfrancNotes = (): FootLisfrancNotes => {
    const jointSpace: FootLisfrancJointSpaceNote[] = []
    const jointSurfaces: FootLisfrancJointSurfaceNote[] = []
    const osteophytes: FootLisfrancOsteophyteNote[] = []
    const cysts: FootLisfrancCystNote[] = []

    for (const point of FOOT_LISFRANC_POINT_IDS) {
      const place = FOOT_LISFRANC_POINT_PLACES[point]
      const marks = lisfrancMarks[point]

      if (isJointSpaceGrade(marks['Суставные щели'])) {
        jointSpace.push({ ...place, grade: marks['Суставные щели'] })
      }
      if (isJointSurfaceGrade(marks['Суставные поверхности'])) {
        jointSurfaces.push({ ...place, grade: marks['Суставные поверхности'] })
      }
      if (isOsteophyteSize(marks['Остеофиты'])) {
        osteophytes.push({ ...place, size: marks['Остеофиты'] })
      }
      if (isCystSize(marks['Кисты'])) cysts.push({ ...place, size: marks['Кисты'] })
    }

    return { jointSpace, jointSurfaces, osteophytes, cysts }
  }

  const tarsalNotes = (): FootTarsalNotes => {
    const jointSpace: FootTarsalJointSpaceNote[] = []
    const jointSurfaces: FootTarsalJointSurfaceNote[] = []
    const osteophytes: FootTarsalOsteophyteNote[] = []
    const cysts: FootTarsalCystNote[] = []

    for (const point of FOOT_TARSAL_POINT_IDS) {
      const place = FOOT_TARSAL_POINT_PLACES[point]
      const marks = tarsalMarks[point]

      if (isJointSpaceGrade(marks['Суставные щели'])) {
        jointSpace.push({ ...place, grade: marks['Суставные щели'] })
      }
      if (isJointSurfaceGrade(marks['Суставные поверхности'])) {
        jointSurfaces.push({ ...place, grade: marks['Суставные поверхности'] })
      }
      if (isOsteophyteSize(marks['Остеофиты'])) {
        osteophytes.push({ ...place, size: marks['Остеофиты'] })
      }
      if (isCystSize(marks['Кисты'])) cysts.push({ ...place, size: marks['Кисты'] })
    }

    return { jointSpace, jointSurfaces, osteophytes, cysts }
  }

  const addDescription = (): void => {
    // The window opens a new part of the protocol, so the block starts one blank line below the text
    // and the big toes take a line of their own, as the joint levels do in the hand window; the II–V
    // group, the Lisfranc joint and the tarsal joints follow on lines of their own.
    onAddText(
      [
        `\n${footGeneralDescription({
          projection,
          boneDestruction,
          osteoporosis,
          halluxValgus,
          softTissues
        }).join(' ')}`,
        footFirstMtpDescription(firstMtpNotes()),
        footOtherMtpDescription(otherMtpNotes()),
        footLisfrancDescription(lisfrancNotes()),
        footTarsalDescription(tarsalNotes())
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
      aria-label="Стопы"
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
          <FootGeneralMarker
            projection={projection}
            onProjectionChange={setProjection}
            boneDestruction={boneDestruction}
            onBoneDestructionChange={setBoneDestruction}
            osteoporosis={osteoporosis}
            onOsteoporosisToggle={toggleOsteoporosis}
            halluxValgus={halluxValgus}
            onHalluxValgusChange={setHalluxValgus}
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

          {/* Mirrored copy of the same shot: the right foot next to the left one. */}
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма правой стопы"
              className="h-full -scale-x-100 bg-neutral-100 bg-cover bg-[position:center_calc(50%_-_1cm)] bg-no-repeat"
              style={{ backgroundImage: `url(${footImage})` }}
            />
          </div>
          <div className="relative h-full w-1/2">
            <div
              role="img"
              aria-label="Рентгенограмма левой стопы"
              className="h-full border-l border-neutral-200 bg-neutral-100 bg-cover bg-[position:center_calc(50%_-_1cm)] bg-no-repeat"
              style={{ backgroundImage: `url(${footImage})` }}
            />
          </div>

          {FOOT_JOINT_POINTS.map(({ label, position }) => (
            <FootJointMarker key={label} label={label} className={position} />
          ))}

          {FOOT_FIRST_MTP_POINTS.map(({ side, label, position, align }) => (
            <FootFirstMtpMarker
              key={side}
              label={label}
              marks={firstMtpMarks[side]}
              onChange={(section, grade) => setFirstMtpMark(side, section, grade)}
              className={position}
              align={align}
            />
          ))}
          {FOOT_OTHER_MTP_POINTS.map(({ point, label, position, align }) => (
            <FootFirstMtpMarker
              key={point}
              label={label}
              marks={otherMtpMarks[point]}
              onChange={(section, grade) => setOtherMtpMark(point, section, grade)}
              className={position}
              align={align}
            />
          ))}
          {FOOT_LISFRANC_POINTS.map(({ point, label, position, align }) => (
            <FootFirstMtpMarker
              key={point}
              label={label}
              marks={lisfrancMarks[point]}
              onChange={(section, grade) => setLisfrancMark(point, section, grade)}
              sections="withoutDeviation"
              unfold="down"
              className={position}
              align={align}
            />
          ))}
          {FOOT_TARSAL_POINTS.map(({ point, label, position, align }) => (
            <FootFirstMtpMarker
              key={point}
              label={label}
              marks={tarsalMarks[point]}
              onChange={(section, grade) => setTarsalMark(point, section, grade)}
              sections="withoutDeviation"
              unfold="down"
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
