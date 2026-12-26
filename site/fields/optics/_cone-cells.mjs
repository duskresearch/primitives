// A crowd of cone cells on a stage lit from below. Every answer is computed from the light a cell stands in: the pigment curves
// of the three kinds, after the lens of the eye has taken out the ultraviolet. The colors you see are worked out from the three answers alone.
import { clamp, hash, lerp, range, smooth, through, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { coneCatch, coneColor } from "./parts.mjs";

// ---- What a cell answers, and what you see
const KINDS = ["L", "M", "S"], lens = (nm) => 10 ** -Math.exp(-(nm - 400) / 28), TOP = Object.fromEntries(KINDS.map((k) => [k, Math.max(...range(330, (i) => coneCatch(k, 390 + i) * lens(390 + i)))]));
/** How strongly a kind of cell answers a color of light, 0 to 1. */
export const answer = (kind, nm) => (coneCatch(kind, nm) * lens(nm)) / TOP[kind];
const three = (nm) => KINDS.map((k) => answer(k, nm));
/** How strong a lamp of this color must be to get one full answer out of the cells. Past the ends of the rainbow no lamp is strong enough. */
export const even = (nm) => Math.min(9, 1 / Math.max(...three(nm)));
const lin = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const hexOf = (c) => "#" + c.map((v) => { v = clamp(v); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0"); }).join("");
const ENDS = [640, 535, 448], INKS = [640, 530, 450].map((nm) => lin(wavelength(nm))), INV = (() => {
  const [A, B, C] = ENDS.map((nm) => three(nm).map((v) => v * even(nm))), [a, b, c, d, e, f, g, h, i] = [A[0], B[0], C[0], A[1], B[1], C[1], A[2], B[2], C[2]], D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return [[e * i - f * h, c * h - b * i, b * f - c * e], [f * g - d * i, a * i - c * g, c * d - a * f], [d * h - e * g, b * g - a * h, a * e - b * d]].map((r) => r.map((v) => v / D));
})();
/** The color you see when the three kinds answer like this. The same answers always give the same color, whatever light made them. */
export function see(ans) {
  let w = INV.map((r) => r[0] * ans[0] + r[1] * ans[1] + r[2] * ans[2]); const lo = Math.min(0, ...w); w = w.map((v) => v - lo);
  const c = [0, 1, 2].map((j) => w[0] * INKS[0][j] + w[1] * INKS[1][j] + w[2] * INKS[2][j]), hi = Math.max(...c) || 1; return hexOf(c.map((v) => (v / hi) * 0.9));
}

// ---- The stage. X runs along the front, Z goes back into the dark, up is up. The camera can turn, rise and come close.
export function stage({ yaw = 0, high = 60, D = 700 }) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return (X, Z, up = 0) => { const z = Z * c - X * s, k = D / Math.max(60, D + z); return [(X * c + Z * s) * k, -(up - high) * k - high, k, z]; };
}

// ---- One cell. Drawn lying along x, foot at 0 and tip at 150, then stood up. The same outline as cone() in parts.mjs
export const TALL = 150, FULL = 110; // the height of a cell, and of the glow over it when it answers as strongly as it can
const SIDE = through([[0, 8.5], [3, 9.5], [8, 8], [15, 3], [24, 2.3], [40, 2.3], [50, 6], [58, 9.6], [67, 10.4], [76, 8.4], [84, 5.4], [92, 7.6], [102, 9], [112, 7.8], [119, 4]], 4);
const KNOTS = [[124, 6.8], [125, 7.6], [128, 7.5], [143, 4.6], [146.5, 3.6], [149, 2.1], [150, 0.5]];
const TIP = range(3).reduce((p) => [p[0], ...p.slice(1).flatMap(([x, y], i) => [[lerp(p[i][0], x, 0.25), lerp(p[i][1], y, 0.25)], [lerp(p[i][0], x, 0.75), lerp(p[i][1], y, 0.75)]]), p.at(-1)], KNOTS); // the corners cut off, three times over
const strip = (side, a, b) => [...side.map(([x, y]) => [x, y * a]), ...[...side].reverse().map(([x, y]) => [x, y * b])];
const at = (side, x) => { for (let i = 1; i < side.length; i++) if (x <= side[i][0]) return lerp(side[i - 1][1], side[i][1], (x - side[i - 1][0]) / (side[i][0] - side[i - 1][0] || 1)); return 0; };
const BODY = strip(SIDE, -1, 1), SHADE = [strip(SIDE, 0.22, 1), strip(SIDE, 0.6, 1)], CORE = strip(SIDE.filter((p) => p[0] > 1), -0.45, 0.45), NECK = [[118.5, -2.2], [124.5, -2.4], [124.5, 2.4], [118.5, 2.2]], SHINE = SIDE.slice(4, 54).map(([x, y]) => [x, -y * 0.68]);
const TIPS = strip(TIP, -1, 1), TIPSHADE = [strip(TIP, 0.16, 1), strip(TIP, 0.58, 1)], TIPSHINE = strip(KNOTS.slice(1, 5), -0.66, -0.4), RIBS = range(11, (i) => { const x = 126.2 + i * 2, r = at(TIP, x); return range(7, (j) => { const v = j / 3 - 1; return [x + 0.17 * r * (1 - v * v), v * r]; }); });
const MITO = [-0.68, -0.34, 0, 0.34, 0.68].flatMap((v, i) => { const cut = 100 + 5 * hash(i, 12); return [[91.5 + 2 * hash(i, 3), cut], [cut + 2.6, 114 - 1.6 * hash(i, 4)]].map(([a, b]) => range(6, (j) => { const x = lerp(a, b, j / 5); return [x, v * at(SIDE, x) * 0.98]; })); });
const FEET = range(7, (i) => { const y = (i - 3) * 2.7; return [[1, y], [-2.4 - 1.8 * hash(i, 8), y * 1.2 + hash(i, 9) - 0.5]]; });

/** light: the color of the light it stands in, p how strong, a its answer. on: 0 lost in the dark, 1 on stage. */
export function cell(g, look, { x, y, k, kind, a = 0, light = look.light, p = 0, on = 1 }) {
  const paint = coneColor(look, kind), size = (k * TALL) / g.px, near = clamp((size - 200) / 160), q = clamp(p), dim = (c) => (on < 1 ? mix(look.ground, c, on) : c), full = clamp(a);
  const flesh = mix(mix(look.bone, look.glass, 0.45), paint, 0.2), wet = (u, m) => dim(mix(shade(flesh, lerp(-0.7, -0.24, q) - 0.12 * u), light, m * q));
  g.with({ at: [x, y], rot: -Math.PI / 2, scale: k, alpha: clamp(on * 4) }, () => {
    if (near > 0) g.line(FEET, { stroke: wet(0, 0.5), thick: 1.1, alpha: near });
    g.poly(BODY, { fill: g.linear([0, 0], [120, 0], [[0, wet(0, 0.95)], [0.12, wet(0, 0.76)], [0.4, wet(0.4, 0.42)], [0.62, wet(0.6, 0.28)], [0.85, wet(1, 0.34)], [1, wet(1, 0.55)]]), stroke: look.edge, width: 1.3 });
    if (q > 0.02) g.poly(CORE, { fill: g.linear([0, 0], [120, 0], [[0, alpha(mix(light, look.ink, 0.25), 0.8 * q * on)], [0.45, alpha(light, 0.22 * q * on)], [1, alpha(light, 0.5 * q * on)]]) });
    for (const m of SHADE) g.poly(m, { fill: look.shadow, alpha: 0.21 });
    if (size > 60) g.line(SHINE, { stroke: dim(mix(shade(flesh, 0.35), light, 0.3 * q)), thick: 1.15, alpha: 0.28 + 0.34 * q });
    g.ellipse([66, 0], 8.4, 6.8, { fill: dim(shade(mix(look.iron, paint, 0.3), -0.24)), stroke: look.edge, width: 0.9 });
    if (near > 0) g.with({ alpha: near }, () => {
      g.ellipse([65.4, -1.3], 6.4, 4.6, { fill: dim(mix(look.iron, paint, 0.3)) }).circle([63.6, -1.6], 1.9, { fill: dim(shade(look.iron, -0.5)) }).line(range(8, (i) => { const b = (i / 8) * TAU + 0.5; return range(4, (j) => [66 + 6.9 * Math.cos(b + j * 0.13), 5.4 * Math.sin(b + j * 0.13)]); }), { stroke: dim(shade(look.iron, -0.46)), thick: 0.9, alpha: 0.7 });
      g.line(MITO, { stroke: dim(shade(flesh, -0.7)), thick: 2.5, alpha: 0.7 }).line(MITO, { stroke: dim(mix(look.enamel, look.bone, 0.4)), thick: 1.35, alpha: 0.8 });
    });
    g.poly(NECK, { fill: wet(1, 0.6), stroke: look.edge, width: 0.9 });
    const raw = shade(mix(paint, look.deep, 0.3), -0.42); g.poly(TIPS, { fill: g.linear([124, 0], [150, 0], [[0, dim(mix(raw, mix(paint, look.ink, 0.42), full))], [1, dim(mix(raw, mix(paint, look.ink, 0.1), full))]]), stroke: look.edge, width: 1.3 });
    for (const m of TIPSHADE) g.poly(m, { fill: look.shadow, alpha: 0.24 - 0.08 * full });
    g.poly(TIPSHINE, { fill: dim(mix(paint, look.ink, 0.5)), alpha: 0.24 + 0.2 * full }); if (size > 50) g.line(RIBS, { stroke: dim(shade(paint, -0.75)), width: Math.min(1.1, size / 220), alpha: 0.6, cap: "butt" });
  });
}
/** The answer: a glow over the tip, as tall as the answer is strong. */
export function plume(g, look, { x, y, k, kind, a = 0, on = 1, sway = 0, halo = 1 }) {
  const paint = coneColor(look, kind), v = a * on, base = y - TALL * k; if (v < 0.004) return;
  const h = v * FULL * k, w = 7.6 * k * Math.min(1, 0.3 + h / (26 * k)), b = sway * h * 0.045, one = (s, m) => through([[x, base + 4 * k], [x + s * w * 0.62 * m, base - h * 0.03], [x + s * w * m, base - h * 0.26], [x + s * w * 0.64 * m + b * 0.5, base - h * 0.64], [x + b, base - h * lerp(1, 0.98, m - 1)]], (k * TALL) / g.px > 420 ? 18 : 6), shape = (m) => [...one(-1, m), ...one(1, m).reverse()];
  g.glow([x, base + 8 * k], (18 + 26 * Math.min(1, v)) * k, paint, 0.6 * halo * Math.min(1, 0.25 + v));
  g.with({ blend: "screen" }, () => {
    g.poly(shape(1), { fill: g.linear([x, base + 4 * k], [x, base - h], [[0, alpha(mix(paint, look.ink, 0.72), 0.9)], [0.22, alpha(mix(paint, look.ink, 0.3), 0.8)], [0.6, alpha(paint, 0.66)], [1, alpha(paint, 0.4)]]) });
    g.poly(shape(0.42), { fill: g.linear([x, base], [x, base - h], [[0, alpha(look.ink, 0.5)], [0.7, alpha(paint, 0.2)], [1, alpha(paint, 0)]]) });
  });
}
/** The tip up close: hundreds of folds in a real one, 26 here, joined along one side and open on the other. Every fold takes its share
 *  of the light, so less and less is left on the way up. */
export function folds(g, look, { x, y, k, kind, t = 0, v = 1 }) {
  const paint = coneColor(look, kind), hot = mix(paint, look.light, 0.5), deep = shade(paint, -0.74), left = (i) => Math.exp(-i / 11), R = (u) => at(TIP, clamp(u, 124, 150));
  g.with({ at: [x, y], rot: -Math.PI / 2, scale: k, alpha: v }, () => {
    g.poly(NECK, { fill: g.linear([118, 0], [124, 0], [[0, mix(look.light, look.bone, 0.3)], [1, look.light]]), stroke: look.edge, width: 1.6 }).poly(TIPS, { fill: shade(paint, -0.86), stroke: look.edge, width: 2.4 });
    const pages = range(26, (i) => { const u = 124.45 + i * 0.97, r = R(u + 0.35) - 0.3; return { i, u, r, L: left(i), end: range(9, (j) => { const b = (j / 8 - 0.5) * Math.PI; return [u + 0.34 + 0.34 * Math.sin(b), r - 0.34 + 0.34 * Math.cos(b)]; }) }; });
    for (const { u, r, L, end } of pages) {
      const c = (m) => mix(deep, hot, clamp(0.06 + m * L)); g.poly([[u, -r + 0.2], ...end, [u + 0.68, -r + 0.2]], { fill: g.linear([0, -r], [0, r], [[0, c(0.35)], [0.32, c(1)], [0.62, c(0.86)], [1, c(0.42)]]) });
      g.line([[u + 0.03, -r + 0.4], [u + 0.03, r - 0.4]], { stroke: mix(hot, look.ink, 0.6), thick: 0.09, alpha: 0.85 * L + 0.06 });
    }
    // the pigment sits in both skins of every fold
    g.line(pages.flatMap(({ u, r }) => [[[u + 0.17, -r + 0.7], [u + 0.17, r - 0.3]], [[u + 0.51, -r + 0.9], [u + 0.51, r - 0.4]]]), { stroke: shade(paint, -0.5), thick: 0.25, dash: [0.001, 0.44], alpha: 0.75 });
    g.line(pages.filter((q) => q.i < 17).flatMap(({ u, r }) => [[[u + 0.15, -r + 0.68], [u + 0.15, r - 0.3]], [[u + 0.49, -r + 0.88], [u + 0.49, r - 0.4]]]), { stroke: g.linear([124, 0], [142, 0], [[0, mix(paint, look.ink, 0.72)], [0.5, alpha(mix(paint, look.ink, 0.4), 0.6)], [1, alpha(paint, 0)]]), thick: 0.13, dash: [0.001, 0.44] });
    const back = range(27, (i) => { const u = 124.2 + i * 0.96; return [u, -R(u)]; }); g.poly([...back, ...[...back].reverse().map(([u, r]) => [u, r + 0.62])], { fill: g.linear([124, 0], [149, 0], [[0, mix(paint, look.light, 0.35)], [1, shade(paint, -0.5)]]), stroke: look.edge, width: 1 });
    g.with({ blend: "screen", clip: TIPS }, () => { g.poly([[123, -4.6], [150, -2], [150, 2], [123, 4.6]], { fill: g.linear([124, 0], [148, 0], [[0, alpha(look.light, 0.5)], [0.45, alpha(look.light, 0.16)], [1, alpha(look.light, 0)]]) }); });
    // bits of light on their way up. Each one stops where a fold catches it
    for (let j = 0; j < 22; j++) {
      const i = Math.min(23, Math.floor(-Math.log(1 - 0.94 * hash(j, 51)) * 11)), { u, r } = pages[i], f = (t / 2.8 + hash(j, 52)) % 1, end = 1.5 * (hash(j, 53) - 0.5) * r * 0.86, from = 1.6 * (hash(j, 54) - 0.5);
      if (f < 0.62) { const m = f / 0.62, pos = (q) => { const z = lerp(112, u + 0.3, q); return [z, z < 124 ? from : lerp(from, end, smooth(clamp((z - 124) / Math.max(1, u - 123))))]; }; g.line([pos(Math.max(0, m - 0.05)), pos(m)], { stroke: look.light, thick: 0.3, alpha: 0.9 }); }
      else if (f < 0.9) { const m = (f - 0.62) / 0.28; g.glow([u + 0.3, end], 2.6 * (1 - 0.4 * m), look.light, 0.95 * (1 - m)).circle([u + 0.3, end], 0.34 * (1 - m), { fill: look.light }); }
    }
  });
}
// ---- Light from below
/** A flood of light rising to the stage. stops: [[x, color, strength], ...] from left to right. It is brightest at the bottom of the page and gone at `top`. */
export function haze(g, look, stops, { top = -46, foot = 0 } = {}) {
  const [, , , low] = g.env.view, a = stops[0][0], b = stops.at(-1)[0]; if (low < top) return;
  g.rect(a, top, b - a, low - top + 2, { fill: g.linear([a, 0], [b, 0], stops.map(([x, c, p]) => [(x - a) / (b - a), mix(look.ground, c, 0.86 * p)])) });
  const m = (foot - top) / (low - top); g.rect(a - 2, top - 2, b - a + 4, low - top + 6, { fill: g.linear([0, top], [0, low], [[0, look.ground], [m * 0.6, alpha(look.ground, 0.93)], [m, alpha(look.ground, 0.72)], [lerp(m, 1, 0.45), alpha(look.ground, 0.4)], [1, alpha(look.ground, 0.06)]]) });
}
/** The rays that enter one cell. n of them: bright light has more. t moves the bits of light along them. */
export function rays(g, look, { x, y, k, color, p = 1, n = 9, t = 0 }) {
  if (p < 0.01) return; const w = 8.4 * k, low = Math.max(g.env.view[3], y + 40 * k) + 4, xs = range(n, (i) => x + (n > 1 ? (i / (n - 1)) * 2 - 1 : 0) * w), lines = xs.map((u) => [[u, y - 2 * k], [u, low]]), soft = mix(color, look.ink, 0.35);
  g.with({ at: [x, y + 46 * k], scale: [0.3, 1] }, () => g.glow([0, 0], 118 * k, color, (0.3 + 0.035 * n) * p));
  g.with({ blend: "screen", alpha: p }, () => { g.line(lines, { stroke: color, thick: 0.75 * k, alpha: 0.62, cap: "butt" }); xs.forEach((u, i) => g.line([[u, y - 2 * k], [u, low]], { stroke: soft, thick: 1.5 * k, dash: [5.5 * k, 40.5 * k], dashAt: (46 * hash(i, 41) - 0) * k - t * -44 * k })); });
}
/** The answers of a whole row, joined into one curtain of light. place(nm) gives [x, y, k] on the tips' line. */
export function curtain(g, look, kind, place, v) {
  if (v < 0.01) return; const paint = coneColor(look, kind), all = range(157, (i) => { const nm = 394 + i * 2, a = answer(kind, nm), [x, y, k] = place(nm); return { a, x, y, top: y - a * FULL * k * v }; }), pts = all.filter((p) => p.a > 0.012), y = pts[0].y, hi = Math.min(...pts.map((p) => p.top)), [x0, x1] = [pts[0].x, pts.at(-1).x], rim = mix(paint, look.ink, 0.42);
  g.with({ blend: "screen" }, () => {
    g.poly([...pts.map((p) => [p.x, p.top]), [x1, y], [x0, y]], { fill: g.linear([0, y], [0, hi], [[0, alpha(paint, 0.14 * v)], [0.5, alpha(paint, 0.36 * v)], [1, alpha(paint, 0.62 * v)]]) });
    g.line(pts.map((p) => [p.x, p.top]), { stroke: g.linear([x0, 0], [x1, 0], [[0, alpha(rim, 0)], [0.1, rim], [0.86, rim], [1, alpha(rim, 0)]]), width: 2.2, alpha: v });
  });
}
/** A color you see, hung in the dark like a lantern. */
export function lantern(g, look, c, r, color, v = 1) {
  if (r <= 0) return; if (v < 1) g.circle(c, r, { fill: look.deep, stroke: look.rule, width: 1.2, alpha: clamp(1.4 - v) }); if (v < 0.01) return; g.glow(c, r * 2.4, color, 0.5 * v);
  g.circle(c, r, { fill: g.radial(c, r, [[0, mix(color, look.ink, 0.42)], [0.45, color], [1, shade(color, -0.14)]], [c[0] - r * 0.34, c[1] - r * 0.38]), alpha: v });
}
const mixed = (nm, white, extra = 0) => { const e = even(nm), a = three(nm).map((v) => v * e), r = three(640).map((v) => v * even(640) * extra); return see(a.map((v, i) => lerp(v + r[i], [1.05, 0.98, 1][i], white))); };
/** Every mix a color: the colors of the rainbow along the bottom, fading to white, with the purples no rainbow has at the violet end. */
export const SKY = range(760, (i) => { const u = hash(i, 61), v = hash(i, 62) ** 1.25, h = hash(i, 63); return { u, v, h, r: 0.75 + 3.4 * hash(i, 64) ** 5, nm: lerp(446, 634, clamp((u - 0.16) / 0.84)), c: mixed(lerp(446, 634, clamp((u - 0.16 + 0.03 * (h - 0.5)) / 0.84)), clamp(v * 0.8 + 0.1 * (h - 0.5)), 1.2 * clamp((0.2 - u) / 0.2)) }; });
/** place(u, v) gives the spot in the sky, from(u) the spot in the crowd it rises from. go: 0 still in the crowd, 1 in its place, 2 up and away. */
export function sky(g, place, from, go, t) {
  if (go < 0.004 || go > 1.996) return;
  for (const q of SKY) { const k = clamp(go * 1.6 - 0.6 * q.h), e = 1 - (1 - k) ** 2.4; if (k <= 0) continue; const a = from(q.u), b = place(q.u, q.v), y = lerp(a[1], b[1], e) + 2.4 * Math.sin(t * 0.7 + q.h * 40) - clamp(go - 1) * (420 + 260 * q.h), x = lerp(a[0], b[0], e ** 1.4) + 2 * Math.sin(t * 0.5 + q.h * 70); if (q.r > 2.6) g.glow([x, y], q.r * 3.4, q.c, 0.5 * clamp(k * 3)); g.circle([x, y], q.r, { fill: q.c, alpha: clamp(k * 3) * (0.72 + 0.28 * Math.sin(t * 1.1 + q.h * 90)) }); }
}
