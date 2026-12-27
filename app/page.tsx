"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  startTransition,
} from "react";
import gsap from "gsap";
import Screen from "./components/ui/Screen";
import Breadcrumbs from "./components/ui/Breadcrumbs";
import { screenDefs } from "./lib/screenDefs";
import { detailTrails, sectionOf } from "./lib/breadcrumbTrails";
import ProgressSidebar from "./components/ui/ProgressSidebar";
import Orb, {
  FLIGHT_SIZE_PX,
  TITLE_DOT_MAX_PX,
  type OrbHandle,
} from "./components/ui/Orb";
import { posterSpot } from "./lib/orbSpot";
import { getIris } from "./lib/screenIris";
import {
  ScreenActiveProvider,
  ScreenSettledProvider,
} from "./lib/ScreenActiveContext";
import { getInitialScreenIndex, getHintState } from "./lib/navigation";
import { isOff, offFlags } from "./lib/debugFlags";

// Stops drawing the screens more than one step from the current one
// (visibility: hidden keeps their layout and state but frees their graphics
// memory), so a huge window doesn't hold a full-size picture of all 24 screens
// at once, which glitched Chromium on an ultrawide screen.
function cullLayers(layers: (HTMLDivElement | null)[], current: number) {
  layers.forEach((layer, i) => {
    if (layer) layer.style.visibility = Math.abs(i - current) <= 1 ? "" : "hidden";
  });
}

export default function Home() {
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollRefs = useRef<(HTMLDivElement | null)[]>([]);
  const indexRef = useRef(0);
  const animatingRef = useRef(false);
  // Last pointer-down position, used as the origin of the iris wipe.
  const originRef = useRef({ x: 0, y: 0, time: -Infinity });
  // Screens whose AnimatedText should be revealed. The destination turns on as
  // a transition starts; the screen being left turns off once it has finished,
  // so its text doesn't vanish mid-wipe.
  const [activeScreens, setActiveScreens] = useState<ReadonlySet<number>>(
    () => new Set([0]),
  );
  // Screen shown in the progress bar (the destination as soon as a
  // transition starts).
  const [shownIndex, setShownIndex] = useState(0);
  const hintRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<OrbHandle>(null);
  const screenCount = screenDefs.length;
  const keyToIndex = useMemo(
    () => new Map(screenDefs.map((s, i) => [s.key, i])),
    [],
  );

  const updateHint = useCallback(
    (idx: number) => {
      const el = hintRef.current;
      if (!el) return;
      const { hidden, html } = getHintState(
        screenDefs[idx],
        idx === screenCount - 1,
      );
      el.style.display = hidden ? "none" : "flex";
      el.innerHTML = html;
    },
    [screenCount],
  );

  // The page disc the circle is resting on, if any.
  const landedRef = useRef<HTMLElement | null>(null);
  // The disc the circle is on, or flying to (it can change while scrolling).
  const targetAnchorRef = useRef<HTMLElement | null>(null);

  const anchorOf = useCallback(
    (index: number) =>
      layerRefs.current[index]?.querySelector<HTMLElement>(
        "[data-orb-anchor]",
      ) ?? null,
    [],
  );

  const spotOfAnchor = useCallback((element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      size: rect.width,
      color: getComputedStyle(element).backgroundColor,
    };
  }, []);

  /**
   * Shows a page disc. One bigger than the flying dot grows out of the dot,
   * behind the text. Safe to call twice: it only blooms once per landing.
   */
  const bloom = useCallback((element: HTMLElement) => {
    if (element.dataset.bloomed) return;
    element.dataset.bloomed = "1";
    element.style.visibility = "visible";
    const size = element.getBoundingClientRect().width;
    if (
      size > FLIGHT_SIZE_PX &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      gsap.fromTo(
        element,
        { scale: FLIGHT_SIZE_PX / size },
        {
          scale: 1,
          duration: 0.65,
          ease: "back.out(0.9)",
          overwrite: "auto",
        },
      );
    }
  }, []);

  /** The flying circle has arrived: the page's own disc takes its place. */
  const landOn = useCallback(
    (element: HTMLElement) => {
      landedRef.current = element;
      if (element.getBoundingClientRect().width <= TITLE_DOT_MAX_PX) {
        // A small dot: the flying ink stays and rests on it (the page's own
        // plain dot stays hidden), following it as the page scrolls.
        orbRef.current?.setLanded(null);
        orbRef.current?.rest(() => spotOfAnchor(element));
        return;
      }
      bloom(element);
      orbRef.current?.setLanded(element);
      orbRef.current?.hide();
    },
    [bloom, spotOfAnchor],
  );

  /**
   * Takes the circle off its page disc; returns the disc's spot, if any. A big
   * disc stays where it is: it belongs to the page and leaves with it.
   */
  const liftOff = useCallback(() => {
    const element = landedRef.current;
    if (!element) return null;
    const spot = spotOfAnchor(element);
    if (spot.size <= TITLE_DOT_MAX_PX) {
      element.style.visibility = "hidden";
      delete element.dataset.bloomed;
    }
    landedRef.current = null;
    orbRef.current?.setLanded(null);
    return spot;
  }, [spotOfAnchor]);

  const goTo = useCallback(
    (next: number) => {
      if (
        animatingRef.current ||
        next === indexRef.current ||
        next < 0 ||
        next >= screenCount
      )
        return;
      const from = Math.min(indexRef.current, next);
      const to = Math.max(indexRef.current, next);
      const animatingLayer = layerRefs.current[from];
      if (!animatingLayer) return;
      const goingForward = next > indexRef.current;
      animatingRef.current = true;
      // Tells the decorative canvases to stop redrawing until it is over.
      document.documentElement.dataset.wiping = "1";
      // Every screen the jump passes over is drawn again for the wipe.
      for (let i = from; i <= to; i++) {
        layerRefs.current[i]?.style.removeProperty("visibility");
      }
      // Where the wipe opens or closes: the screen's own choice (the poster's
      // circle), else the click point, else a rule-of-thirds power point: upper
      // right going forward (with the reading direction), lower left going back.
      const wipeOrigin = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const own = getIris(screenDefs[from].key)?.origin();
        const recent = performance.now() - originRef.current.time < 1000;
        return (
          own ??
          (recent
            ? originRef.current
            : goingForward
              ? { x: (w * 2) / 3, y: h / 3 }
              : { x: w / 3, y: (h * 2) / 3 })
        );
      };

      // The circle: it takes off from the disc it rests on (or from the poster
      // circle, or from the wipe's origin) and flies to the disc on the
      // destination, where the page disc takes over. A screen without a disc
      // lets it shrink away.
      const orb = orbRef.current;
      if (orb) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const lifted = liftOff();
        // Leaving the poster, the flight starts on the poster's own circle.
        const fromPoster = !lifted && indexRef.current === 0;
        const start = lifted ?? (fromPoster ? posterSpot(vw, vh) : null);
        const anchor = next === 0 ? null : anchorOf(next);
        // The destination's disc starts hidden; it appears when the circle lands.
        if (anchor) {
          anchor.style.visibility = "hidden";
          delete anchor.dataset.bloomed;
        }
        targetAnchorRef.current = anchor;
        // Where it is headed, read live so a moving target is still hit.
        const goal = next === 0 ? posterSpot(vw, vh) : null;
        const goalOf = anchor ? () => spotOfAnchor(anchor) : goal;
        if (start) {
          orb.moveTo(start, { instant: true });
        } else if (!orb.isShown() && goalOf) {
          const o = wipeOrigin();
          const color = typeof goalOf === "function" ? goalOf().color : goalOf.color;
          orb.moveTo({ x: o.x, y: o.y, size: 0, color }, { instant: true });
        }
        if (goalOf) {
          orb.moveTo(goalOf, {
            plain: fromPoster,
            onArrive: () => (anchor ? landOn(anchor) : orb.hide()),
            // A big disc starts to bloom while the dot is still arriving.
            onBloom:
              anchor && anchor.getBoundingClientRect().width > TITLE_DOT_MAX_PX
                ? () => bloom(anchor)
                : undefined,
            bloomAt: 0.45,
          });
        } else if (start) {
          orb.moveTo(
            { ...start, size: 0 },
            { plain: fromPoster, onArrive: () => orb.hide() },
          );
        } else {
          orb.hide();
        }
      }
      // Low priority: a redraw here must never hold up the wipe's first frame.
      // The re-render waits until the wipe's first frames are out, so it can't
      // compete with them on the main thread.
      window.setTimeout(() => {
        startTransition(() => {
          setActiveScreens((prev) => new Set(prev).add(next));
          setShownIndex(next);
        });
      }, 150);

      // Screens skipped over by a multi-step jump never animate. Their resting
      // state depends on the direction: above the current screen they are
      // hidden, below it they are visible (but covered). Going forward, the
      // screens between are hidden at once, so the wipe reveals the target.
      // Going back they are already hidden and must STAY hidden until the wipe
      // is over: they sit between the target and the screen being left, so
      // showing them early would swap the screen being left for one of them.
      const skipped = layerRefs.current
        .slice(from + 1, to)
        .filter((el): el is HTMLDivElement => el !== null);
      if (goingForward && skipped.length > 0) {
        gsap.set(skipped, { opacity: 0 });
        skipped.forEach((el) => {
          el.style.pointerEvents = "none";
        });
      }

      if (!goingForward) animatingLayer.style.pointerEvents = "auto";
      const finish = () => {
        if (goingForward) animatingLayer.style.pointerEvents = "none";
        else {
          // The wipe is over and the target covers them: now they can take
          // their resting state below the current screen.
          gsap.set(skipped, { opacity: 1 });
          skipped.forEach((el) => {
            el.style.pointerEvents = "auto";
          });
        }
        indexRef.current = next;
        animatingRef.current = false;
        delete document.documentElement.dataset.wiping;
        cullLayers(layerRefs.current, next);
        updateHint(next);
        startTransition(() => setActiveScreens(new Set([next])));
      };
      const fade = () =>
        gsap.to(animatingLayer, {
          opacity: goingForward ? 0 : 1,
          duration: 0.4,
          ease: "power2.inOut",
          onComplete: finish,
        });
      // Iris wipe: a circular hole in the layer being left opens (forward) or
      // closes (backward) from the click point, or the screen center.
      const iris = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const { x, y } = wipeOrigin();
        const far =
          Math.max(
            Math.hypot(x, y),
            Math.hypot(w - x, y),
            Math.hypot(x, h - y),
            Math.hypot(w - x, h - y),
          ) + 2;
        const state = { r: goingForward ? 0 : far };
        const setMask = () => {
          const mask = `radial-gradient(circle at ${x}px ${y}px, transparent ${state.r}px, #000 ${state.r + 1}px)`;
          animatingLayer.style.maskImage = mask;
          animatingLayer.style.webkitMaskImage = mask;
        };
        setMask();
        if (!goingForward) gsap.set(animatingLayer, { opacity: 1 });
        gsap.to(state, {
          r: goingForward ? far : 0,
          duration: 0.75,
          ease: "power2.inOut",
          onUpdate: setMask,
          onComplete: () => {
            if (goingForward) gsap.set(animatingLayer, { opacity: 0 });
            animatingLayer.style.maskImage = "";
            animatingLayer.style.webkitMaskImage = "";
            finish();
          },
        });
      };
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reduceMotion || isOff("wipe")) fade();
      else iris();
      // Keep the other switches in the address (see debugFlags).
      const params = new URLSearchParams(window.location.search);
      params.set("screen", String(next + 1));
      window.history.replaceState(null, "", `?${params}`);
    },
    [screenCount, updateHint, anchorOf, spotOfAnchor, landOn, liftOff, bloom],
  );

  const goToKey = useCallback(
    (key: string) => {
      const next = keyToIndex.get(key);
      if (next !== undefined) goTo(next);
    },
    [goTo, keyToIndex],
  );

  useLayoutEffect(() => {
    // Switches that CSS needs to know about (see debugFlags).
    document.documentElement.dataset.off = [...offFlags()].join(" ");
    const initial = getInitialScreenIndex(screenCount);
    cullLayers(layerRefs.current, initial);
    updateHint(initial);
    setActiveScreens(new Set([initial]));
    setShownIndex(initial);
    // Opening on a screen with a disc: it is simply there.
    const initialAnchor = initial ? anchorOf(initial) : null;
    if (initialAnchor) landOn(initialAnchor);
    targetAnchorRef.current = initialAnchor;
    if (!initial) return;
    indexRef.current = initial;
    layerRefs.current.slice(0, initial).forEach((el) => {
      if (!el) return;
      gsap.set(el, { opacity: 0 });
      el.style.pointerEvents = "none";
    });
  }, [screenCount, updateHint, anchorOf, landOn]);

  useEffect(() => {
    document.body.style.overflow = "hidden";

    const scrollBoundary = (deltaY: number) => {
      const el = scrollRefs.current[indexRef.current];
      if (!el) return true;
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if (deltaY > 0 && !atBottom) return false;
      if (deltaY < 0 && !atTop) return false;
      return true;
    };

    const onWheel = (e: WheelEvent) => {
      if (!scrollBoundary(e.deltaY)) return;
      e.preventDefault();
      if (e.deltaY > 0) goTo(indexRef.current + 1);
      else if (e.deltaY < 0) goTo(indexRef.current - 1);
    };

    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      const delta = touchStartY - e.touches[0].clientY;
      if (Math.abs(delta) < 40) return;
      if (!scrollBoundary(delta)) return;
      e.preventDefault();
      touchStartY = e.touches[0].clientY;
      goTo(indexRef.current + (delta > 0 ? 1 : -1));
    };

    const onPointerDown = (e: PointerEvent) => {
      originRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
    };

    // Magnetic circle: on the scrolling pages it follows you, flying to the
    // title nearest the middle of the screen.
    let followFrame = 0;
    const followTitles = () => {
      followFrame = 0;
      const index = indexRef.current;
      if (animatingRef.current || !screenDefs[index].scrollable) return;
      const anchors = Array.from(
        layerRefs.current[index]?.querySelectorAll<HTMLElement>(
          "[data-orb-anchor]",
        ) ?? [],
      );
      if (anchors.length < 2) return;
      const middle = window.innerHeight / 2;
      const distance = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return Math.abs(r.top + r.height / 2 - middle);
      };
      const nearest = anchors.reduce((a, b) =>
        distance(b) < distance(a) ? b : a,
      );
      const current = targetAnchorRef.current;
      // Hysteresis, so it doesn't flicker between two titles.
      if (nearest === current) return;
      if (current && distance(current) - distance(nearest) < 40) return;
      const orb = orbRef.current;
      if (!orb) return;
      targetAnchorRef.current = nearest;
      nearest.style.visibility = "hidden";
      const start = liftOff();
      if (start) orb.moveTo(start, { instant: true });
      orb.moveTo(() => spotOfAnchor(nearest), {
        onArrive: () => landOn(nearest),
      });
    };
    const onScrollFollow = () => {
      if (!followFrame) followFrame = requestAnimationFrame(followTitles);
    };

    window.addEventListener("scroll", onScrollFollow, {
      capture: true,
      passive: true,
    });
    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });

    return () => {
      document.body.style.overflow = "";
      cancelAnimationFrame(followFrame);
      window.removeEventListener("scroll", onScrollFollow, { capture: true });
      window.removeEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [goTo, spotOfAnchor, liftOff, landOn]);

  const handleAdvance = useCallback(
    () => goTo(indexRef.current + 1),
    [goTo],
  );

  // The page contents are created once. Re-creating them on every state change
  // made React redraw all of them (images included) on each click, which on a
  // phone stalled the first frame of the wipe.
  const renderedScreens = useMemo(
    () => screenDefs.map((screen) => screen.render(goToKey, handleAdvance)),
    [goToKey, handleAdvance],
  );

  const setLayerRef = (idx: number) => (el: HTMLDivElement | null) => {
    layerRefs.current[idx] = el;
  };

  const setScrollRef = (idx: number) => (el: HTMLDivElement | null) => {
    scrollRefs.current[idx] = el;
  };

  return (
    <div className="relative h-dvh w-screen overflow-hidden">
      {[...screenDefs].reverse().map((screen, reversedIdx) => {
        const idx = screenCount - 1 - reversedIdx;
        const isLast = idx === screenCount - 1;
        // Every screen but the poster has the navbar.
        const hasNav = screen.key !== "statement";

        return (
          <Screen
            key={screen.key}
            ref={setLayerRef(idx)}
            onClick={
              screen.advanceOnClick === false ? undefined : handleAdvance
            }
            className={screen.className}
            scrollable={screen.scrollable}
            contentRef={screen.scrollable ? setScrollRef(idx) : undefined}
            header={
              hasNav && (
                <Breadcrumbs
                  section={sectionOf(screen.key)}
                  detail={detailTrails[screen.key] ?? []}
                  active={activeScreens.has(idx)}
                  onNavigate={goToKey}
                />
              )
            }
          >
            <ScreenActiveProvider value={activeScreens.has(idx)}>
              {/* Settled: shown, and no transition running (during one, both
                  the old and the new screen are in the set). */}
              <ScreenSettledProvider
                value={activeScreens.size === 1 && activeScreens.has(idx)}
              >
                {renderedScreens[idx]}
              </ScreenSettledProvider>
            </ScreenActiveProvider>
          </Screen>
        );
      })}
      <Orb ref={orbRef} />
      <ProgressSidebar index={shownIndex} />
      <div
        ref={hintRef}
        className="fixed bottom-(--margin) left-1/2 -translate-x-1/2 z-20 hidden items-center gap-2 rounded-full bg-foreground/60 px-4 py-2 font-condensed text-base uppercase tracking-[0.08em] text-background backdrop-blur pointer-events-none [&_span]:leading-none"
      />
    </div>
  );
}
