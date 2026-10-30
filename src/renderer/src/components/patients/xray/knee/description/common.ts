/**
 * The vocabulary the knee phrases share: where a point of the pictures sits, the order the sides and
 * the knees are read in, their cases, and three small text helpers.
 */

/** A point of the pictures: the knee and the side of it. */
export interface JointSpacePointPlace {
  joint: 'left' | 'right'
  /** Lateral is the outer edge of the picture, medial the side facing the other knee. */
  side: 'lateral' | 'medial'
}

/** One side of a gap: a phrase names it on its own, apart from a knee. */
export type JointSpaceSide = JointSpacePointPlace['side']

/** A described point: where it sits and what is written on it, e.g. «Умеренно сужена». */
export interface JointSpacePointNote extends JointSpacePointPlace {
  description: string
}

/** The two markers of a point: one above the joint line, one below it. */
export type JointSurfaceRangeSide = 'above' | 'below'

/** The order the phrases walk the sides and the knees in. */
export const JOINT_SPACE_JOINTS: readonly JointSpacePointPlace['joint'][] = ['left', 'right']
export const JOINT_SPACE_SIDES: readonly JointSpaceSide[] = ['lateral', 'medial']

/** The knee that opens a sentence of its own is named after the right one. */
export const JOINT_SURFACE_JOINTS: readonly JointSpacePointPlace['joint'][] = ['right', 'left']

/** The markers of a point are read the way the window draws them: the upper one first. */
export const JOINT_SURFACE_RANGE_SIDES: readonly JointSurfaceRangeSide[] = ['above', 'below']

/** A side in the prepositional case, singular and plural. */
export const JOINT_SPACE_SIDE_ADJECTIVES: Record<JointSpaceSide, string> = {
  lateral: 'латеральном',
  medial: 'медиальном'
}

export const JOINT_SPACE_SIDE_PLURAL_ADJECTIVES: Record<JointSpaceSide, string> = {
  lateral: 'латеральных',
  medial: 'медиальных'
}

/** A side and a knee in the genitive: «медиального мыщелка правой бедренной кости». */
export const JOINT_SURFACE_SIDE_GENITIVES: Record<JointSpaceSide, string> = {
  lateral: 'латерального',
  medial: 'медиального'
}

export const JOINT_SURFACE_JOINT_GENITIVES: Record<JointSpacePointPlace['joint'], string> = {
  left: 'левой',
  right: 'правой'
}

/** The bone under a marker: the femur above the joint line, the tibia below it. */
export const JOINT_SURFACE_BONES: Record<JointSurfaceRangeSide, string> = {
  above: 'бедренной',
  below: 'большеберцовой'
}

/** The knee as an adverb, as a sentence names it: «… справа». */
export const JOINT_SURFACE_JOINT_ADVERBS: Record<JointSpacePointPlace['joint'], string> = {
  left: 'слева',
  right: 'справа'
}

/** Cyrillic case folding needs the Russian locale, as it does in the patient search. */
export const lowerFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleLowerCase('ru') + text.slice(1)

export const upperFirstLetter = (text: string): string =>
  text.charAt(0).toLocaleUpperCase('ru') + text.slice(1)

/** «а и б» for two parts, «а, б и в» for more. */
export const joinRussianList = (parts: readonly string[]): string =>
  parts.length > 2
    ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`
    : parts.join(' и ')
