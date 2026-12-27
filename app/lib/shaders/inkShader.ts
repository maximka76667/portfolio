/** How many inks can be on screen at once (one per hover; old ones withdraw). */
export const INK_SLOTS = 3;

/**
 * A nebula flooding a card from the point where the cursor came in (it was
 * ink once, and the flow is still ink-like: curls, veins and a torn edge).
 * In space it is lit by the card's color: gas that goes from cool to warm,
 * dark dust lanes, twinkling stars that show as the cloud reaches them, and a
 * new star where the cursor came in. Details of the original ink follow.
 *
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

  // The spread, line by line. The ink is not one shape clipped by a growing
  // circle: it is a handful of separate strands, each one calculated on its
  // own. A strand leaves the entry point in its own direction, curves and
  // wiggles by its own amounts, grows at its own speed and tapers toward its
  // tip; two branches leave each strand part of the way along and drift away
  // from it. Around every strand a soft halo widens as the ink grows, and
  // where the halos overlap they merge into the body that fills the card. The
  // vortex bends all of them, so they spiral out of the entry point.
  float farthest = length(vec2(max(origin.x, aspect - origin.x),
                               max(origin.y, 1.0 - origin.y)));
  float lines = 0.0;
  float halo = 0.0;
  float tips = 0.0;
  // The card is a box the strands bounce in. A strand that reaches a wall
  // comes back as its mirror image, which is the same as the strand carrying
  // straight on into a mirrored copy of the card. So each pixel is measured
  // against the strands from itself and from its four mirror images (across
  // the left, right, top and bottom walls). Images the strands can't reach
  // yet are skipped, which keeps the early spread cheap.
  vec2 here = uv * vec2(aspect, 1.0);
  float longest = grow * 1.35 * (farthest + 0.8);
  for (int j = 0; j < 5; j++) {
    vec2 spot = here;
    if (j == 1) spot.x = -here.x;
    else if (j == 2) spot.x = 2.0 * aspect - here.x;
    else if (j == 3) spot.y = -here.y;
    else if (j == 4) spot.y = 2.0 - here.y;
    vec2 fromOrigin = spot - origin;
    float rad = length(fromOrigin);
    if (rad > longest) continue;
    // The vortex bends the flow, here as at the real pixel.
    float spin = (2.4 + 0.5 * sin(t * 1.7)) * exp(-rad * 1.4) + t * 0.6;
    vec2 pt = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * fromOrigin;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float h0 = hash(vec2(seed.x * 31.0 + fk, seed.y * 7.0 + 1.0));
    float h1 = hash(vec2(seed.y * 29.0 + fk, seed.x * 5.0 + 2.0));
    float h2 = hash(vec2(fk * 3.7 + seed.x * 11.0, seed.y * 13.0 + 3.0));
    float h3 = hash(vec2(fk * 5.1 + seed.y * 17.0, seed.x * 19.0 + 4.0));
    float baseAngle = 6.2832 * (fk + h0 * 0.8) / 3.0;
    float curl = (h1 - 0.5) * 3.2;
    float wiggle = 0.25 + 0.35 * h2;
    float frequency = 3.0 + 6.0 * h3;
    float phase = h0 * 6.2832;
    // Each strand grows at its own speed.
    float strandFront = grow * (0.75 + 0.6 * h2) * (farthest + 0.8);
    for (int b = 0; b < 2; b++) {
      // b = 0 is the strand; 1 is the one branch that leaves it.
      float start = 0.0;
      float drift = 0.0;
      float strandLength = strandFront;
      float thin = 1.0;
      if (b > 0) {
        float hb = hash(vec2(fk * 7.3 + float(b) * 2.1 + seed.x * 3.0, seed.y * 9.0 + float(b)));
        start = 0.15 + 0.45 * hb;
        drift = (b == 1 ? 1.0 : -1.0) * (0.5 + 0.7 * hash(vec2(hb * 13.0, fk)));
        strandLength = start + (strandFront - start) * 0.75;
        thin = 0.6;
      }
      float angle = baseAngle + curl * rad
                  + wiggle * sin(rad * frequency + phase) * min(1.0, rad * 2.0)
                  + drift * max(rad - start, 0.0) * 2.2;
      vec2 e = vec2(cos(angle), sin(angle));
      // How far this point is from the strand's line, sideways; and whether
      // it is on the strand's side of the entry point at all.
      float lateral = pt.y * e.x - pt.x * e.y;
      float onSide = smoothstep(0.0, 0.35, dot(pt, e) / max(rad, 0.0001));
      // Between where the strand starts and its growing tip.
      float along = smoothstep(strandLength, strandLength - 0.3, rad) * smoothstep(start - 0.02, start + 0.1, rad);
      float taper = 1.0 - clamp(rad / max(strandLength, 0.01), 0.0, 1.0);
      float coreWidth = (0.07 + 0.1 * taper) * thin;
      float haloWidth = (0.12 + 0.5 * grow * grow) * thin * (0.4 + 0.6 * taper);
      lines = max(lines, smoothstep(coreWidth, 0.0, abs(lateral)) * along * onSide);
      halo = max(halo, smoothstep(haloWidth, 0.0, abs(lateral)) * along * onSide);
      tips = max(tips, exp(-pow((rad - strandLength) / 0.05, 2.0))
                       * smoothstep(coreWidth * 3.0, 0.0, abs(lateral))
                       * onSide * step(0.01, grow));
    }
  }
  }
  // As it finishes, whatever the strands left out is filled in, so the ink
  // ends up covering the whole card.
  float filled = smoothstep(0.5, 0.95, grow);
  float body = max(smoothstep(0.0, 0.8, halo), filled);
  // The fringe where the halos fade out: threads and droplets show there.
  float front = smoothstep(0.02, 0.25, halo) * (1.0 - smoothstep(0.25, 0.6, halo));
  float ahead = front;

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

  float density = body * (0.14 + 0.28 * billow)
                + threads * body * 0.45
                + veins * body * 0.3
                + hairs * body * 0.2
                + front * threads * 0.6
                + lines * 0.8
                + droplets * 0.95;
  density = clamp(density, 0.0, 1.0);
  // The whole ink also fades as it withdraws (fade is 1 while it spreads), so
  // the last bit of it melts away instead of vanishing in one step.
  float alpha = smoothstep(0.1, 0.8, density) * 0.94 * fade;

  // A faint highlight where the density changes quickly: the edges of every
  // vein and filament. (Without the browser feature, only the leading edge.)
  float edge = clamp(front * 0.9 + lines * 0.7, 0.0, 1.0);
#ifdef GL_OES_standard_derivatives
  edge = clamp(length(vec2(dFdx(density), dFdy(density))) * 18.0, 0.0, 1.0);
#endif

  // A nebula: gas that shifts from a cool tint to a warm glow across the
  // cloud (both made from the card's color), dark dust lanes cutting through
  // it, and glowing edges where it is thin.
  // Close to the old ink: the card's own color does the work, with only a
  // slight cool and warm lean.
  vec3 cold = uColor * 0.35;
  vec3 cool = mix(uColor, vec3(0.5, 0.6, 1.0), 0.12);
  vec3 warm = mix(uColor, vec3(0.96, 0.94, 0.9), 0.55);
  float thick = clamp(billow * 0.9 + veins * 0.5, 0.0, 1.0);
  vec3 gas = mix(cool, warm, smoothstep(0.3, 0.7, q.x));
  float lanes = smoothstep(0.55, 0.78, fbm(a * 2.0 + 9.0)) * body;
  vec3 color = mix(cold, gas, thick);
  color = mix(color, cold, lanes * 0.7);
  color += warm * (edge * 0.5 + hairs * 0.25 + droplets * 0.4);
  alpha *= 1.0 - 0.45 * lanes;

  // Stars: fixed on the card (they don't flow with the gas), twinkling, with
  // a few bigger ones that have a faint cross. They show up as the nebula
  // reaches them.
  vec2 starSpace = uv * vec2(aspect, 1.0) * 38.0 + seed * 20.0;
  vec2 starCell = floor(starSpace);
  vec2 inStar = fract(starSpace) - 0.5;
  float starRoll = hash(starCell);
  vec2 starAt = (vec2(hash(starCell + 1.7), hash(starCell + 4.3)) - 0.5) * 0.6;
  vec2 fromStar = inStar - starAt;
  float twinkle = 0.6 + 0.4 * sin(uTime * (1.5 + 3.0 * hash(starCell + 9.1)) + starRoll * 6.28);
  float small = step(0.9, starRoll) * smoothstep(0.12, 0.0, length(fromStar)) * twinkle;
  float bigStar = step(0.985, starRoll);
  float glare = bigStar * (smoothstep(0.3, 0.0, length(fromStar)) * 0.8 +
      max(0.0, 1.0 - abs(fromStar.x) * 16.0) * max(0.0, 1.0 - abs(fromStar.y) * 2.2) * 0.6 +
      max(0.0, 1.0 - abs(fromStar.y) * 16.0) * max(0.0, 1.0 - abs(fromStar.x) * 2.2) * 0.6) * twinkle;
  float reached = body;
  float stars = clamp(small + glare, 0.0, 1.0) * reached;

  // A newly born star where the cursor came in, and a glow at the growing tip
  // of every strand.
  float core = exp(-rad * 9.0) * smoothstep(0.0, 0.1, grow);

  vec3 starColor = vec3(1.0, 0.96, 0.9);
  float shine = clamp(stars + core + tips * 0.8, 0.0, 1.0);
  color = mix(color, starColor, shine);
  alpha = max(alpha, shine * fade);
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
