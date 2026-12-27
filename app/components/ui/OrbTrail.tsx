"use client";

import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { orbFragment } from "../../lib/shaders/orbShader";

import { isOff } from "../../lib/debugFlags";

type OrbTrailProps = {
  /** The fixed wrapper the dot is moved with (its opacity is read). */
  outerRef: RefObject<HTMLDivElement | null>;
  /** The plain colored disc: it holds the dot's size, color, press and drift. */
  discRef: RefObject<HTMLDivElement | null>;
};

// The square canvas around the dot (CSS px); it only has to hold the dot.
const CANVAS_PX = 48;
// The canvas grows in steps of this many CSS pixels.
const CANVAS_STEP_PX = 96;

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

type Gl = {
  gl: WebGLRenderingContext;
  uniforms: Record<string, WebGLUniformLocation | null>;
};

function createGl(canvas: HTMLCanvasElement): Gl | null {
  if (isOff("orb")) return null;
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });
  if (!gl) return null;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl.FRAGMENT_SHADER, orbFragment);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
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
  for (const name of ["uRes", "uCss", "uTime", "uColor", "uRadius", "uExact"]) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { gl, uniforms };
}

/** "rgb(12, 34, 56)" or "rgba(12, 34, 56, 1)" as 0-1 components. */
function parseColor(css: string): [number, number, number] {
  const m = css.match(/[\d.]+/g);
  if (!m || m.length < 3) return [0.85, 0.76, 0.63];
  return [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255];
}

/**
 * The flying dot, drawn by a shader as the same exact circle the poster has,
 * with its faint pooled rim and grain. The plain disc
 * stays in place (it holds the size, the color and the press and
 * drift animations, which this canvas copies) but is hidden once the shader is
 * running. With reduced motion or without WebGL nothing changes: you see the
 * plain disc. Only draws while the dot is shown.
 */
export default function OrbTrail({ outerRef, discRef }: OrbTrailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const outer = outerRef.current;
    const disc = discRef.current;
    if (!canvas || !outer || !disc) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const g = createGl(canvas);
    if (!g) return;
    const { gl, uniforms } = g;
    // The shader draws the dot now; the disc only keeps the numbers.
    disc.style.opacity = "0";
    gsap.set(canvas, { xPercent: -50, yPercent: -50 });

    let last = performance.now();
    let time = 0;
    let drawn = false;

    const tick = () => {
      const now = performance.now();
      const dt = Math.max(1, Math.min(now - last, 64));
      last = now;

      const radius = disc.offsetWidth / 2;
      const shown = Number(gsap.getProperty(outer, "opacity")) > 0.01;
      if (!shown || radius < 1) {
        if (drawn) {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          drawn = false;
        }
        return;
      }
      time += dt / 1000;

      // Copy the press and the scroll drift that the disc is given.
      gsap.set(canvas, {
        y: Number(gsap.getProperty(disc, "y")),
        scale: Number(gsap.getProperty(disc, "scale")),
      });

      // The canvas grows with the dot (it swells in flight). A big dot is soft
      // anyway, so it is drawn at a lower resolution.
      // In steps, so the canvas (and its drawing buffer) is reallocated now
      // and then, not on every frame of a flight where the size keeps changing.
      const cssPx = Math.max(
        CANVAS_PX,
        Math.ceil((radius * 2.3) / CANVAS_STEP_PX) * CANVAS_STEP_PX,
      );
      canvas.style.width = `${cssPx}px`;
      canvas.style.height = `${cssPx}px`;
      const scale =
        Math.min(window.devicePixelRatio || 1, 2) * (cssPx > 150 ? 0.6 : 1);
      const size = Math.round(cssPx * scale);
      if (canvas.width !== size) {
        canvas.width = size;
        canvas.height = size;
      }
      // Big, it turns white and inverts whatever it covers (text included);
      // small, it is just its own color. The exception is a flight that starts
      // on the poster's own circle (data-plain): inverted, it would blot that
      // circle out, so it stays a plain disc.
      const plain = outer.dataset.plain === "1";
      const big = radius > 30 && !plain;
      outer.style.mixBlendMode = big ? "difference" : "normal";
      const toWhite = plain
        ? 0
        : Math.min(1, Math.max(0, (radius - 20) / 60));
      gl.viewport(0, 0, size, size);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const rgb = parseColor(getComputedStyle(disc).backgroundColor);
      gl.uniform2f(uniforms.uRes, size, size);
      gl.uniform1f(uniforms.uCss, cssPx);
      gl.uniform1f(uniforms.uTime, time);
      gl.uniform3f(
        uniforms.uColor,
        rgb[0] + (1 - rgb[0]) * toWhite,
        rgb[1] + (1 - rgb[1]) * toWhite,
        rgb[2] + (1 - rgb[2]) * toWhite,
      );
      // An exact circle of the dot's size, like the poster's circle.
      gl.uniform1f(uniforms.uRadius, radius);
      gl.uniform1f(uniforms.uExact, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      drawn = true;
    };

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      disc.style.opacity = "";
      outer.style.mixBlendMode = "";
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [outerRef, discRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0"
      style={{ width: CANVAS_PX, height: CANVAS_PX }}
      // (the size follows the dot and is set each frame)
    />
  );
}
