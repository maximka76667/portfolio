import type { ElementType, ReactNode } from "react";

type AnimatedTextProps = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  /** Unused while the reveal animation is switched off. Kept so existing usages still compile. */
  split?: "words" | "lines";
  /** Unused while the reveal animation is switched off. Kept so existing usages still compile. */
  delay?: number;
};

/**
 * Renders its children in the given tag. The word/line reveal animation that
 * used to live here is switched off for now: text is plain and always visible.
 * The previous version is in git history if it is needed again.
 */
export default function AnimatedText({
  children,
  as: Tag = "div",
  className = "",
}: AnimatedTextProps) {
  return <Tag className={className}>{children}</Tag>;
}
