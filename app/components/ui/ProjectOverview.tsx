import { useState, type MouseEvent, type ReactNode } from "react";
import { HandTapIcon } from "@phosphor-icons/react/dist/csr/HandTap";
import AnimatedText from "./AnimatedText";
import InkCanvas from "./InkCanvas";
import StainReveal from "./StainReveal";

type ProjectOverviewProps = {
  name: string;
  description: ReactNode;
  media?: ReactNode;
};

export default function ProjectOverview({
  name,
  description,
  media,
}: ProjectOverviewProps) {
  const [hovering, setHovering] = useState(false);
  // Where the cursor came in, as a share of the image: the reveal starts there.
  const [origin, setOrigin] = useState({ x: 0.5, y: 0.5 });

  const handleMouseEnter = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setOrigin({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
    setHovering(true);
  };

  const handleMouseLeave = () => {
    setHovering(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-(--margin) md:relative md:gap-0 3xl:max-w-6xl 4xl:max-w-7xl">
      <div
        data-hides-orb
        className={`relative aspect-video rounded-lg overflow-hidden flex items-center justify-center ${
          media ? "" : "bg-zinc-200"
        }`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {media ? (
          <StainReveal className="h-full w-full">{media}</StainReveal>
        ) : (
          <span className="text-zinc-400 text-sm">screenshot placeholder</span>
        )}
        {/* A cover over the image with a hole shaped like the card ink's
            spread: it grows from where the cursor came in and withdraws when
            it leaves. */}
        {media && (
          <InkCanvas
            invert
            color="#f5f1ea"
            active={hovering}
            originX={origin.x}
            originY={origin.y}
          />
        )}
        {media && (
          <div className="absolute inset-0 z-20 hidden items-center justify-center pointer-events-none md:flex">
            <span
              className={`-translate-x-56 flex h-32 w-32 flex-col items-center justify-center gap-2 text-center font-condensed uppercase tracking-[0.08em] text-zinc-900 text-xl animate-float transition-opacity duration-200 ${
                hovering ? "opacity-0" : "opacity-100"
              }`}
            >
              Reveal it by hovering
              <HandTapIcon size={24} />
            </span>
          </div>
        )}
      </div>
      <div
        className={`z-20 mx-auto max-w-md text-center text-foreground space-y-3 transition-opacity duration-200 md:absolute md:-bottom-7.5 md:-right-7.5 md:mx-0 md:text-left ${
          hovering ? "md:opacity-0 md:pointer-events-none" : "opacity-100"
        }`}
      >
        <AnimatedText as="h1" className="font-display text-4xl sm:text-6xl">
          {name}
        </AnimatedText>
        <AnimatedText
          as="p"
          split="lines"
          delay={0.15}
          className="text-lg sm:text-2xl font-medium"
        >
          {description}
        </AnimatedText>
      </div>
    </div>
  );
}
