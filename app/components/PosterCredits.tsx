/**
 * The poster credits. Each .pc-group is a phrase that must stay together: on
 * wide screens the groups of a line sit side by side, on phones each group
 * gets its own line.
 */
export default function PosterCredits() {
  return (
    <p className="poster-credits">
      <span className="poster-credit-line poster-credit-line-1">
        <span className="pc-group">
          <span className="pc-s">A portfolio by</span>{" "}
          <span className="pc-l">Maxim Grivennyy</span>
        </span>{" "}
        <span className="pc-group">
          <span className="pc-s pc-gap">software for</span>{" "}
          <span className="pc-l">Desktop</span>{" "}
          <span className="pc-l">Web</span>{" "}
          <span className="pc-s">and</span>{" "}
          <span className="pc-l">Embedded</span>
        </span>
      </span>{" "}
      <span className="poster-credit-line poster-credit-line-2">
        <span className="pc-group">
          <span className="pc-s">Focused on</span>{" "}
          <span className="pc-l">Performance</span>{" "}
          <span className="pc-l">UI/UX</span>{" "}
          <span className="pc-s">and</span>{" "}
          <span className="pc-l">OS Compatibility</span>
        </span>
      </span>
    </p>
  );
}
