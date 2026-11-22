import {
  HAND_FINGERS,
  HAND_SIDES,
  handPlaceText,
  joinParts,
  mergePlaces,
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

export const HAND_JOINT_SURFACE_NORMAL_DESCRIPTION =
  'Замыкательные пластинки II–V пальцев обеих кистей не изменены.'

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

const placesText = (places: readonly HandPlace[]): string =>
  joinParts(places.map((place, index) => handPlaceText(place, index, 'обеих кистей')))

export function handJointSurfacesDescription(notes: readonly HandJointSurfaceNote[]): string {
  if (notes.length === 0) return HAND_JOINT_SURFACE_NORMAL_DESCRIPTION

  const grades = HAND_JOINT_SURFACE_GRADE_OPTIONS.filter((grade) =>
    notes.some((note) => note.grade === grade)
  )
  const marksEverySite = notes.length === HAND_SIDES.length * HAND_FINGERS.length
  const untouchedTail = '; в остальных суставах замыкательные пластинки не изменены.'

  if (grades.length === 1) {
    return (
      `Определяется ${GRADE_ADJECTIVES[grades[0]]} субхондральный склероз ` +
      `замыкательных пластинок ${placesText(placesOfGrade(grades[0], notes))}` +
      (marksEverySite ? '.' : untouchedTail)
    )
  }

  const gradeParts = grades.map(
    (grade) => `${GRADE_ADJECTIVES[grade]} ${placesText(placesOfGrade(grade, notes))}`
  )

  return (
    'Определяется субхондральный склероз замыкательных пластинок различной степени — ' +
    gradeParts.join(', ') +
    (marksEverySite ? '.' : untouchedTail)
  )
}
