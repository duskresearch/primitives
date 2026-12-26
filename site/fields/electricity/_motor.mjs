// The magnets, feet and wires that the motor and the generator share. Both machines have the same size and the same loop.
import { clamp, lerp, mod, rad, range } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";
import { commutator, electron, lead } from "./parts.mjs";

export const GAPR = 112, WIDE = 96, TALL = 204, LONG = 160, HALF = 92, FLOOR = -156, RINGS = -184;
/** Sides of the loop, seen from the front: "first" lies on the left at angle 0. */
export const side = (deg, y = 0, r = HALF) => { const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return { first: [-r * c, y, r * s], second: [r * c, y, -r * s] }; };
/** Two magnets on iron feet. apart slides them away to the left and right. */
export function magnets(w, K, apart = 0) {
  const X = GAPR + apart + WIDE / 2 + 4;
  for (const s of [-1, 1]) {
    w.shadow([s * X + 8, -8, FLOOR], 92, 104, 0.5);
    const d = w.depth([s * (GAPR + apart + WIDE), 0, 0]) + 2;
    w.box({ at: [s * X, 0, FLOOR], size: [WIDE + 28, LONG + 24, 14], color: shade(K.iron, -0.2), depth: d + 2 }).box({ at: [s * X, 0, FLOOR + 14], size: [WIDE - 14, LONG - 14, 50], color: shade(K.iron, -0.08), depth: d + 1 });
    for (const q of [-1, 1]) w.cylinder({ at: [s * X + q * 51, -LONG / 2 - 2, FLOOR + 14], r: 6, h: 5, n: 6, color: K.brass, depth: d + 0.8 }); // two bolts hold each foot down
    pole(w, K, s, apart);
  }
}
/** One pole: enameled iron, hollowed out around the loop. The same size and colors as shoes() in parts.mjs, with a smoother hollow, light from the upper left and a cut letter. */
function pole(w, K, s, apart) {
  const half = Math.asin(TALL / 2 / (GAPR + 10)), curve = range(37, (i) => { const a = lerp(-half, half, i / 36); return [s * GAPR * Math.cos(a), GAPR * Math.sin(a)]; }), H = curve[36][1], E = curve[36][0], X = s * (GAPR + WIDE), dx = s * apart, color = s < 0 ? K.vermilion : K.teal, deep = w.depth([X + dx, 0, 0]), shape = [...curve, [X, H], [X, -H]], o = [dx, -LONG / 2, 0], g = w.g;
  w.extrude({ shape, h: LONG, axis: "y", at: o, color, smooth: true, depth: deep }).box({ at: [(E + X) / 2 + dx, 0, H - 0.4], size: [Math.abs(X - E), LONG, 0.4], color, depth: deep - 0.5 });
  w.decal(o, [1, 0, 0], [0, 0, -1], () => {
    const l = Math.min(X, E), r = Math.max(X, E), x = s * (GAPR + WIDE * 0.56), rim = { stroke: shade(color, 0.42), width: 1.3, alpha: 0.75 };
    g.poly(shape.map(([a, z]) => [a, -z]), { fill: g.linear([l, -H], [lerp(l, r, 0.8), H], [[0, alpha(shade(color, 0.32), 0.55)], [0.5, alpha(color, 0)], [1, alpha(K.edge, 0.36)]]) });
    g.line([[l + 1.6, -H + 1.6], [r - 1.6, -H + 1.6]], rim); if (s < 0) g.line([[l + 1.6, -H + 1.6], [l + 1.6, H - 1.6]], rim);
    const t = { weight: 600, font: SANS }; g.type(s < 0 ? "N" : "S", [x - 0.9, -1.1], 46, { fill: shade(color, -0.6), ...t }).type(s < 0 ? "N" : "S", [x, 0], 46, { fill: K.porcelain, ...t });
  }, { nudge: deep - 0.7 - w.depth(o) });
}
/** What holds the far end of the shaft: a brass bearing on an iron post. */
export function stand(w, K) {
  const c = shade(K.iron, -0.4), d = w.depth([0, 170, 0]) + 60; w.shadow([8, 160, FLOOR], 66, 34, 0.4);
  w.box({ at: [0, 162, FLOOR], size: [92, 44, 14], color: c, depth: d + 2 }).box({ at: [0, 162, FLOOR + 14], size: [24, 18, -FLOOR - 14], color: c, depth: d + 1 }).cylinder({ at: [0, 146, 0], r: 17, h: 28, axis: "y", color: K.brass, rim: 0.1, depth: d });
}
/** Corner points in space in, bent wire out, in short pieces so that each bead sorts with the wire right under it. */
export function bend(pts, r = 14, piece = 14) {
  const mix3 = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t), far = (a, b) => Math.hypot(...a.map((v, j) => v - b[j])), out = [pts[0]];
  const run = (q) => { const p = out.at(-1), n = Math.ceil(far(p, q) / piece); for (let i = 1; i <= n; i++) out.push(mix3(p, q, i / n)); };
  for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], k = Math.min(r, far(a, b) * 0.49, far(b, c) * 0.49), p = mix3(b, a, k / far(a, b)), q = mix3(b, c, k / far(b, c)); run(p); for (const t of [0.11, 0.22, 0.33, 0.44, 0.56, 0.67, 0.78, 0.89, 1]) out.push(mix3(mix3(p, b, t), mix3(b, q, t), t)); }
  run(pts.at(-1)); return out;
}
/** Wire through points in space, stroked in short overlapping lengths, so its outline stays clean around a bend seen up close.
 *  skip: how much of each end is extra. The beads keep their places while it grows. deepen(point, depth) may push a length of it back. */
export function strand(w, K, pts, { thick = 12, color = K.copper, run = 0, gap = 20, skip = 0, deepen = (q, d) => d }) {
  const g = w.g, page = pts.map(w.p), deep = [], V = g.env?.view, seen = ([x, y]) => !V || (x > V[0] - 40 && x < V[2] + 40 && y > V[1] - 40 && y < V[3] + 40);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(...pts[i].map((v, j) => v - pts[i - 1][j])));
  // the lit side: toward the upper left, but only ever straight across the wire
  const lift = page.map((_, i) => { const a = page[Math.max(0, i - 1)], b = page[Math.min(page.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], k = -0.8 * n[0] - n[1]; return [n[0] * k * thick, n[1] * k * thick]; });
  for (let i = 0; i < pts.length - 1; i += 2) {
    const from = Math.max(0, i - 2), l = page.slice(from, i + 5), by = (l, k) => l.map(([x, y], j) => [x + lift[from + j][0] * k, y + lift[from + j][1] * k]), o = { cap: "butt", join: "round" }, mid = pts[Math.min(pts.length - 1, i + 1)]; if (!l.some(seen)) continue; const far = deepen(mid, w.depth(mid)); deep.push([cum[from], cum[Math.min(pts.length - 1, i + 4)], far]);
    w.paint(mid, () => g.line(page.slice(Math.max(0, i - 1), i + 4), { stroke: K.edge, thick: thick + 2.4 * g.px, ...o }).line(l, { stroke: shade(color, -0.36), thick, ...o }).line(by(l, 0.08), { stroke: shade(color, -0.06), thick: thick * 0.74, ...o }).line(by(l, 0.2), { stroke: shade(color, 0.32), thick: thick * 0.15, ...o }), { nudge: far - w.depth(mid) });
  }
  const L = cum.at(-1), n = Math.max(1, Math.round((L - 2 * skip) / gap)), step = (L - 2 * skip) / n, more = Math.ceil(skip / step), R = thick * 0.34; let i = 1;
  for (let m = -more; m < n + more; m++) {
    const d = skip + (m + mod(run, 1)) * step; if (d < 0 || d >= L) continue; while (i < pts.length - 1 && cum[i] < d) i++;
    const u = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), q = pts[i].map((v, j) => pts[i - 1][j] + (v - pts[i - 1][j]) * u), c = w.p(q); if (!seen(c)) continue;
    const near = Math.min(...deep.filter(([a, b]) => d > a - R - 8 && d < b + R + 8).map((x) => x[2])); if (near === Infinity) continue; // on top of every length of wire that touches it
    w.paint(q, () => electron(g, K, c, R, { glow: 0.45 }), { nudge: near - w.depth(q) - (Math.min(d, L - d) < 26 ? 8 : 0.5) }); // at its ends the wire meets the short leads of the ring
  }
}
/** One loop of wire with a porcelain sleeve on its first side, so the eye can follow it around. */
export function loop(w, K, { angle, run, front = 54, sleeve = true }) {
  const c = Math.cos(rad(angle)), s = Math.sin(rad(angle)), P = [[-9, -95 - front], [-9, -95], [-HALF, -95], [-HALF, 95], [HALF, 95], [HALF, -95], [9, -95], [9, -95 - front]].map(([x, y]) => [x * c, y, -x * s]);
  // Whatever lies behind the front faces of the magnets must also be painted before the nearer one. The order along the wire stays as it was.
  const pole = Math.min(w.depth([-GAPR - WIDE, 0, 0]), w.depth([GAPR + WIDE, 0, 0])) + 1, deepen = (q, d) => (q[1] > 6 - LONG / 2 - 14 && d < pole ? pole + (d - pole) * 0.001 : d);
  strand(w, K, bend(P, 19), { thick: 14, run, gap: 24, skip: Math.max(0, front - 54), deepen });
  if (sleeve) { const g = w.g, a = side(angle, -34).first, b = side(angle, 6).first, l = [a, b].map(w.p), D = [l[1][0] - l[0][0], l[1][1] - l[0][1]], J = Math.hypot(...D) || 1, e = [D[0] / J, D[1] / J], n = 0.8 * e[1] - e[0] > 0 ? [-e[1], e[0]] : [e[1], -e[0]], up = l.map(([x, y]) => [x + n[0] * 3, y + n[1] * 3]), rim = l.map(([x, y], i) => [x + e[0] * (i ? 1.2 : -1.2) * g.px, y + e[1] * (i ? 1.2 : -1.2) * g.px]), m = a.map((v, j) => (v + b[j]) / 2); w.paint(m, () => g.line(rim, { stroke: K.edge, thick: 21 + 2.4 * g.px, cap: "butt" }).line(l, { stroke: shade(K.porcelain, -0.25), thick: 21, cap: "butt" }).line(up, { stroke: K.porcelain, thick: 13, cap: "butt" }), { nudge: deepen(m, w.depth(m) - 54) - 0.7 - w.depth(m) }); } // over its own beads, still behind the magnet
}
/** The ring on the shaft, its two blocks, and the short wires that join it to the loop. */
export function rings(w, K, { angle, at = 0, whole = false }) {
  const y = RINGS + at, c = Math.cos(rad(angle)), s = Math.sin(rad(angle));
  w.cylinder({ at: [0, y - 46, 0], r: 6.5, h: 46, axis: "y", color: K.iron });
  commutator(w, K, { at: [0, y, 0], angle, whole }); w.cylinder({ at: [0, y - 0.6, 0], r: 16.4, h: 0.6, axis: "y", color: K.porcelain, n: 40, depth: w.depth([0, y + 17, 0]) - 4 });
  for (const q of [-1, 1]) { lead(w, K, [[q * 9 * c, y + 40, -q * 9 * s], [q * 13 * c, y + 36, -q * 13 * s], [q * 21 * c, y + 32, -q * 21 * s]], { thick: 9 }); w.box({ at: [q * 53, y + (whole ? (q < 0 ? 7 : 26) : 17), -7], size: [16, 14, 14], color: K.brass }); }
}
/** A push, drawn as one solid arrow. */
export function push(g, K, from, to, thick = 7, color = K.ink) {
  const d = [to[0] - from[0], to[1] - from[1]], L = Math.hypot(...d); if (L < 1.5) return;
  const h = Math.min(L * 0.7, thick * 2.9), t = Math.min(thick, h * 0.5) / 2, q = Math.min(thick * 1.6, h * 0.62);
  g.with({ at: from, rot: Math.atan2(d[1], d[0]) }, () => g.poly([[0, -t], [L - h, -t], [L - h, -q], [L, 0], [L - h, q], [L - h, t], [0, t]], { fill: color, stroke: K.edge, width: 1.4 }));
}
/** Current through a split ring: whole on either side, nothing while the blocks sit across the gaps. */
export const swapped = (deg) => { const c = Math.cos(rad(deg)); return Math.sign(c) * clamp((Math.abs(c) - 0.1) / 0.14); };
