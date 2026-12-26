/** Text color class that reads on a screen, from the screen's background class. */
export function toneClass(screenClassName = ""): string {
  if (screenClassName.includes("bg-background")) return "text-foreground";
  if (screenClassName.includes("bg-[")) return "text-[#f5f1ea]";
  return "text-background";
}
