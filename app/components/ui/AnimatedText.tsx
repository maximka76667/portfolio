import {
  useLayoutEffect,
  useRef,
  type ElementType,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useScreenActive } from "../../lib/ScreenActiveContext";

gsap.registerPlugin(SplitText);

type AnimatedTextProps = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  /** Split granularity — "words" for headings/short lines, "lines" for paragraphs. */
  split?: "words" | "lines";
  /** Seconds to wait before this element's reveal starts, for staggering multiple blocks. */
  delay?: number;
};

/**
 * Reveals its text with a word/line stagger whenever the enclosing Screen
 * becomes the active one (see ScreenActiveContext). Text stays invisible
 * until the reveal starts, so there's no flash of static text beforehand.
 */
export default function AnimatedText({
  children,
  as: Tag = "div",
  className = "",
  split = "words",
  delay = 0,
}: AnimatedTextProps) {
  const elRef = useRef<HTMLElement>(null);
  const isActive = useScreenActive();

  useLayoutEffect(() => {
    const el = elRef.current;
    if (!el || !isActive) return;

    const splitText = SplitText.create(el, { type: split });
    const targets = split === "words" ? splitText.words : splitText.lines;
    el.style.visibility = "visible";
    gsap.fromTo(
      targets,
      { opacity: 0, y: "0.5em" },
      {
        opacity: 1,
        y: "0em",
        duration: 0.7,
        delay,
        ease: "power3.out",
        stagger: 0.05,
      },
    );

    return () => {
      splitText.revert();
      el.style.visibility = "hidden";
    };
  }, [isActive, split, delay]);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        elRef.current = node;
      }}
      style={{ visibility: "hidden" }}
      className={className}
    >
      {children}
    </Tag>
  );
}
