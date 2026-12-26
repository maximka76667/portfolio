import ImageBlock from "../ui/ImageBlock";
import TextHighlight from "../ui/TextHighlight";

export default function ProjectLodeStatementContent() {
  return (
    <ImageBlock
      title="Full stack, my board"
      alt="Lode sensor board"
      src="/media/lode/board.jpg"
      side="right"
      width="42vw"
      aspectRatio="1/1"
      className="md:px-[50px]"
    >
      <p>
        I built the <TextHighlight>whole infrastructure myself</TextHighlight>{" "}
        — the STM32 board reading the sensors, the firmware, the server, and
        the dashboard that streams it all live.
      </p>
    </ImageBlock>
  );
}
