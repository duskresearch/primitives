// Objects shared by the drawings of The body. Everything is flat drawing (g), lit from the upper left.
//
// Scale: 30 units are 1 centimeter of a grown person (CM). heart(), lungs(), diaphragm(), ribs(), spine(), figure() and arm() share one
// origin, the middle of the heart, so they fit together when drawn with the same `at` and `scale`. x is right on the page, y is down.
// We face the person, so their left side is on our right.
// Cells, germs and antibodies are always drawn far larger than life. Say so once in the words of any page that also shows an organ.
import { TAU, add, clamp, dist, hash, lerp, mod, part, perp, phase, polar, rad, range, smooth, spread, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

export const CM = 30;

// ---- Tools -------------------------------------------------------------------------------------------------------------------
/** True when page box [x0, y0, x1, y1] can be seen. Use it to skip what is off the screen. */
export const near = (env, x0, y0, x1, y1) => env.view[0] < x1 && env.view[2] > x0 && env.view[1] < y1 && env.view[3] > y0;
/** A line you can travel along: { L: its length, at(d): { p, dir, i } }. Fast enough for hundreds of cells. */
export function track(pts) {
  const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + dist(pts[i - 1], pts[i]));
  const L = s.at(-1);
  return { pts, L, at(d) { const v = clamp(d, 0, L); let lo = 0, hi = s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; s[m] <= v ? (lo = m) : (hi = m); } const u = (v - s[lo]) / (s[hi] - s[lo] || 1); return { p: [lerp(pts[lo][0], pts[hi][0], u), lerp(pts[lo][1], pts[hi][1], u)], dir: unit(sub(pts[hi], pts[lo])), i: lo }; } };
}
/** The outline of a band around a line. r is half its width: a number, a list (one for each point) or a function of 0 to 1. round: true closes the far end with a half circle. */
export function ribbon(pts, r, round = false) {
  const N = pts.length - 1, R = (i) => (typeof r === "function" ? r(i / N) : Array.isArray(r) ? r[i] : r), n = pts.map((_, i) => perp(unit(sub(pts[Math.min(N, i + 1)], pts[Math.max(0, i - 1)]))));
  const a = Math.atan2(n[N][1], n[N][0]), cap = round ? range(9, (k) => polar(R(N), a - ((k + 1) / 10) * Math.PI, pts[N])) : [];
  return [...pts.map((p, i) => add(p, n[i], R(i))), ...cap, ...pts.map((p, i) => add(p, n[i], -R(i))).reverse()];
}
// which way is the lower right of the page, in the coordinates being drawn in now
const down = (g) => { const M = g.ctx.getTransform(), k = 1 / Math.hypot(M.a, M.b); return [(M.a * 0.5 + M.b * 0.86) * k, (M.c * 0.5 + M.d * 0.86) * k]; };
// the part of the drawing that is on the screen, in the coordinates being drawn in now
const seen = (g) => { const { width: w, height: h } = g.ctx.canvas ?? {}, M = g.ctx.getTransform(), q = M.a * M.d - M.b * M.c; if (!(w > 2) || !q) return [-1e9, -1e9, 1e9, 1e9]; const P = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => [(M.d * (x - M.e) - M.c * (y - M.f)) / q, (M.a * (y - M.f) - M.b * (x - M.e)) / q]), X = P.map((p) => p[0]), Y = P.map((p) => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
const box = (rings, m) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const r of rings) for (const p of r) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [[a - m, b - m], [c + m, b - m], [c + m, d + m], [a - m, d + m]]; };
/** Any closed shape as a rounded solid, like modeled wax: lit from the upper left, shaded at the lower right, with a fine dark outline.
 *  shape: points, or a list of rings (holes). depth: how far the rounding reaches in. hollow: true lights it as a hole cut into something. */
export function wax(g, shape, color, o = {}) {
  const { depth = 10, light = 1, dark = 1, edge = g.look.edge, width = 1.1, hollow = false, steps = 3 } = o, rings = Array.isArray(shape[0][0]) ? shape : [shape], v = down(g), B = box(rings, depth * 2.5), s = hollow ? -1 : 1, V = seen(g); if (B[0][0] > V[2] || B[2][0] < V[0] || B[0][1] > V[3] || B[2][1] < V[1]) return g;
  g.with({ alpha: o.alpha }, () => {
    g.poly(rings, { fill: color, rule: "evenodd" });
    if (depth > g.px * 0.8) g.with({ clip: rings, rule: "evenodd" }, () => { for (let i = 1; i <= steps; i++) for (const [k, c, a] of [[-s, shade(color, -0.55), 0.24 * dark], [s, shade(color, 0.6), 0.2 * light]]) g.poly([B, ...rings.map((r) => r.map((p) => add(p, v, (k * depth * i) / steps)))], { fill: c, alpha: a, rule: "evenodd" }); });
    if (edge) g.poly(rings, { stroke: edge, width });
  });
  return g;
}

// ---- Blood -------------------------------------------------------------------------------------------------------------------
/** Half the thickness of a red cell at q (0 the middle, 1 the rim), for a radius of 1. Measured by Evans and Fung in 1972. */
export const cellHalf = (q) => 0.5 * Math.sqrt(Math.max(0, 1 - q * q)) * (0.207161 + 2.002558 * q * q - 1.122762 * q ** 4);
const slopeAt = (q) => (cellHalf(Math.min(0.9995, q + 1e-3)) - cellHalf(q - 1e-3)) / 2e-3, outlines = new Map();
const cellEdge = (deg) => { const key = Math.round(deg / 2); if (!outlines.has(key)) { const c = Math.cos(rad(key * 2)), s = Math.sin(rad(key * 2)); outlines.set(key, range(72, (i) => { const ca = Math.cos((i / 72) * TAU), sa = Math.sin((i / 72) * TAU), k = Math.hypot(ca, sa * c) || 1e-6; let best = [0, -1]; for (let q = 0.5; q <= 1.0001; q += 0.025) { const v = q * k + cellHalf(q) * Math.abs(sa) * s; if (v > best[1]) best = [q, v]; } const q = best[0]; return [(q * ca) / k, -((q * sa * c * c) / k + Math.sign(sa) * cellHalf(q) * s)]; })); } return outlines.get(key); };
/** The color of a red cell. oxygen: 1 fresh from the lungs, 0 back from the body. */
export const bloodColor = (look, oxygen = 1) => mix(look.spent, look.blood, oxygen);
// the shades of one color from dark to lit, worked out once
const ramps = new Map(), rampOf = (look, base) => { const key = base + look.deep; if (!ramps.has(key)) { if (ramps.size > 400) ramps.clear(); const dark = mix(shade(base, -0.62), look.deep, 0.3), lit = shade(base, 0.42); ramps.set(key, range(64, (i) => { const v = (i / 63) * 1.4; return v < 0.55 ? mix(dark, base, v / 0.55) : mix(base, lit, (v - 0.55) / 0.9); })); } return ramps.get(key); };
/** A red blood cell, shaded from its true shape. r: radius. tilt: 0 faces us, 62 leans well back. rot: which way it leans (radians).
 *  oxygen: 0 to 1. dim: 0 to 1 fades it toward the dark of the vessel, for all the cells that are not the one to watch. */
export function cell(g, look, { at, r, tilt = 42, rot = 0, oxygen = 1, dim = 0, alpha: a = 1, color }) {
  const px = r / g.px, step = px < 16 ? 12 : 40, even = (v) => Math.round(v * step) / step, base = mix(color ?? bloodColor(look, even(oxygen)), look.deep, even(dim));
  if (px < 0.4 || a <= 0.003) return g;
  const th = rad(clamp(tilt, 0, 66)), c = Math.cos(th), s = Math.sin(th), n = px < 5 ? 2 : px < 11 ? 3 : px < 16 ? 5 : px < 30 ? 9 : px < 60 ? 14 : Math.round(clamp(px / 5, 16, 60)), M = g.ctx.getTransform(), turnBy = Math.atan2(M.b, M.a) + rot;
  // light and half-way vectors, turned into the cell's own frame (x right, y up, z toward us)
  const own = ([x, y, z]) => [x * Math.cos(turnBy) - y * Math.sin(turnBy), x * Math.sin(turnBy) + y * Math.cos(turnBy), z], Lt = own([-0.5, 0.62, 0.6]), H = own([-0.28, 0.35, 0.895]);
  const A = [Lt[0], Lt[1] * c - Lt[2] * s], B = Lt[1] * s + Lt[2] * c, K = Math.hypot(...A) || 1e-6, e = [A[0] / K, A[1] / K], hA = H[0] * e[0] + (H[1] * c - H[2] * s) * e[1], hB = H[1] * s + H[2] * c;
  const D = unit([e[0], -e[1] / c]), reach = Math.hypot(D[0], D[1] * c), stops = px < 16 ? 3 : px < 30 ? 5 : 7;
  const ramp = rampOf(look, base), tone = (v) => ramp[Math.min(63, Math.round((v / 1.4) * 63))];
  g.with({ at, rot, scale: r, alpha: a }, () => {
    g.poly(cellEdge(tilt), { fill: ramp[0], stroke: look.edge, width: px < 5 ? 0.6 : 1.2 });
    // the cell as a stack of thin rounds, from the lowest one we can see up to the rim, then down into the hollow
    const low = px < 11 ? 0 : Math.round(n * 0.4 * s), stack = [...range(low, (i) => [Math.sin((Math.PI / 2) * (0.5 + (0.5 * (i + 0.5)) / low)), -1]), ...range(n, (i) => [Math.sin((Math.PI / 2) * (1 - (i + 0.4) / n)) * 0.997, 1])];
    for (const [q, up] of stack) {
      const sl = slopeAt(q), N = Math.hypot(1, sl), y = -up * cellHalf(q) * s, R = q * reach;
      const paint = range(stops, (j) => { const v = (j / (stops - 1)) * 2 - 1, k = (up * B - sl * K * v) / N, h = Math.max(0, (up * hB - sl * hA * v) / N), f = clamp(1 - Math.abs(up * c - sl * s * v * e[1]) / N) ** 3; return [j / (stops - 1), tone(clamp((k + 0.3) / 1.3) * 0.92 + 0.3 * q * h ** 20 + 0.16 * f)]; });
      g.ellipse([0, y], q, q * c, { fill: g.linear([-D[0] * R, y - D[1] * R], [D[0] * R, y + D[1] * R], paint) });
    }
  });
  return g;
}
/** A red cell folded up to pass through a capillary narrower than itself. It travels along rot, blunt end first. fold: 0 to 1. */
export function squeezedCell(g, look, { at, r, rot = 0, oxygen = 1, dim = 0, alpha: a = 1, fold = 1 }) {
  const k = (u, v) => lerp(u, v, fold), half = [[1.04, 0], [0.9, 0.36], [0.4, k(0.8, 0.6)], [-0.3, k(0.92, 0.66)], [k(-0.74, -0.88), k(0.68, 0.62)], [k(-0.94, -1.02), k(0.36, 0.42)], [k(-0.98, -0.72), 0.2]], shape = through([...half, [k(-1, -0.5), 0], ...half.slice(1).reverse().map(([x, y]) => [x, -y])], 8, true), base = mix(bloodColor(look, oxygen), look.deep, dim);
  return g.with({ at, rot, scale: r, alpha: a }, () => { wax(g, shape, base, { depth: 0.36, steps: r / g.px > 30 ? 7 : 3, dark: 0.62, light: 0.7, width: 1.2 }); });
}
/** A stream of cells along a line (points or a track). r: half the width of the vessel. size: radius of a cell (both can be functions of 0 to 1 along the line). gap: distance between them.
 *  go: how far the stream has moved (use t * speed; it loops by itself). oxygen: a number, or a function of 0 to 1 along the line. skip: [distance, width] leaves room for the cell to watch. */
export function stream(g, look, line, { r: wide, size: big, gap, go = 0, oxygen = 1, dim = 0.42, seed = 0, alpha: a = 1, skip, from = 0, to = 1 }) {
  const F = (x) => (typeof x === "function" ? x : () => x), rAt = F(wide), sizeAt = F(big ?? ((u) => rAt(u) * 0.42)), T = line.L ? line : track(line), N = Math.max(1, Math.round(T.L / (gap ?? sizeAt(0.5) * 1.85))), step = T.L / N, k0 = Math.floor(go / step), view = seen(g);
  for (let i = 0; i < N; i++) {
    const id = mod(i - k0, 9973), d = mod(i * step + mod(go, step), T.L), u = d / T.L; if (u < from || u > to) continue;
    const r = rAt(u), size = sizeAt(u);
    const { p, dir } = T.at(d), q = add(p, perp(dir), spread(id, seed) * Math.max(0, r - size * 0.95)); if ((q[0] < view[0] - size || q[0] > view[2] + size || q[1] < view[1] - size || q[1] > view[3] + size)) continue;
    if (skip && Math.abs(d - skip[0]) < skip[1]) continue;
    const fade = Math.min(1, u * N * 0.5, (1 - u) * N * 0.5);
    cell(g, look, { at: q, r: size * (0.86 + 0.2 * hash(id, seed + 3)), tilt: 14 + 46 * hash(id, seed + 1), rot: hash(id, seed + 2) * TAU + (go / size) * 0.12 * spread(id, seed + 5), oxygen: typeof oxygen === "function" ? oxygen(u) : oxygen, dim: dim + 0.18 * hash(id, seed + 4), alpha: a * fade });
  }
  return g;
}
export const wallColor = (look, kind) => (kind === "vein" ? look.vein : kind === "capillary" ? mix(look.muscle, look.bone, 0.5) : mix(look.blood, look.bone, 0.42));
/** Blood vessels, joined where they meet. list: [{ pts, r, kind: "artery" | "vein" | "capillary", wall, color }]. r is half the inside width. r and wall can be functions of 0 to 1, for a vessel that narrows.
 *  An artery has a thick rosy wall, a vein a thin blue-gray one. open: true cuts them lengthwise, so you can draw cells inside. open: false draws them whole. */
export function vessels(g, look, list, { open = true, alpha: a = 1 } = {}) {
  const v = down(g), F = (x) => (typeof x === "function" ? x : () => x), L = list.map((q) => { const wide = [q.r, q.wall].some((x) => typeof x === "function"), r = F(q.r), w = F(q.wall ?? ((u) => r(u) * (q.kind === "artery" || !q.kind ? 0.36 : 0.2))); return { ...q, c: q.color ?? wallColor(look, q.kind), wide, r, w, R: r(0.5), W: w(0.5) }; });
  // a band kr inside widths plus kw walls plus e across, slid toward the light by off
  const line = (q, c, kr, kw, e = 0, off = 0, al = 1) => { const pts = off ? q.pts.map((p) => add(p, v, off)) : q.pts; q.wide ? g.poly(ribbon(pts, (u) => Math.max(0.1, kr * q.r(u) + kw * q.w(u) + e)), { fill: c, alpha: al }) : g.line(pts, { stroke: c, thick: 2 * (kr * q.R + kw * q.W + e), alpha: al, cap: "butt" }); };
  return g.with({ alpha: a }, () => {
    for (const q of L) line(q, look.edge, 1, 1, 1.1 * g.px);
    for (const q of L) line(q, shade(q.c, -0.3), 1, 1);
    if (!open) { for (const q of L) line(q, q.c, 0.78, 0.78, 0, -0.2 * (q.R + q.W)); for (const q of L) line(q, shade(q.c, 0.45), 0.17, 0.17, 0, -0.46 * (q.R + q.W), 0.7); return; }
    for (const q of L) line(q, q.c, 1, 0.75, 0, -0.25 * q.W);
    for (const q of L) line(q, look.edge, 1, 0, 0.9 * g.px);
    for (const q of L) line(q, look.deep, 1, 0);
    for (const q of L) line(q, mix(look.deep, q.c, 0.13), 0.65, 0, 0, 0.33 * q.R);
  });
}

/** A valve seen from the side: two flaps hinged on the walls at a and b. side: -1 or 1, the side of the line from a to b that blood is let through to.
 *  open: 0 shut to 1 open. The flaps have a fixed length, so they can only swing. strings: two points inside the chamber that hold the tips (heart valves between chambers have them). */
export function valve(g, look, { a, b, open = 1, side = 1, strings, color = look.bone, thick = 0.07 }) {
  const w = dist(a, b), into = unit(sub(b, a)), on = perp(into).map((v) => v * side), len = w * 0.61, shut = Math.asin(0.485 / 0.61), swing = lerp(shut, rad(9), open);
  [[a, 1], [b, -1]].forEach(([h, k], i) => {
    const tip = add(add(h, on, len * Math.cos(swing)), into, k * len * Math.sin(swing)), mid = add([lerp(h[0], tip[0], 0.5), lerp(h[1], tip[1], 0.5)], add([0, 0], unit(add(on.map((v) => -v), into, k * 0.7)), 1), w * lerp(0.13, 0.02, open)), curve = through([h, mid, tip], 10), T = w * thick;
    if (strings) for (const d of [0, -0.16, -0.32]) { const p = curve[Math.round((1 + d) * (curve.length - 1))], q = strings[i]; g.line(through([p, add([lerp(p[0], q[0], 0.5), lerp(p[1], q[1], 0.5)], into, k * -w * 0.03 * open * (1 + d * 4)), q], 8), { stroke: shade(color, -0.12), width: Math.max(0.8, (w * 0.008) / g.px) }); }
    wax(g, ribbon(curve, (u) => T * (1 - 0.62 * u), true), color, { depth: T * 1.1, width: 1 });
  });
  return g;
}

// ---- The heart ---------------------------------------------------------------------------------------------------------------
/** One heartbeat as numbers from 0 to 1. t in seconds, period in seconds (0.9 is a resting adult). The upper chambers squeeze first, then the lower ones.
 *  Returns { atria, ventricles, inlets, outlets }: how squeezed the chambers are, how open the valves are. */
export function beat(t, period = 0.9) {
  const u = mod(t / period, 1), up = (a, b, c, d) => phase(u, a, b) * (1 - phase(u, c, d));
  return { u, atria: up(0, 0.1, 0.16, 0.3), ventricles: up(0.18, 0.4, 0.5, 0.66), inlets: 1 - up(0.17, 0.215, 0.555, 0.62), outlets: up(0.225, 0.28, 0.49, 0.54) };
}
const squash = (pts, a, b, wide, long) => { const u = unit(sub(b, a)); return pts.map((p) => { const d = sub(p, a), s = d[0] * u[0] + d[1] * u[1], n = [d[0] - s * u[0], d[1] - s * u[1]]; return add(add(a, u, s * (s > 0 ? 1 - long : 1)), n, s > 0 ? 1 - wide * smooth(s / 60) : 1); }); };
const H = {
  body: [[-152, -100], [-176, -46], [-182, 20], [-176, 84], [-150, 122], [-106, 150], [-48, 178], [14, 210], [76, 234], [126, 226], [170, 176], [194, 104], [200, 30], [186, -30], [180, -84], [156, -116], [108, -128], [60, -112], [22, -84], [-20, -70], [-68, -74], [-90, -102]],
  RA: [[-140, -98], [-157, -44], [-165, 15], [-160, 92], [-124, 92], [-114, 78], [-56, 26], [-64, -20], [-78, -60], [-96, -98]],
  RV: [[-114, 78], [-98, 122], [-50, 154], [10, 190], [62, 208], [46, 152], [18, 92], [-4, 30], [-14, -42], [-62, -60], [-62, -12], [-56, 26]],
  LA: [[72, -28], [58, -60], [72, -94], [112, -109], [150, -99], [163, -70], [154, -38], [142, -22]],
  LV: [[72, -28], [52, -62], [6, -36], [24, 12], [46, 74], [76, 136], [108, 184], [138, 132], [150, 74], [150, 22], [142, -22]],
};
/** Where the heart's openings are: [hinge, hinge]. in: from an upper to a lower chamber. out: from a lower chamber to an artery. */
export const HEART = {
  inRight: [[-114, 78], [-56, 26]], inLeft: [[72, -28], [142, -22]], outRight: [[-62, -60], [-14, -42]], outLeft: [[6, -36], [52, -62]],
  aorta: through([[30, -46], [2, -96], [-34, -150], [-46, -206], [-20, -260], [40, -286], [98, -262], [122, -206], [122, -130], [100, 0], [60, 420], [40, 900]], 10),
  toHead: through([[-24, -254], [-46, -330], [-84, -400], [-104, -480], [-104, -620], [-108, -800], [-120, -960], [-128, -1080]], 8), toHead2: through([[26, -284], [32, -360], [58, -480], [96, -620], [106, -800], [120, -960], [128, -1080]], 8), toArm: through([[72, -278], [84, -334], [122, -404], [204, -452], [330, -466]], 8),
  lungArtery: through([[-38, -50], [-22, -100], [12, -140], [46, -168], [96, -184], [156, -188], [214, -180]], 9), lungArteryRight: through([[14, -138], [-40, -166], [-120, -168], [-214, -160]], 8),
  armArtery: through([[204, -452], [330, -466], [450, -462], [540, -436], [604, -392]], 8), armVein: through([[570, -364], [520, -400], [430, -424], [300, -436], [150, -440], [10, -436], [-70, -424], [-112, -386], [-118, -320]], 8),
  topVein: through([[-118, -430], [-118, -300], [-118, -170], [-118, -84]], 8), lowVein: through([[-142, 84], [-140, 170], [-120, 300], [-60, 460], [-40, 900]], 8), lungVeins: [through([[262, -112], [210, -96], [152, -86]], 6), through([[250, -30], [205, -44], [150, -56]], 6)],
  /** The way through the right side, from the top vein to the lung, and through the left side, from the lung to the arm. Cells travel along these. */
  right: through([[-118, -430], [-118, -300], [-118, -170], [-119, -70], [-116, 0], [-92, 48], [-62, 92], [-22, 118], [-6, 84], [-22, 24], [-37, -30], [-32, -72], [-12, -116], [24, -152], [70, -177], [140, -187], [214, -180]], 9),
  left: through([[262, -112], [210, -96], [152, -86], [116, -68], [107, -28], [104, 30], [98, 84], [76, 92], [54, 34], [34, -34], [20, -68], [-6, -108], [-36, -156], [-46, -206], [-20, -260], [30, -284], [70, -290], [86, -336], [122, -404], [204, -452], [330, -466]], 9),
};
/** The heart, cut open from the front. state: from beat(t), or your own { atria, ventricles, inlets, outlets }.
 *  inside(layer) is called with "back" (blood in the aorta and the veins), "chambers" and "front" (blood in the artery to the lungs), so cells sit behind and in front of the right things.
 *  With "chambers" it also gets the outlines of the four rooms: g.with({ clip: rooms }, ...) keeps cells behind the walls.
 *  vesselsOn: false leaves the big vessels out. lungsOn: false leaves out only the ones that go to the lungs. */
export function heart(g, look, { at = [0, 0], scale = 1, state = beat(0.7), inside = () => {}, vesselsOn = true, lungsOn = true, color = look.muscle } = {}) {
  const { atria: A, ventricles: V, inlets, outlets } = state, sm = (p) => through(p, 7, true);
  const body = sm(squash(H.body, [0, -40], [112, 210], 0.07 * V, 0.05 * V)), RA = sm(squash(H.RA, [-112, -98], [-114, 92], 0.26 * A, 0)), LA = sm(squash(H.LA, [112, -109], [107, -25], 0.2 * A, 0)), RV = sm(squash(H.RV, [-48, 0], [54, 206], 0.3 * V, 0.09 * V)), LV = sm(squash(H.LV, [62, -36], [108, 186], 0.5 * V, 0.14 * V)), wall = mix(color, look.deep, 0.74), T = Math.max(1, 0.5 / g.px);
  g.with({ at, scale }, () => {
    if (vesselsOn) { vessels(g, look, [{ pts: HEART.topVein, r: 22, kind: "vein" }, { pts: HEART.lowVein, r: 19, kind: "vein" }, ...(lungsOn ? HEART.lungVeins.map((pts) => ({ pts, r: 12, kind: "vein" })) : [])]); if (lungsOn) vessels(g, look, [{ pts: HEART.lungArteryRight, r: 17, kind: "artery" }]); vessels(g, look, [{ pts: HEART.toHead, r: 12, kind: "artery" }, { pts: HEART.toHead2, r: 9, kind: "artery" }, { pts: HEART.toArm, r: 11, kind: "artery" }, { pts: HEART.aorta, r: 24, kind: "artery" }]); }
    inside("back");
    wax(g, body, color, { depth: 26, steps: 5, width: 1.3 });
    // the grain of the muscle, wrapped around the two pumping chambers
    g.with({ clip: body }, () => g.line(range(9, (k) => { const u = (k + 0.7) / 9; return range(34, (i) => { const v = i / 33, a = lerp(-0.32, 2.75, v), r = lerp(1.04, 1.62, u); return [66 + Math.cos(a) * 92 * r * (1 - 0.05 * V) + 34 * Math.sin(a) * r, 40 + Math.sin(a) * 112 * r + spread(k, 4) * 3]; }); }), { stroke: shade(color, -0.42), width: 0.8 * T, alpha: 0.4 }));
    for (const [c, tint] of [[RA, 0], [LA, 0], [RV, 0], [LV, 0]]) { wax(g, c, wall, { hollow: true, depth: 15, steps: 3, width: 1.2, light: 0.5, dark: 1.2 }); }
    for (const [c, n, s] of [[RV, 9, 1], [LV, 11, 2]]) g.with({ clip: c }, () => g.line(range(n, (k) => { const x = s === 1 ? -100 + k * 19 : 24 + k * 13; return through(range(6, (i) => [x + i * 9 + spread(i + k * 7, s) * 5, 20 + (s === 1 ? 40 : -10) + i * 32]), 4); }), { stroke: shade(wall, 0.24), width: 1.3 * T, alpha: 0.22 }));
    inside("chambers", [RA, LA, RV, LV]);
    const pap = (c, base, tip, r) => { const u = unit(sub(tip, base)), n = perp(u); g.with({ clip: c }, () => wax(g, through([add(base, n, r), add(add(base, u, dist(base, tip) * 0.55), n, r * 0.62), add(tip, n, r * 0.3), add(tip, u, 3), add(tip, n, -r * 0.3), add(add(base, u, dist(base, tip) * 0.55), n, -r * 0.62), add(base, n, -r)], 7), shade(color, -0.06), { depth: 8, steps: 4 })); return tip; };
    const R1 = pap(RV, [-88 + 14 * V, 176], [-60, 120 - 8 * V], 24), R2 = pap(RV, [46, 172], [6, 112 - 8 * V], 20), L1 = pap(LV, [44 + 12 * V, 120], [78, 66 - 8 * V], 22), L2 = pap(LV, [166 - 36 * V, 128], [130 - 25 * V, 64 - 6 * V], 22);
    valve(g, look, { a: HEART.inRight[0], b: HEART.inRight[1], side: 1, open: inlets, strings: [R1, R2] }); valve(g, look, { a: HEART.inLeft[0], b: HEART.inLeft[1], side: 1, open: inlets, strings: [L1, L2] }); valve(g, look, { a: HEART.outLeft[0], b: HEART.outLeft[1], side: -1, open: outlets });
    // the way out to the lungs passes in front of the aorta
    if (vesselsOn) vessels(g, look, [{ pts: HEART.lungArtery, r: 24, kind: "artery" }]); valve(g, look, { a: HEART.outRight[0], b: HEART.outRight[1], side: -1, open: outlets });
    inside("front");
  });
  return g;
}

// ---- The chest ---------------------------------------------------------------------------------------------------------------
// The top of the diaphragm, from one side of the ribs to the other, relaxed and pulled flat. The heart rests on the middle, so the middle hardly moves.
const DOME = [through([[-486, 440], [-452, 306], [-366, 186], [-250, 150], [-130, 190], [0, 238], [100, 244], [172, 226], [270, 176], [368, 208], [452, 314], [486, 440]], 10), through([[-506, 440], [-470, 372], [-376, 282], [-256, 254], [-130, 252], [0, 252], [100, 258], [172, 262], [274, 266], [378, 292], [470, 378], [506, 440]], 10)];
/** The line of the diaphragm at a given breath. fill: 0 breathed out (a high dome) to 1 breathed in (pulled down flat). */
export const domeLine = (fill) => DOME[0].map((p, i) => [lerp(p[0], DOME[1][i][0], fill), lerp(p[1], DOME[1][i][1], fill)]);
const domeAt = (x, line) => { if (x >= line.at(-1)[0]) return line.at(-1)[1]; let lo = 0, hi = line.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; line[m][0] < x ? (lo = m) : (hi = m); } const [a, b] = [line[lo], line[hi]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0] || 1))); };
/** One breath: 0 empty to 1 full, over `period` seconds. In is a little quicker than out. */
export const breath = (t, period = 4.4) => { const u = mod(t / period, 1); return u < 0.42 ? smooth(u / 0.42) : 1 - smooth((u - 0.42) / 0.52); };
/** Where a point of the lungs goes when they fill: down with the diaphragm and out with the ribs. */
export const inflate = ([x, y], fill, line = domeLine(fill)) => { const d0 = domeAt(x, DOME[0]), d1 = domeAt(x * (1 + 0.04 * fill), line); return [x * (1 + 0.04 * fill), y + (d1 - d0) * part(y, -200, d0) - 10 * fill * part(-y, 100, 480)]; };
const LUNG = {
  left: through([[150, -470], [196, -506], [262, -492], [338, -424], [406, -300], [448, -140], [468, 40], [466, 200], [458, 306], [404, 230], [330, 184], [262, 168], [212, 188], [196, 120], [214, 40], [204, -40], [172, -110], [140, -190], [122, -320]], 6, true),
  right: through([[-146, -470], [-194, -508], [-262, -494], [-340, -424], [-410, -300], [-454, -140], [-474, 40], [-472, 200], [-460, 300], [-408, 222], [-330, 164], [-240, 142], [-150, 172], [-118, 60], [-112, -80], [-116, -220], [-122, -340]], 6, true),
};
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (poly[i][1] > p[1] !== poly[j][1] > p[1] && p[0] < ((poly[j][0] - poly[i][0]) * (p[1] - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };
// The airways: a tube that keeps splitting in two until every part of the lung has its own twig.
const airways = (from, dir, poly, seed) => {
  const pts = []; for (let y = -480; y < 330; y += 41) for (let x = -470; x < 470; x += 41) { const p = [x + spread(pts.length, seed) * 15, y + spread(pts.length, seed + 1) * 15], c = [p[0] * 0.95 + from[0] * 0.05, p[1] * 0.95 + from[1] * 0.05]; if (inside(p, poly) && inside([p[0] + 16, p[1]], poly) && inside([p[0] - 16, p[1]], poly) && inside([p[0], p[1] + 18], poly) && inside(c, poly) && dist(p, from) > 60) pts.push(p); }
  const out = [], grow = (a, d, set, k) => {
    const m = [0, 1].map((j) => set.reduce((q, p) => q + p[j], 0) / set.length); if (set.length === 1) { out.push({ a, b: set[0], c: add(a, d, dist(a, set[0]) * 0.3), k, n: 1 }); return; }
    const reach = k < 1 ? 0.62 : 0.5, b = [lerp(a[0], m[0], reach), lerp(a[1], m[1], reach)]; out.push({ a, b, c: add(a, d, dist(a, b) * 0.4), k, n: set.length });
    let xx = 0, xy = 0, yy = 0; for (const p of set) { const u = p[0] - m[0], v = p[1] - m[1]; xx += u * u; xy += u * v; yy += v * v; } const th = 0.5 * Math.atan2(2 * xy, xx - yy), ax = [Math.cos(th), Math.sin(th)], side = [...set].sort((p, q) => p[0] * ax[0] + p[1] * ax[1] - q[0] * ax[0] - q[1] * ax[1]), h = side.length >> 1, nd = unit(sub(b, a)); grow(b, nd, side.slice(0, h), k + 1); grow(b, nd, side.slice(h), k + 1);
  };
  grow(from, dir, pts, 0); return out;
};
const TREE = { left: airways([128, -168], unit([0.85, 0.5]), LUNG.left, 5), right: airways([-122, -168], unit([-0.85, 0.5]), LUNG.right, 9) };
const bend = (a, c, b, n = 6) => range(n + 1, (i) => { const u = i / n, v = 1 - u; return [v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], v * v * a[1] + 2 * u * v * c[1] + u * u * b[1]]; });
export const lungColor = (look) => mix(look.muscle, look.bone, 0.5);
/** The lungs, the windpipe and its branches. fill: 0 to 1, from breath(t). airOn: false leaves the airways out. side: "both", "left" (their left, on our right) or "right". */
export function lungs(g, look, { at = [0, 0], scale = 1, fill = 0.4, side = "both", airOn = true, alpha: a = 1 } = {}) {
  const line = domeLine(fill), W = (p) => inflate(p, fill, line), sides = side === "both" ? ["right", "left"] : [side], pink = mix(lungColor(look), look.body, 0.12), cream = mix(look.bone, look.muscle, 0.14);
  return g.with({ at, scale, alpha: a }, () => {
    for (const k of sides) {
      const shape = LUNG[k].map(W); wax(g, shape, pink, { depth: 34, steps: 5, width: 1.3, dark: 0.9 });
      const s = k === "left" ? 1 : -1, cuts = k === "left" ? [[[128, -330], [230, -200], [330, 0], [404, 226]]] : [[[-122, -330], [-240, -190], [-350, 10], [-420, 232]], [[-250, -176], [-340, -180], [-452, -150]]];
      g.with({ clip: shape }, () => { const L = cuts.map((q) => through(q, 8).map(W)); g.line(L, { stroke: shade(pink, -0.4), thick: 5, alpha: 0.35 }).line(L.map((q) => q.map((p) => add(p, [0, -2.5]))), { stroke: shade(pink, -0.62), width: 1.2, alpha: 0.8 }); });
      if (airOn) {
        const V = seen(g), tree = TREE[k].filter((b) => Math.max(b.a[0], b.b[0]) > V[0] - 60 && Math.min(b.a[0], b.b[0]) < V[2] + 60 && Math.max(b.a[1], b.b[1]) > V[1] - 160 && Math.min(b.a[1], b.b[1]) < V[3] + 60), tubes = [[1, 2, 2.6], [2, 4, 4], [4, 8, 6], [8, 18, 9], [18, 40, 13], [40, 400, 19]].map(([lo, hi, r]) => [r, tree.filter((b) => b.n >= lo && b.n < hi).map((b) => bend(W(b.a), W(b.c), W(b.b)))]).filter((q) => q[1].length), ends = tree.filter((b) => b.n === 1).map((b) => W(b.b));
        for (const [r, set] of tubes) g.line(set, { stroke: shade(pink, -0.6), thick: 2 * r + 2 * g.px }); g.line(ends.map((p) => [p, add(p, [0.01, 0])]), { stroke: shade(pink, -0.6), thick: 9.2 + 1.5 * g.px });
        for (const [r, set] of tubes) g.line(set, { stroke: shade(cream, -0.18), thick: 2 * r }); g.line(ends.map((p) => [p, add(p, [0.01, 0])]), { stroke: shade(cream, 0.12), thick: 9.2 });
        for (const [r, set] of tubes) g.line(set, { stroke: shade(cream, 0.12), thick: r * 0.9 });
      }
    }
    if (airOn) windpipe(g, look);
  });
}
/** The windpipe, with its stiff rings, from the throat to the fork. Part of lungs(), but also useful behind the heart. */
export function windpipe(g, look) {
  const c = mix(look.bone, look.muscle, 0.14), list = [through([[0, -740], [0, -480], [2, -262]], 12), through([[2, -262], [44, -212], [128, -168]], 8), through([[2, -262], [-42, -212], [-122, -168]], 8)], R = [27, 18, 19];
  list.forEach((p, i) => g.line(p, { stroke: look.edge, thick: 2 * R[i] + 2.4 * g.px, cap: i ? "round" : "butt" })); list.forEach((p, i) => g.line(p, { stroke: shade(c, -0.3), thick: 2 * R[i], cap: i ? "round" : "butt" }));
  list.forEach((p, i) => { const T = track(p); for (let d = 8; d < T.L - 6; d += 17) { const q = T.at(d), n = perp(q.dir), arc = range(9, (k) => { const v = (k / 8) * 2 - 1; return add(add(q.p, n, v * R[i]), q.dir, 5 * (1 - v * v)); }); g.line(arc, { stroke: c, thick: 10, cap: "butt" }).line(arc.slice(3, 8), { stroke: shade(c, 0.4), thick: 2.6, alpha: 0.7 }); } });
}
/** The diaphragm: a sheet of muscle under the lungs. fill as in lungs(). */
export function diaphragm(g, look, { at = [0, 0], scale = 1, fill = 0.4, thick = 22 } = {}) {
  const line = domeLine(fill).slice(5, -5), T = track(line);
  return g.with({ at, scale }, () => { wax(g, [...line, ...line.map((p) => add(p, [0, thick * (1 + 0.5 * fill)])).reverse()], look.muscle, { depth: 7, width: 1.3 }); g.line(range(60, (i) => { const { p } = T.at((T.L * (i + 0.5)) / 60); return [add(p, [0, 3]), add(p, [2, thick - 1])]; }), { stroke: shade(look.muscle, -0.45), width: 0.8, alpha: 0.6 }); });
}
/** The ribs at the back of the chest, behind the lungs. They lift a little as the chest fills. dim: 0 bright bone, 1 lost in the page. */
export function ribs(g, look, { at = [0, 0], scale = 1, fill = 0.4, dim = 0.45 } = {}) {
  const c = mix(look.bone, look.body, dim), W = [210, 300, 368, 420, 456, 482, 496, 500, 488, 456];
  return g.with({ at, scale }, () => { for (let k = 0; k < 10; k++) for (const s of [-1, 1]) { const y = -492 + k * 70, w = W[k] * (1 + 0.03 * fill), d = 92 + k * 13 - 20 * fill, p = through([[s * 34, y], [s * w * 0.42, y - 14], [s * w * 0.82, y + d * 0.42], [s * w, y + d], [s * w * 0.97, y + d + 60]], 8); g.line(p, { stroke: look.edge, thick: 21 + 2 * g.px, alpha: 0.7 }).line(p, { stroke: shade(c, -0.2), thick: 21 }).line(p.map((q) => add(q, [0, -4])), { stroke: c, thick: 10 }); } });
}
/** The backbone from the front: one bone for every 2.5 cm, from y0 down to y1. */
export function spine(g, look, { at = [0, 0], scale = 1, y0 = -760, y1 = 760, dim = 0.3 } = {}) {
  const c = mix(look.bone, look.body, dim);
  return g.with({ at, scale }, () => { for (let y = y0, i = 0; y < y1; y += 75, i++) { const w = 38 + clamp((y + 760) / 1500) * 26; wax(g, through([[-w * 1.75, y + 30], [-w * 0.9, y + 16], [-w, y + 4], [0, y + 8], [w, y + 4], [w * 0.9, y + 16], [w * 1.75, y + 30], [w * 0.95, y + 46], [w, y + 62], [0, y + 58], [-w, y + 62], [-w * 0.95, y + 46]], 4, true), c, { depth: 9, width: 1 }); } });
}
/** An air sac cut open: a bubble with a wall one flat cell thick, their nuclei showing as bumps. at, r. wall: its thickness. from and to: the arc that is drawn, in radians, to leave a mouth. */
export function airSac(g, look, { at, r, wall = r * 0.07, from = 0, to = TAU, cells = 11 }) {
  const c = lungColor(look), full = to - from > TAU - 0.01, pts = range(97, (i) => polar(r, lerp(from, to, i / 96), at)), bump = (u) => { const k = mod(u * cells, 1) - 0.5; return (wall / 2) * (1 + 1.5 * Math.exp(-((k / 0.13) ** 2))); };
  g.circle(at, r, { fill: g.radial(at, r, [[0, mix(look.body, look.bone, 0.2)], [0.75, mix(look.body, look.bone, 0.13)], [1, look.body]], add(at, [r * 0.3, r * 0.35])) });
  wax(g, full ? [ribbon(pts, bump).slice(0, 97), ribbon(pts, bump).slice(97)] : ribbon(pts, bump, true), c, { depth: wall * 0.45, width: 1.1 });
  g.line(range(cells, (k) => { const a = lerp(from, to, (k + 0.02) / cells), q = polar(r, a, at), d = [Math.cos(a), Math.sin(a)]; return [add(q, d, -wall * 0.5), add(q, d, wall * 0.5)]; }), { stroke: shade(c, -0.6), width: 1 });
  for (let k = 0; k < cells; k++) { const a = lerp(from, to, (k + 0.5) / cells); g.ellipse(polar(r, a, at), wall * 0.82, wall * 0.42, { fill: shade(c, -0.35), stroke: shade(c, -0.6), width: 0.7 }, a + Math.PI / 2); }
  return g;
}
/** One oxygen molecule: two atoms side by side. used: true makes it carbon dioxide, three in a row and gray-blue. */
export function gas(g, look, { at, r = 2, rot = 0, used = false, alpha: a = 1 }) {
  const c = used ? look.vein : look.ink; return g.with({ at, rot, alpha: a }, () => { for (const [x, k, q] of used ? [[-1.5, 0.95, 0], [1.5, 0.95, 0], [0, 1, -0.35]] : [[-0.8, 1, 0], [0.8, 1, 0]]) g.circle([x * r, 0], r * k, { fill: g.radial([x * r, 0], r * k, [[0, shade(c, 0.35 + q)], [0.6, shade(c, q)], [1, shade(c, q - 0.35)]], [(x - 0.35) * r, -r * 0.35]), stroke: look.edge, width: 0.9 }); });
}

// ---- Bones, muscles, the arm -------------------------------------------------------------------------------------------------
/** A long bone from a to b. r: half the shaft. ends: half the width at a and at b. ball: true gives a round head at a, leaning to one side (lean -1 or 1). */
export function bone(g, look, { a, b, r = 14, ends = [30, 30], ball = false, lean = 1, color = look.bone }) {
  const L = dist(a, b), [A, B] = ends, tail = [[L - 2.1 * B, -r], [L - 0.8 * B, -0.86 * B], [L + 0.1 * B, -B], [L + 0.52 * B, -0.5 * B], [L + 0.22 * B, 0], [L + 0.52 * B, 0.5 * B], [L + 0.1 * B, B], [L - 0.8 * B, 0.86 * B], [L - 2.1 * B, r]], mid = [[L * 0.5, -r * 0.88]], back = [[L * 0.5, r * 0.88]];
  const head = ball ? [[2.4 * A, r * 1.05], [1.05 * A, r * 1.5], [0.35 * A, A * 0.86], [-0.35 * A, A * 0.72], [-0.8 * A, A * 0.1], [-0.92 * A, -A * 0.5], [-0.5 * A, -A * 1.12], [0.2 * A, -A * 1.2], [0.72 * A, -A * 0.78], [1.15 * A, -r * 1.35], [2.4 * A, -r * 1.05]] : [[2.1 * A, r], [0.8 * A, 0.86 * A], [-0.1 * A, A], [-0.52 * A, 0.5 * A], [-0.22 * A, 0], [-0.52 * A, -0.5 * A], [-0.1 * A, -A], [0.8 * A, -0.86 * A], [2.1 * A, -r]];
  const shape = through([...head, ...mid, ...tail, ...back], 7, true), u = unit(sub(b, a)), n = perp(u), at = ([x, y]) => add(add(a, u, x), n, y * (ball ? lean : 1));
  wax(g, shape.map(at), color, { depth: r * 0.7, steps: 4 });
  return g.line([[[L * 0.2, -r * 0.2], [L * 0.42, r * 0.1]], [[L * 0.5, -r * 0.3], [L * 0.74, 0]]].map((q) => q.map(at)), { stroke: shade(color, -0.3), width: 0.8, alpha: 0.6 });
}
/** How thick a muscle is at a given length: it never loses volume, so it gets fatter as it gets shorter. thick is half its width at the length `rest`. */
export const bulge = (length, rest, thick) => thick * Math.sqrt(rest / Math.max(length, rest * 0.3));
/** A muscle with a tendon at each end, from bone point a to bone point b. rest: the length of the red part at rest, thick: half its width then.
 *  tendons: their lengths, which never change. side: -1 or 1, which way it bulges. pull: 0 to 1, how hard it is working (it warms in color). */
export function muscle(g, look, { a, b, tendons = [40, 60], rest, thick = 40, side = 1, pull = 0, color = look.muscle }) {
  const u = unit(sub(b, a)), n = perp(u), L = Math.max(8, dist(a, b) - tendons[0] - tendons[1]), W = bulge(L, rest ?? L, thick), at = (x, y) => add(add(a, u, tendons[0] + x * L), n, y), c = mix(shade(color, -0.1), mix(color, look.blood, 0.25), pull);
  const half = (x) => W * Math.sin(Math.PI * clamp(x)) ** 0.72, base = (x) => side * W * 0.34 * Math.sin(Math.PI * clamp(x)), cord = mix(look.bone, look.muscle, 0.12), tw = thick * 0.2;
  wax(g, ribbon([a, at(0.1, base(0.1))], (v) => tw * (1 + v * 0.6)), cord, { depth: tw * 0.6 }); wax(g, ribbon([at(0.9, base(0.9)), b], (v) => tw * (1.6 - 0.6 * v)), cord, { depth: tw * 0.6 });
  const X = range(41, (i) => i / 40), shape = [...X.map((x) => at(x, base(x) + half(x))), ...[...X].reverse().map((x) => at(x, base(x) - half(x)))];
  wax(g, shape, c, { depth: W * 0.5, steps: 5, width: 1.2 });
  return g.line(range(7, (k) => { const v = ((k + 1) / 8) * 2 - 1; return X.slice(2, 39).map((x) => at(x, base(x) + half(x) * v * 0.96)); }), { stroke: shade(c, -0.42), width: 0.9, alpha: 0.5 });
}
const ARM = { L1: 880, L2: 760, S: [560, -430] };
/** The collar bones, and the shoulder blades behind the ribs. part: "front" draws the collar bones, "back" the blades. */
export function shoulders(g, look, { at = [0, 0], scale = 1, part: which = "front", dim = 0 } = {}) {
  const c = mix(look.bone, look.body, dim);
  return g.with({ at, scale }, () => { for (const s of [-1, 1]) which === "front" ? wax(g, ribbon(through([[s * 52, -486], [s * 170, -478], [s * 300, -512], [s * 430, -536], [s * 548, -526]], 8), (u) => (15 + 9 * (2 * u - 1) ** 2) * Math.min(1, 0.45 + u * 9), true), c, { depth: 11, steps: 4 }) : wax(g, through([[s * 548, -516], [s * 590, -486], [s * 560, -462], [s * 524, -440], [s * 516, -380], [s * 478, -300], [s * 414, -76], [s * 388, -80], [s * 330, -300], [s * 318, -420], [s * 380, -452]], 6, true), c, { depth: 18, steps: 5 }); });
}
/** Every point of the arm for a given pose, in body coordinates (the shoulder is at `at`). upper and fore: directions of the two halves in degrees
 *  (0 points right, 90 down). hand: extra bend of the wrist. Returns { S, E, W, tip, u, v, artery, vein, nerve, biceps, triceps }: shoulder, elbow, wrist, fingertip, and lines for the vessels and the nerve from shoulder to fingertip. */
export function armAt({ at = ARM.S, upper = 40, fore = -12, hand = 0 } = {}) {
  const S = at, u = polar(1, rad(upper)), v = polar(1, rad(fore)), h = polar(1, rad(fore + hand)), n = [u[1], -u[0]], m = [v[1], -v[0]], q = [h[1], -h[0]], E = add(S, u, ARM.L1), W = add(E, v, ARM.L2), on = (o, d, s, x, y) => add(add(o, d, x), s, y), H = (x, y) => on(W, h, q, x, -y), flex = clamp((upper - fore) / 130);
  const run = (k) => through([on(S, u, n, 60, k + 8), on(S, u, n, 260, k + 4), on(S, u, n, 560, k), on(S, u, n, 780 - 60 * flex, k + 22), add(E, unit(add(n, m)), 34 + k * (1 - 0.35 * flex) + 26 * flex), on(E, v, m, 130 + 70 * flex, k + 14), on(E, v, m, 420, k * 0.7), on(W, v, m, -80, k * 0.5), H(90, -k * 0.35), H(250, -22 - k * 0.16), H(400, -12 - k * 0.1), H(516, -14 - k * 0.05)], 9);
  return { S, E, W, u, v, n, m, h, q, tip: H(540, -14), H, upper, fore, hand, artery: run(-10), vein: run(-52), nerve: run(28), biceps: { a: on(S, u, n, 6, 62), b: on(E, v, m, 128, 6) }, triceps: { a: on(S, u, n, 150, -46), b: on(E, v, m, -60, -30) } };
}
const HAND = through([[-20, -66], [60, -80], [150, -84], [232, -80], [262, -74], [340, -58], [440, -44], [506, -40], [536, -28], [544, -10], [530, 8], [470, 14], [390, 16], [330, 22], [338, 60], [330, 104], [296, 134], [240, 142], [170, 128], [90, 98], [40, 74], [-20, 66]], 7, true), THUMB = through([[70, 34], [130, 8], [200, 6], [256, 18], [318, 24], [352, 38], [350, 60], [318, 72], [256, 74], [200, 84], [140, 96], [92, 82]], 7, true);
const limb = (A) => [range(48, (i) => polar(116, (i / 48) * TAU, A.S)), ribbon(range(25, (i) => add(A.S, A.u, i * 36.6)), (x) => 112 + 4 * (1 - x) + 34 * Math.sin(Math.PI * x ** 0.62)), range(48, (i) => polar(112, (i / 48) * TAU, A.E)), ribbon(range(13, (i) => add(A.E, A.v, (i / 12) * ARM.L2)), (x) => lerp(112, 66, x) + 26 * Math.sin(Math.PI * x ** 0.6)), HAND.map(([x, y]) => A.H(x, y))];
const rim = (look) => mix(look.body, look.muscle, 0.5);
const flesh = (g, look, shapes, color = look.body) => { for (const s of shapes) g.poly(s, { stroke: rim(look), width: 2.6 }); for (const s of shapes) g.poly(s, { fill: color }); return g; };
/** The left arm, its skin a flat shape with bones and muscles showing. pose: from armAt(). pulls: { biceps, triceps } 0 to 1. skin, bones, muscles: false leaves them out. */
export function arm(g, look, { pose = armAt(), scale = 1, offset = [0, 0], pulls = {}, skin = true, bones = true, muscles = true } = {}) {
  const A = pose, on = (o, d, s, x, y) => add(add(o, d, x), s, y);
  return g.with({ at: offset, scale }, () => {
    if (skin) flesh(g, look, limb(A));
    if (bones) {
      // the back of the hand is up, so the radius lies across the ulna
      wax(g, through([[-78, -34], [-50, -48], [-6, -40], [40, -26], [200, -14], [500, 2], [690, 10], [738, 0], [748, 18], [736, 40], [690, 32], [480, 26], [200, 14], [60, 6], [18, -4], [-14, 4], [-30, 26], [-64, 14]], 7, true).map(([x, y]) => on(A.E, A.v, A.m, x, y)), look.bone, { depth: 9, steps: 4 });
      bone(g, look, { a: on(A.E, A.v, A.m, 34, 30), b: on(A.W, A.v, A.m, -8, -24), r: 12, ends: [20, 28] });
      bone(g, look, { a: add(A.S, A.u, 14), b: add(A.E, A.u, -14), r: 20, ends: [50, 44], ball: true });
      hand(g, look, { pose: A, skin: false });
    }
    if (muscles) { muscle(g, look, { ...A.triceps, tendons: [30, 120], rest: 520, thick: 54, side: -1, pull: pulls.triceps ?? 0 }); muscle(g, look, { ...A.biceps, tendons: [90, 150], rest: 560, thick: 58, side: -1, pull: pulls.biceps ?? 0 }); }
  });
}
/** A pointing left hand from the thumb side, palm down. pose: from armAt(), or give at (the wrist), rot in degrees and scale. skin: draw its flat shape. bones: draw its bones. */
export function hand(g, look, { pose, at, rot = 0, scale = 1, skin = true, bones = true, color = look.body }) {
  const o = pose ? { at: pose.W, rot: rad(pose.fore + pose.hand) } : { at, rot: rad(rot), scale };
  return g.with(o, () => {
    if (skin) flesh(g, look, [HAND], color);
    if (bones) { for (const [x, y, r] of [[14, -30, 17], [16, 8, 18], [44, -14, 16], [46, 22, 15], [44, -44, 13], [70, -26, 13], [72, 8, 13]]) wax(g, range(28, (i) => { const a = (i / 28) * TAU; return polar(r * (1 + 0.07 * Math.sin(2 * a + x) + 0.05 * Math.sin(3 * a + y)), a, [x, y]); }), look.bone, { depth: 5 }); for (const [a, b, r, e] of [[[84, 34], [236, 66], 8, [13, 13]], [[84, 16], [250, 36], 8, [13, 13]], [[246, 92], [302, 104], 7, [11, 11]], [[268, 44], [322, 84], 7, [11, 11]], [[86, -32], [234, -46], 9, [14, 15]], [[258, -46], [376, -24], 8, [13, 12]], [[390, -21], [462, -16], 7, [11, 10]], [[474, -15], [520, -13], 5, [10, 8]]]) bone(g, look, { a, b, r, ends: e }); }
    if (skin || bones) { g.poly(THUMB, { fill: mix(color, look.muscle, 0.1), stroke: rim(look), width: 1.2, alpha: bones ? 0.4 : 1 }); if (!bones) g.line([[[236, 84], [286, 96], [328, 84]], [[222, 112], [270, 122], [316, 116]], [[300, 30], [322, 40], [336, 62]]].map((q) => through(q, 6)), { stroke: rim(look), width: 1.2 }).poly(through([[494, -38], [520, -34], [538, -22], [530, -20], [508, -30]], 4, true), { fill: mix(color, look.bone, 0.45) }); if (bones) { bone(g, look, { a: [88, 46], b: [196, 40], r: 9, ends: [14, 13] }); bone(g, look, { a: [212, 42], b: [276, 48], r: 7, ends: [11, 10] }); bone(g, look, { a: [288, 49], b: [332, 52], r: 5, ends: [9, 8] }); } }
  });
}
const HALF = [[0, -1452], [112, -1438], [194, -1372], [224, -1270], [228, -1196], [248, -1184], [250, -1122], [228, -1052], [212, -1034], [188, -930], [158, -868], [146, -800], [152, -716], [226, -644], [390, -590], [560, -556]];
const TORSO = through([...HALF, [640, -500], [600, -300], [512, -180], [494, 60], [446, 330], [420, 500], [456, 660], [520, 820], [524, 960], [-524, 960], [-520, 820], [-456, 660], [-420, 500], [-446, 330], [-494, 60], [-528, -160], [-556, -60], [-574, 240], [-598, 500], [-600, 960], [-760, 960], [-764, 500], [-756, 260], [-728, 0], [-730, -220], [-706, -420], [-640, -516], ...HALF.slice(1).reverse().map(([x, y]) => [-x, y])], 6, true);
/** A person from the front, as a flat shape from the head to the hips. pose: an arm from armAt() to join on at our right, so the outline has no seam. Draw arm({ pose, skin: false }) on top. */
export function figure(g, look, { at = [0, 0], scale = 1, pose, color = look.body } = {}) { return g.with({ at, scale }, () => flesh(g, look, [TORSO, ...(pose ? limb(pose) : [])], color)); }

// ---- Nerves ------------------------------------------------------------------------------------------------------------------
const flare = (g, pts, thick, color, k = 1) => { for (let i = 9; i > 0; i--) g.line(pts, { stroke: color, thick: thick * (1 + i * 0.75), alpha: 0.045 * k, blend: "screen" }); g.line(pts, { stroke: shade(color, 0.72), thick, alpha: Math.min(1, k) }); };
/** A nerve: a cord of many fibers. pulses: a list of places (0 to 1 along it) where a signal is passing. reach: how long the glow is. */
export function nerve(g, look, pts, { r = 9, pulses = [], reach = r * 9, alpha: a = 1 } = {}) {
  const c = look.nerve, v = down(g), T = track(pts);
  return g.with({ alpha: a }, () => {
    g.line(pts, { stroke: look.edge, thick: 2 * r + 2 * g.px }).line(pts, { stroke: shade(c, -0.36), thick: 2 * r }).line(pts.map((p) => add(p, v, -r * 0.26)), { stroke: shade(c, -0.08), thick: r * 1.2 });
    if (r > 2 * g.px) g.line([-0.45, 0.1, 0.5].map((k) => { const s = ribbon(pts, r * k); return s.slice(0, pts.length); }), { stroke: shade(c, -0.55), width: 0.8, alpha: 0.6 });
    for (const u of pulses) if (u > 0 && u < 1) { const d = u * T.L, seg = range(13, (i) => T.at(d + (i / 12 - 0.5) * reach).p); g.glow(T.at(d).p, reach * 1.1, look.nerve, 0.7); flare(g, seg.slice(2, 11), r * 1.2, look.nerve); }
  });
}
/** One nerve cell's body, with its branches. rot: the direction its long fiber leaves in (radians). lit: 0 to 1 when it fires. Draw the fiber with axon(). */
export function neuron(g, look, { at, r = 40, rot = 0, lit = 0, seed = 1, color = look.nerve }) {
  const c = mix(shade(color, -0.12), shade(color, 0.4), lit), roots = range(6, (i) => rot + ((i + 1) / 7) * TAU + spread(i, seed) * 0.14), arms = [];
  const grow = (p, a, w, L, k, id) => { const q = [p]; let b = a; for (let i = 0; i < 6; i++) { b += spread(id * 13 + i, seed + 2) * 0.24; q.push(add(q.at(-1), polar(1, b), L / 6)); } arms.push({ q, w, k }); if (k < 3) for (const s of [-1, 1]) grow(q.at(-1), b + s * (0.42 + 0.2 * hash(id + s, seed + 4)), w * 0.62, L * 0.66, k + 1, id * 2 + (s > 0 ? 1 : 0)); };
  roots.forEach((a, i) => grow(polar(r * 0.8, a, at), a, r * 0.2, r * 1.5, 0, i + 2));
  const body = through(range(28, (i) => { const a = rot + (i / 28) * TAU, near0 = Math.max(...[rot, ...roots].map((b) => Math.exp(-((Math.atan2(Math.sin(a - b), Math.cos(a - b)) / 0.2) ** 2)))); return polar(r * (0.82 + 0.34 * near0), a, at); }), 4, true);
  if (lit > 0) g.glow(at, r * 3.4, look.nerve, 0.5 * lit);
  const w = (b) => (i) => b.w * (1 - 0.38 * i); for (const b of arms) g.poly(ribbon(b.q, w(b), b.k === 3), { stroke: look.edge, width: 2.2 }); g.poly(body, { stroke: look.edge, width: 2.4 }); for (const b of arms) wax(g, ribbon(b.q, w(b), b.k === 3), c, { depth: b.w * 0.7, edge: null });
  wax(g, body, c, { depth: r * 0.3, steps: 5, edge: null }); return wax(g, range(32, (i) => polar(r * 0.34, (i / 32) * TAU, at)), shade(c, -0.42), { depth: r * 0.1, hollow: true, width: 1 });
}
/** The long fiber of a nerve cell. wave: where the signal is, 0 to 1 (leave it out for none). length: how long the lit part is. sleeves: true wraps it in fatty sleeves with gaps between them. end: true finishes it with buttons. */
export function axon(g, look, pts, { r = 7, wave, length = r * 10, sleeves = false, sleeve = r * 12, end = false, color = look.nerve } = {}) {
  const T = track(pts), c = shade(color, -0.12), v = down(g);
  if (end) { const { p, dir } = T.at(T.L), a = Math.atan2(dir[1], dir[0]); for (const k of [-1, 0, 1]) { const q = through([add(p, dir, -r), add(p, polar(1, a + k * 0.4), r * 3), add(p, polar(1, a + k * 0.55), r * 6.4)], 6); g.line(q, { stroke: look.edge, thick: r * 1.1 + 2 * g.px }).line(q, { stroke: c, thick: r * 1.1 }); wax(g, range(24, (i) => polar(r * 1.5, (i / 24) * TAU, q.at(-1))), c, { depth: r * 0.6 }); } }
  g.line(pts, { stroke: look.edge, thick: 2 * r + 2.2 * g.px, cap: "butt" }).line(pts, { stroke: shade(c, -0.28), thick: 2 * r, cap: "butt" }).line(pts.map((p) => add(p, v, -r * 0.24)), { stroke: c, thick: r * 1.3, cap: "butt" });
  if (wave != null) { const d = wave * T.L, a = Math.max(0, d - length / 2), b = Math.min(T.L, d + length / 2); if (b > a) { const seg = range(17, (i) => T.at(lerp(a, b, i / 16)).p); g.glow(T.at(d).p, length * 1.1, look.nerve, 0.55); flare(g, seg, 1.9 * r, look.nerve); } }
  if (sleeves) for (let d = sleeve * 0.6, k = Math.floor((T.L - r * 2) / sleeve); k > 0; k--, d += sleeve) { const q = range(13, (i) => T.at(d - sleeve / 2 + (i / 12) * (sleeve - r * 1.5)).p); wax(g, ribbon(q, (u) => r * (1.2 + 1.1 * Math.sin(Math.PI * clamp(u, 0.02, 0.98)) ** 0.35)), mix(look.bone, look.nerve, 0.2), { depth: r * 0.8, steps: 4 }); }
  return g;
}
/** The spinal cord, cut across, the back at the top. 200 units wide at scale 1. CORD says where the nerve comes in and where the order goes out (our right side). */
export const CORD = { in: [66, -52], out: [58, 54], relay: [38, 0], ganglion: [150, -86] };
export function cord(g, look, { at = [0, 0], scale = 1, lit = 0 } = {}) {
  const white = mix(look.bone, look.nerve, 0.16), gray = mix(look.nerve, look.muscle, 0.5), mir = (q) => [...q, ...q.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  return g.with({ at, scale }, () => { wax(g, through(mir([[0, -66], [40, -72], [84, -46], [100, 0], [82, 52], [36, 74], [0, 62]]), 7, true), white, { depth: 15, steps: 5, width: 1.4 }); g.line([[[0, -66], [0, -20]], [[0, 62], [0, 22]]], { stroke: shade(white, -0.5), width: 1.4 }); wax(g, through(mir([[0, -9], [18, -14], [34, -40], [60, -58], [66, -46], [50, -18], [48, 8], [62, 34], [54, 54], [34, 52], [20, 20], [0, 10]]), 6, true), mix(gray, shade(look.nerve, 0.3), lit), { depth: 7, width: 1.1 }); g.circle([0, 0], 3.4, { fill: look.deep }); });
}
// Folds: noise that is blurred a little and a lot, over and over, settles into a maze of ridges about one width apart. These are the valleys of that maze.
let folded; const folds = () => (folded ??= (() => { // worked out once, by the first page that shows a brain
  const W = 50, H = 70, S = 5, blur = (u, r) => { const o = new Float32Array(W * H); for (const [dx, dy] of [[1, 0], [0, 1]]) { const from = dx ? u : o.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let q = 0; for (let k = -r; k <= r; k++) q += from[clamp(y + dy * k, 0, H - 1) * W + clamp(x + dx * k, 0, W - 1)]; o[y * W + x] = q / (2 * r + 1); } } return o; };
  let u = Float32Array.from({ length: W * H }, (_, i) => spread(i, 21)); for (let k = 0; k < 16; k++) { const a = blur(blur(u, 1), 1), b = blur(blur(u, 3), 2); u = u.map((_, i) => clamp((a[i] - b[i]) * 5, -1, 1)); } u = blur(u, 1);
  const cut = -0.3, at = (x, y) => (x < 1 || y < 1 || x > W - 2 || y > H - 2 ? 1 : u[y * W + x]) - cut, next = new Map(), pos = new Map(), edge = (x, y, X, Y) => { const id = `${Math.min(x, X)},${Math.min(y, Y)},${x === X ? 1 : 0}`; if (!pos.has(id)) { const p = at(x, y), q = at(X, Y), k = p / (p - q); pos.set(id, [(lerp(x, X, k) - 2) * S, (lerp(y, Y, k) - 37) * S]); } return id; };
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const C = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], on = C.map((c) => at(...c) < 0), go = []; for (let i = 0; i < 4; i++) if (on[i] !== on[(i + 1) % 4]) go.push([on[i], edge(...C[i], ...C[(i + 1) % 4])]); for (let i = 0; i < go.length; i += 2) { const [m, n] = go[i][0] ? [go[i], go[i + 1]] : [go[i + 1], go[i]]; next.set(m[1], n[1]); } }
  const loops = []; for (const start of [...next.keys()]) { if (!next.has(start)) continue; const l = []; let k = start; while (next.has(k)) { l.push(pos.get(k)); const n = next.get(k); next.delete(k); k = n; } if (l.length > 9) loops.push(l); } return loops;
})());
/** The brain from the front. 400 units wide at scale 1. In body coordinates it sits at [0, -1240] with scale 0.95. */
export function brain(g, look, { at = [0, 0], scale = 1, lit = 0 } = {}) {
  const c = mix(mix(look.bone, look.nerve, 0.34), shade(look.nerve, 0.4), lit), half = [[3, -146], [60, -164], [128, -136], [178, -72], [196, 4], [184, 70], [140, 106], [90, 116], [60, 140], [24, 138], [3, 108]];
  return g.with({ at, scale }, () => { wax(g, through([[-26, 90], [26, 90], [20, 190], [-20, 190]], 5, true), shade(c, -0.14), { depth: 8 }); for (const s of [-1, 1]) { const q = through(half, 6, true).map(([x, y]) => [x * s, y]); wax(g, q, c, { depth: 26, steps: 6, width: 1.3 }); const F = folds().map((l) => l.map(([x, y]) => [x * s, y])); g.with({ clip: q }, () => g.poly(F.map((l) => l.map((p) => add(p, [2, 4]))), { fill: shade(c, 0.4), alpha: 0.7, rule: "evenodd" }).poly(F, { fill: shade(c, -0.42), rule: "evenodd" })); } });
}

// ---- Defenders and germs ------------------------------------------------------------------------------------------------------
// A germ carries knobs of one shape: "round", "square" or "point". An antibody's two tips are cut to fit one shape only.
/** An antibody. at: the fork of the Y. rot: the direction its two arms point (radians). r: the length of an arm. shape: what it fits. alpha. */
export function antibody(g, look, { at, r, rot = -Math.PI / 2, shape = "round", alpha: a = 1, color = look.guard }) {
  const w = 0.2, cut = shape === "square" ? [[1, -0.11], [0.8, -0.11], [0.8, 0.11], [1, 0.11]] : shape === "point" ? [[1, -0.13], [0.76, 0], [1, 0.13]] : range(9, (i) => polar(0.13, -Math.PI / 2 - (i / 8) * Math.PI, [1, 0])), limbOf = [[-0.04, -w * 0.8], [0.12, -w], [1, -w], ...cut, [1, w], [0.12, w], [-0.04, w * 0.8]];
  return g.with({ at, rot, scale: r, alpha: a }, () => {
    wax(g, through([[0.1, -0.17], [-0.2, -0.2], [-0.95, -0.2], [-1.06, 0], [-0.95, 0.2], [-0.2, 0.2], [0.1, 0.17]], 5, true), shade(color, -0.12), { depth: 0.12, steps: 4 }); g.line([[-0.98, 0], [-0.22, 0]], { stroke: shade(color, -0.5), width: 1 });
    for (const s of [-1, 1]) g.with({ rot: s * ARMS }, () => { wax(g, limbOf, color, { depth: 0.12, steps: 4 }); g.line([[0.24, s * 0.02], [0.72, s * 0.02]], { stroke: shade(color, -0.5), width: 1 }); });
    g.circle([0, 0], 0.1, { fill: shade(color, -0.3), stroke: look.edge, width: 0.9 });
  });
}
const ARMS = 0.62;
/** Where the two tips of an antibody are: [p, p]. */
export const antibodyTips = ({ at, r, rot = -Math.PI / 2 }) => [-1, 1].map((s) => polar(r * 0.96, rot + s * ARMS, at));
const rod = (long) => { const R = 1, L = long, P = 2 * L * 2 + TAU * R; return { P, at(u) { let d = mod(u, 1) * P; if (d < 2 * L) return { p: [-L + d, -R], a: -Math.PI / 2 }; d -= 2 * L; if (d < Math.PI) return { p: polar(R, -Math.PI / 2 + d, [L, 0]), a: -Math.PI / 2 + d }; d -= Math.PI; if (d < 2 * L) return { p: [L - d, R], a: Math.PI / 2 }; d -= 2 * L; return { p: polar(R, Math.PI / 2 + d, [-L, 0]), a: Math.PI / 2 + d }; } }; };
/** The knobs on a germ, so antibodies can land on them: a list of { p, dir } on the page. Same options as germ(). */
export const germKnobs = ({ at, r, rot = 0, long = 1.1, knobs = 12 }) => { const R = rod(long); return range(knobs, (i) => { const q = R.at((i + 0.5) / knobs), co = Math.cos(rot), si = Math.sin(rot), k = r, d = polar(1, q.a), p = add(q.p, d, 0.2); return { p: [at[0] + k * (p[0] * co - p[1] * si), at[1] + k * (p[0] * si + p[1] * co)], dir: rot + q.a }; }); };
/** The pose of an antibody holding a knob with one tip. side: -1 or 1, which tip. away: how far off it still is, in arm lengths. */
export const grip = (knob, r, { side = 1, away = 0 } = {}) => { const rot = knob.dir + Math.PI - side * ARMS; return { at: add(knob.p, polar(1, knob.dir), r * (0.94 + away)), rot, r }; };
/** A germ. r: half its thickness. long: half the straight part, 0 for a ball, 1.1 for a rod. shape: the shape of its knobs. t moves its tails (tails: how many). */
export function germ(g, look, { at, r, rot = 0, long = 1.1, shape = "round", knobs = 12, tails = 3, t = 0, color = look.germ, alpha: a = 1 }) {
  const R = rod(long), knob = shape === "square" ? [[-0.1, -0.1], [0.3, -0.1], [0.3, 0.1], [-0.1, 0.1]] : shape === "point" ? [[-0.1, -0.13], [0.32, 0], [-0.1, 0.13]] : [[-0.1, -0.05], [0.08, -0.05], ...range(13, (i) => polar(0.12, -2.6 + (i / 12) * 5.2, [0.2, 0])), [0.08, 0.05], [-0.1, 0.05]];
  return g.with({ at, rot, scale: r, alpha: a }, () => {
    for (let k = 0; k < tails; k++) { const y = (k - (tails - 1) / 2) * 0.5; g.line(range(30, (i) => { const u = i / 29; return [-long - 0.9 - u * 2.6, y * (1 + u * 0.8) + 0.24 * u * Math.sin(u * 13 - t * 9 + k * 1.7)]; }), { stroke: shade(color, -0.2), width: Math.max(1, 0.07 / g.px) }); }
    for (let i = 0; i < knobs; i++) { const q = R.at((i + 0.5) / knobs); g.with({ at: q.p, rot: q.a }, () => wax(g, knob, shade(color, 0.32), { depth: 0.07 })); }
    wax(g, range(64, (i) => R.at(i / 64).p), color, { depth: 0.42, steps: 6, width: 1.3 });
    for (let i = 0; i < 9; i++) g.ellipse([spread(i, 5) * (long + 0.4), spread(i, 6) * 0.55], 0.1 + 0.06 * hash(i, 7), 0.07, { fill: shade(color, -0.34), alpha: 0.65 }, hash(i, 8) * 3);
  });
}
/** A white blood cell. r: radius. t: it creeps. reach: { angle, k } pushes out a lobe toward a germ (k 0 to 1). */
export function whiteCell(g, look, { at, r, t = 0, reach, seed = 1, alpha: a = 1 }) {
  const c = mix(look.guard, look.bone, 0.45), shape = through(range(40, (i) => { const u = (i / 40) * TAU, n = 0.05 * Math.sin(3 * u + t * 0.6 + seed) + 0.04 * Math.sin(5 * u - t * 0.8) + 0.035 * Math.sin(11 * u + t * 0.5), d = reach ? Math.atan2(Math.sin(u - reach.angle), Math.cos(u - reach.angle)) : 9, k = reach ? reach.k * (0.62 * Math.exp(-(((Math.abs(d) - 0.5) / 0.26) ** 2)) - 0.16 * Math.exp(-((d / 0.24) ** 2))) : 0; return polar(1 + n + k, u); }), 4, true);
  return g.with({ at, scale: r, alpha: a }, () => { wax(g, shape, c, { depth: 0.3, steps: 6, width: 1.3 }); for (let i = 0; i < 26; i++) g.circle(polar(0.82 * Math.sqrt(hash(i, seed)), hash(i, seed + 1) * TAU), 0.03 + 0.03 * hash(i, seed + 2), { fill: shade(c, -0.3), alpha: 0.55 }); for (const [x, y, q] of [[-0.3, -0.16, 0.3], [0.06, 0.18, 0.27], [0.34, -0.12, 0.26]]) g.circle([x, y], q + 0.02, { fill: look.edge, alpha: 0.6 }); for (const [x, y, q] of [[-0.3, -0.16, 0.3], [0.06, 0.18, 0.27], [0.34, -0.12, 0.26]]) wax(g, range(28, (i) => polar(q, (i / 28) * TAU, [x, y])), mix(look.vein, look.spent, 0.35), { depth: 0.1, edge: null }); });
}
const PERSON = through([[0, -100], [5.5, -98], [7.6, -92], [6.4, -86], [3.4, -82.4], [4, -80], [11, -78], [13.6, -73], [14.6, -58], [14, -46], [11.4, -45], [10.8, -60], [9.4, -66], [9, -50], [9.6, -30], [8.6, -2], [1.6, -2], [0.6, -40], [-0.6, -40], [-1.6, -2], [-8.6, -2], [-9.6, -30], [-9, -50], [-9.4, -66], [-10.8, -60], [-11.4, -45], [-14, -46], [-14.6, -58], [-13.6, -73], [-11, -78], [-4, -80], [-3.4, -82.4], [-6.4, -86], [-7.6, -92], [-5.5, -98]], 5, true);
/** A small standing person, seen from the front, feet at `at`. h: height. For crowds: color says what state they are in. */
export function person(g, look, { at, h = 60, color = look.muscle, alpha: a = 1 }) { return g.with({ at, scale: h / 100, alpha: a }, () => { g.shadow([1, 0], 15, 3.4, 0.7); wax(g, PERSON, color, { depth: 3, steps: 4, width: 1 }); }); }
