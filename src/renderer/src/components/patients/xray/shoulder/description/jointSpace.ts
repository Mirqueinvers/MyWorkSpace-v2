export const SHOULDER_JOINT_SPACE_NARROWING_OPTIONS = [
  'Незначительно сужена',
  'Умеренно сужена',
  'Выраженно сужена',
  'Резко сужена'
] as const

export type ShoulderJointSpaceNarrowing = (typeof SHOULDER_JOINT_SPACE_NARROWING_OPTIONS)[number]

export const SHOULDER_JOINT_SPACE_NORMAL_DESCRIPTION =
  'Рентгенологические суставные щели симметричны, равномерной высоты, не сужены.'

const SHOULDER_JOINT_SPACE_NARROWING_DEGREES: Record<ShoulderJointSpaceNarrowing, string> = {
  'Незначительно сужена': 'незначительно',
  'Умеренно сужена': 'умеренно',
  'Выраженно сужена': 'выраженно',
  'Резко сужена': 'резко'
}

export interface ShoulderJointSpaceCharacteristics {
  process: 'Симметричный' | 'Асимметричный'
  narrowing: 'Равномерно' | 'Неравномерно'
}

export type ShoulderJointSpaceSide = 'right' | 'left'

export type ShoulderJointSpaceSection = 'upperLateral' | 'lowerMedial'

export interface ShoulderJointSpacePointPlace {
  joint: ShoulderJointSpaceSide
  section: ShoulderJointSpaceSection
}

export interface ShoulderJointSpacePointNote extends ShoulderJointSpacePointPlace {
  description: ShoulderJointSpaceNarrowing
}

export type ShoulderJointSpacePointId =
  'rightUpperLateral' | 'rightLowerMedial' | 'leftUpperLateral' | 'leftLowerMedial'

export type ShoulderJointSpaceMarks = Record<
  ShoulderJointSpacePointId,
  ShoulderJointSpaceNarrowing | null
>

export const SHOULDER_JOINT_SPACE_POINT_PLACES: Record<
  ShoulderJointSpacePointId,
  ShoulderJointSpacePointPlace
> = {
  rightUpperLateral: { joint: 'right', section: 'upperLateral' },
  rightLowerMedial: { joint: 'right', section: 'lowerMedial' },
  leftUpperLateral: { joint: 'left', section: 'upperLateral' },
  leftLowerMedial: { joint: 'left', section: 'lowerMedial' }
}

export const SHOULDER_JOINT_SPACE_POINT_IDS: readonly ShoulderJointSpacePointId[] = [
  'rightUpperLateral',
  'rightLowerMedial',
  'leftUpperLateral',
  'leftLowerMedial'
]

const SHOULDER_JOINT_SPACE_JOINTS: readonly ShoulderJointSpaceSide[] = ['left', 'right']

const SHOULDER_JOINT_SPACE_SECTIONS: readonly ShoulderJointSpaceSection[] = [
  'upperLateral',
  'lowerMedial'
]

const SHOULDER_JOINT_SPACE_JOINT_HEADLINES: Record<ShoulderJointSpaceSide, string> = {
  left: 'Левый плечевой сустав',
  right: 'Правый плечевой сустав'
}

const SHOULDER_JOINT_SPACE_SECTION_ADJECTIVES: Record<ShoulderJointSpaceSection, string> = {
  upperLateral: 'верхне-латеральном',
  lowerMedial: 'нижне-медиальном'
}

const SHOULDER_JOINT_SPACE_SECTION_PLURAL_ADJECTIVES: Record<ShoulderJointSpaceSection, string> = {
  upperLateral: 'верхне-латеральных',
  lowerMedial: 'нижне-медиальных'
}

const SHOULDER_JOINT_SPACE_PROCESS_LABELS: Record<
  ShoulderJointSpaceCharacteristics['process'],
  string
> = {
  Симметричный: 'симметричны',
  Асимметричный: 'асимметричны'
}

const SHOULDER_JOINT_SPACE_NARROWING_LABELS: Record<
  ShoulderJointSpaceCharacteristics['narrowing'],
  string
> = {
  Равномерно: 'равномерно',
  Неравномерно: 'неравномерно'
}

export const upperFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleUpperCase('ru') + text.slice(1)

export const sectionsLabel = (sections: readonly ShoulderJointSpaceSection[]): string =>
  `в ${sections.map((section) => SHOULDER_JOINT_SPACE_SECTION_PLURAL_ADJECTIVES[section]).join(' и ')} отделах`

export const jointSectionsLabel = (sections: readonly ShoulderJointSpaceSection[]): string => {
  const adjectives = sections
    .map((section) => SHOULDER_JOINT_SPACE_SECTION_ADJECTIVES[section])
    .join(' и ')

  return sections.length === 1 ? `в ${adjectives} отделе` : `в ${adjectives} отделах`
}

export function shoulderJointSpaceDescription(
  notes: readonly ShoulderJointSpacePointNote[],
  characteristics: ShoulderJointSpaceCharacteristics
): string {
  if (notes.length === 0) return SHOULDER_JOINT_SPACE_NORMAL_DESCRIPTION

  const sentences: string[] = [
    'Рентгенологические суставные щели ' +
      `${SHOULDER_JOINT_SPACE_PROCESS_LABELS[characteristics.process]}, ` +
      `${SHOULDER_JOINT_SPACE_NARROWING_LABELS[characteristics.narrowing]} сужены.`
  ]

  const descriptionOf = (
    joint: ShoulderJointSpaceSide,
    section: ShoulderJointSpaceSection
  ): ShoulderJointSpaceNarrowing | null =>
    notes.find((note) => note.joint === joint && note.section === section)?.description ?? null

  const degreeOf = (description: ShoulderJointSpaceNarrowing): string =>
    SHOULDER_JOINT_SPACE_NARROWING_DEGREES[description]

  const sharedSections = SHOULDER_JOINT_SPACE_SECTIONS.filter(
    (section) => descriptionOf('left', section) === descriptionOf('right', section)
  )

  if (sharedSections.length === SHOULDER_JOINT_SPACE_SECTIONS.length) {
    const narrowedSections = new Map<ShoulderJointSpaceNarrowing, ShoulderJointSpaceSection[]>()
    for (const section of sharedSections) {
      const description = descriptionOf('left', section)
      if (description === null) continue
      narrowedSections.set(description, [...(narrowedSections.get(description) ?? []), section])
    }

    for (const [description, sections] of narrowedSections) {
      sentences.push(
        `Сужение отмечается ${sectionsLabel(sections)} обоих суставов, ` +
          `где высота снижена ${degreeOf(description)}.`
      )
    }

    for (const section of sharedSections) {
      if (descriptionOf('left', section) !== null) continue
      sentences.push(
        `${upperFirstLetter(sectionsLabel([section]))} высота суставной щели сохранена.`
      )
    }

    return sentences.join(' ')
  }

  for (const joint of SHOULDER_JOINT_SPACE_JOINTS) {
    const narrowedSections = new Map<ShoulderJointSpaceNarrowing, ShoulderJointSpaceSection[]>()
    const preserved: ShoulderJointSpaceSection[] = []
    for (const section of SHOULDER_JOINT_SPACE_SECTIONS) {
      const description = descriptionOf(joint, section)
      if (description === null) {
        preserved.push(section)
        continue
      }
      narrowedSections.set(description, [...(narrowedSections.get(description) ?? []), section])
    }

    if (narrowedSections.size === 0) {
      sentences.push(
        `${SHOULDER_JOINT_SPACE_JOINT_HEADLINES[joint]}: суставная щель ` +
          `${jointSectionsLabel(preserved)} сохранена.`
      )
      continue
    }

    const parts = [...narrowedSections].map(
      ([description, sections]) => `${jointSectionsLabel(sections)} сужена ${degreeOf(description)}`
    )
    if (preserved.length > 0) {
      parts.push(`${jointSectionsLabel(preserved)} суставная щель сохранена`)
    }

    sentences.push(
      `${SHOULDER_JOINT_SPACE_JOINT_HEADLINES[joint]}: суставная щель ${parts.join(', ')}.`
    )
  }

  return sentences.join(' ')
}
