/**
 * Makes the browser draw a page before it is revealed, then calls `then`.
 *
 * The page holds every screen at once, and the browser doesn't draw one that
 * is hidden under another. A circular wipe that then uncovers it runs on the
 * compositor, which doesn't wait for the drawing: the newly uncovered tiles
 * show up as flickering strips. So, first, the page is put on top for a couple
 * of frames at an opacity too low to see (but not zero, which the browser
 * would skip), and only then does the wipe start.
 */
export function preRaster(layer: HTMLElement, then: () => void) {
  const savedOpacity = layer.style.opacity;
  const savedZ = layer.style.zIndex;
  // Above the other pages, below the flying circle (z-10) and the hint.
  layer.style.zIndex = "5";
  layer.style.opacity = "0.01";
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      setTimeout(() => {
        layer.style.opacity = savedOpacity;
        layer.style.zIndex = savedZ;
        then();
      }, 50),
    ),
  );
}
