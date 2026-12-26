import TextHighlight from "../ui/TextHighlight";
import AnimatedText from "../ui/AnimatedText";

export default function PerformanceIntroContent() {
  return (
    <div className="flex flex-col items-center gap-12 px-(--margin) text-center max-w-3xl">
      <AnimatedText
        as="h1"
        className="font-display text-background text-4xl sm:text-6xl 3xl:text-[12rem]"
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
