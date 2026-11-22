/**
 * Box of the marker — and therefore the closed size of the panel, because the panel starts as the
 * marker's own shape. A physical centimetre rather than a share of the picture: that is how the eye
 * compares the marker to what lies underneath, and it does not drift when the window is resized.
 * `small` is for a secondary marker, which is half the size of the point it belongs to; `general` is
 * the lying capsule of the hand window's «Общее» marker — three centimetres wide, one high.
 */
export const MARKER_SIZE = {
  default: { width: '1cm', height: '1cm' },
  small: { width: '0.5cm', height: '0.5cm' },
  general: { width: '3cm', height: '1cm' }
} as const

export type MarkerSize = keyof typeof MARKER_SIZE

/**
 * Radius of the closed panel: half of the marker's narrower side, i.e. exactly its circle — or the
 * cap of the `general` capsule — and deliberately not `rounded-full`: a huge radius is clamped to
 * half of the shorter side for as long as it stays large, so the shape would keep an oval cap through
 * the whole morph and snap to a rectangle in the last frames. A radius that is *equal* to the shape's
 * own interpolates evenly with the growing box.
 */
export const closedRadiusClassName = (size: MarkerSize): string =>
  size === 'small' ? 'rounded-[0.25cm]' : 'rounded-[0.5cm]'
