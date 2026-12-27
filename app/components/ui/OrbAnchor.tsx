type OrbAnchorProps = {
  /** CSS color of the disc, e.g. "var(--accent)" or "#d9c2a0". */
  color: string;
  /** Placement and size of the disc (it is a round box). */
  className?: string;
};

/**
 * A spot on a screen where the flying circle lands. It is a real disc in the
 * page, so text can sit over it and it scrolls with the page. It stays hidden
 * until the circle lands on it, and hides again when the circle takes off.
 * A screen with several uses the first.
 */
export default function OrbAnchor({ color, className = "" }: OrbAnchorProps) {
  return (
    <span
      aria-hidden="true"
      data-orb-anchor
      className={`rounded-full ${className}`}
      style={{ backgroundColor: color, visibility: "hidden" }}
    />
  );
}
