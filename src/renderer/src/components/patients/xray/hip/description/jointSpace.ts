export const HIP_JOINT_SPACE_NARROWING_OPTIONS = [
  'Незначительно сужена',
  'Умеренно сужена',
  'Выраженно сужена',
  'Резко сужена'
] as const

export type HipJointSpaceNarrowing = (typeof HIP_JOINT_SPACE_NARROWING_OPTIONS)[number]

export const HIP_JOINT_SPACE_NORMAL_DESCRIPTION =
  'Рентгенологические суставные щели симметричны, равномерной высоты, не сужены.'

const HIP_JOINT_SPACE_NARROWING_DEGREES: Record<HipJointSpaceNarrowing, string> = {
  'Незначительно сужена': 'незначительно',
  'Умеренно сужена': 'умеренно',
  'Выраженно сужена': 'выраженно',
  'Резко сужена': 'резко'
}

export interface HipJointSpaceCharacteristics {
  process: 'Симметричный' | 'Асимметричный'
  narrowing: 'Равномерно' | 'Неравномерно'
}

export type HipJointSpaceSide = 'right' | 'left'

export type HipJointSpaceSection = 'upperLateral' | 'lowerMedial'

export interface HipJointSpacePointPlace {
  joint: HipJointSpaceSide
  section: HipJointSpaceSection
}

export interface HipJointSpacePointNote extends HipJointSpacePointPlace {
  description: HipJointSpaceNarrowing
}

export type HipJointSpacePointId =
  'rightUpperLateral' | 'rightLowerMedial' | 'leftUpperLateral' | 'leftLowerMedial'

export type HipJointSpaceMarks = Record<HipJointSpacePointId, HipJointSpaceNarrowing | null>

export const HIP_JOINT_SPACE_POINT_PLACES: Record<HipJointSpacePointId, HipJointSpacePointPlace> = {
  rightUpperLateral: { joint: 'right', section: 'upperLateral' },
  rightLowerMedial: { joint: 'right', section: 'lowerMedial' },
  leftUpperLateral: { joint: 'left', section: 'upperLateral' },
  leftLowerMedial: { joint: 'left', section: 'lowerMedial' }
}

export const HIP_JOINT_SPACE_POINT_IDS: readonly HipJointSpacePointId[] = [
  'rightUpperLateral',
  'rightLowerMedial',
  'leftUpperLateral',
  'leftLowerMedial'
]

const HIP_JOINT_SPACE_JOINTS: readonly HipJointSpaceSide[] = ['left', 'right']
const HIP_JOINT_SPACE_SECTIONS: readonly HipJointSpaceSection[] = ['upperLateral', 'lowerMedial']

export const HIP_JOINT_SPACE_JOINT_HEADLINES: Record<HipJointSpaceSide, string> = {
  left: 'Левый тазобедренный сустав',
  right: 'Правый тазобедренный сустав'
}

const HIP_JOINT_SPACE_SECTION_ADJECTIVES: Record<HipJointSpaceSection, string> = {
  upperLateral: 'верхне-латеральном',
  lowerMedial: 'нижне-медиальном'
}

const HIP_JOINT_SPACE_SECTION_PLURAL_ADJECTIVES: Record<HipJointSpaceSection, string> = {
  upperLateral: 'верхне-латеральных',
  lowerMedial: 'нижне-медиальных'
}

const HIP_JOINT_SPACE_PROCESS_LABELS: Record<HipJointSpaceCharacteristics['process'], string> = {
  Симметричный: 'симметричны',
  Асимметричный: 'асимметричны'
}

const HIP_JOINT_SPACE_NARROWING_LABELS: Record<HipJointSpaceCharacteristics['narrowing'], string> =
  {
    Равномерно: 'равномерно',
    Неравномерно: 'неравномерно'
  }

export const upperFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleUpperCase('ru') + text.slice(1)

export const joinRussianList = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')

export const hipJointSpaceSectionsLabel = (sections: readonly HipJointSpaceSection[]): string =>
  `в ${sections.map((section) => HIP_JOINT_SPACE_SECTION_PLURAL_ADJECTIVES[section]).join(' и ')} отделах`

export const hipJointSpaceJointSectionsLabel = (
  sections: readonly HipJointSpaceSection[]
): string => {
  const adjectives = sections
    .map((section) => HIP_JOINT_SPACE_SECTION_ADJECTIVES[section])
    .join(' и ')
  return sections.length === 1 ? `в ${adjectives} отделе` : `в ${adjectives} отделах`
}

export function hipJointSpaceDescription(
  notes: readonly HipJointSpacePointNote[],
  characteristics: HipJointSpaceCharacteristics
): string {
  if (notes.length === 0) return HIP_JOINT_SPACE_NORMAL_DESCRIPTION

  const sentences: string[] = [
    'Рентгенологические суставные щели ' +
      `${HIP_JOINT_SPACE_PROCESS_LABELS[characteristics.process]}, ` +
      `${HIP_JOINT_SPACE_NARROWING_LABELS[characteristics.narrowing]} сужены.`
  ]

  const descriptionOf = (
    joint: HipJointSpaceSide,
    section: HipJointSpaceSection
  ): HipJointSpaceNarrowing | null =>
    notes.find((note) => note.joint === joint && note.section === section)?.description ?? null

  const degreeOf = (description: HipJointSpaceNarrowing): string =>
    HIP_JOINT_SPACE_NARROWING_DEGREES[description]

  const sharedSections = HIP_JOINT_SPACE_SECTIONS.filter(
    (section) => descriptionOf('left', section) === descriptionOf('right', section)
  )

  if (sharedSections.length === HIP_JOINT_SPACE_SECTIONS.length) {
    const narrowedSections = new Map<HipJointSpaceNarrowing, HipJointSpaceSection[]>()
    for (const section of sharedSections) {
      const description = descriptionOf('left', section)
      if (description === null) continue
      narrowedSections.set(description, [...(narrowedSections.get(description) ?? []), section])
    }

    for (const [description, sections] of narrowedSections) {
      sentences.push(
        `Сужение отмечается ${hipJointSpaceSectionsLabel(sections)} обоих суставов, ` +
          `где высота снижена ${degreeOf(description)}.`
      )
    }

    for (const section of sharedSections) {
      if (descriptionOf('left', section) !== null) continue
      sentences.push(
        `${upperFirstLetter(hipJointSpaceSectionsLabel([section]))} высота суставной щели сохранена.`
      )
    }

    return sentences.join(' ')
  }

  for (const joint of HIP_JOINT_SPACE_JOINTS) {
    const narrowedSections = new Map<HipJointSpaceNarrowing, HipJointSpaceSection[]>()
    const preserved: HipJointSpaceSection[] = []
    for (const section of HIP_JOINT_SPACE_SECTIONS) {
      const description = descriptionOf(joint, section)
      if (description === null) {
        preserved.push(section)
        continue
      }
      narrowedSections.set(description, [...(narrowedSections.get(description) ?? []), section])
    }

    if (narrowedSections.size === 0) {
      sentences.push(
        `${HIP_JOINT_SPACE_JOINT_HEADLINES[joint]}: суставная щель ` +
          `${hipJointSpaceJointSectionsLabel(preserved)} сохранена.`
      )
      continue
    }

    const parts = [...narrowedSections].map(
      ([description, sections]) =>
        `${hipJointSpaceJointSectionsLabel(sections)} сужена ${degreeOf(description)}`
    )
    if (preserved.length > 0) {
      parts.push(`${hipJointSpaceJointSectionsLabel(preserved)} суставная щель сохранена`)
    }

    sentences.push(`${HIP_JOINT_SPACE_JOINT_HEADLINES[joint]}: суставная щель ${parts.join(', ')}.`)
  }

  return sentences.join(' ')
}
