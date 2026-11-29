import { MARKER_SIZE } from '../../../ui/markerGeometry'

interface FootJointMarkerProps {
  /** Russian name of the joint, the only thing that identifies the marker to a screen reader. */
  label: string
  /** Anchor of the joint's centre: an offset from the middle of the half the joint lies in. */
  className: string
}

/**
 * A joint the window only marks: its section picks and the description they feed come later, so the
 * circle shows where the joint is. Same size and colour as `hand/HandJointMarker`; the first
 * metatarsophalangeal joints already unfold a panel of their own (see `FootFirstMtpMarker`).
 */
export default function FootJointMarker({
  label,
  className
}: FootJointMarkerProps): React.JSX.Element {
  // The anchor is the joint's centre, so the box is pulled back by half of its own size.
  return (
    <div
      role="img"
      aria-label={label}
      className={`pointer-events-none absolute rounded-full bg-sky-400/30 ${className}`}
      style={{
        width: MARKER_SIZE.default.width,
        height: MARKER_SIZE.default.height,
        marginLeft: `calc(${MARKER_SIZE.default.width} * -0.5)`,
        marginTop: `calc(${MARKER_SIZE.default.height} * -0.5)`
      }}
    />
  )
}
