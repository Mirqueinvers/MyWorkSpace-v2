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

const SCLEROSIS_ADJECTIVES: Record<Exclude<HandJointSurfaceGrade, 'Эрозии'>, string> = {
  Незначительно: 'незначительный',
  Умеренно: 'умеренный',
  Выраженно: 'выраженный'
}

type SclerosisGrade = keyof typeof SCLEROSIS_ADJECTIVES

/** Genitive forms for `на фоне … субхондрального склероза`. */
const SCLEROSIS_GENITIVES: Record<SclerosisGrade, string> = {
  Незначительно: 'незначительного',
  Умеренно: 'умеренного',
  Выраженно: 'выраженного'
}

export interface HandJointSurfaceNote extends HandJointSpacePointPlace {
  grade: HandJointSurfaceGrade
}

const placesOfGrade = (
  grade: HandJointSurfaceGrade,
  notes: readonly HandJointSurfaceNote[]
): HandPlace[] => mergePlaces(notes, (note) => note.grade, grade)

const sclerosisGrades = (notes: readonly HandJointSurfaceNote[]): SclerosisGrade[] =>
  HAND_JOINT_SURFACE_GRADE_OPTIONS.filter(
    (grade): grade is SclerosisGrade =>
      grade !== 'Эрозии' && notes.some((note) => note.grade === grade)
  )

/**
 * «Эрозии» is not a sclerosis degree: it is described as an addition to the sclerosis, the
 * background being the highest degree marked (severe when no degree is picked at all).
 */
const erosionBackground = (grades: readonly SclerosisGrade[]): string =>
  SCLEROSIS_GENITIVES[grades[grades.length - 1] ?? 'Выраженно']

export function handJointSurfacesDescription(
  notes: readonly HandJointSurfaceNote[],
  level: HandJointLevel
): string {
  if (notes.length === 0) return handJointSurfacesNormalDescription(level)

  const marksEverySite = notes.length === handLevelSiteCount(level)
  const untouchedTail = '; в остальных суставах замыкательные пластинки не изменены.'
  const grades = sclerosisGrades(notes)
  const sentences: string[] = []

  if (grades.length === 1) {
    sentences.push(
      `Определяется ${SCLEROSIS_ADJECTIVES[grades[0]]} субхондральный склероз ` +
        `замыкательных пластинок ${placesText(placesOfGrade(grades[0], notes), 'обеих кистей')}`
    )
  } else if (grades.length > 1) {
    const gradeParts = grades.map(
      (grade) =>
        `${SCLEROSIS_ADJECTIVES[grade]} ${placesText(placesOfGrade(grade, notes), 'обеих кистей')}`
    )

    sentences.push(
      'Определяется субхондральный склероз замыкательных пластинок различной степени — ' +
        gradeParts.join(', ')
    )
  }

  if (notes.some((note) => note.grade === 'Эрозии')) {
    sentences.push(
      `На фоне ${erosionBackground(grades)} субхондрального склероза определяется центральная ` +
        'субхондральная эрозия с деформацией суставной поверхности ' +
        placesText(placesOfGrade('Эрозии', notes), 'обеих кистей')
    )
  }

  return sentences.join('. ') + (marksEverySite ? '.' : untouchedTail)
}
