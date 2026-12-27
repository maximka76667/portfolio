"use client";

import { useEffect, useRef } from "react";
import { isOff } from "../../lib/debugFlags";
import { orbFragment } from "../../lib/shaders/orbShader";

// Drawn at most this many times a second: the disc only drifts very slowly,
// and its parent moves and scales by itself without a redraw.
const FPS = 12;
// Device pixels per CSS pixel, and a cap on the total, so a big circle stays
// cheap. The watercolor is soft, so it doesn't need to be sharp.
const MAX_PIXEL_RATIO = 1.25;
const MAX_PIXELS = 500_000;

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

function parseColor(css: string): [number, number, number] {
  const m = css.match(/[\d.]+/g);
  if (!m || m.length < 3) return [0.96, 0.95, 0.92];
  return [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255];
}

/**
 * Paints its round parent as a disc of watercolor (an exact circle, so
 * anything clipped to the circle lines up, with a pooled rim, blotches and
 * paper grain) over a flat circle, in the parent's own background color. Put
 * it inside a positioned round element. The parent's flat background stays
 * underneath, so with reduced motion, without WebGL, or if the canvas is ever
 * dropped, the flat circle is still there.
 */
export default function BleedCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (isOff("bleed")) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
    });
    if (!gl) return;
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
    if (!vertex || !fragment || !program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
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
    const uRes = gl.getUniformLocation(program, "uRes");
    const uCss = gl.getUniformLocation(program, "uCss");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uColor = gl.getUniformLocation(program, "uColor");
    const uRadius = gl.getUniformLocation(program, "uRadius");
    // The headline's letters flip color along an exact circle, so this
    // circle's edge must be exact too.
    gl.uniform1f(gl.getUniformLocation(program, "uExact"), 1);

    // The parent's own color. Its flat background is left in place under the
    // canvas: the painted circle is exact, so they line up, and if the canvas
    // ever stops showing (the browser can drop it), the circle never goes.
    const rgb = parseColor(getComputedStyle(parent).backgroundColor);

    let time = 0;
    let last = performance.now();
    let raf = 0;

    const draw = () => {
      const cssSize = canvas.clientWidth;
      if (cssSize < 2) return;
      const scale = Math.min(
        window.devicePixelRatio || 1,
        MAX_PIXEL_RATIO,
        Math.sqrt(MAX_PIXELS / (cssSize * cssSize)),
      );
      const size = Math.max(1, Math.round(cssSize * scale));
      if (canvas.width !== size) {
        canvas.width = size;
        canvas.height = size;
      }
      gl.viewport(0, 0, size, size);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, size, size);
      gl.uniform1f(uCss, cssSize);
      gl.uniform1f(uTime, time);
      gl.uniform3f(uColor, rgb[0], rgb[1], rgb[2]);
      gl.uniform1f(uRadius, cssSize / 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = now - last;
      if (dt < 1000 / FPS || document.hidden) return;
      // No redraws while a page transition is running (see goTo in page.tsx).
      if (document.documentElement.dataset.wiping) return;
      last = now;
      // Nothing to paint while the parent is hidden (a page disc the circle
      // hasn't landed on yet).
      if (getComputedStyle(parent).visibility === "hidden") return;
      time += Math.min(dt, 200) / 1000;
      draw();
    };
    draw();
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
