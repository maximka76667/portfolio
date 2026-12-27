import { useEffect, type RefObject } from "react";

/**
 * Sizes each matching line so it is exactly as wide as its parent. If the
 * parent then ends up taller than the space left on screen, every line in it
 * is scaled down together.
 * @param rootRef Element containing the lines.
 * @param selector CSS selector for the lines (each must be a nowrap, fit-content block).
 * @param reserveBottom Pixels to keep free above and below the lines (they are centered vertically).
 */
export function useFitText(
  rootRef: RefObject<HTMLElement | null>,
  selector: string,
  reserveBottom: number,
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const fit = () => {
      const parents = new Set<HTMLElement>();
      root.querySelectorAll<HTMLElement>(selector).forEach((line) => {
        const parent = line.parentElement;
        if (!parent || parent.clientWidth === 0) return; // hidden layout
        line.style.fontSize = "100px";
        const width = line.getBoundingClientRect().width;
        if (width > 0) {
          line.style.fontSize = `${(100 * parent.clientWidth) / width}px`;
        }
        parents.add(parent);
      });

      parents.forEach((parent) => {
        parent.style.alignItems = ""; // full-width lines: left aligned
        // The block is centered vertically, so the same space is kept free
        // above and below it.
        const available = window.innerHeight - 2 * reserveBottom;
        const height = parent.getBoundingClientRect().height;
        if (available <= 0 || height <= available) return;
        // Too tall for the screen: shrink all lines together and center them,
        // since they no longer fill the width.
        parent.style.alignItems = "center";
        const factor = available / height;
        parent.querySelectorAll<HTMLElement>(selector).forEach((line) => {
          line.style.fontSize = `${parseFloat(line.style.fontSize) * factor}px`;
        });
      });
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(root);
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [rootRef, selector, reserveBottom]);
}
