import type { CSSProperties, ReactNode } from "react";
import AnimatedText from "./AnimatedText";
import OrbAnchor from "./OrbAnchor";

type AnnotatedBlockProps = {
  /** Small heading shown above the caption. */
  title: string;
  /** Caption content. A string renders as one paragraph; pass multiple <p> (or any nodes) for more. */
  children: ReactNode;
  side?: "left" | "right";
  /** Fluid width: any CSS size, e.g. "45vw", "clamp(260px, 40vw, 480px)", "50%". */
  width?: string;
  /** CSS aspect-ratio, e.g. "16/9", "4/5", "1/1". Height is derived from this + width. */
  aspectRatio?: string;
  /** The media element (img/video) rendered inside the box. Pass null for a text-only block. */
  media?: ReactNode | null;
  /** Additional classes applied to the outer wrapper — use for spacing, e.g. "md:px-[70px]". */
  className?: string;
  /** Text color class for the title. Defaults to "text-accent" (for use on the light bg-background). */
  titleColorClassName?: string;
  /** Text color class for the caption. Defaults to "text-foreground" (for use on the light bg-background). */
  textColorClassName?: string;
};

/**
 * A media box paired with a title and caption, side by side.
 * @param title Small heading shown above the caption.
 * @param children Caption content. A string renders as one paragraph; pass multiple <p> (or any nodes) for more.
 * @param side Which side the media box appears on. Defaults to "left".
 * @param width Fluid width: any CSS size, e.g. "45vw", "clamp(260px, 40vw, 480px)", "50%". Defaults to "clamp(240px, 40vw, 480px)".
 * @param aspectRatio CSS aspect-ratio, e.g. "16/9", "4/5", "1/1". Height is derived from this + width. Defaults to "16/10".
 * @param media The media element (img/video) rendered inside the box. Defaults to a placeholder.
 * @param className Additional classes applied to the outer wrapper — use for spacing, e.g. "md:px-[70px]".
 * @param titleColorClassName Text color class for the title. Defaults to "text-accent" (for use on the light bg-background).
 * @param textColorClassName Text color class for the caption. Defaults to "text-foreground" (for use on the light bg-background).
 */
export default function AnnotatedBlock({
  title,
  children,
  side = "left",
  width = "max(clamp(240px, 40vw, 480px), 25vw)",
  aspectRatio = "16/10",
  media,
  className = "",
  titleColorClassName = "text-accent",
  textColorClassName = "text-foreground",
}: AnnotatedBlockProps) {
  // media={null} means a text-only block: just the title and caption.
  const mediaBox = media === null ? null : (
    <div
      className={`${media ? "" : "bg-zinc-200"} flex items-center justify-center w-full md:w-(--block-width) max-w-full overflow-hidden shrink-0 ${
        side === "right" ? "md:order-2" : ""
      }`}
      style={{ "--block-width": width, aspectRatio } as CSSProperties}
    >
      {media ?? (
        <span className="text-zinc-400 text-sm">screenshot placeholder</span>
      )}
    </div>
  );

  const copy = (
    <div
      className={`${textColorClassName} text-[max(clamp(1.125rem,3.125vw,1.25rem),calc(2.0833vw-10px))] leading-[1.4] font-medium flex-1 max-w-[max(280px,34vw)] px-2 md:px-12 space-y-6 ${
        side === "right" ? "md:order-1" : ""
      }`}
    >
      <AnimatedText
        as="h3"
        className={`relative font-condensed uppercase tracking-[0.18em] ${titleColorClassName} text-[max(1.5rem,2.1vw)] leading-none`}
      >
        {/* Hangs in the margin, so the title starts flush with the caption. */}
        <OrbAnchor
          color={titleColorClassName === "text-accent" ? "#1c5c47" : "#d9c2a0"}
          className="absolute right-full top-1/2 mr-[0.5em] h-[0.5em] w-[0.5em] -translate-y-1/2"
        />
        {title}
      </AnimatedText>
      <AnimatedText as="div" split="lines" delay={0.15} className="space-y-6">
        {children}
      </AnimatedText>
    </div>
  );

  return (
    <div
      className={`w-full flex flex-col md:flex-row items-center ${media === null ? "justify-center" : "justify-between"} gap-8 md:gap-12 lg:gap-16 xl:gap-10 3xl:gap-6 box-border p-0 ${className}`}
    >
      {mediaBox}
      {copy}
    </div>
  );
}
