/**
 * The headline in two layouts. Wide screens use three lines placed on exact
 * baselines. Portrait screens use six shorter lines, each sized to the full
 * width, so the headline fills a phone. CSS shows one of them.
 */
export default function HeadlineLines() {
  return (
    <>
      <span className="poster-wide">
        <span className="poster-line poster-line-1">
          <span className="poster-my">My</span> job is made
        </span>{" "}
        <span className="poster-line poster-line-2">the best when</span>{" "}
        <span className="poster-line poster-line-3">nobody notices it</span>
      </span>
      <span className="poster-tall">
        <span className="poster-tline">My job</span>{" "}
        <span className="poster-tline">is made</span>{" "}
        <span className="poster-tline">the best</span>{" "}
        <span className="poster-tline">when</span>{" "}
        <span className="poster-tline poster-tline-sand">nobody</span>{" "}
        <span className="poster-tline poster-tline-sand">notices it</span>
      </span>
    </>
  );
}
