import TextHighlight from "../ui/TextHighlight";
import AnimatedText from "../ui/AnimatedText";
import OrbAnchor from "../ui/OrbAnchor";

export default function UiUxIntroContent() {
  return (
    <div className="flex w-full flex-col items-center gap-12 px-(--margin) text-center max-w-3xl">
      <OrbAnchor
        color="#e4ded4"
        textured
        className="absolute left-[74%] top-[40%] -z-10 h-[min(105vw,92dvh)] w-[min(105vw,92dvh)] -translate-x-1/2 -translate-y-1/2"
      />
      <AnimatedText
        as="h1"
        className="font-display text-foreground leading-[0.9] [font-size:min(16vw,20dvh)]"
      >
        UI/UX
      </AnimatedText>
      <AnimatedText
        as="div"
        split="lines"
        delay={0.15}
        className="text-foreground text-lg sm:text-2xl font-medium space-y-8 max-w-md mx-auto"
      >
        <p>
          These are{" "}
          <TextHighlight>
            tools people use to get something done
          </TextHighlight>
          .
        </p>
        <p>
          When the interface{" "}
          <TextHighlight>gets in the way</TextHighlight>
          , people end up fighting it.
        </p>
        <p>
          Making it something people{" "}
          <TextHighlight>actually wanted to use</TextHighlight>{" "}
          mattered as much as making it work.
        </p>
      </AnimatedText>
    </div>
  );
}
