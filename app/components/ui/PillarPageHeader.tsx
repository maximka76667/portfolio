import type { ReactNode } from "react";
import AnimatedText from "./AnimatedText";
import OrbAnchor from "./OrbAnchor";

type PillarPageHeaderProps = {
  pillar: string;
  title: string;
  children: ReactNode;
  side: "left" | "right";
  pillarColorClassName?: string;
  titleColorClassName?: string;
  decorationClassName?: string;
  textColorClassName?: string;
};

/**
 * The big watermark pillar name + project title + description block at the
 * top of each pillar detail page (e.g. UI/UX → Swiss Kyle). Centered on
 * mobile; offset to the left or right edge from md up.
 * @param pillar The big watermark heading, e.g. "UI/UX", "Performance", "OS Compatibility".
 * @param title The project name, e.g. "Swiss Kyle", "Hyperloop Control Station", "Lode".
 * @param children Description content shown below the title.
 * @param side Which edge the block hugs from md up. Defaults to centered on mobile regardless.
 * @param pillarColorClassName Text color class for the watermark heading. Defaults to "text-[#e4ded4]".
 * @param titleColorClassName Text color class for the project title. Defaults to "text-foreground".
 * @param decorationClassName Underline decoration color class for the project title. Defaults to "decoration-accent".
 * @param textColorClassName Text color class for the description. Defaults to "text-foreground".
 */
export default function PillarPageHeader({
  pillar,
  title,
  children,
  side,
  pillarColorClassName = "text-[#e4ded4]",
  titleColorClassName = "text-foreground",
  decorationClassName = "decoration-accent",
  textColorClassName = "text-foreground",
}: PillarPageHeaderProps) {
  const isRight = side === "right";
  // The small circle that lands before the project title. Titles in the
  // light text color are on the dark and green pages, where the accent
  // green would not show.
  const dotColor = titleColorClassName === "text-background" ? "#d9c2a0" : "#1c5c47";

  return (
    <div
      className={`flex h-[60vh] flex-col items-center justify-center gap-12 text-center ${
        isRight ? "md:items-end md:text-right" : "md:items-start md:text-left"
      }`}
    >
      <AnimatedText
        as="h1"
        className={`font-display ${pillarColorClassName} text-[max(min(11vw,6rem),6.667vw)] leading-none`}
      >
        {pillar}
      </AnimatedText>
      <AnimatedText
        as="h2"
        delay={0.15}
        className={`relative font-display ${titleColorClassName} text-[max(clamp(1.875rem,7.5vw,3rem),calc(5vw-24px))] leading-[1.1] underline ${decorationClassName} decoration-4 underline-offset-8`}
      >
        {/* Hangs in the margin, so the title has no gap where the dot is. */}
        <OrbAnchor
          color={dotColor}
          className="absolute right-full top-1/2 mr-[0.35em] h-[0.45em] w-[0.45em] -translate-y-1/2"
        />
        {title}
      </AnimatedText>
      <AnimatedText
        as="p"
        split="lines"
        delay={0.3}
        className={`${textColorClassName} text-[max(clamp(1.125rem,3.125vw,1.25rem),calc(0.8333vw+8px))] leading-[1.4] font-medium max-w-[max(28rem,calc(26.667vw+64px))]`}
      >
        {children}
      </AnimatedText>
    </div>
  );
}
