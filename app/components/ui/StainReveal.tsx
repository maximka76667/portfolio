"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useScreenSettled } from "../../lib/ScreenActiveContext";

// The longest the reveal waits for an image to decode before it goes on.
const DECODE_TIMEOUT_MS = 1500;

type StainRevealProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Hides its content until its screen is the one being shown, then reveals it
 * as stains growing from a few points (see .stain-reveal in globals.css). The
 * reveal waits until the images inside are decoded, so a picture can never
 * pop in or flash while the page is being revealed: nothing of it is visible
 * until it is ready. When the screen turns off it is hidden again at once, so
 * it plays again on the next visit.
 */
export default function StainReveal({ children, className = "" }: StainRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Repainting a mask every frame is GPU work: it starts only once the page
  // is shown and the transition is over, so it can't compete with the wipe.
  const active = useScreenSettled();
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!active) {
      setRevealed(false);
      return;
    }
    let cancelled = false;
    const images = Array.from(ref.current?.querySelectorAll("img") ?? []);
    const decoded = Promise.all(images.map((img) => img.decode().catch(() => {})));
    const timeout = new Promise((resolve) =>
      setTimeout(resolve, DECODE_TIMEOUT_MS),
    );
    Promise.race([decoded, timeout]).then(() => {
      if (!cancelled) setRevealed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [active]);

  return (
    <div
      ref={ref}
      className={`stain-reveal${revealed ? " is-revealed" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
