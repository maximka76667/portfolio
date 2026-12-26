import ImageBlock from "../ui/ImageBlock";
import ContentPage from "../ui/ContentPage";
import TextHighlight from "../ui/TextHighlight";
import PillarPageHeader from "../ui/PillarPageHeader";
import AnimatedText from "../ui/AnimatedText";

export default function OsCompatibilityLodeContent() {
  return (
    <ContentPage>
      <PillarPageHeader
        pillar="OS Compatibility"
        title="Lode"
        side="right"
        pillarColorClassName="text-background/10"
        titleColorClassName="text-background"
        decorationClassName="decoration-black"
        textColorClassName="text-background"
      >
        I built it as a{" "}
        <TextHighlight className="text-background bg-background/10">
          web app
        </TextHighlight>
        , so the dashboard is{" "}
        <TextHighlight className="text-background bg-background/10">
          easily accessible
        </TextHighlight>{" "}
        from any device, with no install required.
      </PillarPageHeader>
      <ImageBlock
        title="Sensor drivers"
        side="left"
        width="clamp(320px, 55vw, 1300px)"
        aspectRatio="16/9"
        className="md:px-[70px]"
        src="/media/lode/os-drivers.png"
        alt="Rust sensor drivers running across STM32 variants"
        titleColorClassName="text-background"
        textColorClassName="text-background"
      >
        <p>
          The sensor drivers are written in{" "}
          <TextHighlight className="text-background bg-background/10">
            Rust
          </TextHighlight>
          , so the same firmware runs across{" "}
          <TextHighlight className="text-background bg-background/10">
            different STM32 variants
          </TextHighlight>{" "}
          without rewriting the low-level code.
        </p>
      </ImageBlock>
      <div className="w-full flex flex-col items-center justify-center gap-4 py-24 text-center">
        <AnimatedText
          as="p"
          className="text-background text-lg sm:text-xl 3xl:text-2xl font-medium"
        >
          It runs in the browser — no setup needed.
        </AnimatedText>
        <a
          href="https://lode-ui.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-display text-background text-2xl sm:text-3xl 3xl:text-4xl underline decoration-black decoration-4 underline-offset-8 hover:text-status-active transition-colors"
        >
          Try it yourself →
        </a>
      </div>
    </ContentPage>
  );
}
