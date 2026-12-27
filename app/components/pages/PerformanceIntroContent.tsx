import TextHighlight from "../ui/TextHighlight";
import AnimatedText from "../ui/AnimatedText";
import OrbAnchor from "../ui/OrbAnchor";

export default function PerformanceIntroContent() {
  return (
    <div className="flex w-full flex-col items-center gap-12 px-(--margin) text-center max-w-3xl">
      <OrbAnchor
        color="#2b2b28"
        textured
        className="absolute left-[26%] top-[62%] -z-10 h-[min(105vw,92dvh)] w-[min(105vw,92dvh)] -translate-x-1/2 -translate-y-1/2"
      />
      <AnimatedText
        as="h1"
        className="font-display text-background leading-[0.9] [font-size:min(13vw,18dvh)] sm:[font-size:min(16vw,20dvh)]"
      >
        Performance
      </AnimatedText>
      <AnimatedText
        as="div"
        split="lines"
        delay={0.15}
        className="text-background text-lg sm:text-2xl font-medium space-y-8 max-w-md"
      >
        <p>
          One task failing{" "}
          <TextHighlight>couldn&apos;t take the others down</TextHighlight>{" "}
          with it.
        </p>
        <p>
          The interface had to keep up under{" "}
          <TextHighlight>hundreds of packets a second</TextHighlight>
          .
        </p>
        <p>
          And it had to keep running for{" "}
          <TextHighlight>months without a restart</TextHighlight>
          .
        </p>
      </AnimatedText>
    </div>
  );
}
