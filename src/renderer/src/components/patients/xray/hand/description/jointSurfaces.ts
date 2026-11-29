import {
  mergePlaces,
  placesText,
  type HandJointSpacePointPlace,
  type HandMarkedLevel,
  type HandPlace
} from './jointSpace'

export const HAND_JOINT_SURFACE_GRADE_OPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно',
  'Эрозии'
] as const

export type HandJointSurfaceGrade = (typeof HAND_JOINT_SURFACE_GRADE_OPTIONS)[number]

export const HAND_JOINT_SURFACES_NORMAL_DESCRIPTION = 'Замыкательные пластинки не изменены.'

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

/** A single-joint level lists the finding as a noun phrase: `умеренный субхондральный склероз …`. */
export const handJointSurfacePhrase = (grade: HandJointSurfaceGrade): string =>
  grade === 'Эрозии'
    ? 'центральная субхондральная эрозия с деформацией суставной поверхности на фоне ' +
      `${SCLEROSIS_GENITIVES['Выраженно']} субхондрального склероза`
    : `${SCLEROSIS_ADJECTIVES[grade]} субхондральный склероз замыкательных пластинок`

export function handJointSurfacesDescription(
  notes: readonly HandJointSurfaceNote[],
  level: HandMarkedLevel
): string {
  if (notes.length === 0) return HAND_JOINT_SURFACES_NORMAL_DESCRIPTION

  const grades = sclerosisGrades(notes)
  // The radiocarpal pair names no place, so its sentences end on the finding itself.
  const placeSuffix = (grade: HandJointSurfaceGrade): string =>
    level === 'ЛЗС' ? '' : ` ${placesText(placesOfGrade(grade, notes), 'обеих кистей')}`
  const sentences: string[] = []

  if (grades.length === 1) {
    sentences.push(
      `Определяется ${SCLEROSIS_ADJECTIVES[grades[0]]} субхондральный склероз ` +
        `замыкательных пластинок${placeSuffix(grades[0])}`
    )
  } else if (grades.length > 1) {
    const gradeParts = grades.map((grade) => `${SCLEROSIS_ADJECTIVES[grade]}${placeSuffix(grade)}`)

    sentences.push(
      'Определяется субхондральный склероз замыкательных пластинок различной степени — ' +
        gradeParts.join(', ')
    )
  }

  if (notes.some((note) => note.grade === 'Эрозии')) {
    sentences.push(
      `На фоне ${erosionBackground(grades)} субхондрального склероза определяется центральная ` +
        `субхондральная эрозия с деформацией суставной поверхности${placeSuffix('Эрозии')}`
    )
  }

  return `${sentences.join('. ')}.`
}
