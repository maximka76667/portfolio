"use client";

import { useEffect, useRef } from "react";
import HeadlineLines from "../HeadlineLines";
import PosterCredits from "../PosterCredits";
import "../StatementContent.css";

// Design reference: 1440 x 810 stage. Circle default center and radius.
const STAGE_W = 1440;
const STAGE_H = 810;
const CIRCLE_CX = 1065;
const CIRCLE_CY = 385;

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
    };

    const tick = (now: number) => {
      if (!cur) return;
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      const k = 1 - Math.exp(-dt / 90);
      cur.x += (target.x - cur.x) * k;
      cur.y += (target.y - cur.y) * k;
      apply();
      if (Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > 0.3) {
        raf = requestAnimationFrame(tick);
      } else {
        cur = { ...target };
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
      target = { x: e.clientX, y: e.clientY };
      cur ??= defaultCenter();
      kick();
    };

    const onLeave = () => {
      if (!cur) return;
      target = defaultCenter();
      kick();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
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
