/**
 * Switches for finding a graphics glitch: parts of the page can be turned off
 * from the address bar, with no code change. Temporary; delete when done.
 *
 *   ?nogpu            turns off everything below
 *   ?off=orb,ink      turns off just those
 *
 * bleed  the textured circles (poster, intro discs, statement circles)
 * ink    the card hover ink and the project-image cover
 * orb    the flying circle's texture (it stays a plain disc)
 * stain  the image reveal mask (images just show)
 * video  autoplaying video
 * wipe   the circular page transition (a plain fade instead)
 * blur   the navbar's backdrop blur
 */
export const DEBUG_FLAGS = [
  "bleed",
  "ink",
  "orb",
  "stain",
  "video",
  "wipe",
  "blur",
] as const;

export type DebugFlag = (typeof DEBUG_FLAGS)[number];

/** The parts that are turned off in the address bar. */
export function offFlags(): Set<string> {
  if (typeof window === "undefined") return new Set();
  const params = new URLSearchParams(window.location.search);
  if (params.has("nogpu")) return new Set(DEBUG_FLAGS);
  return new Set((params.get("off") ?? "").split(",").filter(Boolean));
}

export function isOff(flag: DebugFlag): boolean {
  return offFlags().has(flag);
}
