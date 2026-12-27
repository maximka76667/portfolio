/**
 * A disc of watercolor, painted whole by the shader: nearly round, with a
 * soft, slightly uneven edge, a darker rim where the pigment pooled as it
 * dried, a faint blotchy variation in the wash and fine grain from the paper.
 * It is used for the flying dot, the dots it rests on and the poster circle.
 *
 * Uniforms: uRes (canvas size, device px), uCss (canvas size, CSS px), uTime
 * (s), uColor and uRadius (the disc's radius, CSS px). The disc is centered on
 * the canvas and never reaches beyond uRadius, so it fits its box.
 * uExact (0 by default): 1 gives an exact circle of uRadius with a crisp edge
 * (the poster, whose letters flip color along a perfect circle).
 */
export const orbFragment = `
precision highp float;
uniform vec2 uRes;
uniform float uCss;
uniform float uTime;
uniform vec3 uColor;
uniform float uRadius;
uniform float uExact;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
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

void main() {
  float t = uTime * 0.12;
  float R = max(uRadius, 0.5);
  // Space measured in radii, centered on the disc.
  vec2 u = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y * uCss / R;
  float r = length(u);
  vec2 unit = r > 0.0001 ? u / r : vec2(1.0, 0.0);

  // A soft, slightly uneven edge that drifts very slowly.
  float lobes = (fbm(unit * 1.4 + vec2(t, -t * 0.8)) - 0.5) * 0.12;
  float ripples = (fbm(unit * 3.6 + vec2(-t, t * 1.1) + 9.0) - 0.5) * 0.06;
  float edge = r - mix(0.92 + lobes + ripples, 0.997, uExact);
  float soft = mix(max(0.05, 1.5 / R), 1.2 / R, uExact);
  float body = smoothstep(soft, -soft, edge);

  // Wash: faint blotches, darker where pigment pooled along the rim, and fine
  // grain from the paper.
  float blotch = fbm(u * 1.8 + 7.0 + t);
  float rim = smoothstep(-0.2, 0.0, edge) * body;
  float grain = noise(u * 22.0) * 0.6 + noise(u * 57.0) * 0.4;

  float alpha = body * (0.93 + 0.07 * grain);
  vec3 color = uColor * (0.96 + 0.08 * blotch);
  color = mix(color, uColor * 0.82, rim * 0.5);
  color *= 0.97 + 0.06 * grain;
  color = min(color, vec3(1.0));

  gl_FragColor = vec4(color * alpha, alpha);
}
`;
