/** How many spreads can be on screen at once (one per hover; old ones withdraw). */
export const INK_SLOTS = 3;

/**
 * A calm spread of the card's own color from the point where the cursor came
 * in. Uniforms: uRes, uTime (s), uColor (vec3), and for each of the INK_SLOTS
 * spreads: uOrigins (vec2, 0-1 from the top left: the entry point), uGrows (0
 * = nothing, 1 = the whole card), uSeeds (vec2, random per hover so no two
 * edges are the same) and uFades (1 while spreading, down to 0 at the end of
 * a withdrawal).
 *
 * Minimal on purpose: one soft, slightly uneven edge that moves out from the
 * entry point until the card is covered, a flat color with only a very faint
 * variation, and nothing else. Spreads from earlier hovers are laid over each
 * other, so entering again while one withdraws starts a new one at the new
 * point and the old one stays where it was.
 */
export const inkFragment = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uColor;
uniform vec2 uOrigins[${INK_SLOTS}];
uniform float uGrows[${INK_SLOTS}];
uniform vec2 uSeeds[${INK_SLOTS}];
uniform float uFades[${INK_SLOTS}];
// 1 = inverted: the card is covered in uColor (75% opaque) and the spread is
// the hole in it, which reveals what is underneath. 0 = the spread itself is
// painted.
uniform float uInvert;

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
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    a *= 0.5;
  }
  return v;
}

// One spread. Returns its color and its alpha.
vec4 spread(vec2 uv, float aspect, vec2 originUv, float grow, vec2 seed, float fade) {
  vec2 origin = vec2(originUv.x * aspect, 1.0 - originUv.y);
  vec2 p = uv * vec2(aspect, 1.0) - origin;
  float rad = length(p);
  float t = uTime * 0.1;
  vec2 w = p + seed * 9.0;

  // Far enough to cover the whole card from this point.
  float farthest = length(vec2(max(origin.x, aspect - origin.x),
                               max(origin.y, 1.0 - origin.y)));
  float reach = grow * (farthest + 0.9);

  // The edge: the distance from the entry point, pushed in and out a little
  // by slow, broad noise, so it is never a perfect circle.
  float edge = rad - (fbm(w * 1.6 + vec2(t, -t)) - 0.5) * 0.9 * min(1.0, rad * 1.2);
  float body = smoothstep(reach, reach - 0.18, edge);

  // Alive, but quiet: slow clouds of lighter and darker color drifting
  // through the fill (bent a little by a second, slower layer), a soft
  // darker band where the edge is still moving, and a fine grain that
  // flickers gently.
  float flow = fbm(w * 2.0 + vec2(t * 2.0, -t * 1.5) + 4.0 + 1.5 * fbm(w * 3.0 - t * 1.5));
  float band = smoothstep(reach - 0.35, reach - 0.04, edge) * body;
  float grain = noise(uv * vec2(aspect, 1.0) * 240.0 + floor(uTime * 10.0)) - 0.5;
  float tone = 0.9 + 0.2 * flow - 0.1 * band + 0.06 * grain;
  return vec4(min(uColor * tone, vec3(1.0)), body * 0.96 * fade);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;

  // Lay the spreads over each other (premultiplied alpha, "over").
  vec4 result = vec4(0.0);
  for (int i = 0; i < ${INK_SLOTS}; i++) {
    if (uGrows[i] > 0.002) {
      vec4 one = spread(uv, aspect, uOrigins[i], uGrows[i], uSeeds[i], uFades[i]);
      result = result * (1.0 - one.a) + vec4(one.rgb * one.a, one.a);
    }
  }
  if (uInvert > 0.5) {
    float cover = (1.0 - result.a) * 0.75;
    gl_FragColor = vec4(uColor * cover, cover);
  } else {
    gl_FragColor = result;
  }
}
`;
