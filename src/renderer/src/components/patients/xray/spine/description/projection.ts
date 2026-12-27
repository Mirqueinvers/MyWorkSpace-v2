import type { SpineSection } from '../section'

export const CERVICAL_SPINE_PROJECTIONS = [
  'Боковая с пробами',
  'Боковая',
  'Прямая',
  'Прямая + боковая'
] as const

export const SPINE_PROJECTIONS = ['Прямая и боковая', 'Прямая', 'Боковая'] as const

export type SpineProjection =
  (typeof CERVICAL_SPINE_PROJECTIONS)[number] | (typeof SPINE_PROJECTIONS)[number]

// Functional tests are taken on the cervical spine only; the first option of every list is the
// default one.
export const SPINE_SECTION_PROJECTIONS: Record<SpineSection, readonly SpineProjection[]> = {
  cervical: CERVICAL_SPINE_PROJECTIONS,
  thoracic: SPINE_PROJECTIONS,
  lumbar: SPINE_PROJECTIONS,
  thoracolumbar: SPINE_PROJECTIONS
}

const SPINE_DEPARTMENTS: Record<SpineSection, string> = {
  cervical: 'шейного отдела позвоночника',
  thoracic: 'грудного отдела позвоночника',
  lumbar: 'пояснично-крестцового отдела позвоночника',
  thoracolumbar: 'грудопоясничного отдела позвоночника'
}

const NORMAL_BONE_FINDINGS = 'костно-деструктивных и костно-травматических изменений не выявлено.'

// The functional-test shot is the only one whose wording carries no «выполненных».
const SPINE_PROJECTION_PREAMBLES: Record<SpineProjection, (department: string) => string> = {
  'Боковая с пробами': (department) =>
    `На представленных рентгенограммах ${department} в боковой проекции с выполнением ` +
    `функциональных проб ${NORMAL_BONE_FINDINGS}`,
  Боковая: (department) =>
    `На представленных рентгенограммах ${department}, выполненных в боковой проекции, ` +
    NORMAL_BONE_FINDINGS,
  Прямая: (department) =>
    `На представленных рентгенограммах ${department}, выполненных в прямой проекции, ` +
    NORMAL_BONE_FINDINGS,
  'Прямая + боковая': (department) =>
    `На представленных рентгенограммах ${department}, выполненных в прямой и боковой проекциях, ` +
    NORMAL_BONE_FINDINGS,
  'Прямая и боковая': (department) =>
    `На представленных рентгенограммах ${department}, выполненных в прямой и боковой проекциях, ` +
    NORMAL_BONE_FINDINGS
}

export function spineProjectionPreamble(
  section: SpineSection,
  projection: SpineProjection
): string {
  return SPINE_PROJECTION_PREAMBLES[projection](SPINE_DEPARTMENTS[section])
}
