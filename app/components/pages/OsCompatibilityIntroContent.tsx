import TextHighlight from "../ui/TextHighlight";
import AnimatedText from "../ui/AnimatedText";
import OrbAnchor from "../ui/OrbAnchor";

export default function OsCompatibilityIntroContent() {
  return (
    <div className="flex w-full flex-col items-center gap-12 px-(--margin) text-center">
      <OrbAnchor
        color="#144233"
        textured
        className="absolute left-[70%] top-[64%] -z-10 h-[min(105vw,92dvh)] w-[min(105vw,92dvh)] -translate-x-1/2 -translate-y-1/2"
      />
      <AnimatedText
        as="h1"
        className="font-display text-background leading-[0.9] [font-size:min(11vw,15dvh)] sm:[font-size:min(16vw,20dvh)]"
      >
        OS Compatibility
      </AnimatedText>
      <AnimatedText
        as="div"
        split="lines"
        delay={0.15}
        className="text-background text-lg sm:text-2xl font-medium space-y-8 max-w-md"
      >
        <p>
          I needed the same tool to{" "}
          <TextHighlight className="text-background bg-background/10">
            run the same way on Windows, macOS, and Linux
          </TextHighlight>
          .
        </p>
        <p>
          I needed the platform-specific pieces{" "}
          <TextHighlight className="text-background bg-background/10">
            handled once
          </TextHighlight>
          , not per install.
        </p>
        <p>
          I needed to make it{" "}
          <TextHighlight className="text-background bg-background/10">
            accessible to anybody
          </TextHighlight>
          .
        </p>
      </AnimatedText>
    </div>
  );
}
