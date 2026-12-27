"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import InkCanvas from "./InkCanvas";

type ProjectCardProps = {
  onClick: () => void;
  /** Layout and color classes of the card itself. */
  className: string;
  /** Thumbnail shown behind the card (a card without one is just its color). */
  src?: string;
  /** Classes of the veil over the thumbnail, including its hover change. */
  veilClassName?: string;
  /** Hex color of the ink that fills the card while the cursor is on it. */
  inkColor: string;
  /** The text block, kept above the ink. */
  children: ReactNode;
};

/**
 * A card (a project, a pillar). While a mouse is on it, ink flows in from the
 * point where the cursor came in, swirling out until it fills the card, and
 * stops at the card's edge. It withdraws when the cursor leaves. Touch and
 * phones keep the plain card.
 */
export default function ProjectCard({
  onClick,
  className,
  src,
  veilClassName,
  inkColor,
  children,
}: ProjectCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState({ x: 0.5, y: 0.5 });

  const onEnter = (e: PointerEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card || e.pointerType !== "mouse") return;
    const rect = card.getBoundingClientRect();
    setOrigin({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
    setOpen(true);
  };
  const onLeave = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") setOpen(false);
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      className={`group relative overflow-hidden cursor-pointer ${className}`}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      {veilClassName && (
        <div
          className={`absolute inset-0 ${veilClassName} transition-colors duration-300`}
        />
      )}
      <InkCanvas
        color={inkColor}
        active={open}
        originX={origin.x}
        originY={origin.y}
      />
      {/* Above the ink canvas; clicks and hovers pass through to the card. */}
      <div className="pointer-events-none absolute inset-0 z-20">{children}</div>
    </div>
  );
}
