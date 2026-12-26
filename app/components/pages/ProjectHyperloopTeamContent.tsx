import ImageBlock from "../ui/ImageBlock";
import TextHighlight from "../ui/TextHighlight";

export default function ProjectHyperloopTeamContent() {
  return (
    <ImageBlock
      title="European Hyperloop Week"
      alt="Hyperloop UPV team"
      src="/media/hyperloop/team.jpg"
      side="left"
      width="55vw"
      aspectRatio="3/2"
      className="md:px-[50px]"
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
    </ImageBlock>
  );
}
