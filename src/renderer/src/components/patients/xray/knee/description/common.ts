export interface JointSpacePointPlace {
  joint: 'left' | 'right'
  side: 'lateral' | 'medial'
}

export type JointSpaceSide = JointSpacePointPlace['side']

export interface JointSpacePointNote extends JointSpacePointPlace {
  description: string
}

export type JointSurfaceRangeSide = 'above' | 'below'

export const JOINT_SPACE_JOINTS: readonly JointSpacePointPlace['joint'][] = ['left', 'right']
export const JOINT_SPACE_SIDES: readonly JointSpaceSide[] = ['lateral', 'medial']

export const JOINT_SURFACE_JOINTS: readonly JointSpacePointPlace['joint'][] = ['right', 'left']

export const JOINT_SURFACE_RANGE_SIDES: readonly JointSurfaceRangeSide[] = ['above', 'below']

export const JOINT_SPACE_SIDE_ADJECTIVES: Record<JointSpaceSide, string> = {
  lateral: 'латеральном',
  medial: 'медиальном'
}

export const JOINT_SPACE_SIDE_PLURAL_ADJECTIVES: Record<JointSpaceSide, string> = {
  lateral: 'латеральных',
  medial: 'медиальных'
}

export const JOINT_SURFACE_SIDE_GENITIVES: Record<JointSpaceSide, string> = {
  lateral: 'латерального',
  medial: 'медиального'
}

export const JOINT_SURFACE_JOINT_GENITIVES: Record<JointSpacePointPlace['joint'], string> = {
  left: 'левой',
  right: 'правой'
}

export const JOINT_SURFACE_BONES: Record<JointSurfaceRangeSide, string> = {
  above: 'бедренной',
  below: 'большеберцовой'
}

export const JOINT_SURFACE_JOINT_ADVERBS: Record<JointSpacePointPlace['joint'], string> = {
  left: 'слева',
  right: 'справа'
}

export const lowerFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleLowerCase('ru') + text.slice(1)

export const upperFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleUpperCase('ru') + text.slice(1)

export const joinRussianList = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')
