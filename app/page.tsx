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
import { breadcrumbTrails } from "./lib/breadcrumbTrails";
import ProgressSidebar from "./components/ui/ProgressSidebar";
import { getIris } from "./lib/screenIris";
import { ScreenActiveProvider } from "./lib/ScreenActiveContext";
import { getInitialScreenIndex, getHintState } from "./lib/navigation";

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
      // Low priority: a redraw here must never hold up the wipe's first frame.
      startTransition(() => {
        setActiveScreens((prev) => new Set(prev).add(next));
        setShownIndex(next);
      });

      // Screens skipped over by a multi-step jump snap instantly to their
      // hidden resting state instead of animating, so they never appear as
      // a visible blend during the transition.
      const skipped = layerRefs.current
        .slice(from + 1, to)
        .filter((el): el is HTMLDivElement => el !== null);
      if (skipped.length > 0) {
        gsap.set(skipped, { opacity: goingForward ? 0 : 1 });
        skipped.forEach((el) => {
          el.style.pointerEvents = goingForward ? "none" : "auto";
        });
      }

      if (!goingForward) animatingLayer.style.pointerEvents = "auto";
      const finish = () => {
        if (goingForward) animatingLayer.style.pointerEvents = "none";
        indexRef.current = next;
        animatingRef.current = false;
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
        // Origin: the screen's own choice (the poster's circle), else the click
        // point, else a rule-of-thirds power point: upper right going forward
        // (with the reading direction), lower left going back.
        const own = getIris(screenDefs[from].key)?.origin();
        const recent = performance.now() - originRef.current.time < 1000;
        const { x, y } =
          own ??
          (recent
            ? originRef.current
            : goingForward
              ? { x: (w * 2) / 3, y: h / 3 }
              : { x: w / 3, y: (h * 2) / 3 });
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
      if (reduceMotion) fade();
      else iris();
      window.history.replaceState(null, "", `?screen=${next + 1}`);
    },
    [screenCount, updateHint],
  );

  const goToKey = useCallback(
    (key: string) => {
      const next = keyToIndex.get(key);
      if (next !== undefined) goTo(next);
    },
    [goTo, keyToIndex],
  );

  useLayoutEffect(() => {
    const initial = getInitialScreenIndex(screenCount);
    updateHint(initial);
    setActiveScreens(new Set([initial]));
    setShownIndex(initial);
    if (!initial) return;
    indexRef.current = initial;
    layerRefs.current.slice(0, initial).forEach((el) => {
      if (!el) return;
      gsap.set(el, { opacity: 0 });
      el.style.pointerEvents = "none";
    });
  }, [screenCount, updateHint]);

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

    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [goTo]);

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
        const trail = breadcrumbTrails[screen.key];

        return (
          <Screen
            key={screen.key}
            ref={isLast ? undefined : setLayerRef(idx)}
            onClick={
              screen.advanceOnClick === false ? undefined : handleAdvance
            }
            className={screen.className}
            scrollable={screen.scrollable}
            contentRef={screen.scrollable ? setScrollRef(idx) : undefined}
            header={trail && <Breadcrumbs trail={trail} onNavigate={goToKey} />}
          >
            <ScreenActiveProvider value={activeScreens.has(idx)}>
              {renderedScreens[idx]}
            </ScreenActiveProvider>
          </Screen>
        );
      })}
      <ProgressSidebar index={shownIndex} />
      <div
        ref={hintRef}
        className="fixed bottom-(--margin) right-(--margin) z-20 hidden items-center gap-2 rounded-full bg-foreground/60 px-4 py-2 font-condensed text-base uppercase tracking-[0.08em] text-background backdrop-blur pointer-events-none [&_span]:leading-none"
      />
    </div>
  );
}
