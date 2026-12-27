"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import gsap from "gsap";
import OrbTrail from "./OrbTrail";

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
      /**
       * A flight that starts on top of a light circle of its own (the poster's)
       * must stay a plain disc: inverted, it would blot that circle out.
       */
      plain?: boolean;
    },
  ) => void;
  /**
   * The dot stays and rests on a spot that may move (a title scrolling): it
   * keeps matching it every frame until it is moved or hidden.
   */
  rest: (spot: () => OrbSpot) => void;
  /** Hides the dot (it has landed on a page disc, or has nowhere to be). */
  hide: () => void;
  /** Whether the dot is currently visible, flying or resting. */
  isShown: () => boolean;
  /** The page disc the dot has landed on, which then gets the press and drift. */
  setLanded: (element: HTMLElement | null) => void;
};

/** Diameter of the circle at either end of a flight (px). */
export const FLIGHT_SIZE_PX = 22;
/**
 * The diameter the circle has (px) while it rests on a title's small dot, and
 * flies toward one. Big like this it inverts whatever is under it, text
 * included.
 */
export const REST_SIZE_PX = 320;

/**
 * A spot up to this wide (px) is a title's dot: the circle itself rests there.
 * Anything wider is a page disc (behind the text), which grows out of the
 * circle instead. Title dots scale with their title, so this is generous.
 */
export const TITLE_DOT_MAX_PX = 120;

/** The circle's size for a spot: big on a title dot, a dot's size elsewhere. */
function circleSize(spotSize: number) {
  if (spotSize > 0 && spotSize <= TITLE_DOT_MAX_PX) {
    // On a phone it is much smaller: about a quarter of the screen's width.
    if (window.innerWidth < 768) return Math.round(window.innerWidth * 0.28);
    // On a desktop it follows the window, so it isn't huge on a 1080p screen:
    // about 10% of the width or 18% of the height, whichever is smaller,
    // never above REST_SIZE_PX or below 120.
    return Math.round(
      Math.max(
        120,
        Math.min(
          REST_SIZE_PX,
          window.innerWidth * 0.1,
          window.innerHeight * 0.18,
        ),
      ),
    );
  }
  return Math.min(spotSize, FLIGHT_SIZE_PX);
}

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
  const fadeRef = useRef<HTMLDivElement>(null);
  const landedRef = useRef<HTMLElement | null>(null);
  const shownRef = useRef(false);
  const flightRef = useRef(0);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const followRef = useRef<(() => void) | null>(null);

  const stopFollow = () => {
    if (followRef.current) gsap.ticker.remove(followRef.current);
    followRef.current = null;
  };

  useEffect(() => stopFollow, []);

  useImperativeHandle(ref, () => ({
    rest(spot) {
      const outer = outerRef.current;
      const disc = discRef.current;
      if (!outer || !disc) return;
      flightRef.current++;
      timelineRef.current?.kill();
      timelineRef.current = null;
      stopFollow();
      shownRef.current = true;
      delete outer.dataset.plain;
      gsap.set(outer, { opacity: 1 });
      const follow = () => {
        const s = spot();
        gsap.set(outer, { x: s.x, y: s.y });
        const size = circleSize(s.size);
        gsap.set(disc, {
          width: size,
          height: size,
          backgroundColor: s.color,
        });
      };
      follow();
      followRef.current = follow;
      gsap.ticker.add(follow);
    },
    moveTo(spot, options = {}) {
      const outer = outerRef.current;
      const disc = discRef.current;
      if (!outer || !disc) return;
      stopFollow();
      // Plain (see the option) only for the flight that asks for it, and only
      // until the next move starts.
      if (options.plain) outer.dataset.plain = "1";
      else if (!options.instant) delete outer.dataset.plain;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const flight = ++flightRef.current;
      timelineRef.current?.kill();
      timelineRef.current = null;
      // Toward a title's small dot it grows big; toward a big page disc it
      // stays a small dot, and the page disc grows from it once it has landed.
      const rawSpot = typeof spot === "function" ? spot : () => spot;
      const getSpot = (): OrbSpot => {
        const s = rawSpot();
        return { ...s, size: circleSize(s.size) };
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
      stopFollow();
      delete outer.dataset.plain;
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

    // Over anything marked data-hides-orb (an image that is revealed by
    // hovering) the circle fades out of the way, and back when the pointer leaves.
    const fade = fadeRef.current;
    const onOver = (e: PointerEvent) => {
      if (!fade || !(e.target instanceof Element)) return;
      const over = !!e.target.closest("[data-hides-orb]");
      gsap.to(fade, {
        opacity: over ? 0 : 1,
        duration: 0.25,
        ease: "power2.out",
        overwrite: true,
      });
    };

    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { capture: true });
    window.addEventListener("pointerup", onUp, { capture: true });
    window.addEventListener("pointercancel", onUp, { capture: true });
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      window.clearTimeout(releaseTimer);
      window.removeEventListener("pointerover", onOver);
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
      <div ref={fadeRef}>
        <div
          ref={discRef}
          className="rounded-full"
          style={{ width: 0, height: 0 }}
        />
        <OrbTrail outerRef={outerRef} discRef={discRef} />
      </div>
    </div>
  );
});

export default Orb;
