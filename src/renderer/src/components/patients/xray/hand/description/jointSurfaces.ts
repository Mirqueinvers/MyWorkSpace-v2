import {
  handLevelFingersText,
  handLevelSiteCount,
  mergePlaces,
  placesText,
  type HandJointLevel,
  type HandJointSpacePointPlace,
  type HandPlace
} from './jointSpace'

export const HAND_JOINT_SURFACE_GRADE_OPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Эрозии'
] as const

export type HandJointSurfaceGrade = (typeof HAND_JOINT_SURFACE_GRADE_OPTIONS)[number]

export const handJointSurfacesNormalDescription = (level: HandJointLevel): string =>
  `Замыкательные пластинки ${handLevelFingersText(level)} пальцев обеих кистей не изменены.`

const GRADE_ADJECTIVES: Record<HandJointSurfaceGrade, string> = {
  Незначительно: 'незначительный',
  Умеренно: 'умеренный',
  Выраженно: 'выраженный',
  Эрозии: 'эрозивный'
}

export interface HandJointSurfaceNote extends HandJointSpacePointPlace {
  grade: HandJointSurfaceGrade
}

const placesOfGrade = (
  grade: HandJointSurfaceGrade,
  notes: readonly HandJointSurfaceNote[]
): HandPlace[] => mergePlaces(notes, (note) => note.grade, grade)

export function handJointSurfacesDescription(
  notes: readonly HandJointSurfaceNote[],
  level: HandJointLevel
): string {
  if (notes.length === 0) return handJointSurfacesNormalDescription(level)

  const grades = HAND_JOINT_SURFACE_GRADE_OPTIONS.filter((grade) =>
    notes.some((note) => note.grade === grade)
  )
  const marksEverySite = notes.length === handLevelSiteCount(level)
  const untouchedTail = '; в остальных суставах замыкательные пластинки не изменены.'

  if (grades.length === 1) {
    return (
      `Определяется ${GRADE_ADJECTIVES[grades[0]]} субхондральный склероз ` +
      `замыкательных пластинок ${placesText(placesOfGrade(grades[0], notes), 'обеих кистей')}` +
      (marksEverySite ? '.' : untouchedTail)
    )
  }

  const gradeParts = grades.map(
    (grade) =>
      `${GRADE_ADJECTIVES[grade]} ${placesText(placesOfGrade(grade, notes), 'обеих кистей')}`
  )

  return (
    'Определяется субхондральный склероз замыкательных пластинок различной степени — ' +
    gradeParts.join(', ') +
    (marksEverySite ? '.' : untouchedTail)
  )
}
