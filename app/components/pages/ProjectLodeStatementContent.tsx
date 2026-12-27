import StatementBlock from "../ui/StatementBlock";
import TextHighlight from "../ui/TextHighlight";

export default function ProjectLodeStatementContent() {
  return (
    <StatementBlock
      title="Full stack, my board"
      src="/media/lode/board.jpg"
      alt="Lode sensor board"
      side="right"
      width="min(45%, calc(100dvh - 2 * var(--margin)))"
      aspectRatio="1/1"
      className="md:justify-center! md:gap-6!"
    >
      <p>
        I built the <TextHighlight>whole infrastructure myself</TextHighlight>{" "}
        — the STM32 board reading the sensors, the firmware, the server, and
        the dashboard that streams it all live.
      </p>
    </StatementBlock>
  );
}
