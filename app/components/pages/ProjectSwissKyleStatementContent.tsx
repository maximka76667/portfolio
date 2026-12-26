import AnnotatedBlock from "../ui/AnnotatedBlock";
import TextHighlight from "../ui/TextHighlight";

export default function ProjectSwissKyleStatementContent() {
  return (
    <AnnotatedBlock title="Why local" media={null} className="md:px-[50px]">
      <p>
        I was tired of SaaS services out on the internet that make you{" "}
        <TextHighlight>create an account or pay a subscription</TextHighlight>.
      </p>
      <p>
        I think a solution for such friction should be{" "}
        <TextHighlight>accessible to anybody</TextHighlight>.
      </p>
    </AnnotatedBlock>
  );
}
