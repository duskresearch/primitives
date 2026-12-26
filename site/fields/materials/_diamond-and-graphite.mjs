// A brilliant with its real 57 facets, and carbon atoms in their two patterns. 200 units are a nanometer among the atoms.
import { TAU, add, clamp, dist, hash, lerp, polar, rad, range, spread } from "../../engine/math.mjs";
import { mix, shade, wavelength } from "../../engine/color.mjs";
import { ball, bond } from "./parts.mjs";

// ---- The stone: crown 33.5 degrees, pavilion 40.75, table 56 percent of its width
const R = 330, TC = Math.tan(rad(33.5)), TP = Math.tan(rad(40.75)), GIRDLE = 11, V = (r, deg, z) => [r * R * Math.cos(rad(deg)), r * R * Math.sin(rad(deg)), z];
const Tb = (k) => V(0.56, k * 45, R * TC * 0.44), S = (k) => V(0.8, k * 45 + 22.5, R * TC * (1 - 0.8 * Math.cos(rad(22.5)))), G = (k) => V(1, k * 45, 0), g_ = (k) => V(1, k * 45, -GIRDLE), Lw = (k) => V(0.24, k * 45 + 22.5, -GIRDLE - R * TP * (1 - 0.24 * Math.cos(rad(22.5)))), CULET = [0, 0, -GIRDLE - R * TP];
const FACETS = [range(8, Tb), ...range(8, (k) => [[Tb(k), S(k), Tb(k + 1)], [Tb(k), S(k - 1), G(k), S(k)], [S(k), G(k), G(k + 0.5)], [S(k), G(k + 0.5), G(k + 1)], [G(k), g_(k), g_(k + 0.5), G(k + 0.5)], [G(k + 0.5), g_(k + 0.5), g_(k + 1), G(k + 1)], [g_(k), Lw(k - 1), CULET, Lw(k)], [g_(k), Lw(k), g_(k + 0.5)], [g_(k + 0.5), Lw(k), g_(k + 1)]]).flat()];
const LOOK = rad(15), page = ([x, y, z]) => [x, y * Math.sin(LOOK) * -1 - z * Math.cos(LOOK)]; // seen a little from above. y points away from us
const SEEN = FACETS.map((f, i) => { const p = f.map(page), area = p.reduce((a, u, n) => { const v = p[(n + 1) % p.length]; return a + u[0] * v[1] - v[0] * u[1]; }, 0), mid = f.reduce((a, v) => add(a, v, 1 / f.length), [0, 0]), z = f.reduce((a, v) => a + v[2], 0) / f.length, back = i && z > -GIRDLE ? mid[1] - z * 0.36 > 40 : mid[1] > 0; return { p, i, z, mid: page([...mid, z]), front: i === 0 || !back, area: Math.abs(area) }; }).filter((f) => f.front && f.area > 60);
export const JOIN = page([0, -R, 0]); // the front of its widest line, where pencil and stone meet
export const LEFT = page([-R, 0, 0]);

/** The right half, cut and polished. a: 1 to show, 0 gone. */
export function stone(g, look, a) {
  if (a <= 0) return; g.with({ clip: [[0, -600], [700, -600], [700, 600], [0, 600]], alpha: a }, () => {
    const tone = (f) => { const h = hash(f.i, 71), q = hash(f.i, 72); if (f.i === 0) return g.linear([0, f.mid[1]], [190, f.mid[1]], [[0, mix(look.glass, look.spark, 0.7)], [0.55, mix(look.glass, look.ground, 0.35)], [1, mix(look.glass, look.spark, 0.5)]]); if (h < 0.16) return mix(look.glass, wavelength([470, 520, 590, 640][Math.floor(q * 4)]), 0.55); return h < 0.42 ? mix(look.glass, look.spark, 0.75) : h < 0.62 ? mix(look.glass, look.ground, 0.45) : h < 0.82 ? mix(look.ground, look.bottle, 0.42) : mix(look.bottle, look.night, 0.35); };
    for (const f of SEEN) { g.poly(f.p, { fill: tone(f), stroke: look.edge, width: 1.2, join: "round" }); const c = f.mid; if (f.area > 1500 && f.i) g.poly(f.p.map((v) => add(c, [v[0] - c[0], v[1] - c[1]], 0.52)), { fill: look.spark, alpha: 0.12 + 0.34 * hash(f.i, 73) }); }
    const rim = [...range(33, (i) => page(V(1, -90 + (i / 32) * 90, 0)))]; g.line(rim, { stroke: look.spark, width: 1.6, alpha: 0.9 });
  });
  for (const [x, y, r] of [[176, -150, 34], [262, 22, 22], [66, 150, 18]]) { g.glow([x, y], r * 1.5, look.spark, 0.7 * a); g.poly(range(8, (i) => polar(i % 2 ? r * 0.1 : r, (i / 8) * TAU, [x, y])), { fill: look.spark, alpha: a }); }
}
/** The left half, drawn in pencil: every line put down twice, and shade rubbed in with slanting strokes. */
export function sketch(g, look, a) {
  if (a <= 0) return; g.with({ clip: [[-700, -600], [0, -600], [0, 600], [-700, 600]], alpha: a }, () => {
    for (const f of SEEN) { const d = hash(f.i, 74); if (d > 0.42 && f.area > 500 && f.i) g.with({ clip: f.p }, () => { const xs = f.p.map((p) => p[0]), ys = f.p.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys), step = d > 0.75 ? 4.4 : 7.4; for (let i = 0; i * step < x1 - x0 + y1 - y0; i++) { const u = x0 + i * step - (y1 - y0) * 0.5; g.line([[u + 1.4 * spread(i, 7), y1 + 2], [u + (y1 - y0) * 0.6 + 1.4 * spread(i, 8), y0 - 2]], { stroke: look.carbon, thick: 1.5 + 0.9 * hash(i, f.i), alpha: 0.34 + 0.3 * d, cap: "round" }); } }); }
    for (const f of SEEN) f.p.forEach((u, i) => { const v = f.p[(i + 1) % f.p.length], n = f.i * 9 + i, l = dist(u, v), e = [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; for (const k of [0, 1]) g.line([add(add(u, e, -5 - 6 * hash(n, 75 + k)), [1.3 * spread(n, 77 + k), 1.3 * spread(n, 79 + k)]), add(add(v, e, 5 + 6 * hash(n, 81 + k)), [1.3 * spread(n, 83 + k), 1.3 * spread(n, 85 + k)])], { stroke: look.carbon, thick: k ? 1.3 : 2.5, alpha: k ? 0.5 : 0.82, cap: "round" }); });
  });
}

// ---- Atoms. In a sheet of graphite neighbors stand 0.142 nm apart and the sheets 0.335. In diamond every pair is 0.154 apart.
export const NM = 200, SHEETS = 5, GAP = 0.335 * NM, WIDE = 200, OCTA = 3.02 * 0.3567 * NM; // half width of a sheet, the two places, half width of the diamond
const A = 0.142 * NM, link = (pts, d) => { const out = []; pts.forEach((p, i) => { for (let j = i + 1; j < pts.length; j++) { const q = pts[j]; if (Math.abs(p[0] - q[0]) < d && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < d) out.push([i, j]); } }); return out; };
export const GRAPHITE = range(SHEETS, (j) => { const pts = []; for (let n = -9; n <= 9; n++) for (let m = -12; m <= 12; m++) for (const b of [0, 1]) { const x = (m + (n & 1) / 2) * Math.sqrt(3) * A, y = n * 1.5 * A + b * A + (j % 2 ? A : 0) - A / 2; if (Math.abs(x) <= WIDE && Math.abs(y) <= 116) pts.push([x, y, (j - (SHEETS - 1) / 2) * GAP]); } return { pts, bonds: link(pts, A * 1.1) }; });
export const DIAMOND = (() => { const c = 0.3567 * NM, pts = [], base = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]].flatMap((p) => [p, p.map((v) => v + 0.25)]); for (const i of range(9, (k) => k - 4)) for (const j of range(9, (k) => k - 4)) for (const k of range(9, (q) => q - 4)) for (const b of base) { const p = [i + b[0] - 0.125, j + b[1] - 0.125, k + b[2] - 0.125]; if (Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2]) < 3.75) pts.push(p.map((v) => v * c)); } let bonds = link(pts, 0.154 * NM * 1.08); const n = pts.map(() => 0); for (const [a, b] of bonds) { n[a]++; n[b]++; } const keep = pts.map((_, i) => n[i] > 1), at = new Map(); const out = pts.filter((_, i) => keep[i] && at.set(i, at.size)); bonds = bonds.filter(([a, b]) => keep[a] && keep[b]).map(([a, b]) => [at.get(a), at.get(b)]); return { pts: out, bonds }; })();
/** The view of the atoms: turned by yaw, seen from pitch degrees above. Returns [page x, page y, nearness]. */
export const eye = (yaw, pitch) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), C = Math.cos(rad(pitch)), P = Math.sin(rad(pitch)); return ([x, y, z]) => { const u = x * c - y * s, v = x * s + y * c; return [u, -v * P - z * C, -v * C + z * P]; }; };
const short = (p, q) => [p[0] + (q[0] - p[0]) * 0.24, p[1] + (q[1] - p[1]) * 0.24]; // a stick ends at the skin of its ball
/** Draws balls and sticks, the far ones first and a little paler. */
export function frame(g, look, pts, bonds, { r = 9.5, near = 200, fade = 0.62, mark = -1, show = 0 } = {}) {
  const paint = ([d, a, b], over) => { const k = clamp((near - d) / (2 * near)) * fade, hot = over ? show : 0; if (b >= 0) bond(g, look, short(pts[a], pts[b]), short(pts[b], pts[a]), { r: r * (0.8 + 0.4 * hot), color: mix(mix(look.cream, look.ground, k), look.fire, hot) }); else ball(g, look, pts[a], r * (1 + 0.16 * hot), mix(mix(look.carbon, look.ground, k), a === mark ? look.fire : look.carbon, hot), { lit: 0.12 * hot }); };
  const items = [...pts.map((p, i) => [p[2], i, -1]), ...bonds.map(([a, b]) => [(pts[a][2] + pts[b][2]) / 2 - 0.5, a, b])].sort((a, b) => a[0] - b[0]);
  for (const it of items) paint(it, false);
  if (show > 0) { const pals = new Set(bonds.filter((v) => v.includes(mark)).flat()); g.with({ alpha: show }, () => { for (const it of items) if (it[2] >= 0 ? it[1] === mark || it[2] === mark : pals.has(it[1])) paint(it, true); }); } // one atom and its neighbors, brought to the front
}

/** An atom in the front of the diamond that has all four of its neighbors. */
export const CORE = (() => { const n = DIAMOND.pts.map(() => 0); for (const [a, b] of DIAMOND.bonds) { n[a]++; n[b]++; } const E = eye(82, 8); return DIAMOND.pts.reduce((best, p, i) => { const q = E(p), score = (n[i] === 4 ? 0 : -1e4) + q[2] - 1.6 * Math.hypot(q[0] + 20, q[1]); return score > best[1] ? [i, score] : best; }, [0, -1e9])[0]; })();
