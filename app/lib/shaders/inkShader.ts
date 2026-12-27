/** How many inks can be on screen at once (one per hover; old ones withdraw). */
export const INK_SLOTS = 3;

/**
 * Ink flooding a card from the point where the cursor came in. Uniforms:
 * uTime (s), uColor (vec3), and for each of the INK_SLOTS inks: uOrigins
 * (vec2, 0-1 from the top left: the entry point), uGrows (0 = nothing, 1 = the
 * whole card) and uSeeds (vec2, random per hover so no two look alike).
 *
 * Each ink is built around its own entry point, not painted on the card and
 * uncovered: a vortex there twists the space everything is sampled in, so the
 * ink spirals out of that point. On top of that, the layers of real ink:
 *
 *  - a flow field made of the curl of noise, applied in several steps, so
 *    threads feather out and taper along the current instead of just blurring;
 *  - billowing depth (soft, darker body) under veins (sharp ridges) under fine
 *    hair-like filaments, each sampled in the flowing space;
 *  - droplets that break away ahead of the front, and bubbles inside it;
 *  - tone: deep cores, the card's color in between, and light translucent
 *    edges, with a faint highlight where the density changes quickly.
 *
 * The edge of the spread is torn by the flow (more the farther it goes) so it
 * is never a circle. Several inks are laid over each other, so entering a card
 * again while the last ink withdraws starts a new one and the old stays put.
 */
export const inkFragment = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uColor;
uniform vec2 uOrigins[${INK_SLOTS}];
uniform float uGrows[${INK_SLOTS}];
uniform vec2 uSeeds[${INK_SLOTS}];
uniform float uFades[${INK_SLOTS}];

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

// The curl of the noise: a flow that swirls and never gathers or drains.
vec2 curl(vec2 p) {
  float e = 0.07;
  float a = noise(p + vec2(0.0, e));
  float b = noise(p - vec2(0.0, e));
  float c = noise(p + vec2(e, 0.0));
  float d = noise(p - vec2(e, 0.0));
  return vec2(a - b, -(c - d)) / (2.0 * e);
}

// Carries a point along the flow in several steps, each at a finer scale, the
// way ink is stretched into feathery filaments by the current.
vec2 advect(vec2 p, float t) {
  vec2 a = p;
  for (int i = 0; i < 4; i++) {
    float f = 1.2 + 0.7 * float(i);
    float k = 1.0 + 0.3 * float(i);
    a += curl(a * f + vec2(t * 0.5, -t * 0.4) * k) * (0.32 / (1.0 + 0.5 * float(i)));
  }
  return a;
}

// One ink. Returns its color and its alpha (premultiplied by the caller).
vec4 ink(vec2 uv, float aspect, vec2 originUv, float grow, vec2 seed, float fade) {
  vec2 origin = vec2(originUv.x * aspect, 1.0 - originUv.y);
  // Everything is measured from the entry point.
  vec2 p = uv * vec2(aspect, 1.0) - origin;
  float rad = length(p);
  float t = uTime * 0.2;

  // The vortex at the entry point: the nearer, the more the flow is twisted,
  // and the twist slowly breathes. The seed shifts the noise, so every hover
  // gets different curls.
  float twist = (2.4 + 0.5 * sin(t * 1.7)) * exp(-rad * 1.4) + t * 0.6;
  float s = sin(twist);
  float c = cos(twist);
  vec2 w = mat2(c, -s, s, c) * p + seed * 9.0;

  // Strong warping makes the flow fold into curls.
  vec2 q = vec2(fbm(w * 2.2 + vec2(0.0, t)),
                fbm(w * 2.2 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(w * 3.0 + 5.0 * q + vec2(1.7, 9.2) + t * 0.8),
                fbm(w * 3.0 + 5.0 * q + vec2(8.3, 2.8) - t * 0.7));

  // The spread: large enough to cover the whole card from this point, even
  // through the tearing. The edge is torn by the flow, more the farther from
  // the entry point, so it starts near the point and ends up ragged.
  float farthest = length(vec2(max(origin.x, aspect - origin.x),
                               max(origin.y, 1.0 - origin.y)));
  float reach = grow * (farthest + 1.0);
  float d = rad - (r.x - 0.5) * 1.5 * min(1.0, rad * 1.4) - (q.y - 0.5) * 0.4 * min(1.0, rad);

  // Random extra places where the ink also starts: new ones on every hover,
  // each a little after the entry point (the delay is added to its distance),
  // each torn by the same flow so it is just as ragged. The vortex and the
  // threads stay built around the entry point.
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    vec2 start = vec2(hash(vec2(seed.x * 17.0 + fk, 1.3)) * aspect,
                      hash(vec2(seed.y * 13.0 + fk, 2.7))) - origin;
    float rk = length(p - start);
    float dk = rk - (r.x - 0.5) * 1.5 * min(1.0, rk * 1.4) - (q.y - 0.5) * 0.4 * min(1.0, rk);
    float delay = 0.2 + 0.5 * hash(vec2(seed.x * 5.0 + fk, seed.y * 9.0));
    d = min(d, dk + delay);
  }
  float body = smoothstep(reach, reach - 0.4, d);
  float front = smoothstep(reach + 0.3, reach - 0.05, d) * (1.0 - body);
  float ahead = smoothstep(reach - 0.05, reach + 0.12, d) * smoothstep(reach + 0.85, reach + 0.3, d);

  // The flowing space the fine detail is sampled in.
  vec2 a = advect(w * 1.6 + 2.0 * r, t);

  // Billowing depth, veins and hair-like filaments, from broad to fine.
  float billow = fbm(a * 1.4 + 3.0 * q);
  float veinsRidge = 1.0 - abs(2.0 * fbm(a * 3.2 + 2.0 * r) - 1.0);
  float veins = pow(veinsRidge, 5.0);
  float hairRidge = 1.0 - abs(2.0 * (0.6 * noise(a * 14.0 + t) + 0.4 * noise(a * 29.0 - t)) - 1.0);
  float hairs = pow(hairRidge, 10.0);
  float threadsA = 1.0 - abs(2.0 * fbm(w * 4.0 + 5.0 * r + t) - 1.0);
  float threadsB = 1.0 - abs(2.0 * fbm(w * 7.5 + 6.0 * q - t) - 1.0);
  float threads = pow(threadsA, 6.0) + 0.6 * pow(threadsB, 7.0);

  // Droplets that break away ahead of the front, and bubbles inside the ink.
  vec2 cellSpace = (p + seed * 5.0) * 22.0;
  vec2 cell = floor(cellSpace);
  vec2 inCell = fract(cellSpace) - 0.5;
  vec2 jitter = vec2(hash(cell), hash(cell + 7.7)) - 0.5;
  float radius = 0.12 + 0.12 * hash(cell + 3.1);
  float blob = smoothstep(radius, radius * 0.55, length(inCell - jitter * 0.6));
  float rare = step(0.72, hash(cell + 11.0));
  float droplets = blob * rare * ahead;
  float bubbles = blob * step(0.9, hash(cell + 19.0)) * body;

  float density = body * (0.12 + 0.2 * billow)
                + threads * body * 0.8
                + veins * body * 0.55
                + hairs * body * 0.35
                + front * threads * 0.9
                + droplets * 0.95;
  density = clamp(density, 0.0, 1.0);
  // The whole ink also fades as it withdraws (fade is 1 while it spreads), so
  // the last bit of it melts away instead of vanishing in one step.
  float alpha = smoothstep(0.1, 0.8, density) * 0.94 * fade;

  // A faint highlight where the density changes quickly: the edges of every
  // vein and filament. (Without the browser feature, only the leading edge.)
  float edge = clamp(front * 0.9 + body * smoothstep(reach - 0.4, reach - 0.02, d) * 0.7, 0.0, 1.0);
#ifdef GL_OES_standard_derivatives
  edge = clamp(length(vec2(dFdx(density), dFdy(density))) * 18.0, 0.0, 1.0);
#endif

  // Tone: deep in the thick parts, the card's color between, and light, thin
  // and translucent at the edges and filaments.
  vec3 deep = uColor * 0.35;
  vec3 light = mix(uColor, vec3(0.96, 0.94, 0.9), 0.6);
  float thick = clamp(billow * 0.9 + veins * 0.5, 0.0, 1.0);
  vec3 color = mix(deep, uColor, thick);
  color = mix(color, light, clamp(edge * 0.8 + hairs * 0.3 + droplets * 0.4 + bubbles * 0.5, 0.0, 1.0));
  alpha *= 1.0 - 0.25 * hairs * (1.0 - thick);
  return vec4(min(color, vec3(1.0)), alpha);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;

  // Lay the inks over each other (premultiplied alpha, "over").
  vec4 result = vec4(0.0);
  for (int i = 0; i < ${INK_SLOTS}; i++) {
    if (uGrows[i] > 0.002) {
      vec4 one = ink(uv, aspect, uOrigins[i], uGrows[i], uSeeds[i], uFades[i]);
      result = result * (1.0 - one.a) + vec4(one.rgb * one.a, one.a);
    }
  }
  gl_FragColor = result;
}
`;
