"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import gsap from "gsap";

/** Where the dot rests: center in viewport pixels, diameter, and CSS color. */
export type OrbSpot = { x: number; y: number; size: number; color: string };

export type OrbHandle = {
  /**
   * Springs the dot to a spot (or jumps there when instant) and shows it.
   * Pass a function for a spot that moves (a title scrolling): the flight
   * keeps aiming at where it is now, so it lands exactly on it.
   * onArrive runs once it has settled, unless another move replaced this one.
   */
  moveTo: (
    spot: OrbSpot | (() => OrbSpot),
    options?: {
      instant?: boolean;
      onArrive?: () => void;
      /** Runs this many seconds into the flight, before it has arrived. */
      onBloom?: () => void;
      bloomAt?: number;
    },
  ) => void;
  /** Hides the dot (it has landed on a page disc, or has nowhere to be). */
  hide: () => void;
  /** Whether the dot is currently visible, flying or resting. */
  isShown: () => boolean;
  /** The page disc the dot has landed on, which then gets the press and drift. */
  setLanded: (element: HTMLElement | null) => void;
};

/** Diameter of the circle while it flies (px); it is above all content then. */
export const FLIGHT_SIZE_PX = 22;

// Scroll drift: how far the dot is dragged per scrolled pixel, and the cap.
const DRIFT_PER_PIXEL = 0.2;
const DRIFT_MAX = 24;
// The dot lets go of the drift when scrolling has been quiet this long (ms).
const DRIFT_RELEASE_MS = 120;
// Press: how small the dot gets while the pointer is down. Big discs only
// breathe a little.
const PRESS_SCALE_SMALL = 0.7;
const PRESS_SCALE_BIG = 0.97;
const BIG_DISC_PX = 200;

/**
 * One circle that lives above all screens while it flies. It springs between
 * spots, dips while you press, and is dragged by scrolling then springs back.
 * When it lands on a page's disc, the page disc takes over and this hides.
 * With reduced motion it only jumps.
 */
const Orb = forwardRef<OrbHandle>(function Orb(_props, ref) {
  const outerRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const landedRef = useRef<HTMLElement | null>(null);
  const shownRef = useRef(false);
  const flightRef = useRef(0);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  useImperativeHandle(ref, () => ({
    moveTo(spot, options = {}) {
      const outer = outerRef.current;
      const disc = discRef.current;
      if (!outer || !disc) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const flight = ++flightRef.current;
      timelineRef.current?.kill();
      timelineRef.current = null;
      // In flight the circle is above everything, so it stays a small dot;
      // a big page disc grows from this dot once it has landed.
      const rawSpot = typeof spot === "function" ? spot : () => spot;
      const getSpot = (): OrbSpot => {
        const s = rawSpot();
        return { ...s, size: Math.min(s.size, FLIGHT_SIZE_PX) };
      };
      const first = getSpot();
      shownRef.current = true;
      gsap.set(outer, { opacity: 1 });
      if (options.instant || reduceMotion) {
        gsap.set(outer, { x: first.x, y: first.y });
        gsap.set(disc, {
          width: first.size,
          height: first.size,
          backgroundColor: first.color,
        });
        if (!options.instant) options.onArrive?.();
        return;
      }
      // Where the dot is right now: the flight starts from there.
      const startX = Number(gsap.getProperty(outer, "x"));
      const startY = Number(gsap.getProperty(outer, "y"));
      const startSize = Number(gsap.getProperty(disc, "width"));
      const move = { p: 0 };
      const grow = { p: 0 };
      const timeline = gsap.timeline({
        onComplete: () => {
          if (flight === flightRef.current) options.onArrive?.();
        },
      });
      // Overshoots its landing, then settles. The target is read on every
      // frame, so a moving one (a title scrolling) is still hit exactly.
      timeline.to(
        move,
        {
          p: 1,
          duration: 1.05,
          ease: "back.out(0.7)",
          onUpdate: () => {
            const t = getSpot();
            gsap.set(outer, {
              x: startX + (t.x - startX) * move.p,
              y: startY + (t.y - startY) * move.p,
            });
          },
        },
        0,
      );
      timeline.to(
        grow,
        {
          p: 1,
          duration: 1.1,
          // A spring would overshoot below zero when shrinking to nothing.
          ease: first.size === 0 ? "power3.inOut" : "elastic.out(1, 0.8)",
          onUpdate: () => {
            const size = Math.max(
              0,
              startSize + (getSpot().size - startSize) * grow.p,
            );
            gsap.set(disc, { width: size, height: size });
          },
        },
        0,
      );
      timeline.to(
        disc,
        { backgroundColor: first.color, duration: 0.8, ease: "power2.out" },
        0,
      );
      if (options.onBloom) {
        timeline.call(
          () => {
            if (flight === flightRef.current) options.onBloom?.();
          },
          [],
          options.bloomAt ?? 0.4,
        );
      }
      timelineRef.current = timeline;
    },
    hide() {
      const outer = outerRef.current;
      if (!outer) return;
      flightRef.current++;
      timelineRef.current?.kill();
      timelineRef.current = null;
      shownRef.current = false;
      gsap.set(outer, { opacity: 0 });
    },
    isShown() {
      return shownRef.current;
    },
    setLanded(element) {
      landedRef.current = element;
    },
  }));

  useEffect(() => {
    const disc = discRef.current;
    const outer = outerRef.current;
    if (!disc || !outer) return;
    gsap.set(disc, { xPercent: -50, yPercent: -50 });
    gsap.set(outer, { opacity: 0 });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The things the press and the drift move: the flying dot, and the page
    // disc it has landed on.
    const targets = () =>
      [disc, landedRef.current].filter((el): el is HTMLElement => !!el);
    const pressScale = (el: HTMLElement) =>
      el.getBoundingClientRect().width > BIG_DISC_PX
        ? PRESS_SCALE_BIG
        : PRESS_SCALE_SMALL;

    const onDown = () => {
      targets().forEach((el) =>
        gsap.to(el, {
          scale: pressScale(el),
          duration: 0.12,
          ease: "power2.out",
          overwrite: "auto",
        }),
      );
    };
    const onUp = () => {
      targets().forEach((el) =>
        gsap.to(el, {
          scale: 1,
          duration: 0.9,
          ease: "elastic.out(1, 0.35)",
          overwrite: "auto",
        }),
      );
    };

    // Scroll drift: scrolling drags the dot along, then it springs back.
    // scroll events don't bubble, so listen in the capture phase.
    const lastTop = new WeakMap<EventTarget, number>();
    let drift = 0;
    let releaseTimer: number | undefined;
    const onScroll = (e: Event) => {
      const el = e.target;
      if (!(el instanceof HTMLElement)) return;
      const top = el.scrollTop;
      const delta = top - (lastTop.get(el) ?? top);
      lastTop.set(el, top);
      if (!delta) return;
      drift = Math.max(
        -DRIFT_MAX,
        Math.min(DRIFT_MAX, drift - delta * DRIFT_PER_PIXEL),
      );
      targets().forEach((t) =>
        gsap.to(t, {
          y: drift,
          duration: 0.25,
          ease: "power2.out",
          overwrite: "auto",
        }),
      );
      window.clearTimeout(releaseTimer);
      releaseTimer = window.setTimeout(() => {
        drift = 0;
        targets().forEach((t) =>
          gsap.to(t, {
            y: 0,
            duration: 1,
            // A smooth return with no wobble, to keep it serious.
            ease: "power3.out",
            overwrite: "auto",
          }),
        );
      }, DRIFT_RELEASE_MS);
    };

    window.addEventListener("pointerdown", onDown, { capture: true });
    window.addEventListener("pointerup", onUp, { capture: true });
    window.addEventListener("pointercancel", onUp, { capture: true });
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      window.clearTimeout(releaseTimer);
      window.removeEventListener("pointerdown", onDown, { capture: true });
      window.removeEventListener("pointerup", onUp, { capture: true });
      window.removeEventListener("pointercancel", onUp, { capture: true });
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, []);

  return (
    <div
      ref={outerRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-10 opacity-0"
    >
      <div
        ref={discRef}
        className="rounded-full"
        style={{ width: 0, height: 0 }}
      />
    </div>
  );
});

export default Orb;
