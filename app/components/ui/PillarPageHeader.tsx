import type { ReactNode } from "react";
import AnimatedText from "./AnimatedText";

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

  return (
    <div
      className={`flex h-[60vh] flex-col items-center justify-center gap-12 px-6 text-center md:px-0 ${
        isRight
          ? "md:items-end md:pr-24 md:text-right"
          : "md:items-start md:pl-24 md:text-left"
      }`}
    >
      <AnimatedText
        as="h1"
        className={`font-display ${pillarColorClassName} text-[max(clamp(3.75rem,15vw,6rem),6.667vw)] leading-none`}
      >
        {pillar}
      </AnimatedText>
      <AnimatedText
        as="h2"
        delay={0.15}
        className={`font-display ${titleColorClassName} text-[max(clamp(1.875rem,7.5vw,3rem),calc(5vw-24px))] leading-[1.1] underline ${decorationClassName} decoration-4 underline-offset-8`}
      >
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
