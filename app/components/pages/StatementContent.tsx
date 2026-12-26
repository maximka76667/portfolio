"use client";

import { useEffect, useRef } from "react";
import { registerIrisOrigin } from "../../lib/screenIris";
import HeadlineLines from "../HeadlineLines";
import PosterCredits from "../PosterCredits";
import "../StatementContent.css";

// Design reference: 1440 x 810 stage. Circle default center and radius.
const STAGE_W = 1440;
const STAGE_H = 810;
const CIRCLE_CX = 1065;
const CIRCLE_CY = 385;
// Magnetic nudge: fraction of the cursor offset followed, and the cap (design px).
// Pull-left is wide so the circle can slide well across the headline.
// Stronger and longer to the left than to the right.
const NUDGE_PULL_LEFT = 0.7;
const NUDGE_MAX_LEFT = 600;
const NUDGE_PULL_RIGHT = 0.3;
const NUDGE_MAX_RIGHT = 100;
const NUDGE_PULL_Y = 0.4;
const NUDGE_MAX_Y = 160;
// Circle radius (design px) and how much it grows while the cursor is over it.
const CIRCLE_R = 280;
const HOVER_SCALE = 1.15;
// Easing time constants (ms): the size changes more slowly than the movement.
const MOVE_EASE_MS = 90;
const SCALE_EASE_MS = 260;

export default function StatementContent() {
  const posterRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const poster = posterRef.current;
    const stage = stageRef.current;
    if (!poster || !stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cur: { x: number; y: number } | null = null;
    let target = { x: 0, y: 0 };
    let scaleCur = 1;
    let scaleTarget = 1;
    let raf = 0;
    let last = 0;

    const defaultCenter = () => {
      const r = stage.getBoundingClientRect();
      return {
        x: r.left + (CIRCLE_CX / STAGE_W) * r.width,
        y: r.top + (CIRCLE_CY / STAGE_H) * r.height,
      };
    };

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
      const home = defaultCenter();
      const unit = stage.getBoundingClientRect().width / STAGE_W;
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
      cur ??= home;
      // Grow while the cursor is over the circle, shrink back when it leaves.
      const over =
        Math.hypot(e.clientX - cur.x, e.clientY - cur.y) <
        CIRCLE_R * unit * scaleCur;
      scaleTarget = over ? HOVER_SCALE : 1;
      kick();
    };

    const onLeave = () => {
      if (!cur) return;
      target = defaultCenter();
      scaleTarget = 1;
      kick();
    };

    // The iris wipe to the next screen opens from inside the circle.
    const unregisterOrigin = registerIrisOrigin(
      "statement",
      () => cur ?? defaultCenter(),
    );

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      unregisterOrigin();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={posterRef} className="poster">
      <div ref={stageRef} className="poster-stage">
        <span className="poster-circle" />
        <h1 className="poster-headline">
          <HeadlineLines />
        </h1>
        <div className="poster-headline poster-headline-cut" aria-hidden="true">
          <HeadlineLines />
        </div>
      </div>

      <PosterCredits />
      <div className="poster-cut-layer" aria-hidden="true" inert>
        <PosterCredits />
      </div>
    </div>
  );
}
