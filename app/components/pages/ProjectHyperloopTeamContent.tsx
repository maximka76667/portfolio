import StatementBlock from "../ui/StatementBlock";
import TextHighlight from "../ui/TextHighlight";

export default function ProjectHyperloopTeamContent() {
  return (
    <StatementBlock
      title="European Hyperloop Week"
      src="/media/hyperloop/team.jpg"
      alt="Hyperloop UPV team"
      side="left"
      width="min(58%, calc((100dvh - 2 * var(--margin)) * 3 / 2))"
      aspectRatio="3/2"
    >
      <p>
        This was one of the parts that helped us take{" "}
        <TextHighlight>second place</TextHighlight> at{" "}
        <a
          href="https://www.hyperloopweek.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-4 hover:no-underline"
        >
          EHW
        </a>
        .
      </p>
    </StatementBlock>
  );
}
