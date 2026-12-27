"use client";

import { useEffect, useRef } from "react";
import { registerIris } from "../../lib/screenIris";
import { useFitText } from "../../lib/useFitText";
import BleedCanvas from "../ui/BleedCanvas";
import HeadlineLines from "../HeadlineLines";
import PosterCredits from "../PosterCredits";
import PosterGraffiti from "../PosterGraffiti";
import "../StatementContent.css";

// Magnetic nudge: fraction of the cursor offset followed, and the cap, both in
// design pixels (1 design px = baseR / CIRCLE_R real pixels).
// Stronger and longer to the left than to the right.
const NUDGE_PULL_LEFT = 0.7;
const NUDGE_MAX_LEFT = 600;
const NUDGE_PULL_RIGHT = 0.3;
const NUDGE_MAX_RIGHT = 100;
const NUDGE_PULL_Y = 0.4;
const NUDGE_MAX_Y = 160;
// Circle radius in design px, and how much it grows while the cursor is over it.
const CIRCLE_R = 280;
const HOVER_SCALE = 1.15;
// Easing time constants (ms): the size changes more slowly than the movement.
const MOVE_EASE_MS = 90;
const SCALE_EASE_MS = 260;
// Portrait headline: pixels kept free above and below it (it is centered),
// enough to clear the hint pill.
const PORTRAIT_RESERVE_BOTTOM = 90;

export default function StatementContent() {
  const posterRef = useRef<HTMLDivElement>(null);

  useFitText(posterRef, ".poster-tline", PORTRAIT_RESERVE_BOTTOM);

  useEffect(() => {
    const poster = posterRef.current;
    const circle = poster?.querySelector<HTMLElement>(".poster-circle");
    if (!poster || !circle) return;

    // Where the circle rests and how big it is, measured from the real layout
    // so it is right for both the landscape and the portrait design.
    let home = { x: 0, y: 0 };
    let baseR = 1;
    const measure = () => {
      const props = ["--cx", "--cy", "--k"];
      const saved = props.map((p) => poster.style.getPropertyValue(p));
      props.forEach((p) => poster.style.removeProperty(p));
      const rect = circle.getBoundingClientRect();
      home = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      baseR = rect.width / 2;
      props.forEach((p, i) => {
        if (saved[i]) poster.style.setProperty(p, saved[i]);
      });
    };
    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(poster);

    let cur: { x: number; y: number } | null = null;
    let target = { x: 0, y: 0 };
    let scaleCur = 1;
    let scaleTarget = 1;
    let raf = 0;
    let last = 0;

    // The iris wipe to the next screen opens from inside the circle.
    const unregisterIris = registerIris("statement", {
      origin: () => cur ?? home,
    });

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Circle center in viewport coordinates (the poster fills the viewport).
    const apply = () => {
      if (!cur) return;
      poster.style.setProperty("--cx", `${cur.x}px`);
      poster.style.setProperty("--cy", `${cur.y}px`);
      poster.style.setProperty("--k", `${scaleCur}`);
    };

    const tick = (now: number) => {
      if (!cur) return;
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      const k = 1 - Math.exp(-dt / MOVE_EASE_MS);
      const ks = 1 - Math.exp(-dt / SCALE_EASE_MS);
      cur.x += (target.x - cur.x) * k;
      cur.y += (target.y - cur.y) * k;
      scaleCur += (scaleTarget - scaleCur) * ks;
      apply();
      if (
        Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > 0.3 ||
        Math.abs(scaleTarget - scaleCur) > 0.002
      ) {
        raf = requestAnimationFrame(tick);
      } else {
        cur = { ...target };
        scaleCur = scaleTarget;
        apply();
        raf = 0;
        last = 0;
      }
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      // Magnetic: lean toward the cursor, capped per direction.
      const unit = baseR / CIRCLE_R;
      const rawX = e.clientX - home.x;
      const dx = Math.max(
        -NUDGE_MAX_LEFT * unit,
        Math.min(
          NUDGE_MAX_RIGHT * unit,
          rawX * (rawX < 0 ? NUDGE_PULL_LEFT : NUDGE_PULL_RIGHT),
        ),
      );
      const dy = Math.max(
        -NUDGE_MAX_Y * unit,
        Math.min(NUDGE_MAX_Y * unit, (e.clientY - home.y) * NUDGE_PULL_Y),
      );
      target = { x: home.x + dx, y: home.y + dy };
      cur ??= { ...home };
      // Grow while the cursor is over the circle, shrink back when it leaves.
      const over =
        Math.hypot(e.clientX - cur.x, e.clientY - cur.y) < baseR * scaleCur;
      scaleTarget = over ? HOVER_SCALE : 1;
      kick();
    };

    const onLeave = () => {
      if (!cur) return;
      target = { ...home };
      scaleTarget = 1;
      kick();
    };

    if (!reduceMotion) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      unregisterIris();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={posterRef} className="poster">
      <div className="poster-stage">
        <span className="poster-circle">
          <BleedCanvas />
        </span>
        <h1 className="poster-headline">
          <HeadlineLines />
        </h1>
        <div className="poster-headline poster-headline-cut" aria-hidden="true">
          <HeadlineLines />
        </div>
        <PosterGraffiti />
      </div>

      <PosterCredits />
      <div className="poster-cut-layer" aria-hidden="true" inert>
        <PosterCredits />
      </div>
    </div>
  );
}
