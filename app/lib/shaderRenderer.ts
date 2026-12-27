/**
 * One WebGL context for the whole site. Browsers only allow about 16 (fewer on
 * phones), so every shader effect is drawn by this shared renderer onto a
 * hidden canvas and copied onto the visible 2D canvas that asked for it.
 *
 * An effect is just a fragment shader: define it once with defineShader, then
 * call renderShader each frame with the target canvas and the effect's values.
 * The shader always gets `uniform vec2 uRes` (the target's pixel size).
 */

export type ShaderEffect = { fragment: string };

/**
 * A uniform value: a number, or 2 to 4 numbers for a vec2, vec3 or vec4. A
 * Float32Array is an array of vec3s (e.g. `uniform vec3 uTrail[24]`).
 */
export type UniformValue = number | number[] | Float32Array;

type Compiled = {
  program: WebGLProgram;
  locations: Map<string, WebGLUniformLocation | null>;
};

type Shared = {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  programs: Map<ShaderEffect, Compiled | null>;
};

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

// undefined: not tried yet. null: WebGL is not available.
let shared: Shared | null | undefined;

export function defineShader(fragment: string): ShaderEffect {
  return { fragment };
}

function init(): Shared | null {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });
  if (!gl) return null;

  // One triangle that covers the whole viewport.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );

  // If the browser takes the context away, start over on the next draw.
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    shared = undefined;
  });

  return { canvas, gl, programs: new Map() };
}

function compile(s: Shared, effect: ShaderEffect): Compiled | null {
  const { gl } = s;
  const build = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vertex = build(gl.VERTEX_SHADER, VERTEX);
  const fragment = build(gl.FRAGMENT_SHADER, effect.fragment);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  return { program, locations: new Map() };
}

function location(s: Shared, compiled: Compiled, name: string) {
  if (!compiled.locations.has(name)) {
    compiled.locations.set(name, s.gl.getUniformLocation(compiled.program, name));
  }
  return compiled.locations.get(name) ?? null;
}

function setUniform(
  s: Shared,
  compiled: Compiled,
  name: string,
  value: UniformValue,
) {
  const at = location(s, compiled, name);
  if (!at) return;
  const { gl } = s;
  if (typeof value === "number") gl.uniform1f(at, value);
  else if (value instanceof Float32Array) gl.uniform3fv(at, value);
  else if (value.length === 2) gl.uniform2f(at, value[0], value[1]);
  else if (value.length === 3) gl.uniform3f(at, value[0], value[1], value[2]);
  else if (value.length === 4)
    gl.uniform4f(at, value[0], value[1], value[2], value[3]);
}

/**
 * Draws an effect onto a visible canvas. Size the canvas (its width and
 * height attributes) before calling. Returns false when WebGL is not
 * available or the shader failed to build, so the caller can stop drawing.
 */
export function renderShader(
  target: HTMLCanvasElement,
  effect: ShaderEffect,
  uniforms: Record<string, UniformValue>,
): boolean {
  if (shared === undefined) shared = init();
  const s = shared;
  if (!s) return false;
  const { canvas, gl } = s;

  if (!s.programs.has(effect)) s.programs.set(effect, compile(s, effect));
  const compiled = s.programs.get(effect);
  if (!compiled) return false;

  const width = target.width;
  const height = target.height;
  if (width === 0 || height === 0) return true;

  // The hidden canvas is exactly the target's size, so what is drawn is what
  // is copied: no cropping and no flipping. (It is only resized when the
  // target changes, so one effect running at a time costs nothing.)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  gl.viewport(0, 0, width, height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(compiled.program);
  const position = gl.getAttribLocation(compiled.program, "a");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  setUniform(s, compiled, "uRes", [width, height]);
  for (const name of Object.keys(uniforms)) {
    setUniform(s, compiled, name, uniforms[name]);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  const ctx = target.getContext("2d");
  if (!ctx) return false;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(canvas, 0, 0);
  return true;
}

/** Wipes a target canvas clean. */
export function clearShader(target: HTMLCanvasElement) {
  target.getContext("2d")?.clearRect(0, 0, target.width, target.height);
}
