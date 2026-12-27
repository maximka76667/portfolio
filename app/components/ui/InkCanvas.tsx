"use client";

import { useEffect, useRef } from "react";
import { INK_SLOTS, inkFragment } from "../../lib/shaders/inkShader";

import { isOff } from "../../lib/debugFlags";

type InkCanvasProps = {
  /** Ink color as a hex string, e.g. "#1c5c47". */
  color: string;
  /** A new ink starts when this turns true; the current one withdraws when false. */
  active: boolean;
  /** Where a new ink starts, as a share of the card: 0 left to 1 right. */
  originX: number;
  /** 0 top to 1 bottom. */
  originY: number;
  /**
   * Inverted: the parent is covered in `color` (75% opaque) and the spread is
   * a hole in that cover, revealing what is under it. Used to reveal an image.
   */
  invert?: boolean;
};

// A spread eases toward full (ms, time constant); a withdrawal takes exactly
// this long (ms) and is eased at both ends.
const SPREAD_MS = 650;
const WITHDRAW_MS = 1000;
// The ink has fine detail (hairs, droplets), so it is drawn at the screen's
// own sharpness, up to this many device pixels per CSS pixel...
const MAX_PIXEL_RATIO = 1.5;
// ...and never more than this many pixels in total, so a big card stays cheap.
const MAX_PIXELS = 900_000;
// Only if frames really struggle (over this many ms on average, about 33 fps)
// is the ink drawn a little less sharp, down to MIN_QUALITY of full, until the
// machine keeps up. A machine that copes never sees any change.
const SLOW_FRAME_MS = 30;
const MIN_QUALITY = 0.5;
const QUALITY_STEP = 0.85;
// Measured over this many frames before deciding.
const QUALITY_WINDOW = 20;

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

type Gl = {
  gl: WebGLRenderingContext;
  uniforms: Record<string, WebGLUniformLocation | null>;
};

/** One hover's ink: its own start point, curls and spread. */
type Ink = {
  originX: number;
  originY: number;
  seedX: number;
  seedY: number;
  grow: number;
  /** Spreading (true) or withdrawing (false). */
  spreading: boolean;
  /** While withdrawing: the spread it started from, and how far through (0-1). */
  leaveFrom: number;
  leaveT: number;
};

const easeInOut = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

function createGl(canvas: HTMLCanvasElement): Gl | null {
  if (isOff("ink")) return null;
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });
  if (!gl) return null;
  // Lets the shader see how fast the ink's density changes, for its highlight.
  // Without it the shader still works, with a simpler highlight.
  gl.getExtension("OES_standard_derivatives");
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl.FRAGMENT_SHADER, inkFragment);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // One triangle that covers the whole canvas.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniforms: Gl["uniforms"] = {};
  for (const name of [
    "uRes",
    "uTime",
    "uColor",
    "uOrigins",
    "uGrows",
    "uSeeds",
    "uFades",
    "uInvert",
  ]) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { gl, uniforms };
}

function hexToRgb(hex: string): number[] {
  const value = parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/**
 * Ink flowing out of the point where the cursor came in, drawn by a shader on
 * a canvas that fills its positioned parent. Every time `active` turns true a
 * new ink starts at the current origin and swirls out until the parent is
 * covered; when it turns false that ink withdraws where it is. Inks are
 * independent, so entering again while one is withdrawing leaves it in place
 * and starts a new one at the new point. Each canvas has its own WebGL
 * context, created the first time it is needed. It only runs while there is
 * something to show, and draws nothing with reduced motion or without WebGL.
 */
export default function InkCanvas({
  color,
  active,
  originX,
  originY,
  invert = false,
}: InkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<Gl | null>(null);
  const loopRef = useRef({ time: 0, last: 0, raf: 0 });
  // How sharp the ink is drawn (1 = full). It only goes down while the frame
  // rate is poor, and is kept between hovers so a slow machine doesn't have to
  // find its level again each time.
  const qualityRef = useRef(1);
  const framesRef = useRef({ total: 0, count: 0 });
  const inksRef = useRef<Ink[]>([]);
  // The latest props, read inside the animation loop and the effects.
  const propsRef = useRef({ color, active, originX, originY, invert });
  propsRef.current = { color, active, originX, originY, invert };
  // Starts the animation loop; set once the canvas is ready.
  const startRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const loop = loopRef.current;
    const inks = inksRef.current;
    const origins = new Float32Array(INK_SLOTS * 2);
    const grows = new Float32Array(INK_SLOTS);
    const seeds = new Float32Array(INK_SLOTS * 2);
    const fades = new Float32Array(INK_SLOTS);

    const draw = () => {
      const g = glRef.current;
      if (!g) return;
      const { gl, uniforms } = g;

      // The newest inks go in the slots; anything older than the slots is
      // dropped (it has long since withdrawn).
      origins.fill(0);
      grows.fill(0);
      seeds.fill(0);
      fades.fill(1);
      inks.slice(-INK_SLOTS).forEach((ink, i) => {
        origins[i * 2] = ink.originX;
        origins[i * 2 + 1] = ink.originY;
        grows[i] = ink.grow;
        seeds[i * 2] = ink.seedX;
        seeds[i * 2 + 1] = ink.seedY;
        // Full strength while spreading; fading out toward the end of a
        // withdrawal, so the last bit melts away.
        fades[i] = ink.spreading ? 1 : Math.min(1, ink.grow / 0.3);
      });

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.uRes, canvas.width, canvas.height);
      gl.uniform1f(uniforms.uTime, loop.time);
      const rgb = hexToRgb(propsRef.current.color);
      gl.uniform3f(uniforms.uColor, rgb[0], rgb[1], rgb[2]);
      gl.uniform2fv(uniforms.uOrigins, origins);
      gl.uniform1fv(uniforms.uGrows, grows);
      gl.uniform2fv(uniforms.uSeeds, seeds);
      gl.uniform1fv(uniforms.uFades, fades);
      gl.uniform1f(uniforms.uInvert, propsRef.current.invert ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = () => {
      const cssWidth = canvas.clientWidth;
      const cssHeight = canvas.clientHeight;
      const scale = Math.min(
        window.devicePixelRatio || 1,
        MAX_PIXEL_RATIO,
        Math.sqrt(MAX_PIXELS / Math.max(1, cssWidth * cssHeight)),
      ) * qualityRef.current;
      const width = Math.max(1, Math.round(cssWidth * scale));
      const height = Math.max(1, Math.round(cssHeight * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const tick = (now: number) => {
      const raw = loop.last ? now - loop.last : 0;
      const dt = loop.last ? Math.min(raw, 64) : 16;

      // Watch the frame rate. Frames over 100 ms are a hiccup (a background
      // tab, say), not the shader being too heavy, so they don't count.
      if (raw > 0 && raw < 100) {
        const frames = framesRef.current;
        frames.total += raw;
        frames.count += 1;
        if (frames.count >= QUALITY_WINDOW) {
          if (
            frames.total / frames.count > SLOW_FRAME_MS &&
            qualityRef.current > MIN_QUALITY
          ) {
            qualityRef.current = Math.max(
              MIN_QUALITY,
              qualityRef.current * QUALITY_STEP,
            );
          }
          frames.total = 0;
          frames.count = 0;
        }
      }
      loop.last = now;
      loop.time += dt / 1000;

      for (const ink of inks) {
        if (ink.spreading) {
          ink.grow += (1 - ink.grow) * (1 - Math.exp(-dt / SPREAD_MS));
        } else {
          // A fixed-length eased shrink, so it never lingers at the end.
          ink.leaveT = Math.min(1, ink.leaveT + dt / WITHDRAW_MS);
          ink.grow = ink.leaveFrom * (1 - easeInOut(ink.leaveT));
        }
      }
      // Inks that have fully withdrawn are gone.
      for (let i = inks.length - 1; i >= 0; i--) {
        if (!inks[i].spreading && inks[i].leaveT >= 1) inks.splice(i, 1);
      }

      resize();
      draw();
      if (inks.length === 0) {
        // Nothing left: clear and stop until the next hover.
        loop.last = 0;
        loop.raf = 0;
        // (Inverted, the cover has just been drawn whole, and stays.)
        const g = glRef.current;
        if (g && !propsRef.current.invert) {
          g.gl.clearColor(0, 0, 0, 0);
          g.gl.clear(g.gl.COLOR_BUFFER_BIT);
        }
        return;
      }
      loop.raf = requestAnimationFrame(tick);
    };

    startRef.current = () => {
      if (!glRef.current) glRef.current = createGl(canvas);
      if (!glRef.current) return; // no WebGL: nothing to show
      if (!loop.raf) loop.raf = requestAnimationFrame(tick);
    };

    // Inverted, the cover has to be there from the start (and kept the right
    // size), not only while something is spreading.
    let observer: ResizeObserver | undefined;
    if (propsRef.current.invert) {
      glRef.current = createGl(canvas);
      if (glRef.current) {
        resize();
        draw();
        observer = new ResizeObserver(() => {
          if (loop.raf) return;
          resize();
          draw();
        });
        observer.observe(canvas);
      }
    }

    return () => {
      observer?.disconnect();
      cancelAnimationFrame(loop.raf);
      loop.raf = 0;
      loop.last = 0;
      glRef.current?.gl.getExtension("WEBGL_lose_context")?.loseContext();
      glRef.current = null;
    };
  }, []);

  useEffect(() => {
    const inks = inksRef.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (active) {
      // Each hover starts the frame-rate check afresh.
      framesRef.current = { total: 0, count: 0 };
      // A new ink at the point just entered, with its own curls. Any ink
      // still withdrawing stays exactly where it is.
      const p = propsRef.current;
      inks.push({
        originX: p.originX,
        originY: p.originY,
        seedX: Math.random(),
        seedY: Math.random(),
        grow: 0,
        spreading: true,
        leaveFrom: 0,
        leaveT: 0,
      });
    } else {
      // The ink that was spreading starts to withdraw, in place. Inks that are
      // already withdrawing carry on undisturbed.
      for (const ink of inks) {
        if (ink.spreading) {
          ink.spreading = false;
          ink.leaveFrom = ink.grow;
          ink.leaveT = 0;
        }
      }
    }
    // Nothing to draw yet on the first render (no hover has happened).
    if (inks.length > 0) startRef.current();
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full max-md:hidden"
    />
  );
}
