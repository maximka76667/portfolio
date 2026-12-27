import type { CSSProperties } from "react";

const GREEN = "#1c5c47";
const ORANGE = "#e4572e";

type Tag = {
  text: string;
  /** Picks the font only: handwriting or spray paint. */
  style: "marker" | "spray";
  /** Any CSS color; the tag doesn't care which. */
  color: string;
  /** Position of the top-left corner on the 1440 x 810 stage, font size, tilt. */
  x: number;
  y: number;
  size: number;
  rot: number;
  /** On phones: x in vw, y in dvh, font size in vw. Left out: hidden there. */
  phone?: { x: number; y: number; size: number };
};

// Hand-placed, mixed, and fixed: the circle moves over them. The words are
// the things nobody notices; replace them with your own. The circle rests
// around x 785-1345, y 105-665.
const TAGS: Tag[] = [
  { text: "uptime", style: "marker", color: GREEN, x: 300, y: 120, size: 85, rot: -6, phone: { x: 38, y: 46, size: 10 } },
  { text: "monitoring", style: "spray", color: ORANGE, x: 700, y: 90, size: 80, rot: 4 },
  { text: "retries", style: "spray", color: GREEN, x: 930, y: 330, size: 80, rot: -8, phone: { x: 34, y: 66, size: 9 } },
  { text: "logging", style: "marker", color: GREEN, x: 820, y: 520, size: 85, rot: 3 },
  { text: "installers", style: "spray", color: ORANGE, x: 330, y: 540, size: 75, rot: -3, phone: { x: 52, y: 76, size: 8 } },
  { text: "native builds", style: "marker", color: ORANGE, x: 150, y: 440, size: 65, rot: 4 },
  { text: "rate limits", style: "marker", color: GREEN, x: 560, y: 640, size: 65, rot: 5 },
  { text: "caching", style: "spray", color: GREEN, x: 1060, y: 160, size: 80, rot: 8 },
];

/**
 * Graffiti on top of the poster headline, seen only inside the spotlight: the
 * layer is clipped to the circle (see .poster-graffiti), so moving the circle
 * uncovers the tags.
 */
export default function PosterGraffiti() {
  return (
    <div className="poster-graffiti" aria-hidden="true">
      {TAGS.map((tag) => (
        <span
          key={tag.text}
          className={`poster-tag poster-tag-${tag.style}${tag.phone ? "" : " poster-tag-wide-only"}`}
          style={
            {
              "--ink": tag.color,
              "--x": tag.x,
              "--y": tag.y,
              "--size": tag.size,
              "--rot": `${tag.rot}deg`,
              "--mx": tag.phone?.x,
              "--my": tag.phone?.y,
              "--ms": tag.phone?.size,
            } as CSSProperties
          }
        >
          {tag.text}
        </span>
      ))}
    </div>
  );
}
