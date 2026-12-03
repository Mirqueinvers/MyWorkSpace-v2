export const ANKLE_JOINT_SURFACE_DESCRIPTIONS = ['Незначительно', 'Умеренно', 'Выраженно'] as const

export type AnkleJointSurfaceDescription = (typeof ANKLE_JOINT_SURFACE_DESCRIPTIONS)[number]

export const ANKLE_JOINT_SURFACE_NORMAL_DESCRIPTION =
  'Суставные поверхности четкие, ровные, субхондральный склероз не выражен.'

export type AnkleJointSurfaceJoint = 'right' | 'left'

export interface AnkleJointSurfaceNote {
  joint: AnkleJointSurfaceJoint
  description: AnkleJointSurfaceDescription
}

export type AnkleJointSurfaceMarks = Record<
  AnkleJointSurfaceJoint,
  AnkleJointSurfaceDescription | null
>

export const ANKLE_JOINT_SURFACE_JOINTS: readonly AnkleJointSurfaceJoint[] = ['right', 'left']

const ANKLE_JOINT_SURFACE_DEGREES: Record<AnkleJointSurfaceDescription, string> = {
  Незначительно: 'незначительный',
  Умеренно: 'умеренный',
  Выраженно: 'выраженный'
}

const ANKLE_JOINT_SURFACE_ADVERBS: Record<AnkleJointSurfaceJoint, string> = {
  right: 'справа',
  left: 'слева'
}

export function ankleJointSurfaceDescription(notes: readonly AnkleJointSurfaceNote[]): string {
  if (notes.length === 0) return ANKLE_JOINT_SURFACE_NORMAL_DESCRIPTION

  const descriptionOf = (joint: AnkleJointSurfaceJoint): AnkleJointSurfaceDescription | null =>
    notes.find((note) => note.joint === joint)?.description ?? null

  const right = descriptionOf('right')

  // Both ankles worded together only while their sclerosis matches; the sides read in the order of
  // ANKLE_JOINT_SURFACE_JOINTS, so the phrase keeps «справа, слева».
  if (right !== null && right === descriptionOf('left')) {
    return (
      `Определяется ${ANKLE_JOINT_SURFACE_DEGREES[right]} субхондральный склероз ` +
      'суставных поверхностей обеих голеностопных суставов.'
    )
  }

  const parts = notes.map(
    (note) =>
      `${ANKLE_JOINT_SURFACE_DEGREES[note.description]} ${ANKLE_JOINT_SURFACE_ADVERBS[note.joint]}`
  )

  return `Определяется субхондральный склероз суставных поверхностей: ${parts.join(', ')}.`
}
