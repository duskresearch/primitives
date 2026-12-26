// Objects and color math shared by the Color drawings.
//   1. Color, computed     NM, PAINT, INK, paint, ink, seen, planck, daylight, heat, light, dots, CONE, response, dichromat, lch    no drawing
//   2. Paint               loadedBrush, drop, dropColor, hangingDrop, bead, blot, stroke, brush, dish, swirl, grain
//   3. Light               strands, spectrum, lamp, glowOn
//   4. Paper and glass     sheet, chip, film
//   5. Things that compare phone, pixels, loupe, wheel, dial, eye
// A color that comes from mixing is always worked out here, never blended with mix(): paint() for paints, ink() for inks on paper, light() for lamps.
// Scale: a falling drop has r 60 and everything else is sized to sit beside it. Light comes from the upper left.
import { TAU, add, clamp, dist, hash, lerp, perp, phase, polar, rad, range, smooth, spread, sub, unit, upto as cut } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";

// ======== 1. Color, computed
// A spectrum is a list of 36 numbers, one for each 10 nm from 380 to 730. For a surface it is the share of light sent back, 0 to 1.
export const NM = range(36, (i) => 380 + i * 10);
export const spectrumOf = (f) => NM.map(f);
/** Reads a spectrum at any wavelength. */
export const at = (S, nm) => { const u = clamp((nm - 380) / 10, 0, 35), i = Math.min(34, Math.floor(u)); return lerp(S[i], S[i + 1], u - i); };
const rise = (x, m, s) => 1 / (1 + Math.exp(-(x - m) / s)), hill = (x, m, a, b = a) => Math.exp(-0.5 * ((x - m) / (x < m ? a : b)) ** 2);
/** What each paint sends back. look.blue, look.yellow, look.red and look.cream are these four seen in daylight. */
export const PAINT = {
  blue: spectrumOf((n) => 0.03 + 0.455 * hill(n, 452, 20, 41) + 0.119 * rise(n, 690, 14)),
  yellow: spectrumOf((n) => 0.046 + 0.494 * rise(n, 498.5, 14.3) + 0.392 * rise(n, 601, 25)),
  red: spectrumOf((n) => 0.045 + 0.66 * rise(n, 598, 11)),
  white: spectrumOf(() => 0.93),
  black: spectrumOf(() => 0.035),
};
/** Mix paints by weight, as Kubelka and Munk do for real ones: every paint in the pot goes on swallowing its own share.
 *  paint({ blue: 1, yellow: 4 }) returns a spectrum. Also takes [[spectrum, amount], ...]. */
export function paint(parts) {
  const list = Array.isArray(parts) ? parts : Object.entries(parts).map(([k, v]) => [PAINT[k], v]), sum = list.reduce((a, [, v]) => a + v, 0) || 1;
  return NM.map((_, i) => { const q = list.reduce((a, [S, v]) => a + (v * (1 - S[i]) ** 2) / (2 * S[i]), 0) / sum; return 1 + q - Math.sqrt(q * q + 2 * q); });
}
/** What each clear printing ink lets through at full strength. */
export const INK = {
  cyan: spectrumOf((n) => 0.035 + 0.8 * hill(n, 470, 75, 58) + 0.03 * rise(n, 700, 10)),
  magenta: spectrumOf((n) => 0.05 + 0.24 * hill(n, 438, 60, 30) + 0.8 * rise(n, 602, 11)),
  yellow: spectrumOf((n) => 0.05 + 0.55 * rise(n, 500, 11) + 0.33 * rise(n, 560, 40)),
};
/** Inks lying over white paper: light passes through each one going in and coming out. ink({ cyan: 1, yellow: 0.5 }) returns a spectrum. */
export const ink = (parts, under = PAINT.white) => NM.map((_, i) => under[i] * Object.entries(parts).reduce((a, [k, v]) => a * INK[k][i] ** v, 1));

/** Light given off by something this hot (Planck's law), 1 at 560 nm. Kelvin: candle 1900, bulb 2700, late Sun 3500, noon 5500, open shade 8000. */
export const planck = (T) => { const f = (n) => 1 / (n ** 5 * (Math.exp(1.4388e7 / (n * T)) - 1)), k = f(560); return NM.map((n) => f(n) / k); };
export const daylight = planck(6500);
// The standard observer of 1931, in the fit by Wyman, Sloan and Shirley (2013)
const XYZ = NM.map((n) => [1.056 * hill(n, 599.8, 37.9, 31) + 0.362 * hill(n, 442, 16, 26.7) - 0.065 * hill(n, 501.1, 20.4, 26.2), 0.821 * hill(n, 568.8, 46.9, 40.5) + 0.286 * hill(n, 530.9, 16.3, 31.1), 1.217 * hill(n, 437, 11.8, 36) + 0.681 * hill(n, 459, 26, 13.8)]);
export const xyz = (S) => { const s = [0, 0, 0]; S.forEach((v, i) => { for (let k = 0; k < 3; k++) s[k] += v * XYZ[i][k]; }); return s; };
const D65 = [0.95047, 1, 1.08883], W0 = xyz(daylight), bend = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), flat = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** Linear red, green, blue (0 to 1) to a color, and back. */
export const rgb = (c) => "#" + c.map((v) => Math.round(bend(clamp(v)) * 255).toString(16).padStart(2, "0")).join("");
export const linear = (hex) => [1, 3, 5].map((i) => flat(parseInt(hex.slice(i, i + 2), 16) / 255));
const fromXYZ = ([X, Y, Z]) => [3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z, -0.969266 * X + 1.8760108 * Y + 0.041556 * Z, 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z];
/** The color of a surface S under a light. adapt: 1 the eye has settled on that light, so white looks white. 0 a camera set for noon, so the
 *  light tints everything. seen(paint({ blue: 1, yellow: 4 })) is look.green. */
export const seen = (S, { light: L = daylight, adapt = 1, power = 1 } = {}) => {
  const w = xyz(L), x = xyz(S.map((v, i) => v * L[i])), k = W0[1] / w[1], raw = (q) => fromXYZ(q.map((v, i) => D65[i] * lerp((v * k) / W0[i], v / w[i], adapt))), top = adapt < 1 ? Math.max(1, ...raw(w)) : 1;
  return rgb(raw(x).map((v) => (v * power) / top));
};
/** Hot metal in a dark room. T in kelvin: dull red near 850, orange near 1200, yellow near 1500, almost white by 2000. */
export const heat = (T) => { const c = fromXYZ(xyz(planck(T)).map((v, i) => (v / W0[i]) * D65[i])), top = Math.max(...c), k = 0.5 * Math.exp((T - 1000) / 230), q = [1, 0.93, 0.8]; return rgb(c.map((v, i) => q[i] ** (900 / T) * (1 - Math.exp(-Math.max(0.006, v / top + [0, 0.004, 0.012][i] * (T / 1000) ** 3) * k - 0.012)))); };

/** Three lamps, each 0 to 1, added the way light adds. light(1, 1, 0) is yellow, light(1, 1, 1) is white. */
const LAMPS = [[0.9, 0.05, 0.035], [0.06, 0.8, 0.09], [0.035, 0.12, 0.83]];
export const light = (r, g, b) => rgb([0, 1, 2].map((i) => r * LAMPS[0][i] + g * LAMPS[1][i] + b * LAMPS[2][i]));
/** How brightly the red, green and blue dots of a screen must shine to show a color: [r, g, b], 0 to 1. */
export const dots = (() => {
  const [[a, d, g], [b, e, h], [c, f, i]] = LAMPS, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return (hex) => { const [x, y, z] = linear(hex); return [(x * (e * i - f * h) - b * (y * i - f * z) + c * (y * h - e * z)) / D, (a * (y * i - f * z) - x * (d * i - f * g) + c * (d * z - y * g)) / D, (a * (e * z - y * h) - b * (d * z - y * g) + x * (d * h - e * g)) / D].map((v) => clamp(v)); };
})();

/** How strongly each kind of cone answers to each wavelength, 0 to 1. CONE.long and CONE.middle overlap almost completely. */
export const CONE = (() => { const row = (a, b, c) => { const S = XYZ.map(([x, y, z]) => Math.max(0, a * x + b * y + c * z)), m = Math.max(...S); return S.map((v) => v / m); }; return { long: row(0.38971, 0.68898, -0.07868), middle: row(-0.22981, 1.1834, 0.04641), short: row(0, 0, 1) }; })();
/** What the three cones report for light arriving at the eye: [long, middle, short]. White daylight gives [1, 1, 1]. */
export const response = (S) => ["long", "middle", "short"].map((k) => { const sum = (L) => L.reduce((a, v, i) => a + v * CONE[k][i], 0); return sum(S) / sum(daylight); });
/** A color as someone without one kind of cone sees it (Viénot, Brettel and Mollon, 1999). kind: "middle" (the most common) or "long". k fades it in. */
export const dichromat = (hex, kind = "middle", k = 1) => { const [r, g, b] = linear(hex), p = kind === "long" ? [0.11238, 0.88762, 0.00401] : [0.29275, 0.70725, -0.02234], y = p[0] * r + p[1] * g; return rgb([lerp(r, y, k), lerp(g, y, k), lerp(b, p[2] * (r - g) + b, k)]); };

/** Lightness 0 to 1, chroma 0 to about 0.3, hue in degrees (OKLCH). Chroma is eased back until the color can be printed. */
export const lch = (L, C, h) => {
  const to = (c) => { const a = c * Math.cos(rad(h)), b = c * Math.sin(rad(h)), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; }, ok = (c) => to(c).every((v) => v > -0.002 && v < 1.002);
  if (ok(C)) return rgb(to(C)); let a = 0, b = C; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m; } return rgb(to(a));
};

// ======== 2. Paint
// The shape of a drop hanging from a tip: the Young-Laplace equation, stepped up from the bottom until the neck opens again.
const pendants = new Map();
function pendant(b) {
  const key = Math.round(b * 200) / 200; let P = pendants.get(key); if (P) return P;
  let x = 1e-4, z = 0, f = 0, neck = 0, belly = [0, 0]; const pts = [[0, 0]];
  for (let i = 0; i < 9000; i++) { f += (2 / key - z - (x > 1e-3 ? Math.sin(f) / x : 1 / key)) * 0.002; x += Math.cos(f) * 0.002; z += Math.sin(f) * 0.002; if (!neck && x > belly[0]) belly = [x, z]; if (f > Math.PI / 2) neck = 1; else if (neck === 1) neck = x; if (neck > 0 && neck !== 1) { pts.push([x, z]); break; } if (i % 24 === 0) pts.push([x, z]); if (x <= 0 || z > 4) break; }
  P = { pts: pts.map(([a, c]) => [a / belly[0], (c - belly[1]) / belly[0]]), top: (pts.at(-1)[1] - belly[1]) / belly[0] }; pendants.set(key, P); return P;
}
/** Outline of a drop whose round part has radius r around 0,0. tail 0 is round, 1 is drawn out to a point above. */
export const dropShape = (r, tail = 0) => { const m = 1.35 * tail, top = Math.max(...range(60, (i) => { const u = (i / 60) * Math.PI; return Math.sin(u) * Math.sin(u / 2) ** m; })); return range(97, (i) => { const u = (i / 96) * TAU, c = Math.max(0, Math.cos(u)); return [(r * Math.sin(u) * Math.abs(Math.sin(u / 2)) ** m) / top, -r * Math.cos(u) - r * 1.25 * tail * c ** 1.7]; }); };
// The surface of wet paint: body, a dark side that follows the outline, light thrown back up from the page, and a reflected window with four panes.
const PANES = [[-57, -37], [-34, -13]], ROWS = [[2, 17], [19.5, 35]], inPane = (v, list) => list.some(([a, b]) => v > a && v < b);
const pane = (c, r, az, el) => { const x = Math.cos(rad(el)) * Math.sin(rad(az)), y = Math.sin(rad(el)), z = Math.cos(rad(el)) * Math.cos(rad(az)), t = rad(27); return [c[0] + r * x, c[1] - r * (y * Math.cos(t) + z * Math.sin(t))]; };
/** The window that every wet drop reflects. */
function windowOn(g, c, r, color, tail = 0, shine = 1) {
  const look = g.look, o = add(c, [r * 0.2 * tail, r * 0.2 * tail]), k = r * (1 - 0.18 * tail);
  for (const [a0, a1] of PANES) for (const [e0, e1] of ROWS) g.poly([...range(7, (i) => pane(o, k, lerp(a0, a1, i / 6), e1)), ...range(7, (i) => pane(o, k, a1, lerp(e1, e0, i / 6))), ...range(7, (i) => pane(o, k, lerp(a1, a0, i / 6), e0)), ...range(7, (i) => pane(o, k, a0, lerp(e0, e1, i / 6)))], { fill: g.linear(pane(o, k, -57, 35), pane(o, k, -13, 2), [[0, look.cream], [1, mix(color, look.cream, 0.7)]]), alpha: 0.94 * shine });
}
function gloss(g, shape, c, r, color, { shine = 1, edge = g.look.edge, width = 1.2, tail = 0, open = false } = {}) {
  const look = g.look, dark = shade(color, -0.55), move = (k, dx, dy) => shape.map(([x, y]) => [c[0] + (x - c[0]) * k + dx * r, c[1] + (y - c[1]) * k + dy * r]).reverse();
  g.poly(shape, { fill: color });
  g.with({ clip: shape }, () => {
    g.circle(c, r * 1.3, { fill: g.radial(add(c, [-r * 0.3, -r * 0.28]), r * 1.05, [[0, alpha(shade(color, 0.3), 0.95)], [0.45, alpha(shade(color, 0.14), 0.55)], [1, alpha(color, 0)]]) });
    for (let i = 1; i <= 15; i++) g.poly([shape, move(1 - i * 0.007, -0.028 * i, -0.025 * i)], { fill: dark, alpha: 0.066, rule: "evenodd" });
    // a thin crescent low on the dark side
    g.with({ clip: range(60, (i) => polar(r * 0.92, (i / 60) * TAU, c)) }, () => g.poly([range(60, (i) => polar(r * 3, (i / 60) * TAU, c)), range(60, (i) => polar(r * 0.91, (-i / 60) * TAU, add(c, [-r * 0.055, -r * 0.06])))], { fill: g.linear(add(c, [-r * 0.3, r * 0.8]), add(c, [r * 0.95, -r * 0.1]), [[0, alpha(look.cream, 0)], [0.45, alpha(mix(color, look.cream, 0.75), 0.5 * shine)], [1, alpha(look.cream, 0)]]), rule: "evenodd" }));
    windowOn(g, c, r, color, tail, shine);
  });
  if (edge) open ? g.line(shape, { stroke: edge, width }) : g.poly(shape, { stroke: edge, width });
  return g;
}
/** A drop of wet paint in the air. { at, r = 60, color, tail 0-1 (1 has only now let go), squash [x, y], rot, shine } */
export function drop(g, look, { at: p, r = 60, color = look.blue, tail = 0, squash = [1, 1], rot = 0, alpha: a, shine, width }) {
  return g.with({ at: p, rot, scale: squash, alpha: a }, () => gloss(g, dropShape(r, tail), [0, 0], r, color, { shine, width, tail }));
}
/** The same drop as a picture, one point at a time: the color at x, y. For a screen or a printer that has to build it out of dots. */
export function dropColor(look, x, y, { at: c, r = 60, color = look.blue, back = look.ground }) {
  const a = (x - c[0]) / r, b = (y - c[1]) / r, m = a * a + b * b; if (m > 1) return back;
  const z = Math.sqrt(1 - m), t = rad(27), Y = -b * Math.cos(t) - z * Math.sin(t), Z = -b * Math.sin(t) + z * Math.cos(t), el = Math.asin(clamp(Y, -1, 1)) * 57.3, az = Math.atan2(a, Z) * 57.3;
  return inPane(az, PANES) && inPane(el, ROWS) ? look.cream : shade(color, Math.round(clamp(0.12 - 0.5 * clamp((a * 0.72 + b * 0.66 - 0.25) * 1.35) ** 1.4 + 0.12 * clamp(0.5 - Math.hypot(a + 0.3, b + 0.28)), -0.5, 0.2) * 24) / 24);
}
/** A drop still hanging. `at` is the middle of its round part. swell 0 to 1 takes it from held to about to fall. Its neck is left open so it runs into the brush it
 *  hangs from: neckOf(r, swell) says how far above `at` the neck ends (rise) and half its width there (half). */
export function hangingDrop(g, look, { at: p, r = 60, color = look.blue, swell = 0.5, shine, width }) {
  const P = pendant(lerp(0.66, 0.5, swell)), side = P.pts.map(([x, z]) => [p[0] + x * r, p[1] - z * r]), shape = [...side].reverse().concat(side.map(([x, y]) => [2 * p[0] - x, y]));
  gloss(g, shape, p, r, color, { shine, width, open: true }); return { y: p[1] - P.top * r, half: P.pts.at(-1)[0] * r };
}
export const neckOf = (r, swell) => { const P = pendant(lerp(0.66, 0.5, swell)); return { rise: P.top * r, half: P.pts.at(-1)[0] * r }; };

/** A drop that has landed, seen from the side. at: the middle of its foot. w: half its width. h: its height. clear 0-1 lets the reader see in. */
export const beadShape = (p, w, h) => range(65, (i) => { const u = Math.PI * (i / 64), c = Math.cos(u), s = Math.sin(u); return [p[0] - Math.sign(c) * Math.abs(c) ** 0.86 * w, p[1] - h * s ** 0.62]; });
export function bead(g, look, { at: p, w, h, color = look.green, clear = 0, shine = 1, width = 1.2 }) {
  const shape = beadShape(p, w, h), a = 1 - clear;
  g.with({ alpha: a }, () => {
    g.poly(shape, { fill: g.linear([p[0] - w * 0.5, p[1] - h], [p[0] + w * 0.4, p[1]], [[0, shade(color, 0.16)], [0.4, color], [1, shade(color, -0.32)]]) });
    g.with({ clip: shape }, () => {
      const top = beadShape([p[0], p[1]], w * 0.93, h * 0.9), run = (i0, i1) => top.slice(i0, i1); g.line(run(9, 26), { stroke: look.cream, thick: h * 0.075, alpha: 0.9 * shine }).line(run(28, 31), { stroke: look.cream, thick: h * 0.07, alpha: 0.75 * shine });
      g.line(beadShape(p, w * 0.95, h * 0.9).slice(46, 61), { stroke: mix(color, look.cream, 0.5), thick: h * 0.05, alpha: 0.45 * shine });
    });
  });
  return g.poly(shape, { stroke: look.edge, width });
}

/** Paint that has landed, seen from above. { at, r, color, seed, rough (how uneven the rim is), bits (small drops thrown out), wet 0-1 } */
export const blotShape = (p, r, seed = 0, rough = 0.035) => range(120, (i) => { const u = (i / 120) * TAU, k = 1 + rough * (Math.sin(u * 2 + seed) * 0.5 + Math.sin(u * 3 + seed * 2.3) * 0.45 + Math.sin(u * 5 + seed * 4.1) * 0.16); return polar(r * k, u, p); });
export function blot(g, look, { at: p, r, color = look.green, seed = 1, rough = 0.035, bits = 0, wet = 1, edge = look.edge, width = 1, alpha: a }) {
  const shape = blotShape(p, r, seed, rough);
  return g.with({ alpha: a }, () => {
    for (let i = 0; i < bits; i++) { const q = polar(r * (1.18 + 0.5 * hash(i, seed + 3)), TAU * hash(i, seed + 4), p), s = r * (0.025 + 0.055 * hash(i, seed + 5) ** 2); g.circle(q, s, { fill: color, stroke: edge, width: width * 0.8 }); }
    if (wet > 0) g.poly(shape.map((q) => add(q, [r * 0.035, r * 0.045])), { fill: look.shadow, alpha: 0.25 * wet });
    g.poly(shape, { fill: color });
    if (wet > 0) g.with({ clip: shape, alpha: wet }, () => {
      g.poly([shape, blotShape(add(p, [-r * 0.05, -r * 0.06]), r * 0.95, seed, rough)], { fill: shade(color, -0.36), rule: "evenodd", alpha: 0.55 });
      g.poly([shape, blotShape(add(p, [r * 0.035, r * 0.04]), r * 0.97, seed, rough)], { fill: shade(color, 0.5), rule: "evenodd", alpha: 0.5 });
      const rim = blotShape(p, r * 0.84, seed, rough); g.line(rim.slice(62, 82), { stroke: look.cream, thick: r * 0.055, alpha: 0.9 }).line(rim.slice(85, 88), { stroke: look.cream, thick: r * 0.05, alpha: 0.8 });
    });
    if (edge) g.poly(shape, { stroke: edge, width });
  });
}

/** A brush stroke along pts, made of separate hairs. { pts, width, color, upto 0-1 (how much is painted), dry 0-1 (streaks), seed, tone (how much the hairs differ) } */
export function stroke(g, look, { pts, width, color = look.blue, upto = 1, dry = 0.35, seed = 1, tone = 0.09, alpha: a }) {
  if (upto <= 0.004) return g;
  const n = 34, len = pts.length, lay = pts.map((p, i) => perp(unit(sub(pts[Math.min(len - 1, i + 1)], pts[Math.max(0, i - 1)]))));
  return g.with({ alpha: a }, () => { for (let j = 0; j < n; j++) {
    const k = ((j * 13) % n), o = ((k + 0.5) / n - 0.5) * 2, rim = Math.sqrt(1 - Math.min(1, Math.abs(o)) ** 2.6), s0 = 0.035 * (1 - rim) + 0.022 * hash(k, seed), s1 = 1 - 0.05 * (1 - rim) - 0.11 * dry * hash(k, seed + 1) ** 1.5, i0 = Math.floor(s0 * (len - 1)), i1 = Math.floor(Math.min(s1, upto) * (len - 1)); if (i1 - i0 < 1) continue;
    const hair = (from, to) => pts.slice(from, to + 1).map((p, i) => add(p, lay[from + i], o * width * 0.5 * (1 + 0.02 * Math.sin((from + i) * 0.11 + k)))), c = shade(color, tone * spread(k, seed + 2));
    g.line(hair(i0, i1), { stroke: c, thick: (width / n) * 1.9, cap: "round" });
    if (dry && hash(k, seed + 6) < dry * 0.5) { const m = Math.floor(lerp(i0, i1, 0.55 + 0.4 * hash(k, seed + 7))); g.line(hair(m, Math.min(i1, m + Math.floor(len * 0.2))), { stroke: shade(color, 0.3), thick: width / n * 0.4, alpha: 0.5 }); }
  } });
}

const hairWidth = (y, full) => { const t = clamp(-y / 150), wide = lerp(25, 31, full); return t < 0.62 ? wide * Math.sin((t / 0.62) * (Math.PI / 2)) ** lerp(0.78, 0.66, full) : lerp(wide, 22, smooth((t - 0.62) / 0.38)); };
/** A loaded brush with a drop about to fall from it. The two join where the hair is as wide as the neck. { at (the drop's middle), r, color, swell 0-1, angle, scale }
 *  Returns { tip }: hand it to brush() when the drop lets go, and to drop() with tail 1. */
export function loadedBrush(g, look, { at: p, r = 60, color = look.blue, swell = 0.7, angle = 10, scale = 1.4, alpha: a }) {
  const n = neckOf(r, swell); let y0 = 0; while (hairWidth(y0, 1) * scale < n.half && y0 > -80) y0 -= 0.5;
  const k = rad(angle), S = Math.sin(k), C = Math.cos(k), tip = [p[0] + y0 * scale * S, p[1] - n.rise - y0 * scale * C], top = p[1] - n.rise, hair = (y, q) => { const x = hairWidth(y, 1) * scale * q; return [tip[0] + x * C - y * scale * S, tip[1] + x * S + y * scale * C]; };
  const P = pendant(lerp(0.66, 0.5, swell)).pts.map(([x, z]) => [x * r, p[1] - z * r]).reverse(), low = P.findIndex(([, y]) => y > p[1] - r * 0.6);
  // hair and neck are one skin: join the two edges, then relax the corner between them
  const skin = (q) => { let l = [...range(24, (i) => hair(lerp(-82, y0, i / 24), q)), ...range(25, (i) => { const [x, y] = P[Math.round((i / 24) * low)]; return [p[0] + x * q, y]; })]; for (let m = 0; m < 14; m++) l = l.map((v, i) => (i < 4 || i > l.length - 5 ? v : [(l[i - 1][0] + 2 * v[0] + l[i + 1][0]) / 4, (l[i - 1][1] + 2 * v[1] + l[i + 1][1]) / 4])); return l; };
  g.with({ alpha: a }, () => {
    brush(g, look, { tip, angle, load: color, scale, glint: false }); hangingDrop(g, look, { at: p, r, color, swell });
    const L = skin(-1), R = skin(1), y1 = lerp(top, Math.min(L[0][1], R[0][1]), 0.7), y2 = P[low][1], f = (top - y1) / (y2 - y1), w = 31 * scale;
    // the paint in the neck: plain color that fades out both ways, then its light side and its dark side, so nothing shows where hair turns into drop
    const glow = (x, rx, c) => g.with({ at: [p[0] + x, top], scale: [rx, y2 - top] }, () => g.circle([0, 0], 1, { fill: g.radial([0, 0], 1, range(9, (i) => [i / 8, alpha(c, 0.92 * (1 - smooth(i / 8)))])) }));
    g.with({ clip: [...L, ...[...R].reverse()] }, () => { g.rect(p[0] - r * 2, y1, r * 4, y2 - y1, { fill: g.linear([0, y1], [0, y2], [...range(7, (i) => [f * (i / 6), alpha(color, smooth(i / 6))]), ...range(8, (i) => [lerp(f + 0.03, 1, i / 7), alpha(color, 1 - smooth(i / 7))])]) }); glow(-w * 0.52, w * 0.62, shade(color, 0.2)); glow(w * 0.92, w * 0.95, shade(color, -0.42)); });
    windowOn(g, p, r, color); g.line([L, R], { stroke: look.edge, width: 1.2 });
    // one long light runs down the hair and thins out in the neck
    const lit = L.slice(3, 38).map((v, i) => [lerp(v[0], R[i + 3][0], 0.27), lerp(v[1], R[i + 3][1], 0.27)]), fat = (i) => 2.7 * scale * Math.sin(Math.PI * (i / 34) ** 0.7) ** 0.75;
    g.poly([...lit.map((v, i) => [v[0] - fat(i), v[1]]), ...lit.map((v, i) => [v[0] + fat(i), v[1]]).reverse()], { fill: look.cream, alpha: 0.88 });
  });
  return { tip };
}
/** A round brush. { tip, angle (degrees the handle leans from straight up, positive to the right), load (color of the paint on it, or null),
 *  full 0-1 (how fat with paint), press 0-1 with drag -1 or 1 (hairs bent by a stroke going right or left), scale }. At scale 1 the hair is 150 long and 60 wide. */
export function brush(g, look, { tip, angle = 20, load = look.blue, full = 1, press = 0, drag = 1, scale = 1, long = 900, glint = true, alpha: a }) {
  const H = 150, wide = lerp(25, 31, full), hair = mix(look.wood, look.cream, 0.52), R = (y) => hairWidth(y, full) * (1 + press * 0.5 * clamp((H + y) / H));
  // pressed hairs bend away from the way the brush is going, more and more toward the tip
  const mid = [[0, -H, 0]]; for (let i = 1; i <= 50; i++) { const [x, y] = mid[i - 1], u = drag * press * 1.5 * (i / 50) ** 1.6; mid.push([x - (Math.sin(u) * H) / 50, y + (Math.cos(u) * H) / 50, u]); }
  const P = (y, x) => { const i = clamp(((H + y) / H) * 50, 0, 49.999), j = Math.floor(i), f = i - j, a = mid[j], b = mid[j + 1], u = lerp(a[2], b[2], f); return [lerp(a[0], b[0], f) + x * Math.cos(u), lerp(a[1], b[1], f) + x * Math.sin(u)]; }, S = (y, k) => P(y, k * R(y)), end = mid[50];
  const ys = range(40, (i) => (-H * i) / 39), body = [...ys.map((y) => S(y, -1)), ...[...ys].reverse().map((y) => S(y, 1))];
  const tube = (r, c) => g.linear([-r, 0], [r, 0], [[0, shade(c, -0.12)], [0.2, shade(c, 0.34)], [0.34, shade(c, 0.5)], [0.5, c], [1, shade(c, -0.46)]]);
  return g.with({ at: tip, rot: rad(angle), scale, alpha: a }, () => g.with({ at: [-end[0], -end[1]] }, () => {
    // handle: thick just above the metal, then a long taper
    const top = -H - 96, h = (y) => { const u = clamp((top - y) / long); return 19 + 10 * Math.sin(Math.min(1, u * 5.5) * Math.PI * 0.5) - 21 * u ** 0.8; }, hy = range(50, (i) => top - (long * i) / 49), stick = [...hy.map((y) => [-h(y), y]), ...[...hy].reverse().map((y) => [h(y), y])];
    g.poly(stick, { fill: tube(29, look.wood), stroke: look.edge, width: 1.1 }).line(hy.slice(2, 40).map((y) => [-h(y) * 0.42, y]), { stroke: look.cream, thick: 2.6, alpha: 0.5 });
    g.line([[-h(top - 30), top - 30], [h(top - 30), top - 30]], { stroke: look.yellow, thick: 4, cap: "butt" }).type("12", [0, top - 62], 21, { fill: mix(look.wood, look.cream, 0.8), weight: 500 });
    // hair
    g.poly(body, { fill: tube(30, hair), stroke: look.edge, width: 1.1 });
    const lines = (c, al, n, y0, y1, seed) => g.line(range(n, (i) => { const k = ((i + 0.5) / n) * 1.8 - 0.9, e = lerp(y0, y1, 0.75 + 0.25 * hash(i, seed)); return range(12, (j) => S(lerp(y0, e, j / 11), k)); }), { stroke: c, width: 0.9, alpha: al });
    g.with({ clip: body }, () => {
      lines(shade(hair, -0.45), 0.5, 15, -H, -10, 1);
      if (load) {
        const rim = (k) => -lerp(74, 122, full) - 9 * Math.sin(k * 7) - 7 * Math.sin(k * 17 + 1), ks = range(25, (i) => -1.25 + (2.5 * i) / 24);
        g.poly([...ks.map((k) => S(rim(k), k)), P(-50, 80), P(0, 80), add(P(0, 0), [0, 30]), P(0, -80), P(-50, -80)], { fill: g.linear(P(-62, -wide * 1.1), P(-62, wide * 1.1), [[0, shade(load, -0.06)], [0.24, shade(load, 0.2)], [0.5, load], [1, shade(load, -0.42)]]) });
        g.line(ks.map((k) => S(rim(k), k)), { stroke: shade(load, 0.35), width: 1.4, alpha: 0.8 }); lines(shade(load, -0.5), 0.42, 13, -100, -12, 5); lines(shade(load, 0.4), 0.4, 7, -96, -30, 9);
        if (glint) g.line(range(16, (i) => S(-26 - i * 4.2, -0.5)), { stroke: look.cream, thick: 5, alpha: 0.85 });
      }
    });
    // the metal sleeve, crimped twice
    g.poly([[-22, -H + 4], [-20.5, top], [20.5, top], [22, -H + 4]], { fill: tube(22, look.steel), stroke: look.edge, width: 1.1 });
    for (const y of [-H - 18, -H - 28, top + 14]) { const q = 21.8 - (1.5 * (-H + 4 - y)) / 100; g.line([[-q, y], [q, y]], { stroke: shade(look.steel, -0.5), width: 1.1 }).line([[-q, y - 2.4], [q, y - 2.4]], { stroke: shade(look.steel, 0.6), width: 1.1, alpha: 0.9 }); }
  }));
}

// Stirring: paint turns fast in the middle and slowly at the rim, so a round drop is wound into a long thin arm.
const wind = (q, turns, core = 0.5) => { const m = Math.hypot(q[0], q[1]), x = (m / core) ** 2, a = TAU * turns * (x < 1e-4 ? 1 : (1 - Math.exp(-x)) / x), c = Math.cos(a), s = Math.sin(a); return [q[0] * c - q[1] * s, q[0] * s + q[1] * c]; };
/** The surface of a pot of paint, drawn flat around 0,0. One drop of a goes into b and is stirred.
 *  { r, a = "blue", b = "yellow" (names in PAINT, or spectra), share (how much of a), size (the drop's radius, r is 1), off (how far from the middle), turns, blend 0-1 (1 is fully mixed),
 *  splash 0-1 (a smaller drop on the far side) } */
export function swirl(g, look, { r, a = "blue", b = "yellow", share = 0.2, size = 0.34, off = 0.42, turns = 0, blend = 0, splash = 1 }) {
  const A = PAINT[a] ?? a, B = PAINT[b] ?? b, tone = (k) => seen(paint([[A, lerp(k, share, blend)], [B, 1 - lerp(k, share, blend)]])), n = Math.round(160 + 260 * turns);
  g.circle([0, 0], r, { fill: tone(0) });
  if (size <= 0) return g;
  const arm = (k, cx = off, cy = 0, m = 1) => range(n, (i) => { const u = (i / n) * TAU, q = wind([cx + size * m * k * Math.cos(u), cy + size * m * k * Math.sin(u)], turns); return [q[0] * r, q[1] * r]; });
  g.with({ clip: range(90, (i) => polar(r, (i / 90) * TAU)) }, () => {
    const soft = clamp(turns * 1.4);
    for (const [k, c] of [[1 + 0.42 * soft, 0.035], [1 + 0.26 * soft, 0.08], [1 + 0.1 * soft, 0.17], [1 - 0.08 * soft, 0.36], [1 - 0.24 * soft, 0.66], [1 - 0.42 * soft, 1]]) { if (soft < 0.02 && c < 1) continue; g.poly(arm(k), { fill: tone(c) }); if (splash > 0.02) g.poly(arm(k * 0.34 * splash, -off * 0.95, off * 0.55), { fill: tone(c) }); }
    // the ridges of wet paint catch the light
    if (turns > 0.1) g.line([arm(0.5), arm(1.2)].map((l) => [...l, l[0]]), { stroke: look.cream, width: 1.1, alpha: 0.32 * (1 - blend * 0.75) });
  });
  return g;
}
/** A shallow white enamel dish with a dark rim, in a space. { at, r, h, level 0-1, color, top: (g, R) => {...} draws on the paint around 0,0 with R its radius } */
export function dish(w, look, { at: p = [0, 0, 0], r = 200, h = 62, level = 0.6, color = look.yellow, rim: rimColor = mix(look.night, look.blue, 0.3), top }) {
  const { g } = w, [x, y, z] = p, wall = (t) => lerp(0.66, 0.955, Math.sin(clamp(t) * 1.45) / Math.sin(1.45)) * r, ringAt = (R, k, n = 96) => range(n, (i) => w.p([x + R * Math.cos((i / n) * TAU), y + R * Math.sin((i / n) * TAU), z + k]));
  w.shadow([x + r * 0.16, y - r * 0.14, z], r * 1.16, r * 1.16, 0.42);
  w.lathe({ at: p, profile: [[r * 0.6, 0], [r * 0.62, h * 0.1], ...range(8, (i) => [wall((i + 1) / 9) + r * 0.035, h * lerp(0.12, 0.93, i / 7)]), [r, h]], color: look.cream, inside: shade(look.cream, -0.08), open: true, n: 72, gloss: 0.12, layer: 1 });
  w.paint(p, () => {
    const R = wall(level), rim = ringAt(r * 0.955, h), inner = ringAt(R, h * level);
    g.with({ clip: rim }, () => {
      g.poly(rim, { fill: g.linear(w.p([x - r, y + r * 0.4, z + h]), w.p([x + r, y - r * 0.4, z + h]), [[0, shade(look.cream, -0.24)], [0.5, shade(look.cream, -0.06)], [1, look.cream]]) }).poly(inner, { fill: color });
      const a = w.p([x, y, z + h * level]), b = w.p([x + 1, y, z + h * level]), c = w.p([x, y - 1, z + h * level]), m = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]], px = g.px, area = Math.abs(m[0] * m[3] - m[1] * m[2]);
      if (area > 1e-3) { g.ctx.save(); g.ctx.transform(...m, a[0], a[1]); g.px = px / Math.sqrt(area); top?.(g, R);
        // the rim's shadow on the paint, and the sky in it
        g.with({ clip: range(90, (i) => polar(R, (i / 90) * TAU)) }, () => { g.poly([range(90, (i) => polar(R * 1.1, (i / 90) * TAU)), range(90, (i) => polar(R * 0.985, (i / 90) * TAU, [R * 0.05, R * 0.06])).reverse()], { fill: look.shadow, rule: "evenodd", alpha: 0.3 }); g.line(range(30, (i) => polar(R * 0.88, rad(196 + i * 2))), { stroke: look.cream, thick: R * 0.026, alpha: 0.8 }).line(range(6, (i) => polar(R * 0.88, rad(262 + i * 2))), { stroke: look.cream, thick: R * 0.024, alpha: 0.7 }); });
        g.ctx.restore(); g.px = px; }
      g.poly(inner, { stroke: look.edge, width: 0.9, alpha: 0.6 });
    });
    g.poly([ringAt(r, h), rim], { fill: rimColor, stroke: look.edge, width: 1, rule: "evenodd" }).line(ringAt(r * 0.985, h).slice(34, 62), { stroke: shade(rimColor, 0.7), thick: r * 0.01, alpha: 0.7 });
  }, { layer: 2 });
  return w;
}

/** One grain of pigment, broken like a crystal. { at, r, color, seed, rot, shape (your own outline instead, clockwise) } */
export function grain(g, look, { at: p, r, color, seed = 0, rot = 0, alpha: a = 1, width = 1, shape }) {
  const pts = shape ?? grainShape(p, r, seed, rot), n = pts.length, top = add(p, [r * 0.16 * spread(seed, 3) - r * 0.1, r * 0.16 * spread(seed, 4) - r * 0.12]), inner = pts.map((q, i) => add(top, sub(q, top), 0.46 + 0.12 * hash(i, seed + 9)));
  return g.with({ alpha: a }, () => {
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, m = unit(sub([(pts[i][0] + pts[j][0]) / 2, (pts[i][1] + pts[j][1]) / 2], p)), c = shade(color, -0.1 - 0.3 * (m[0] * 0.55 + m[1] * 0.83) + 0.06 * spread(i, seed)); g.poly([pts[i], pts[j], inner[j], inner[i]], { fill: c, stroke: c, width: 0.6 }); }
    g.poly(inner, { fill: shade(color, 0.14) }).line(inner.map((q, i) => [q, pts[i]]), { stroke: shade(color, 0.4), width: 0.8, alpha: 0.55 }).poly(inner, { stroke: shade(color, 0.42), width: 0.9, alpha: 0.7 }).poly(pts, { stroke: look.edge, width });
  });
}
export const grainShape = (p, r, seed = 0, rot = 0) => { const n = 6 + Math.floor(hash(seed, 1) * 3); return range(n, (i) => polar(r * (0.82 + 0.3 * hash(i, seed + 5)), rot + ((i + 0.34 * spread(i, seed + 6)) / n) * TAU, p)); };

// ======== 3. Light
/** The six strands that stand for white light: red, orange, yellow, green, blue, violet, in nanometers. */
export const STRANDS = [650, 606, 580, 527, 465, 425];
/** Light as strands of color side by side, one for each wavelength. All six together are white light.
 *  { pts (the middle of the ribbon), nms, gap, thick, reach: (nm) => 0-1 (how far each one gets, so a strand can stop where it is swallowed), arrow, from 0-1 } */
export function strands(g, look, { pts, nms = STRANDS, gap = 5, thick = 3.4, reach = () => 1, arrow = false, alpha: a = 1, width = 0, stop = false }) {
  const lay = pts.map((p, i) => { const u = i ? unit(sub(p, pts[i - 1])) : null, v = i < pts.length - 1 ? unit(sub(pts[i + 1], p)) : null, d = unit(add(u ?? v, v ?? u)), n = perp(d), k = u && v ? 1 / Math.max(0.35, (perp(u)[0] * n[0] + perp(u)[1] * n[1])) : 1; return [n[0] * k, n[1] * k]; });
  nms.forEach((nm, i) => {
    const o = (i - (nms.length - 1) / 2) * gap, line = pts.map((p, j) => add(p, lay[j], o)), t = clamp(reach(nm)); if (t <= 0) return; const part = cut(line, t), c = wavelength(nm), e = part.at(-1);
    if (width) g.line(part, { stroke: look.edge, thick: thick + 2 * width * g.px, alpha: a, cap: "butt", join: "miter" });
    g.line(part, { stroke: c, thick, alpha: a, cap: "butt", join: "miter" });
    if (stop && t < 1) g.circle(e, thick * 0.95, { fill: c, alpha: a });
    if (arrow && t >= 1) { const d = unit(sub(e, part.at(-2))), n = perp(d), h = thick * 3; g.poly([add(e, d, h * 0.9), add(e, n, h * 0.52), add(e, n, -h * 0.52)], { fill: c, alpha: a }); }
  });
  return g;
}
/** A spectrum as a row of colored slats whose heights are the numbers. { at (its lower left corner), w, h, value: a spectrum or (nm) => 0-1, from, to, n, bare (no outline) }
 *  Use slatAt(box, nm, v) to put a grip or a curve on it. */
export const slatAt = ({ at: p, w, h, from = 400, to = 700 }, nm, v = 1) => [p[0] + ((nm - from) / (to - from)) * w, p[1] - v * h];
export function spectrum(g, look, { at: p, w, h, value, from = 400, to = 700, n = 30, bare = false, alpha: a, dim = 0 }) {
  const f = typeof value === "function" ? value : (nm) => at(value, nm), s = w / n;
  return g.with({ alpha: a }, () => {
    for (let i = 0; i < n; i++) { const nm = lerp(from, to, (i + 0.5) / n), v = Math.max(0, f(nm)) * h, c = mix(wavelength(nm), look.ground, dim), x = p[0] + i * s; if (v < 0.4 * g.px) continue; g.rect(x + s * 0.06, p[1] - v, s * 0.88, v, { fill: c }).rect(x + s * 0.06, p[1] - v, s * 0.26, v, { fill: shade(c, 0.3), alpha: 0.5 }).rect(x + s * 0.06, p[1] - v, s * 0.88, Math.min(v, s * 0.2), { fill: shade(c, 0.55) }); if (!bare) g.rect(x + s * 0.06, p[1] - v, s * 0.88, v, { stroke: look.edge, width: 0.8 }); }
    g.line([[p[0] - s * 0.4, p[1]], [p[0] + w + s * 0.4, p[1]]], { stroke: look.edge, width: 1.3 });
  });
}
/** Adds light on a dark flood. The engine's glow only adds on dark papers, so use this one here. */
export const glowOn = (g, p, r, color, k = 0.6) => (r <= 0 || k <= 0 ? g : g.circle(p, r, { fill: g.radial(p, r, [[0, alpha(color, k)], [0.35, alpha(color, k * 0.42)], [0.7, alpha(color, k * 0.1)], [1, alpha(color, 0)]]), blend: "screen" }));
/** A lamp with a metal shade, seen from the side. { at (the middle of its mouth), angle (degrees, where it points: 90 is straight down, 0 is right), r, shell,
 *  on (the color of its light, or null) }. Returns { left, right, dir }: the two ends of its mouth and the way it points, to draw a beam from. */
export function lamp(g, look, { at: p, angle = 90, r = 60, shell = look.red, on = look.cream, alpha: a }) {
  const e = r * 0.24, prof = [[1, 0], [0.99, 0.12], [0.93, 0.4], [0.8, 0.68], [0.6, 0.92], [0.42, 1.06], [0.33, 1.14]], bell = [...prof.map(([x, y]) => [-x * r, -y * r]), ...[...prof].reverse().map(([x, y]) => [x * r, -y * r])], tube = (c, q) => g.linear([-q, 0], [q, 0], [[0, shade(c, -0.08)], [0.24, shade(c, 0.36)], [0.5, c], [1, shade(c, -0.45)]]), mouth = range(60, (i) => [r * Math.cos((i / 60) * TAU), e * Math.sin((i / 60) * TAU)]), flip = Math.cos(rad(angle)) > 0.05 ? -1 : 1;
  g.with({ at: p, rot: rad(angle - 90), scale: [flip, 1], alpha: a }, () => {
    g.rect(-r * 0.17, -r * 1.66, r * 0.34, r * 0.2, { fill: tube(look.steel, r * 0.17), stroke: look.edge, width: 1.1 }).poly([[-r * 0.33, -r * 1.12], [-r * 0.29, -r * 1.48], [r * 0.29, -r * 1.48], [r * 0.33, -r * 1.12]], { fill: tube(shell, r * 0.33), stroke: look.edge, width: 1.1 });
    range(3, (i) => g.line([[-r * 0.2, -r * (1.22 + i * 0.08)], [r * 0.2, -r * (1.22 + i * 0.08)]], { stroke: look.edge, width: 1.6, alpha: 0.75 }));
    g.poly([...bell, ...mouth.slice(1, 30)], { fill: tube(shell, r), stroke: look.edge, width: 1.2 }).line(prof.slice(1, 6).map(([x, y]) => [-x * r * 0.62, -y * r * 0.98]), { stroke: look.cream, thick: r * 0.045, alpha: 0.55 });
    g.poly(mouth, { fill: on ? g.radial([0, 0], r, [[0, mix(on, look.cream, 0.5)], [1, shade(on, -0.12)]]) : g.linear([-r, 0], [r, 0], [[0, shade(look.cream, -0.5)], [1, shade(look.cream, -0.25)]]), stroke: look.edge, width: 1.2 }).poly([mouth, mouth.map(([x, y]) => [x * 0.95, y * 0.88]).reverse()], { fill: shade(shell, 0.2), rule: "evenodd" });
    g.with({ clip: [...mouth.slice(0, 31), [-r, -r], [r, -r]].map(([x, y]) => [x * 0.95, y * 0.88]) }, () => g.circle([0, -r * 0.1], r * 0.27, { fill: on ? mix(on, look.cream, 0.82) : look.cream, stroke: look.edge, width: 0.9 }));
  });
  const d = polar(1, rad(angle)), m = perp(d); return { left: add(p, m, r * 0.93), right: add(p, m, -r * 0.93), dir: d };
}

// ======== 4. Paper and glass
/** A sheet of paper lying on the page. { at (its middle), w, h, color, rot (degrees), lift (how high it floats, 0 to 40), fibers (how many show, 0 for none) } */
export function sheet(g, look, { at: p, w, h, color = look.cream, rot = 0, lift = 4, edge = look.edge, fibers = 40, seed = 0, alpha: a }) {
  return g.with({ at: p, rot: rad(rot), alpha: a }, () => {
    for (let i = 5; i > 0; i--) { const k = lift * (0.25 + 0.3 * i); g.rect(-w / 2 + lift * 0.5 - k * 0.4, -h / 2 + lift * 0.8 - k * 0.4, w + k * 0.8, h + k * 0.8, { fill: look.shadow, alpha: 0.055, r: k * 0.7 }); }
    g.rect(-w / 2, -h / 2, w, h, { fill: color });
    if (fibers) g.line(range(fibers, (i) => { const q = [(hash(i, seed) - 0.5) * w * 0.98, (hash(i, seed + 1) - 0.5) * h * 0.98], u = TAU * hash(i, seed + 2), l = 3 + 8 * hash(i, seed + 3); return [polar(l, u, q), q, polar(l * 0.8, u + 2.6, q)]; }), { stroke: shade(color, -0.5), width: 0.7, alpha: 0.08 });
    g.line([[-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]], { stroke: shade(color, 0.6), width: 1.6, alpha: 0.6, cap: "butt" }).rect(-w / 2, -h / 2, w, h, { stroke: edge, width: 1 });
  });
}
/** A paint chip: a card with one color on it. { at, w, h, color, rot, lift, name (set small on the white strip), bare (no white strip) } */
export function chip(g, look, { at: p, w = 110, h = 140, color, rot = 0, lift = 4, name, bare = false, alpha: a }) {
  sheet(g, look, { at: p, w, h, color: bare ? color : look.cream, rot, lift, fibers: 0, alpha: a });
  if (bare) return g;
  return g.with({ at: p, rot: rad(rot), alpha: a }, () => { const m = w * 0.06; g.rect(-w / 2 + m, -h / 2 + m, w - 2 * m, h * 0.76 - m, { fill: color, stroke: look.edge, width: 0.8 }); if (name) g.type(name, [-w / 2 + m, h / 2 - h * 0.11], h * 0.085, { anchor: "left", fill: look.ink }); });
}
/** A sheet of clear colored film, or a patch of printing ink. shape: its outline. inks: { cyan: 1 }. Where films overlap, draw the overlap again with
 *  both inks and it is exact. Laid over anything else it multiplies. */
export const film = (g, look, { shape, inks, alpha: a = 1, edge = true }) => { const c = seen(ink(inks)); g.poly(shape, { fill: c, blend: "multiply", alpha: a }); if (edge) g.poly(shape, { stroke: shade(c, -0.5), width: 1, alpha: a }); return g; };

// ======== 5. Things that compare
/** A phone standing upright, seen from the front. { at (its middle), w, h, inside: (box) => {...} draws the screen, box is [x, y, w, h] } */
export const phoneScreen = ({ at: p, w = 330, h = 690 }) => [p[0] - w / 2 + w * 0.035, p[1] - h / 2 + w * 0.035, w * 0.93, h - w * 0.07];
export function phone(g, look, { at: p, w = 330, h = 690, inside, alpha: a }) {
  const [x, y] = [p[0] - w / 2, p[1] - h / 2], R = w * 0.15, box = phoneScreen({ at: p, w, h }), r = w * 0.12, e = [w * 0.05, -w * 0.03];
  return g.with({ alpha: a }, () => {
    const c = g.ctx, m = c.getTransform().a, x0 = g.env.view[3] > y + h * 0.9 ? x - w : x + w * 0.9; c.save(); c.beginPath(); c.rect(x0, y - h * 0.2, w * 3, h * 1.6); c.clip(); c.shadowColor = alpha(look.shadow, 0.42); c.shadowBlur = m * w * 0.1; c.shadowOffsetX = m * w * 0.07; c.shadowOffsetY = m * w * 0.09; g.rect(x, y, w, h, { fill: look.night, r: R }); c.restore();
    // the far edge, so it has a thickness, then the side keys and the front
    for (const [k, l] of [[0.24, 0.05], [0.33, 0.09]]) g.rect(x - w * 0.012, y + h * k, w * 0.03, h * l, { fill: shade(look.steel, -0.3), stroke: look.edge, width: 1, r: w * 0.01 });
    const n = 14; for (let i = n; i >= 0; i--) g.rect(x + (e[0] * i) / n, y + (e[1] * i) / n, w, h, { fill: i === n ? shade(look.steel, -0.35) : shade(look.steel, -0.12), stroke: i === n || i === 0 ? look.edge : undefined, width: 1, r: R });
    g.rect(x, y, w, h, { fill: look.steel, stroke: look.edge, width: 1.1, r: R }).rect(x + w * 0.012, y + w * 0.012, w * 0.976, h - w * 0.024, { fill: look.night, stroke: look.edge, width: 1, r: R * 0.93 });
    g.ctx.save(); g.ctx.beginPath(); g.ctx.roundRect(...box, r); g.ctx.clip(); inside?.(box); g.ctx.restore();
    g.rect(p[0] - w * 0.14, box[1] + w * 0.045, w * 0.28, w * 0.075, { fill: look.night, r: w * 0.04 }).circle([p[0] + w * 0.1, box[1] + w * 0.0825], w * 0.016, { fill: shade(look.blue, -0.5) });
  });
}
/** The dots of a screen under a magnifier. { box: [x, y, w, h], pitch (one red, green and blue together), color: (x, y) => hex, or value: (x, y) => [r, g, b] each 0-1, alpha }
 *  Only what is in view is drawn. Below about 5 screen pixels to a pitch the eye adds the dots up: fade to the plain picture there with dotsShow. */
export const dotsShow = (g, pitch) => smooth((pitch / g.px - 7) / 9);
export function pixels(g, look, { box: [x, y, w, h], pitch, color, value, alpha: a = 1, back = look.night, bloom = 0.16 }) {
  if (a <= 0.004) return g;
  const known = new Map(); value ??= (X, Y) => { const c = color(X, Y); if (!known.has(c)) known.set(c, dots(c)); return known.get(c); };
  const [vx0, vy0, vx1, vy1] = g.env.view, c = g.ctx, i0 = Math.max(0, Math.floor((vx0 - x) / pitch)), i1 = Math.min(Math.ceil(w / pitch), Math.ceil((vx1 - x) / pitch)), j0 = Math.max(0, Math.floor((vy0 - y) / pitch)), j1 = Math.min(Math.ceil(h / pitch), Math.ceil((vy1 - y) / pitch)), N = 14, bins = range(3 * (N + 1), () => []);
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const X = x + i * pitch, Y = y + j * pitch, v = value(X + pitch / 2, Y + pitch / 2); for (let k = 0; k < 3; k++) bins[k * (N + 1) + Math.round(clamp(v[k]) ** 0.5 * N)].push(X + pitch * (0.035 + 0.3233 * k), Y + pitch * 0.07); }
  const W = pitch * 0.283, H = pitch * 0.86, size = pitch / g.px, small = size < 9, shine = bloom * clamp((size - 25) / 3);
  return g.with({ alpha: a }, () => {
    g.rect(x, y, w, h, { fill: back });
    for (let k = 0; k < 3; k++) for (let q = 0; q <= N; q++) { const b = bins[k * (N + 1) + q]; if (!b.length) continue; const s = lerp(0.012, 1, (q / N) ** 2), col = light(k === 0 ? s : 0, k === 1 ? s : 0, k === 2 ? s : 0); c.fillStyle = col; c.beginPath(); for (let m = 0; m < b.length; m += 2) small ? c.rect(b[m], b[m + 1], W, H) : c.roundRect(b[m], b[m + 1], W, H, W / 2); c.fill(); if (shine > 0 && q > 4) { c.save(); c.globalAlpha *= shine * (q / N); c.globalCompositeOperation = "screen"; c.lineWidth = pitch * 0.09; c.strokeStyle = col; c.stroke(); c.restore(); } }
  });
}
/** A magnifying glass. { at (middle of the glass), r, angle (degrees, where the handle points, 0 is right and 90 is down), inside: () => {...} draws what it shows, long } */
export function loupe(g, look, { at: p, r = 120, angle = 50, inside, long = 1.9, back = look.cream, alpha: a }) {
  const T = r * 0.09, d = rad(angle);
  return g.with({ alpha: a }, () => {
    g.with({ at: add(p, [r * 0.07, r * 0.12]) }, () => { g.circle([0, 0], r * 1.12, { fill: g.radial([0, 0], r * 1.2, [[0, alpha(look.shadow, 0.2)], [0.8, alpha(look.shadow, 0.28)], [1, alpha(look.shadow, 0)]]) }); g.line([polar(r * 1.1, d), polar(r * (1.2 + long), d)], { stroke: look.shadow, thick: r * 0.2, alpha: 0.16 }); });
    g.with({ at: p, rot: d }, () => {
      const y = r * 0.105, tube = (c, k) => g.linear([0, -k], [0, k], [[0, shade(c, 0.05)], [0.28, shade(c, 0.42)], [0.5, c], [1, shade(c, -0.42)]]), body = [[r * 1.3, -y * 0.8], [r * 1.5, -y], ...range(9, (i) => [r * (1.3 + long) + y * 1.1 * Math.sin((i / 8) * Math.PI), -y * 1.1 * Math.cos((i / 8) * Math.PI)]), [r * 1.5, y], [r * 1.3, y * 0.8]];
      g.poly(body, { fill: tube(look.wood, y), stroke: look.edge, width: 1.1 }).rect(r * 1.06, -y * 0.62, r * 0.32, y * 1.24, { fill: tube(look.steel, y * 0.62), stroke: look.edge, width: 1.1 }).line([[r * 1.28, -y * 0.62], [r * 1.28, y * 0.62]], { stroke: look.edge, width: 1 });
    });
    g.circle(p, r, { fill: back }); g.with({ clip: range(90, (i) => polar(r, (i / 90) * TAU, p)) }, () => inside?.());
    g.circle(p, r, { fill: g.radial(p, r, [[0, alpha(look.shadow, 0)], [0.82, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.3)]]) }).arc(p, r * 0.86, rad(196), rad(246), { stroke: look.cream, thick: r * 0.035, alpha: 0.75 }).arc(p, r * 0.86, rad(252), rad(260), { stroke: look.cream, thick: r * 0.035, alpha: 0.6 });
    g.circle(p, r + T / 2, { stroke: look.edge, thick: T + 2.2 * g.px }).circle(p, r + T / 2, { stroke: g.linear(add(p, [-r, -r]), add(p, [r, r]), [[0, shade(look.steel, 0.55)], [0.5, look.steel], [1, shade(look.steel, -0.45)]]), thick: T }).circle(p, r + T * 0.32, { stroke: shade(look.steel, 0.7), width: 1, alpha: 0.7 });
  });
}
/** A ring of colors in hue order, as separate painted tiles. { at, r, inner, n, L, C, turn (degrees), pick (degrees of the hue to pull out), pull 0-1, color: (hue) => hex } */
export function wheel(g, look, { at: p, r = 200, inner = 120, n = 24, L = 0.7, C = 0.15, turn = -90, pick, pull = 0, color = (h) => lch(L, C, h), alpha: a }) {
  return g.with({ alpha: a }, () => { const s = 360 / n; for (let i = 0; i < n; i++) {
    const hue = i * s, near = pick == null ? 0 : Math.max(0, 1 - Math.abs(((hue - pick + 540) % 360) - 180) / s), c = color(hue), m = rad(turn + hue), o = add(p, [Math.cos(m), Math.sin(m)], near * pull * r * 0.16), gap = 0.012, arcs = (R, k) => range(9, (j) => polar(R, m + (rad(s / 2) - gap) * (k * (j / 4 - 1)), o)), tile = [...arcs(r, 1), ...arcs(inner, -1)];
    g.poly(tile.map((q) => add(q, [r * 0.014, r * 0.02])), { fill: look.shadow, alpha: 0.3 }).poly(tile, { fill: c, stroke: look.edge, width: 1 }).line(arcs(r - r * 0.02, 1), { stroke: shade(c, 0.5), width: 1.4, alpha: 0.7 });
  } });
}
/** A round knob on a ring of ticks, in a space. { at, r, value 0-1 (a turn of 280 degrees), color, face } dialGrip gives the point on its rim to hold. */
export const dialAngle = (v) => rad(230 - 280 * v);
export const dialGrip = (w, { at: p, r = 60, value }) => { const a = dialAngle(value); return w.p([p[0] + r * 0.78 * Math.cos(a), p[1] + r * 0.78 * Math.sin(a), p[2] + r * 0.5]); };
export function dial(w, look, { at: p, r = 60, value = 0.5, color = look.night, face, ticks = 29 }) {
  const { g } = w, [x, y, z] = p, a = dialAngle(value), h = r * 0.5, pt = (R, u, k) => w.p([x + R * Math.cos(u), y + R * Math.sin(u), z + k]);
  w.paint([x, y, z], () => range(ticks, (i) => { const t = i / (ticks - 1), u = dialAngle(t), big = i % 7 === 0; g.line([pt(r * 1.16, u, 0), pt(r * (big ? 1.36 : 1.27), u, 0)], { stroke: t <= value + 1e-6 ? look.ink : mix(look.ink, look.ground, 0.62), width: big ? 2 : 1.2 }); }), { layer: 0.1 });
  w.shadow([x + r * 0.12, y - r * 0.12, z], r * 1.2, r * 1.2, 0.4);
  w.cylinder({ at: p, r, h: h * 0.72, color, lines: 2, layer: 1 }).cylinder({ at: [x, y, z + h * 0.72], r: r * 0.86, h: h * 0.28, color: face ?? color, rim: 0.05, layer: 2 });
  w.paint([x, y, z + h], () => g.line([pt(r * 0.42, a, h), pt(r * 0.8, a, h)], { stroke: look.cream, thick: r * 0.075 }), { layer: 3 });
  return w;
}
/** An eye seen from the side. { at (the front of the eye), r (of the eyeball), face 1 looks right, -1 left, iris (color), lid 0-1 (1 is shut) } */
export function eye(g, look, { at: p, r = 60, face = -1, iris = mix(look.blue, look.steel, 0.45), lid = 0, alpha: a }) {
  return g.with({ at: p, scale: [face, 1], alpha: a }, () => {
    const c = [-r, 0], up = lerp(-35, 8, lid), dn = 31, T = polar(r, rad(up), c), B = polar(r, rad(dn), c), K = [-r * 1.75, r * 0.2], q = (a0, m, b) => range(21, (i) => { const t = i / 20, u = 1 - t; return [u * u * a0[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a0[1] + 2 * u * t * m[1] + t * t * b[1]]; });
    const over = q(K, [-r * 1.0, -r * (0.98 - 0.8 * lid)], T), under = q(B, [-r * 0.9, r * 0.72], K), front = range(21, (i) => polar(r, rad(lerp(up, dn, i / 20)), c)), white = [...over, ...front, ...under];
    g.poly(white, { fill: g.linear([-r * 1.7, 0], [0, 0], [[0, shade(look.cream, -0.24)], [0.5, look.cream], [1, shade(look.cream, -0.06)]]) });
    g.with({ clip: white }, () => { g.ellipse([-r * 0.13, -r * 0.03], r * 0.15, r * 0.47, { fill: iris, stroke: look.edge, width: 1.2 }).line(range(17, (i) => { const u = rad(-80 + i * 10); return [[-r * 0.13 - r * 0.02 * Math.cos(u), -r * 0.03 + r * 0.2 * Math.sin(u)], [-r * 0.13 - r * 0.12 * Math.cos(u), -r * 0.03 + r * 0.44 * Math.sin(u)]]; }), { stroke: shade(iris, 0.5), width: 0.8, alpha: 0.6 }).ellipse([-r * 0.07, -r * 0.03], r * 0.075, r * 0.2, { fill: look.night }); g.line(over.map((v) => add(v, [0, r * 0.05])), { stroke: look.shadow, thick: r * 0.12, alpha: 0.3 }); });
    if (lid < 0.7) g.line(range(17, (i) => { const u = rad(lerp(-33, 29, i / 16)); return add(polar(r, u, c), [r * 0.11 * Math.cos((i / 16 - 0.5) * Math.PI), 0]); }), { stroke: look.edge, width: 1.3 });
    // lids and lashes, thick where they turn toward the light
    const flesh = (l, k) => g.poly([...l, ...[...l].reverse().map((v, i) => add(v, [0, k * r * 0.075 * Math.sin((i / 20) * Math.PI * 0.8 + 0.3)]))], { fill: look.ink });
    flesh(over, -1); g.line(under, { stroke: look.ink, width: 1.6 }).line(over.map((v, i) => add(v, [-r * 0.05, -r * (0.17 + 0.09 * Math.sin((i / 20) * Math.PI))])), { stroke: look.ink, width: 1.3, alpha: 0.8 });
    for (let i = 0; i < 9; i++) { const s = over[20 - i], l = r * (0.4 - 0.025 * i); g.line(range(9, (j) => { const t = j / 8; return [s[0] + l * t * (1 - 0.06 * i), s[1] - l * 0.62 * t * t + l * 0.16 * t]; }), { stroke: look.ink, width: 1.4 }); }
    for (let i = 0; i < 6; i++) { const s = under[i], l = r * 0.17; g.line([s, [s[0] + l * (0.9 - i * 0.1), s[1] + l * 0.7]], { stroke: look.ink, width: 0.9 }); }
  });
}
