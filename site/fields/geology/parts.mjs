// Objects shared by the Geology drawings.
//   1. Rock          rockColor, strata, and warps that bend it: tilted, faulted, curved, buckled, both
//   2. The block     at3, LEAN, block (cut from the ground, any layers, any warp), relief + terrain (a block with hills and valleys on top), land, roof, flank
//   3. Close up      crystals + drawCrystals (melt cooling), sand + drawSand (grains pressed to stone)
//   4. The grain     grain, trail
//   5. Heat          melt, vein, teardrop, volcano, conePath, smoke
//   6. Water and ice sea, river, glacier
//   7. In the hand   stone (a specimen that turns), fossil
//   8. For scale     pine, person, push
// Everything is lit from the upper left. y grows down the page. A cut face is always flat to the page, so a section is an ordinary 2D drawing,
// and the block's top and side lean away from it to the upper right. Marks inside the rock belong to the rock: when it bends, they bend.
import { P, TAU, add, along, clamp, dist, hash, lerp, noise2, perp, polar, range, smooth, solve, spread, sub, through, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { turned } from "../../engine/solid.mjs";

const cache = new Map(), memo = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const boxOf = (pts) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
/** What the reader can see, in the units being drawn in now (it follows g.with). */
export function seen(g) { const c = g.ctx, w = c.canvas.width; if (!(w > 2)) return g.env.view; const m = c.getTransform().inverse(), a = m.transformPoint({ x: 0, y: 0 }), b = m.transformPoint({ x: w, y: c.canvas.height }), d = m.transformPoint({ x: w, y: 0 }), e = m.transformPoint({ x: 0, y: c.canvas.height }); return boxOf([[a.x, a.y], [b.x, b.y], [d.x, d.y], [e.x, e.y]]); }
const apart = (a, b, m = 0) => a[2] < b[0] - m || a[0] > b[2] + m || a[3] < b[1] - m || a[1] > b[3] + m;
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

// ---- 1. Rock
/** The color of a kind of rock: sandstone redbed limestone shale conglomerate coal ash soil, granite basalt obsidian pumice mantle, slate schist gneiss marble. The same kind has the same color and marks on every page. */
export const rockColor = (look, kind) => { const c = { sandstone: look.ochre, redbed: look.rust, limestone: look.cream, shale: look.slate, conglomerate: mix(look.ochre, look.slate, 0.45), coal: shade(look.basalt, -0.35), ash: mix(look.cream, look.slate, 0.3), soil: mix(look.rust, look.basalt, 0.55), granite: mix(mix(look.cream, look.rust, 0.34), look.slate, 0.2), basalt: look.basalt, schist: mix(look.slate, look.rust, 0.45), mantle: mix(look.rust, look.lava, 0.25), slate: shade(mix(look.slate, look.sea, 0.42), -0.12), gneiss: mix(look.cream, look.slate, 0.25), marble: shade(look.cream, 0.35), obsidian: shade(look.basalt, -0.3), pumice: mix(look.cream, look.slate, 0.1) }[kind]; return c ?? kind; };

/** The marks inside one layer, as lists of small shapes. top, bot: (x) => depth of its upper and lower side. s: size of one mark. They are laid from the bottom up, so a layer can grow or thin out and its marks stay put. see: what is in view, or null for everything. */
function scatter(kind, { top, bot, warp, x0, x1, H, s, seed, see }) {
  const D = [], E = [], F = [], T = [], L = [], m = s * 2, sd = seed * 31, rows = Math.max(1, Math.round(H / s)), off = see ? (p) => p[0] < see[0] - m || p[0] > see[2] + m || p[1] < see[1] - m || p[1] > see[3] + m : () => false, put = (x, v) => warp(x, lerp(top(x), bot(x), v)), thin = (x) => bot(x) - top(x) < 0.3 * s * rows;
  const each = (fn) => { const a = Math.floor(x0 / s), b = Math.ceil(x1 / s), J = Math.max(1, Math.ceil(H / s - 0.25)); if ((b - a) * J > 14000) return; for (let i = a; i < b; i++) for (let j = 0; j < J; j++) { const k = i * 97 + j * 13 + sd, x = (i + 0.5 + 0.42 * spread(k, 1)) * s; if (x <= x0 || x >= x1) continue; const y0 = top(x), y1 = bot(x), h = y1 - y0, up = Math.max(0.2, j + 0.5 + 0.36 * spread(k, 2) + (kind === "granite" ? (i & 1 ? 0.25 : -0.25) : 0)) * s; if (h < 0.45 * s || (j && up > h + 0.1 * s)) continue; const y = y1 - Math.min(up, Math.max(h / 2, h - 0.3 * s)), c = warp(x, y); if (off(c)) continue; const e = unit(sub(put(x + s * 0.2, (y - y0) / h), c)); fn(k, (p, q) => [c[0] + e[0] * p * s - e[1] * q * s, c[1] + e[1] * p * s + e[0] * q * s]); } };
  const chip = (q, r, k, n = 5, flat = 1) => range(n, (i) => { const a = ((i + 0.3 * spread(k + i, 9)) / n) * TAU; return q(r * Math.cos(a), r * flat * Math.sin(a)); });
  const wavy = (fn) => { let pts = []; const cut = () => { if (pts.length > 1) L.push(pts); pts = []; }; for (let i = 0, n = Math.ceil((x1 - x0) / (s * 0.5)); i <= n; i++) { const p = fn(Math.min(x1, x0 + i * s * 0.5)); if (!p || off(p)) { cut(); continue; } pts.push(p); if (pts.length > 14) { cut(); pts.push(p); } } cut(); };
  if (kind === "sandstone" || kind === "redbed" || kind === "soil") each((k, q) => { D.push(chip((a, b) => q(a - 0.2, b - 0.1), 0.06 + 0.05 * hash(k, 3), k)); if (k % 2) D.push(chip((a, b) => q(a + 0.3, b + 0.24), 0.05, k + 1)); if (k % 3 === 0) E.push(chip((a, b) => q(a + 0.12, b - 0.3), 0.07, k + 2)); });
  else if (kind === "limestone") { for (let j = 1; j < rows; j++) wavy((x) => (thin(x) ? null : put(x, j / rows))); const w = s * 2.3; for (let i = Math.floor(x0 / w); i < x1 / w; i++) for (let j = 0; j < rows; j++) { const x = (i + (j % 2 ? 0.5 : 0) + 0.12 * spread(i * 97 + j * 13 + sd, 5)) * w; if (x <= x0 || x >= x1 || thin(x)) continue; const a = put(x, j / rows); if (!off(a)) L.push([a, put(x, (j + 1) / rows)]); } }
  else if (kind === "shale" || kind === "slate") each((k, q) => { const l = (kind === "slate" ? 0.55 : 0.3) + 0.35 * hash(k, 4); L.push([q(-l, 0), q(l, 0)]); });
  else if (kind === "conglomerate") each((k, q) => { const c = chip(q, 0.3 + 0.16 * hash(k, 3), k, 8, 0.72); [D, E, F][((k % 3) + 3) % 3].push(c); T.push(c); });
  else if (kind === "coal") each((k, q) => { if (k % 2) L.push([q(-0.28, 0), q(0.2, -0.05)]); });
  else if (kind === "ash" || kind === "pumice") each((k, q) => { (k % 2 ? D : E).push(chip(q, 0.1 + 0.09 * hash(k, 3), k, 3)); D.push(chip((a, b) => q(a + 0.34, b - 0.2), 0.045, k)); });
  else if (kind === "granite") each((k, q) => { const a = TAU * hash(k, 7), by = (r, o) => (x, y) => q(x + r * Math.cos(a + o), y + r * Math.sin(a + o)); D.push(chip(q, 0.1 + 0.08 * hash(k, 3), k, 4)); E.push(chip(by(0.38, 0), 0.12 + 0.1 * hash(k, 5), k + 1, 5)); F.push(chip(by(0.4, 2.3), 0.08 + 0.09 * hash(k, 6), k + 2, 5)); });
  else if (kind === "basalt") { const w = s * 1.25; for (let i = Math.floor(x0 / w); i < x1 / w; i++) { const x = (i + 0.5 + 0.2 * spread(i + sd, 1)) * w; if (x <= x0 || x >= x1 || thin(x) || off(put(x, 0.5))) continue; L.push([put(x, 0), put(x + 0.1 * w * spread(i, 4), 0.5), put(x, 1)]); if (H > s * 0.8) { const v = 0.2 + 0.6 * hash(i + sd, 6); L.push([put(x, v), put(Math.min(x1, x + w * 0.9), v + 0.05)]); } } }
  else if (kind === "schist" || kind === "gneiss" || kind === "marble") for (let j = 0; j < rows; j++) wavy((x) => put(x, clamp((j + 0.5) / rows + (0.36 / rows) * Math.sin(x / (s * 1.5) + j * 0.9 + wobble(x / (s * 5), j + sd) * 2))));
  else if (kind === "mantle") each((k, q) => { if (k % 2) L.push([q(-0.3, 0.05), q(0, -0.06), q(0.3, 0.05)]); });
  return { D, E, F, T, L };
}
const fresh = new Set(), kept = new Map(); // a layer that has held still for two frames keeps its marks, so wide views stay fast
function marks(g, look, kind, o, color, id, box, see, strength = 1) {
  const s = o.s, show = clamp((s / g.px - 3.2) / 5) * strength; if (show <= 0 || o.H <= 0) return;
  let M = kept.get(id); if (!M) { if (fresh.has(id)) { if (kept.size > 120) kept.clear(); kept.set(id, (M = scatter(kind, { ...o, see: null }))); } else { if (fresh.size > 400) fresh.clear(); fresh.add(id); M = scatter(kind, { ...o, see }); } }
  const all = box[0] >= see[0] && box[1] >= see[1] && box[2] <= see[2] && box[3] <= see[3], m = s * 8, near = (l) => (all ? l : l.filter(([p]) => p[0] > see[0] - m && p[0] < see[2] + m && p[1] > see[1] - m && p[1] < see[3] + m)), D = near(M.D), E = near(M.E), F = near(M.F), T = near(M.T), L = near(M.L), dark = shade(color, -0.46);
  if (D.length) g.poly(D, { fill: dark, alpha: 0.62 * show }); if (E.length) g.poly(E, { fill: shade(color, 0.42), alpha: 0.72 * show }); if (F.length) g.poly(F, { fill: mix(color, look.slate, 0.55), alpha: 0.7 * show });
  if (T.length) g.poly(T, { stroke: look.edge, width: 0.8, alpha: 0.5 * show }); if (L.length) g.line(L, { stroke: kind === "coal" || kind === "basalt" ? shade(color, 0.22) : dark, width: 0.9, alpha: 0.6 * show });
}
const sum = (pts) => { let h = 0; for (const p of pts) h = (h * 1.31 + p[0] * 7.13 + p[1] * 3.77) % 1e6; return h.toFixed(4); };
/** Depth of every join of a stack at each x: T[k][i] is the top of layer k at xs[i], and the last row is the bottom. */
const joins = ({ layers, y = 0, rough = 1.2, mark = 11, seed = 1 }, xs) => { const T = range(layers.length + 1, () => []); xs.forEach((x, i) => { let d = typeof y === "function" ? y(x) : y, last = 0; T[0][i] = d; layers.forEach((l, k) => { const h = Math.max(0, typeof l.h === "function" ? l.h(x) : l.h); d += h; T[k + 1][i] = d; if (k && rough) T[k][i] += Math.min(rough, Math.min(h, last) / 3) * wobble(x / (mark * 3.1), seed + k * 7); last = h; }); }); return T; };

/** A stack of layers, top one first. layers: [{ kind, h }], where h is a thickness or a function of x (so a layer can thin out), and color if you want another.
 *  { x0, x1, y: top of the stack (number or function of x), warp: (x, y) => page point, mark: size of the marks (11), rough: unevenness of the joins, slide: moves the marks along, seed, line: 0 hides the joins } */
export function strata(g, look, o) {
  const { layers, x0, x1, warp = (x, v) => [x, v], mark = 11, slide = 0, line = 1 } = o, seed = o.seed ?? 1, n = clamp(Math.ceil((x1 - x0) / (o.step ?? (o.warp ? 6 : 12))), 4, 240), xs = range(n + 1, (i) => lerp(x0, x1, i / n)), see = seen(g), T = joins(o, xs), edges = T.map((r) => r.map((y, i) => warp(xs[i], y))), sums = edges.map(sum);
  const deep = (k) => (x) => { const u = clamp((x + slide - x0) / (x1 - x0)) * n, i = Math.min(n - 1, Math.floor(u)); return lerp(T[k][i], T[k][i + 1], u - i); }, thick = (k, i) => T[k + 1][i] - T[k][i];
  layers.forEach((l, k) => {
    const b = boxOf([...edges[k], ...edges[k + 1]]); if (apart(b, see)) return;
    const c = l.color ?? rockColor(look, l.kind), s = l.mark ?? mark; let H = 0; for (let i = 0; i <= n; i++) H = Math.max(H, thick(k, i)); if (H < 1e-3) return;
    const body = [], fill = o.tint ? o.tint(c, k) : c; let a = -1; for (let i = 0; i <= n + 1; i++) { const on = i <= n && (thick(k, i) > 0.2 * g.px || (i < n && thick(k, i + 1) > 0.2 * g.px)); if (on && a < 0) a = i; if (!on && a >= 0) { const e = Math.min(n, i); if (e > a) body.push([...edges[k].slice(a, e + 1), ...edges[k + 1].slice(a, e + 1).reverse()]); a = -1; } } g.poly(body, { fill, stroke: fill, width: 0.6 });
    marks(g, look, l.kind, { top: deep(k), bot: deep(k + 1), warp: slide ? (x, y) => warp(x + slide, y) : warp, x0: x0 - slide, x1: x1 - slide, H, s, seed: seed + k }, c, [l.kind, s, seed + k, x0, x1, slide, sums[k], sums[k + 1]].join(), b, see, o.marks);
  });
  if (line) { const runs = []; for (let k = 0; k < layers.length - 1; k++) { let r = []; for (let i = 0; i <= n; i++) { if (thick(k, i) > 0.9 * g.px) r.push(edges[k + 1][i]); else { if (r.length > 1) runs.push(r); r = []; } } if (r.length > 1) runs.push(r); } g.line(runs, { stroke: look.edge, width: 1.1 * line, alpha: 0.85 }); }
  return edges;
}

/** Warps, for strata and block. Each is (x, y) => page point. both(a, b) applies a first and b after it. */
export const both = (a, b) => (x, y) => { const p = a(x, y); return b(p[0], p[1]); };
export const tilted = (degrees, pivot = [0, 0]) => { const a = (degrees * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return (x, y) => [pivot[0] + (x - pivot[0]) * c - (y - pivot[1]) * s, pivot[1] + (x - pivot[0]) * s + (y - pivot[1]) * c]; };
/** A break in the rock is { x: where it crosses y 0, dip: its slope in degrees (90 is upright, under 90 it runs to the right going down), slip: how far the right side has moved down it (minus is up) }.
 *  faulted(f) is the warp for the rock on the right of it. faultLine(f, y) is where the break is at page y. To draw both sides: block(..., { ends: [null, f] }) for the left one, then block(..., { ends: [f, null], warp: faulted(f) }). */
export const faulted = ({ dip = 65, slip = 0 }) => { const a = (dip * Math.PI) / 180, d = [Math.cos(a) * slip, Math.sin(a) * slip]; return (x, y) => [x + d[0], y + d[1]]; };
export const faultLine = ({ x = 0, dip = 65 }, y) => x + y / Math.tan((dip * Math.PI) / 180);
/** Layers that follow a curve, such as a plate sinking under another. pts: the curve on the page, left to right (its top edge). Then x is the distance along it and y the depth below it. The result also has .long, the curve's whole length. */
export function curved(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + dist(pts[i], pts[i - 1])); const n = pts.length - 1, len = L[n]; return Object.assign((x, y) => { const s = clamp(x, 0, len); let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; L[m] <= s ? (a = m) : (b = m); } const u = (s - L[a]) / (L[b] - L[a] || 1), dir = (i) => unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])), d = unit(P(dir(a), dir(b), u)), p = P(pts[a], pts[b], u); return [p[0] - d[1] * y, p[1] + d[0] * y]; }, { long: len }); }
/** Layers pushed from the right end until they buckle. They keep their length, so the more they are squeezed the higher they fold. squeeze: 0 flat, 0.5 half as long.
 *  waves: how many folds. y: the depth whose length is kept (the middle of the stack is best). turn: radians, where the first fold starts (0 rises, Math.PI sinks). The left end holds still. limb: 0 every layer moves straight up and down, 1 layers keep their thickness around the bend. */
export function buckled({ x0, x1, y: y0 = 0, squeeze = 0, waves = 2, limb = 0.4, turn = 0 }) {
  const L = x1 - x0, q = clamp(squeeze, 0, 0.72), W = L * (1 - q), f = (waves * TAU) / W, n = 320, run = (A) => { let s = 0; for (let i = 0; i < n; i++) s += Math.hypot(W / n, A * f * Math.cos(f * W * ((i + 0.5) / n) + turn) * (W / n)); return s; };
  const A = q < 1e-4 ? 0 : solve((a) => run(a) - L, 0, L), tab = [[0, 0]]; for (let i = 0, s = 0; i < n; i++) { s += Math.hypot(W / n, A * f * Math.cos(f * W * ((i + 0.5) / n) + turn) * (W / n)); tab.push([s, (W * (i + 1)) / n]); }
  const at = (s) => { if (s <= 0) return s; if (s >= tab[n][0]) return W + s - tab[n][0]; let i = Math.min(n - 1, Math.floor((s / tab[n][0]) * n)); while (i > 0 && tab[i][0] > s) i--; while (i < n - 1 && tab[i + 1][0] < s) i++; return lerp(tab[i][1], tab[i + 1][1], (s - tab[i][0]) / (tab[i + 1][0] - tab[i][0] || 1)); };
  const base = A * Math.sin(turn), most = 0.85 / (limb * A * f * f + 1e-9), hold = (v) => most * Math.tanh(v / most); return Object.assign((x, y) => { const u = at(x - x0), on = u > 0 && u < W, z = on ? A * Math.sin(f * u + turn) - base : A * Math.sin(f * clamp(u, 0, W) + turn) - base, k = on ? Math.atan(A * f * Math.cos(f * u + turn)) * limb : 0; return [x0 + u + Math.sin(k) * hold(y - y0), y0 - z + Math.cos(k) * (y - y0)]; }, { height: A, end: x0 + W });
}

// ---- 2. The block
const dim = (look, c, k) => (k > 0 ? shade(c, k) : mix(c, mix(look.basalt, look.edge, 0.45), -k)); // k: -1 dark to 1 light
/** One step back into the page moves this far right and this far up. */
export const LEAN = [0.42, 0.36];
/** Page point of a place in the block: x along the cut face, y back into the page, z up. at3([x, 0, z]) is [x, -z]. */
export const at3 = ([x, y, z = 0]) => [x + y * LEAN[0], -z - y * LEAN[1]];
const LIGHT = (() => { const v = [-0.62, -0.42, 0.72], l = Math.hypot(...v); return v.map((c) => c / l); })();
/** The top of a block whose ground is the same all the way back: line (page points, left to right) swept back by depth. color: (i) => color of each piece. */
export function roof(g, look, line, depth, color, o = {}) {
  const v = [depth * LEAN[0], -depth * LEAN[1]], rank = line.slice(1).map((b, i) => { const a = line[i]; return { a, b, i, s: ((a[0] + b[0]) / 2) * LEAN[0] - ((a[1] + b[1]) / 2) * LEAN[1], up: (b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0] < 0 }; }).filter((q) => q.up).sort((p, q) => p.s - q.s);
  const facing = new Set(rank.map((q) => q.i)), done = new Set(), far = line.map((p) => add(p, v)), ink = { stroke: mix(look.edge, look.ground, 0.12), width: 1.1, alpha: o.alpha };
  for (const { a, b, i } of rank) { const n = unit([b[1] - a[1], -(b[0] - a[0])]), c = shade(color(i), clamp(0.34 * (-n[0] * 0.62 - n[1] * 0.72) - 0.2, -0.5, 0.3)); g.poly([a, b, far[i + 1], far[i]], { fill: c, stroke: c, width: 0.8, alpha: o.alpha }); done.add(i); const L = [i - 1, i, i + 1].filter((k) => done.has(k)).map((k) => [far[k], far[k + 1]]); if (!i || !facing.has(i - 1)) L.push([a, far[i]]); g.line(L, ink); }
  return g.line([line.at(-1), far.at(-1)], ink);
}
/** The right-hand side of a block, in shade. x: the edge, a number or (y) => x if it slants. bands: [[y top, y bottom, kind or color]...] from the top down. */
export function flank(g, look, { x, depth, bands, dark = 0.3 }) {
  const v = [depth * LEAN[0], -depth * LEAN[1]], X = typeof x === "function" ? x : () => x, side = (y) => [X(y), y];
  for (const [a, b, kind] of bands) { const own = rockColor(look, kind), c = dim(look, own, -dark), p = side(a), q = side(b); g.poly([p, add(p, v), add(q, v), q], { fill: g.linear(p, [p[0] + v[0], p[1]], [[0, c], [1, dim(look, own, -dark - 0.14)]]), stroke: look.edge, width: 0.9 }); const n = Math.max(0, Math.round((b - a) / 16)); if ((b - a) / g.px > 14) g.line(range(n, (i) => { const u = hash(i, a | 0) * 0.6, y = side(lerp(a, b, (i + 0.5) / n)), w = 0.2 + 0.3 * hash(i, 5); return [add(y, v, u), add(y, v, u + w)]; }), { stroke: dim(look, c, -0.4), width: 0.8, alpha: 0.5 }); }
  const p = side(bands[0][0]), q = side(bands.at(-1)[1]); return g.poly([p, add(p, v), add(q, v), q], { stroke: look.edge, width: 1.3 });
}
/** The shadow a block throws on the page below it. */
export const under = (g, look, x0, x1, base, depth, strength = 0.42) => { const n = 22, v = depth * LEAN[0]; for (let i = 0; i < n; i++) { const k = (i * 42) / n; g.poly([[x0 + 10 - k * 0.3, base - 4], [x1, base - 4], [x1 + v + k * 1.5, base - depth * LEAN[1] + 6], [x1 + v + k * 1.7, base - depth * LEAN[1] + 24 + k], [x1 + k * 1.2, base + 6 + k], [x0 + 22 - k * 0.2, base + 6 + k]], { fill: look.shadow, alpha: (strength / n) * (1 - (0.6 * i) / n) }); } return g; };
/** Which rock is where on a cut face, worked out from its layers, for the tops and sides of blocks. kindAt(page point), and down(right, y0, base): the bands from y0 to base along an edge, where right is (y) => x. */
function lay(o, span, warp) {
  const n = clamp(Math.ceil((span[1] - span[0]) / 9), 8, 260), xs = range(n + 1, (i) => lerp(span[0], span[1], i / n)), E = joins(o, xs).map((r) => r.map((y, i) => warp(xs[i], y))), polys = o.layers.map((_, k) => [...E[k], ...[...E[k + 1]].reverse()]), boxes = polys.map(boxOf), name = (l) => l.color ?? l.kind, rest = name(o.layers.at(-1));
  const kindAt = (p) => { for (let k = 0; k < polys.length; k++) { const b = boxes[k]; if (p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] && inside(p, polys[k])) return name(o.layers[k]); } return null; };
  const down = (right, y0, base) => { const bands = [], N = 160, k = (y) => kindAt([right(y) - 0.5, y]) ?? (y < boxes[0][1] ? name(o.layers[0]) : rest); let from = y0, now = k(y0 + 0.6); for (let i = 1; i <= N; i++) { const y = lerp(y0 + 0.6, base, i / N), q = i === N ? null : k(y); if (q !== now) { let a = lerp(y0 + 0.6, base, (i - 1) / N), b = y; if (q !== null) for (let j = 0; j < 10; j++) { const c = (a + b) / 2; k(c) === now ? (a = c) : (b = c); } bands.push([from, b, now]); from = b; now = q; } } return bands; };
  return { E, kindAt, down };
}
/** A block cut out of the ground: front, top and side, from one description. Takes everything strata takes, and
 *  { x0, x1: the block's ends, base: page y of its bottom, depth: how far back it goes, span: [a, b] how far the layers run before they are cut (default the ends),
 *    ends: [left, right] a break (see faulted) in place of an upright end, or null,
 *    ground: (x) => page y where the land has been worn down to (cuts through the layers, and each layer shows on top as a stripe), turf: color of the top (default each rock's own), shadow: 0-1 } */
export function block(g, look, o) {
  const { x0, x1, base, depth = 120, span = [x0, x1], ground, turf, shadow = 1, ends = [] } = o, left = ends[0] ? (y) => faultLine(ends[0], y) : () => x0, right = ends[1] ? (y) => faultLine(ends[1], y) : () => x1, { E, kindAt, down } = lay(o, span, o.warp ?? ((x, y) => [x, y]));
  const topAt = (x) => { for (let i = 1; i < E[0].length; i++) { const a = E[0][i - 1], b = E[0][i]; if (x >= a[0] && x <= b[0]) return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); } return x < E[0][0][0] ? E[0][0][1] : E[0].at(-1)[1]; }, sky = (x) => Math.max(ground ? ground(x) : -1e9, topAt(x)), meet = (end, x) => { for (let i = 0; i < 24; i++) x = lerp(x, end(sky(x)), 0.6); return x; }, a0 = ends[0] ? meet(left, faultLine(ends[0], 0)) : x0, a1 = ends[1] ? meet(right, faultLine(ends[1], 0)) : x1, m = clamp(Math.ceil((a1 - a0) / 5), 20, 220), line = range(m + 1, (i) => { const x = lerp(a0, a1, i / m); return [x, sky(x)]; });
  if (shadow) under(g, look, left(base), right(base), base, depth, 0.42 * shadow);
  const out = (i) => { const p = P(line[i], line[i + 1], 0.5); return rockColor(look, kindAt([p[0], p[1] + 0.8]) ?? kindAt([p[0], p[1] + 4]) ?? kindAt([p[0], p[1] + 9]) ?? o.layers.at(-1).kind); };
  roof(g, look, line, depth, turf ? () => turf : out);
  if (turf) { const L = [], h = (o.mark ?? 11) * 0.26; if (h > 1.6 * g.px) for (let i = 0; i < ((a1 - a0) * depth) / 520; i++) { const x = lerp(a0, a1, hash(i, 31)), y = depth * (0.06 + 0.88 * hash(i, 32)), z = sky(x), p = [x + y * LEAN[0], z - y * LEAN[1]]; if (Math.abs(sky(x + 3) - z) < 2) for (const e of [-0.8, 0, 0.8]) L.push([p, [p[0] + e * h, p[1] - h * (1 - 0.35 * Math.abs(e))]]); } if (L.length) g.line(L, { stroke: dim(look, turf, -0.55), width: 0.9, alpha: 0.6 }); }
  flank(g, look, { x: right, depth, bands: down(right, line.at(-1)[1], base) });
  const face = [...line, [right(base), base], [left(base), base]]; g.poly(face, { fill: rockColor(look, o.layers.at(-1).kind) });
  g.with({ clip: face }, () => strata(g, look, { ...o, x0: span[0], x1: span[1] }));
  g.poly(face, { stroke: look.edge, width: 1.7 }); return line;
}

/** A grid of ground heights to draw with `land`. height: (x, y) => z, y back into the page. Work it out once, outside draw(). */
export function relief({ x0, x1, depth, nx = 60, ny = 18, height, jitter = 0.32 }) {
  return { nx, ny, pts: range(ny + 1, (j) => range(nx + 1, (i) => { const k = j * 211 + i, x = lerp(x0, x1, (i + (i && i < nx ? jitter * spread(k, 3) : 0)) / nx), y = lerp(0, depth, (j + (j && j < ny ? jitter * spread(k, 4) : 0)) / ny); return [x, y, height(x, y)]; })) };
}
/** Halfway shapes between grids of the same size: heights from a list of [grid, weight]. */
export const mixLand = (list) => ({ ...list[0][0], pts: list[0][0].pts.map((row, j) => row.map((p, i) => [p[0], p[1], list.reduce((s, [R, w]) => s + R.pts[j][i][2] * w, 0)])) });
/** The front edge of the ground as page points, for the cut face below it. */
export const frontOf = (R) => R.pts[0].map(at3);
const fan = (q) => { const c = [0, 0]; for (const p of q) { c[0] += p[0] / q.length; c[1] += p[1] / q.length; } return q.map((p) => unit(sub(p, c))); }, swell = (g, q, out, fill) => { const e = 0.75 * g.px; g.poly(q.map((p, i) => [p[0] + out[i][0] * e, p[1] + out[i][1] * e]), { fill }); }; // each facet reaches a hair over its neighbors, so no light shows between them
const facetsOf = new WeakMap();
const worked = (R) => { // slopes, middles and which way each facet faces, worked out once for each grid
  if (facetsOf.has(R)) return facetsOf.get(R);
  const { nx, ny, pts } = R, page = pts.map((r) => r.map(at3)), T = new Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]], split = hash(j * 131 + i, 8) > 0.5, cut = split ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
    T[j * nx + i] = cut.map((t) => { const [a, b, d] = t.map((k) => pts[c[k][0]][c[k][1]]), q = t.map((k) => page[c[k][0]][c[k][1]]), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2]; let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const k = x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2]; return { q, box: boxOf(q), n: [x, y, z], split, front: (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0, lit: clamp((k - 0.66) * (k > 0.66 ? 0.95 : 0.82), -0.62, 0.34), out: fan(q), m: [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3, (a[2] + b[2] + d[2]) / 3] }; });
  }
  const lines = T.map(() => null), root = new Map(), up = (v) => { while (root.get(v) !== v) v = root.get(v); return v; }, ridges = []; // where the ground turns away (ink) and where it bends sharply (soft)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const at = j * nx + i, [t0, t1] = T[at], L = { ink: [], soft: [] }, edge = (A, B, u, v) => { const p = page[u[0]][u[1]], q = page[v[0]][v[1]]; if (A.front !== B.front) { const a = u[0] * (nx + 1) + u[1], b = v[0] * (nx + 1) + v[1], e = [p, q, a, 0]; for (const k of [a, b]) if (!root.has(k)) root.set(k, k); root.set(up(a), up(b)); L.ink.push(e); ridges.push(e); } else if (A.front && A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2] < 0.83) L.soft.push([p, q]); };
    edge(t0, t1, ...(t0.split ? [[j, i], [j + 1, i + 1]] : [[j, i + 1], [j + 1, i]])); if (j + 1 < ny) edge(t1, T[at + nx][0], [j + 1, i], [j + 1, i + 1]); if (i + 1 < nx) { const [r0, r1] = T[at + 1]; edge(t0.split ? t0 : t1, r0.split ? r1 : r0, [j, i + 1], [j + 1, i + 1]); } if (L.ink.length || L.soft.length) lines[at] = L;
  }
  const long = new Map(); for (const e of ridges) { const k = up(e[2]); long.set(k, (long.get(k) ?? 0) + dist(e[0], e[1])); } const least = (4.5 * Math.abs(page[0][nx][0] - page[0][0][0])) / nx; for (const e of ridges) e[3] = clamp(long.get(up(e[2])) / least - 0.6);
  const W = { page, T, lines, colors: new Map() }; facetsOf.set(R, W); return W;
};
/** Paints the ground as facets, with ridge lines. tint: (x, y, z, up) => color, up is 1 where the ground is level and 0 where it is a cliff, or null to leave that facet out (under a sea).
 *  key: a name for the tint. While it stays the same the colors are only worked out once, which is much faster. */
export function land(g, look, R, { tint = groundTint(look), crease = 1, key } = {}) {
  const { nx, ny } = R, see = seen(g), { page, T, lines, colors } = worked(R); let C = key == null ? null : colors.get(key); if (!C) { const dusk = mix(look.basalt, look.edge, 0.2), paint = (f, lit) => { const k = tint(...f.m, f.n[2]); return k && (k === look.ice ? (lit < 0 ? mix(k, mix(look.sea, look.slate, 0.4), -lit * 0.75) : k) : lit < 0 ? mix(k, dusk, -lit * 1.12) : shade(k, lit)); }; C = T.map(([a, b]) => { if (a.front && b.front && Math.abs(a.lit - b.lit) < 0.035) { const c = paint(a, (a.lit + b.lit) / 2); return [c, c]; } return [a, b].map((f) => (f.front ? paint(f, f.lit) : null)); }); if (key != null) { if (colors.size > 3) colors.clear(); colors.set(key, C); } }
  g.line(page[ny], { stroke: look.edge, width: 2.2 }).line(range(ny + 1, (j) => page[j][nx]), { stroke: look.edge, width: 1.1 });
  for (let j = ny - 1; j >= 0; j--) {
    const ink = [], soft = [];
    for (let i = 0; i < nx; i++) {
      const at = j * nx + i, [t0, t1] = T[at], [c0, c1] = C[at]; if (apart(t0.box, see) && apart(t1.box, see)) continue;
      if (c0 && c0 === c1) { const q = [page[j][i], page[j][i + 1], page[j + 1][i + 1], page[j + 1][i]]; swell(g, q, fan(q), c0); } else { if (c0) swell(g, t0.q, t0.out, c0); if (c1) swell(g, t1.q, t1.out, c1); }
      if (!c0 && !c1 && t0.front && t1.front) continue;
      const L = lines[at]; if (L) { for (const e of L.ink) if (e[3] > 0.02) ink.push(e); if (crease) for (const e of L.soft) soft.push(e); }
    }
    if (soft.length && crease) g.line(soft, { stroke: look.edge, width: 0.7, alpha: 0.34 * crease }); for (const [least, most] of [[0.02, 0.5], [0.5, 2]]) { const some = ink.filter((e) => e[3] > least && e[3] <= most).map((e) => [e[0], e[1]]); if (some.length) g.line(some, { stroke: look.edge, width: 1.1, alpha: least ? 0.9 : 0.4 }); }
  }
  return g;
}
/** The usual colors of the ground: plants low down, bare rock on steep and high ground, snow above `snow`. rock: its color. haze: how much the land pales toward the sky, 400 units back. */
export const groundTint = (look, { snow = 210, green = 90, rock = mix(look.rust, look.slate, 0.35), haze = 0.42 } = {}) => (x, y, z, up) => { const w = 16 * noise2(x / 40, y / 40, 3); if (z + w > snow && up > 0.42) return look.ice; const bare = clamp((z + w - green) / 60 + (0.72 - up) * 2.4); return mix(mix(mix(look.moss, look.ochre, 0.18 + 0.16 * noise2(x / 70, y / 50, 5)), rock, bare), look.ground, haze * smooth((y - 20) / 360)); };

/** A block with hills on top: the land, the cut face below its front edge, and its right side. R: a grid from relief(). Takes everything strata takes, and
 *  { base: page y of the bottom, y: top of the stack (default the highest point of the cut edges, so the land is worn down into the layers), span: [a, b] how far the layers run before they are cut (default the ends, or further if they are bent), tint, key: see land, shadow: 0-1 }.
 *  After it, draw what stands on the land (river, glacier, pines): keep your height function, and at3([x, y, height(x, y)]) is a place on it. Returns the front edge of the land. */
export function terrain(g, look, R, o) {
  const { base, shadow = 1 } = o, front = frontOf(R), x0 = front[0][0], x1 = front.at(-1)[0], depth = R.pts.at(-1)[0][1], far = [depth * LEAN[0], -depth * LEAN[1]], top = Math.min(...front.map((p) => p[1]), ...R.pts.map((r) => -r.at(-1)[2])) - 1, more = o.warp ? (x1 - x0) * 0.35 : 0, span = o.span ?? [x0 - more, x1 + more], q = { ...o, y: o.y ?? top };
  const wall = [...R.pts.map((r) => at3(r.at(-1))), add([x1, base], far), [x1, base]], face = [...front, [x1, base], [x0, base]]; if (shadow) under(g, look, x0, x1, base, depth, 0.42 * shadow);
  land(g, look, R, { tint: o.tint, key: o.key });
  g.with({ clip: wall }, () => flank(g, look, { x: x1, depth, bands: lay(q, span, o.warp ?? ((x, y) => [x, y])).down(() => x1, top, base) })).poly(wall, { stroke: look.edge, width: 1.3 });
  g.poly(face, { fill: o.layers.at(-1).color ?? rockColor(look, o.layers.at(-1).kind) }).with({ clip: face }, () => strata(g, look, { ...q, tint: undefined, x0: span[0], x1: span[1] })).poly(face, { stroke: look.edge, width: 1.7 }); return front;
}

// ---- 3. Close up
const clipBy = (poly, p, n) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = (a[0] - p[0]) * n[0] + (a[1] - p[1]) * n[1], db = (b[0] - p[0]) * n[0] + (b[1] - p[1]) * n[1]; if (da <= 0) out.push(a); if (da < 0 !== db < 0 && da !== db) out.push(P(a, b, da / (da - db))); } return out; };
const meet = (poly, cell) => { let area = 0; for (let i = 0; i < cell.length; i++) { const a = cell[i], b = cell[(i + 1) % cell.length]; area += a[0] * b[1] - b[0] * a[1]; } const s = area > 0 ? 1 : -1; for (let i = 0; i < cell.length && poly.length; i++) { const a = cell[i], b = cell[(i + 1) % cell.length]; poly = clipBy(poly, a, [(b[1] - a[1]) * s, -(b[0] - a[0]) * s]); } return poly; };
const middle = (poly) => { let x = 0, y = 0, s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], k = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * k; y += (a[1] + b[1]) * k; s += k * 3; } return s ? [x / s, y / s] : poly[0]; };
/** Shares out a box between points: each gets the room nearest to it. settle: rounds of evening out. keep: the first points that stay put. */
function rooms(pts, [x0, y0, x1, y1], settle = 1, keep = 0) {
  const reach = 3.4 * Math.sqrt(((x1 - x0) * (y1 - y0)) / pts.length), cell = (p, i, within) => { const near = []; for (let j = 0; j < pts.length; j++) { const d = Math.hypot(pts[j][0] - p[0], pts[j][1] - p[1]); if (j !== i && d > 0 && d < within) near.push([d, j]); } near.sort((a, b) => a[0] - b[0]); let c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; for (const [d, j] of near) { if (d > 2 * Math.max(...c.map((v) => dist(v, p)))) return c; c = clipBy(c, P(p, pts[j], 0.5), sub(pts[j], p)); } return within < 1e9 && 2 * Math.max(...c.map((v) => dist(v, p))) > within ? cell(p, i, 1e9) : c; };
  let cells; for (let k = 0; k <= settle; k++) { cells = pts.map((p, i) => cell(p, i, reach)); if (k < settle) pts = cells.map((c, i) => (i < keep ? pts[i] : P(pts[i], middle(c), 0.55))); }
  return cells;
}
/** A patch of crystals growing out of melted rock until they lock together, centered on 0,0. Crystal 0 is quartz, in the middle, r is how far the patch reaches, size about how wide one crystal gets.
 *  Slow cooling: size 24. Fast: size 5. Work it out once, outside draw(). */
export const crystals = ({ r = 60, size = 20, seed = 1, wide = 1.4 } = {}) => memo(`c${r}|${size}|${seed}|${wide}`, () => {
  const w = r * wide, nx = Math.max(2, Math.round((2 * w) / size)), ny = Math.max(2, Math.round((2 * r) / size)), pts = [[0, 0], ...range(6, (i) => polar(size * (1.02 + 0.16 * spread(i, seed + 11)), ((i + 0.3 * spread(i, seed + 12)) / 6) * TAU))];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * 57 + i, p = [lerp(-w, w, (i + (j % 2 ? 0.75 : 0.25) + 0.62 * spread(k, seed)) / nx), lerp(-r, r, (j + 0.5 + 0.62 * spread(k, seed + 1)) / ny)]; if (Math.hypot(p[0], p[1]) > size * 1.62 && hash(k, seed + 9) > 0.1) pts.push(p); }
  return rooms(pts, [-w, -r, w, r], 1, 1).map((cell, i) => { const c = middle(cell), h = hash(i, seed + 2), kind = i === 0 ? "quartz" : h < 0.36 ? "pink" : h < 0.68 ? "white" : h < 0.84 ? "mica" : "glass", far = Math.max(...cell.map((p) => dist(p, c))); return { cell, c, kind, far, turn: hash(i, seed + 3) * Math.PI, long: kind === "mica" ? 0.34 : 0.62 + 0.3 * hash(i, seed + 4), late: kind === "quartz" ? 0.5 : kind === "glass" ? 0.42 : 0.2 * hash(i, seed + 5) }; });
});
const facets = (g, look, poly, c, color, o = {}) => {
  const { deep = 0.3, gap = 0.66, a = 1 } = o, top = poly.map((p) => add(P(c, p, gap), [-0.03 * (p[0] - c[0]), -0.03 * (p[1] - c[1])]));
  poly.forEach((p, i) => { const j = (i + 1) % poly.length, q = poly[j], n = unit(perp(sub(p, q))), m = sub(P(p, q, 0.5), c), s = n[0] * m[0] + n[1] * m[1] < 0 ? -1 : 1, k = -(n[0] * 0.64 + n[1] * 0.77) * s, t = shade(color, k > 0 ? k * deep * 1.5 : k * deep); g.poly([p, q, top[j], top[i]], { fill: t, stroke: t, width: 0.5, alpha: a }); });
  return g.poly(top, { fill: color, alpha: a }), top;
};
/** Draws a patch from crystals(). cool: 0 all melted, 1 all solid. glow: 0-1 heat left in the solid. at: where its middle goes. only: (i, crystal) => true to draw some.
 *  move: (i, crystal) => [dx, dy] to pull pieces away. fade: (i, crystal) => 0-1, to let a patch thin out toward its rim. alpha. Quartz fills whatever gaps the others leave, because it is the last to form. */
export function drawCrystals(g, look, C, o = {}) {
  const { at = [0, 0], cool = 1, glow = 0, only, move, fade } = o, col = { quartz: look.quartz, pink: mix(look.cream, look.rust, 0.42), white: mix(look.cream, look.slate, 0.08), mica: look.basalt, glass: mix(look.slate, look.cream, 0.45) };
  return g.with({ at, alpha: o.alpha }, () => { const see = seen(g); C.forEach((q, i) => {
    const dim = fade ? fade(i, q) : 1; if (dim < 0.02 || (only && !only(i, q))) return; const u = clamp((cool - q.late) / (0.94 - q.late)); if (u <= 0.01) return; const d = move?.(i, q) ?? [0, 0]; if (apart([q.c[0] - q.far + d[0], q.c[1] - q.far + d[1], q.c[0] + q.far + d[0], q.c[1] + q.far + d[1]], see)) return;
    const R = q.far * 1.9 * u ** 0.8, ca = Math.cos(q.turn), sa = Math.sin(q.turn), seed = u > 0.985 ? q.cell : meet([[-1, -0.66], [-0.72, -1], [0.7, -1], [1, -0.6], [1, 0.7], [0.66, 1], [-0.8, 1], [-1, 0.72]].map(([x, y]) => { const X = x * R, Y = y * R * lerp(q.long, 1, u ** 4); return [q.c[0] + X * ca - Y * sa, q.c[1] + X * sa + Y * ca]; }), q.cell); if (seed.length < 3) return;
    const poly = seed.map((p) => add(p, d)), c = middle(poly), base = glow ? mix(col[q.kind], look.lava, 0.42 * glow * (q.kind === "quartz" ? 0.15 : 1)) : col[q.kind], w = dist(boxOf(poly).slice(0, 2), boxOf(poly).slice(2)); if (!Number.isFinite(c[0])) return;
    const ink = () => { g.poly(poly, { fill: base, stroke: base, width: 0.8 }); if (w / g.px > 14) { const top = facets(g, look, poly, c, base, { deep: q.kind === "mica" ? 0.26 : 0.34 });
      if (w / g.px > 34 && q.kind !== "glass" && q.kind !== "quartz") g.with({ clip: top }, () => g.line(range(9, (k) => { const s = (k - 4) * w * (q.kind === "mica" ? 0.07 : 0.13); return [add(add(c, [-sa, ca], s), [ca, sa], -w), add(add(c, [-sa, ca], s), [ca, sa], w)]; }), { stroke: shade(base, q.kind === "mica" ? 0.3 : -0.32), width: 0.8, alpha: 0.5 }));
      if (q.kind === "quartz" || q.kind === "glass") g.with({ clip: poly }, () => g.poly([add(c, [-w * 0.3, -w * 0.02]), add(c, [-w * 0.04, -w * 0.4]), add(c, [w * 0.05, -w * 0.4]), add(c, [-w * 0.2, w * 0.02])], { fill: look.ice, alpha: q.kind === "quartz" ? 0.6 : 0.3 })); }
    g.poly(poly, { stroke: look.edge, width: q.kind === "quartz" ? 1.8 : 1.1 }); }; dim < 1 ? g.with({ alpha: dim }, ink) : ink();
  }); });
}

const rounded = (poly, times, k = 0.26) => { for (let t = 0; t < times; t++) poly = poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length]; return [P(p, q, k), P(p, q, 1 - k)]; }); return poly; };
/** A patch of sand seen very close, centered on 0,0. Grain 0 is the quartz grain, in the middle. w, h: how far it reaches to the sides and up. low: how far down (default h). Its bottom row lies flat, as if on a floor. size: width of a grain. Work it out once, outside draw(). */
export const sand = ({ w = 40, h = 30, low = h, size = 9, seed = 1 } = {}) => memo(`s${w}|${h}|${low}|${size}|${seed}`, () => {
  const nx = Math.round((2 * w) / size), ny = Math.round((h + low) / (size * 0.88)), pts = [[0, 0], ...range(6, (i) => polar(size * (0.98 + 0.1 * spread(i, seed + 11)), ((i + 0.26 * spread(i, seed + 12)) / 6) * TAU))]; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * 61 + i, p = [lerp(-w, w, (i + (j % 2 ? 0.75 : 0.25) + 0.46 * spread(k, seed)) / nx), lerp(-h, low, (j + 0.5 + 0.5 * spread(k, seed + 1)) / ny)]; if (Math.hypot(p[0], p[1]) > size * 1.5) pts.push(p); }
  return rooms(pts, [-w, -h, w, low], 1, 1).map((cell, i) => ({ cell, c: middle(cell), tone: hash(Math.floor(9973 * hash(i, seed + 9)), seed + 2), k: hash(Math.floor(9973 * hash(i, seed + 8)), seed + 3), far: Math.max(...cell.map((p) => dist(p, middle(cell)))) }));
});
/** Draws a patch from sand(). press: 0 loose, 1 squeezed tight. glue: 0 water between the grains, 1 the gaps are filled with mineral cement. drop: (i, grain) => how far above its place a grain still is. fade: (i, grain) => 0-1, to let the patch thin out toward its rim. warp: bends the patch (see Warps). */
export function drawSand(g, look, S, o = {}) {
  const { at = [0, 0], press = 1, glue = 1, drop, fade, warp, gap = true } = o, col = (q, i) => (i === 0 ? look.quartz : q.tone < 0.5 ? mix(look.ochre, look.cream, q.k * 0.55) : q.tone < 0.74 ? mix(look.cream, look.ochre, q.k * 0.3) : q.tone < 0.9 ? mix(look.rust, look.ochre, 0.2 + q.k * 0.5) : mix(look.slate, look.cream, 0.2 + q.k * 0.3));
  return g.with({ at, alpha: o.alpha }, () => { const see = seen(g), all = boxOf(S.flatMap((q) => q.cell)), between = mix(mix(look.sea, look.basalt, 0.25), shade(look.rust, -0.25), glue); if (gap && !fade && !warp) g.rect(all[0], all[1], all[2] - all[0], all[3] - all[1], { fill: between });
    S.forEach((q0, i) => { const q = warp ? { ...q0, cell: q0.cell.map((p) => warp(p[0], p[1])), c: warp(q0.c[0], q0.c[1]) } : q0; const up = drop?.(i, q) ?? 0, dim = fade ? fade(i, q0) : 1; if (up == null || dim < 0.02 || apart([q.c[0] - q.far, q.c[1] - q.far - up, q.c[0] + q.far, q.c[1] + q.far - up], see)) return;
      const c = q.c, close = q.far / g.px > 17, k = lerp(0.84 - 0.1 * q.k, 0.97, press), shape = rounded(q.cell, close ? 2 : 1, lerp(0.29, 0.2, press)).map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k - up]), m = [c[0], c[1] - up], base = col(q, i), r = q.far, ink = () => { if (gap && (fade || warp)) g.poly(q.cell, { fill: between, stroke: between, width: 0.8 }); g.poly(shape, { fill: shade(base, -0.24) });
      g.poly(shape.map((p) => [m[0] + (p[0] - m[0]) * 0.9 - r * 0.05, m[1] + (p[1] - m[1]) * 0.88 - r * 0.075]), { fill: base }); if (close) g.poly(shape.map((p) => [m[0] + (p[0] - m[0]) * 0.56 - r * 0.15, m[1] + (p[1] - m[1]) * 0.5 - r * 0.2]), { fill: shade(base, 0.26), alpha: 0.75 });
      if (close) g.poly(range(4, (n) => { const a = hash(i * 7 + n, 5) * TAU, d = r * 0.5 * hash(i * 7 + n, 6); return range(5, (e) => add(add(m, [d * Math.cos(a), d * Math.sin(a)]), polar(r * 0.04, (e / 5) * TAU))); }), { fill: shade(base, -0.4), alpha: 0.5 });
      g.poly(shape, { stroke: look.edge, width: i === 0 ? 1.8 : 1.1 }); }; dim < 1 ? g.with({ alpha: dim }, ink) : ink(); }); });
}

// ---- 4. The grain
const ROUGH = [[0.02, 1], [0.56, 0.9], [1.05, 1.04], [1.75, 0.86], [2.36, 0.98], [2.95, 0.94], [3.5, 1.05], [4.12, 0.9], [4.72, 1], [5.3, 0.88], [5.82, 1.02]];
/** The one grain of quartz to follow. r: its size (use Math.max(r, 9 * g.px) in wide views). worn: 0 a fresh splinter, 1 rounded by water and wind. turn: radians. halo: light behind it so it is found at once. */
export function grain(g, look, at, r, o = {}) {
  const { worn = 0, turn = 0, alpha: a = 1, halo = 0 } = o; if (a <= 0.01 || r <= 0) return g;
  if (halo) g.circle(at, r * 2.6, { fill: g.radial(at, r * 2.6, [[0, alpha(look.cream, 0.95 * halo)], [0.42, alpha(look.cream, 0.55 * halo)], [1, alpha(look.cream, 0)]]) });
  const n = ROUGH.length, O = ROUGH.map(([b, k]) => { const e = b + turn, x = Math.cos(b), y = Math.sin(b), q = lerp(k, 0.96 / Math.hypot(x / 1.04, y / 0.9), worn * 0.85); return [Math.cos(e) * q, Math.sin(e) * q]; }), C = through(O, 6, true), out = range(n * 6, (i) => P(P(O[Math.floor(i / 6)], O[(Math.floor(i / 6) + 1) % n], (i % 6) / 6), C[i], smooth(worn))), base = look.quartz, big = r / g.px;
  return g.with({ at, alpha: a, scale: r }, () => {
    g.poly(out, { fill: base }); const flat = 1 - 0.72 * worn, T = O.map((p, i) => { const q = P(p, O[(i + 1) % n], 0.5); return [q[0] * 0.5 - 0.07, q[1] * 0.5 - 0.09]; }), tone = (m, s) => { const l = Math.hypot(m[0], m[1]) || 1, k = -(m[0] * 0.62 + m[1] * 0.78) / l; return shade(base, (k > 0 ? 0.62 * k : 0.5 * k) * s * flat); };
    if (big > 5) g.with({ clip: out }, () => {
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, a0 = O[i].map((v) => v * 1.05), b0 = O[j].map((v) => v * 1.05), m = P(a0, b0, 0.5), t1 = tone(m, 1), t2 = tone(T[j], 0.62 + 0.3 * spread(i, 7)); g.poly([a0, b0, T[i]], { fill: t1, stroke: t1, width: 0.5 }).poly([b0, T[i], T[j]], { fill: t2, stroke: t2, width: 0.5 }); }
      g.poly(T, { fill: g.linear([-0.5, -0.6], [0.4, 0.5], [[0, shade(base, 0.6)], [0.5, shade(base, 0.24)], [1, base]]) });
      if (worn > 0) g.circle([0, 0], 1.2, { fill: g.radial([0.05, 0.05], 1.12, [[0, alpha(shade(base, 0.45), 0.95 * worn)], [0.45, alpha(shade(base, 0.12), 0.85 * worn)], [0.85, alpha(shade(base, -0.24), 0.85 * worn)], [1, alpha(shade(base, -0.42), 0.9 * worn)]], [-0.34, -0.4]) });
      if (big > 22) { g.line(O.map((p, i) => [p, T[i], T[(i + n - 1) % n], p].slice(0, 3)), { stroke: shade(base, 0.7), width: 0.9, alpha: 0.55 * flat }); if (worn > 0.3) g.line(range(9, (i) => { const c = polar(0.25 + 0.5 * hash(i, 2), hash(i, 3) * TAU), e = hash(i, 4) * TAU, k = 0.06 + 0.05 * hash(i, 5); return range(6, (m) => add(c, polar(k, e + m * 0.36))); }), { stroke: shade(base, -0.42), width: 1, alpha: 0.55 * worn }); }
      const lit = O.map((p, i) => [i, p[0] * -0.62 - p[1] * 0.78]).sort((p, q) => q[1] - p[1])[0][0], up = O[lit], nx = O[(lit + 1) % n], q = (p, k) => [p[0] * k, p[1] * k]; g.poly([q(up, 0.93), q(P(up, nx, 0.72), 0.93), P(T[lit], q(P(up, nx, 0.72), 0.93), 0.3), P(T[lit], q(up, 0.93), 0.45)], { fill: look.ice, alpha: 0.9 - 0.25 * worn });
      g.poly([[0.12, 0.3], [0.5, 0.12], [0.62, 0.34], [0.3, 0.6]].map((p) => [p[0], p[1]]), { fill: shade(base, 0.7), alpha: 0.32 }); if (big > 14) g.poly([[-0.34, -0.36], [-0.04, -0.46], [0.02, -0.4], [-0.3, -0.29]], { fill: look.ice, alpha: 0.55 });
    });
    g.poly(out, { stroke: look.edge, width: clamp(big / 9, 1.1, 2.2) });
  });
}
/** Where the grain has been: a line of small blue-green dots, evenly spaced on the screen. pts: page points. every: spacing in pixels. */
export function trail(g, look, pts, { alpha: a = 1, every = 9, r = 1.9 } = {}) {
  if (a <= 0 || pts.length < 2) return g; const see = seen(g), gap = every * g.px, L = []; let run = 0;
  for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1], pts[i]); for (let s = gap - (run % gap); s <= d; s += gap) { const p = P(pts[i - 1], pts[i], s / d); if (p[0] > see[0] && p[0] < see[2] && p[1] > see[1] && p[1] < see[3]) L.push(range(8, (k) => polar(r * g.px, (k / 8) * TAU, p))); } run += d; }
  return L.length ? g.poly(L, { stroke: look.cream, width: 2.6, alpha: a * 0.9 }).poly(L, { fill: shade(look.quartz, -0.12), alpha: a }) : g;
}

// ---- 5. Heat
/** Melted rock filling a closed shape: brightest in the middle, darker where the walls cool it, turning over slowly. at, r: its middle and reach (worked out if left off). heat: 0 gone dark, 1 fresh. bake: how far it reddens the rock around it. */
export function melt(g, look, shape, o = {}) {
  const b = boxOf(shape), { at = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], r = Math.max(b[2] - b[0], b[3] - b[1]) / 2, t = 0, heat = 1, bake = r * 0.16, alpha: a = 1 } = o; if (a <= 0 || apart(b, seen(g), bake * 2)) return g;
  const hot = mix(shade(look.basalt, 0.05), look.lava, heat), core = mix(shade(look.rust, -0.2), mix(shade(look.lava, 0.5), look.ochre, 0.4), heat);
  return g.with({ alpha: a }, () => { if (bake) for (let i = 0; i < 7; i++) g.poly(shape, { stroke: look.lava, thick: bake * (2.3 - i * 0.3), alpha: (0.05 + 0.012 * i) * heat });
    g.poly(shape, { fill: g.radial(at, r * 1.05, [[0, shade(core, 0.3)], [0.34, core], [0.7, hot], [1, mix(hot, look.rust, 0.75)]]) });
    g.with({ clip: shape }, () => { for (let i = 0; i < 16; i++) { const y = lerp(b[1], b[3], (i + 0.5) / 16), w = (b[2] - b[0]) * (0.1 + 0.17 * hash(i, 2)), x = at[0] + (b[2] - b[0]) * (0.36 * Math.sin(t * 0.09 + i * 2.4) + 0.06 * spread(i, 3)), k = (b[3] - b[1]) * 0.035, mid = (u) => y + k * 1.6 * Math.sin(u * 2.8 + t * 0.21 + i * 1.7), wide = (u) => k * (0.35 + 0.8 * hash(i, 4)) * (1 - u * u); g.poly([...range(15, (n) => { const u = n / 7 - 1; return [x + u * w, mid(u) - wide(u)]; }), ...range(15, (n) => { const u = 1 - n / 7; return [x + u * w, mid(u) + wide(u)]; })], { fill: i % 3 ? shade(core, 0.6) : mix(hot, look.rust, 0.7), alpha: (i % 3 ? 0.5 : 0.36) * heat }); } });
    g.poly(shape, { stroke: look.edge, width: 1.3 }); });
}
/** Melted rock on its way along a crack: a glowing ribbon. pts: page points. thick in world units. t makes it flow. from: the outline of the chamber it leaves, so the two run together without a line between them. */
export function vein(g, look, pts, thick, { t = 0, alpha: a = 1, heat = 1, from } = {}) {
  if (a <= 0) return g; const hot = mix(look.basalt, look.lava, heat), b = from && boxOf(from), c = b && [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], hole = (k) => ({ clip: [[[-1e5, -1e5], [1e5, -1e5], [1e5, 1e5], [-1e5, 1e5]], from.map((p) => P(c, p, k))], rule: "evenodd" });
  const ink = () => g.line(pts, { stroke: look.lava, thick: thick * 2.4, alpha: 0.18 * heat, cap: "round" }).line(pts, { stroke: look.edge, thick: thick + 2.2 * g.px, cap: "round" }), glow = () => g.line(pts, { stroke: hot, thick, cap: "round" }).line(pts, { stroke: mix(shade(look.lava, 0.5), look.ochre, 0.4), thick: thick * 0.42, alpha: heat, cap: "round" }).line(pts, { stroke: look.cream, thick: thick * 0.16, alpha: 0.8 * heat, dash: [thick * 1.1, thick * 2.2], dashAt: -t * thick * 0.9 });
  return g.with({ alpha: a }, () => (from ? g.with(hole(1), ink).with(hole(0.93), glow) : (ink(), glow())));
}
/** Outline of a blob of melt on its way up: round on top, trailing a tail. Give it to melt(). */
export const teardrop = (at, r, tail = 1.8, lean = 0) => range(48, (i) => { const a = (i / 48) * TAU, s = Math.sin(a), y = s > 0 ? s * (1 + (tail - 1) * s ** 2) : s, x = Math.cos(a) * (s > 0 ? 1 - 0.72 * s ** 1.6 : 1); return [at[0] + r * (x - lean * Math.max(0, y)), at[1] + r * y]; });

const slope = (u) => (1 - clamp(u)) ** 1.55; // a volcano is steepest near the top
/** Height of a volcano's surface at x, where its middle is x 0. w: its full width, h: its height before the crater is cut, mouth: half the width of the crater. */
export const conePath = ({ w, h, mouth = w * 0.045 }) => (x) => { const a = Math.abs(x), rim = h * slope(mouth / (w / 2)); return a < mouth ? rim - mouth * 0.9 * (1 - (a / mouth) ** 2) : h * slope((2 * a) / w); };
/** A volcano cut in half: skins of ash and lava, one for each time it erupted. at: the middle of its foot. skins: how many. Draw the pipe after it, with one vein() from the chamber up to the crater. */
export function volcano(g, look, { at, w, h, mouth = w * 0.045, skins = 9, outline = true, clip }) {
  const sizes = range(skins, (i) => 1 - i / skins), side = (k, d = 0) => { const f = conePath({ w: w * k, h: h * k, mouth: mouth * Math.sqrt(k) }), hw = (w * k) / 2; return range(81, (i) => { const x = lerp(-hw, hw, i / 80); return [at[0] + x, at[1] - Math.max(0, f(x) - d)]; }); }, b = [at[0] - w / 2, at[1] - h, at[0] + w / 2, at[1]]; if (apart(b, seen(g))) return g;
  return g.with(clip ? { clip } : {}, () => { sizes.forEach((k, i) => { const ash = [mix(look.rust, look.ochre, 0.25), mix(look.cream, look.rust, 0.22), look.rust, rockColor(look, "ash")], c = i % 2 ? shade(look.basalt, 0.12) : ash[(i / 2) % 4], p = side(k), thin = i % 2 ? h * 0.026 : 0; g.poly([...p, [at[0], at[1]]], { fill: c }).line(p, { stroke: look.edge, width: 0.9, alpha: 0.8 }); if (thin) g.poly([...side(k, thin), [at[0], at[1]]], { fill: ash[((i + 1) / 2) % 4] });
      if (!(i % 2) && h / g.px > 120) { const f = conePath({ w: w * k, h: h * k, mouth }), D = []; for (let n = 0; n < 70 * k; n++) { const x = (hash(n + i * 90, 3) - 0.5) * w * k * 0.92, z = f(x) - h * (0.03 + 0.05 * hash(n + i * 90, 4)); if (z > 2) D.push(range(4, (e) => polar(h * 0.006 * (0.6 + hash(n, 5)), (e / 4) * TAU + n, [at[0] + x, at[1] - z]))); } g.poly(D, { fill: shade(c, -0.45), alpha: 0.6 }); } });
    if (outline) g.line(side(1), { stroke: look.edge, width: 1.5 }); });
}
/** Ash and steam boiling up from a point. size: how big it gets. lean: how far the wind carries it (in sizes). It repeats without a jump. */
export function smoke(g, look, at, { size = 100, t = 0, lean = 0.5, n = 15, color = mix(look.cream, look.rust, 0.05), alpha: a = 1, speed = 0.035 } = {}) {
  if (a <= 0 || size <= 0) return g; const puffs = range(n, (i) => { const u = (((i + 0.5) / n + t * speed) % 1 + 1) % 1, k = Math.floor((i + 0.5) / n + t * speed) * 17 + i, w = u ** 0.75; return { u, c: [at[0] + size * (lean * u ** 1.7 + 0.13 * w * spread(k, 2)), at[1] - size * 1.25 * w], r: size * (0.05 + 0.3 * w) * smooth(clamp((1 - u) * 4.5)) * (0.86 + 0.28 * hash(k, 3)) }; }).filter((p) => p.r > 0.8 * g.px).sort((p, q) => q.u - p.u);
  return g.with({ alpha: a }, () => { for (const p of puffs) g.circle(p.c, p.r + Math.min(1.3 * g.px, p.r * 0.16), { fill: look.edge }); for (const p of puffs) { const c = mix(mix(look.basalt, look.rust, 0.35), color, smooth(0.25 + p.u * 1.7)); g.circle(p.c, p.r, { fill: mix(c, look.basalt, 0.2) }); g.circle([p.c[0] - p.r * 0.13, p.c[1] - p.r * 0.16], p.r * 0.82, { fill: c }); g.circle([p.c[0] - p.r * 0.3, p.c[1] - p.r * 0.36], p.r * 0.46, { fill: shade(c, 0.45), alpha: 0.7 }); } });
}

// ---- 6. Water and ice
/** The cut face of a sea or lake between its surface and its bed. bed: (x) => page y, or a number. Color is depth. */
export function sea(g, look, { x0, x1, level = 0, bed, over = 150, alpha: a = 1 }) {
  const n = 60, B = typeof bed === "function" ? bed : () => bed, pts = range(n + 1, (i) => { const x = lerp(x1, x0, i / n); return [x, Math.max(level, B(x))]; });
  return g.poly([[x0, level], [x1, level], ...pts], { fill: g.linear([0, level], [0, level + over], [[0, shade(look.sea, 0.12)], [0.3, look.sea], [1, shade(look.sea, -0.38)]]), alpha: a }).line([[x0, level], [x1, level]], { stroke: look.ice, width: 1.6, alpha: 0.85 * a });
}
const ribbon = (pts, width, map) => { const n = pts.length - 1, W = typeof width === "function" ? width : () => width, D = pts.map((_, i) => unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]))), turn = pts.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n, i + 1); return (D[a][0] * D[b][1] - D[a][1] * D[b][0]) / (dist(pts[a], pts[b]) || 1); }), side = (s) => pts.map((p, i) => map(add(p, perp(D[i]), s * Math.min(W(i / n) / 2, turn[i] * s > 1e-6 ? 0.96 / (turn[i] * s) : 1e9)))); return [side(-1), side(1), W]; }; // the inside of a bend never folds over itself
/** A river along pts. Its ends are left open, and where two of its bends touch the water runs together. width: a number, or (u) => width from its start (0) to its end (1). map: ground point => page point, to lay it on a block. t makes it flow. bank: color of the sand beside it. */
export function river(g, look, pts, { width = 12, map = (p) => p, t = 0, bank = mix(look.ochre, look.cream, 0.5), alpha: a = 1, line = 1.1 } = {}) {
  if (a <= 0 || pts.length < 2) return g; const [A, B, W] = ribbon(pts, width, map), [C, D] = bank ? ribbon(pts, (u) => W(u) * 1.45, map) : [], mid = pts.map(map), w = dist(A[pts.length >> 1], B[pts.length >> 1]);
  return g.with({ alpha: a }, () => { if (bank) g.poly([...C, ...[...D].reverse()], { fill: bank }); g.line([A, B], { stroke: look.edge, width: line * 2 }).poly([...A, ...[...B].reverse()], { fill: shade(look.sea, 0.1) }); g.line(A.map((p, i) => P(p, B[i], 0.3)), { stroke: shade(look.sea, 0.5), thick: w * 0.08, alpha: 0.8, dash: [w * 1.4, w * 1.1], dashAt: -t * w * 0.5, cap: "round" }).line(mid.map((_, i) => P(A[i], B[i], 0.66)), { stroke: shade(look.sea, 0.36), thick: w * 0.07, alpha: 0.8, dash: [w * 0.9, w * 1.7], dashAt: -t * w * 0.6, cap: "round" }); });
}
/** A glacier along pts, top to snout: ice with cracks that bow downhill, because the middle moves fastest, and dark stripes of rubble it has torn off the valley. Same options as river. dirt: 0-1. */
export function glacier(g, look, pts, { width = 40, map = (p) => p, t = 0, dirt = 1, alpha: a = 1 } = {}) {
  if (a <= 0 || pts.length < 2) return g; const N = 64, us = range(N + 1, (i) => 1 - (1 - i / N) ** 1.35), mid = us.map((u) => along(pts, u).p), wide = typeof width === "function" ? width : () => width, end = (u) => (u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : 1), side = (s) => mid.map((p, i) => map(add(p, perp(unit(sub(mid[Math.min(N, i + 1)], mid[Math.max(0, i - 1)]))), (s * wide(us[i]) * end(us[i])) / 2))), A = side(-1), B = side(1);
  const at = (u, v) => { const k = (1 - (1 - clamp(u)) ** (1 / 1.35)) * N, i = Math.min(N - 1, Math.floor(k)); return P(P(A[i], A[i + 1], k - i), P(B[i], B[i + 1], k - i), v); }, rough = (u, k) => 0.016 * wobble(u * 34, k), band = (v0, v1, k) => [...us.map((u) => at(u, v0 + rough(u, k))), ...[...us].reverse().map((u) => at(u, v1 + rough(u, k + 9)))], w = dist(A[N >> 1], B[N >> 1]) / g.px, m = 24, slip = (t * 0.02) % 1, deep = mix(look.ice, look.sea, 0.32), rock = mix(look.slate, look.rust, 0.42);
  return g.with({ alpha: a }, () => { const all = [...A, ...[...B].reverse()]; g.poly(all, { fill: look.ice }); g.with({ clip: all }, () => {
    g.poly(band(0.6, 1.1, 3), { fill: deep, alpha: 0.5 }).poly(band(0.82, 1.1, 4), { fill: deep, alpha: 0.6 });
    if (w > 9) g.line(range(m, (i) => { const u = (i + slip) / m; return range(11, (k) => { const v = 0.09 + (k / 10) * 0.82; return at(u + 0.05 * (1 - (2 * v - 1) ** 2), v); }); }), { stroke: mix(look.sea, look.ice, 0.3), width: 1.1, alpha: 0.65 });
    if (w > 34) g.poly(range(34, (i) => { const u = ((i + hash(i, 2)) / 34 + slip * 0.6) % 1, v = 0.18 + 0.64 * hash(i, 3), h = 0.05 + 0.12 * hash(i, 4), bow = (q) => u + 0.05 * (1 - (2 * q - 1) ** 2); return [at(bow(v - h), v - h), at(bow(v) + 0.0045, v), at(bow(v + h), v + h), at(bow(v) - 0.002, v)]; }), { fill: shade(look.sea, 0.12), alpha: 0.75 });
    if (dirt) for (const [v0, v1, k] of [[-0.1, 0.075, 1], [0.925, 1.1, 2], [0.4, 0.45, 3]]) g.poly(band(v0, v1, k), { fill: rock, alpha: 0.85 * dirt }); if (dirt && w > 20) g.poly(range(150, (i) => { const u = (hash(i, 6) + slip * 0.4) % 1, v = [0.05, 0.95, 0.425][i % 3] + 0.045 * spread(i, 7), p = at(u, v), r = w * g.px * (0.006 + 0.02 * hash(i, 8) ** 2); return range(5, (e) => polar(r, (e / 5) * TAU + i, p)); }), { fill: shade(rock, -0.42), alpha: dirt });
  }); g.poly(all, { stroke: look.edge, width: 1.3 }); });
}

// ---- 7. In the hand
const HULL = (seed, squash) => memo(`h${seed}|${squash}`, () => {
  const n = 20, V = range(n, (i) => { const z = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + 0.5 * spread(i, seed), r = Math.sqrt(1 - z * z), k = 0.86 + 0.2 * hash(i, seed + 1); return [Math.cos(a) * r * k * squash[0], Math.sin(a) * r * k * squash[1], z * k * squash[2]]; }), F = [], cross = (a, b, c) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) { let m = cross(V[i], V[j], V[k]); const d = m[0] * V[i][0] + m[1] * V[i][1] + m[2] * V[i][2], s = V.map((p) => m[0] * p[0] + m[1] * p[1] + m[2] * p[2] - d); if (s.every((v) => v < 1e-9)) F.push([i, j, k]); else if (s.every((v) => v > -1e-9)) F.push([i, k, j]); }
  return { V, F: F.map((f) => { const m = cross(...f.map((i) => V[i])), l = Math.hypot(...m) || 1; return { f, n: m.map((v) => v / l), area: l / 2 }; }) };
});
const STONES = { granite: [1.1, 0.95, 0.84], obsidian: [1.05, 0.85, 0.9], basalt: [1.05, 0.95, 0.85], pumice: [1.1, 0.95, 0.85], limestone: [1.15, 0.95, 0.72], sandstone: [1.2, 1, 0.74], shale: [1.3, 1.05, 0.42], slate: [1.35, 1.05, 0.34], gneiss: [1.2, 0.95, 0.82], schist: [1.25, 1, 0.66], marble: [1.1, 0.95, 0.85] };
/** A piece of rock you could pick up, solid and lit, so it can turn. at: its middle on the page. r: its size. kind: granite obsidian basalt pumice limestone sandstone shale slate gneiss schist marble.
 *  turn: [["z", 30], ["x", -20]] in degrees. bend: 0-1 how far its bands are bent (sandstone 0, gneiss 1). coarse: size of crystals in granite (1). rest: true puts a shadow under it. heat: 0-1 glow. */
export function stone(g, look, { at = [0, 0], r = 80, kind = "granite", seed = 3, turn = [], bend = kind === "gneiss" ? 1 : kind === "schist" ? 0.5 : 0, coarse = 1, rest = true, alpha: a = 1, heat = 0 }) {
  const H = HULL(seed, STONES[kind] ?? STONES.granite), T = [...turn, ["x", -64]], put = (p) => { const q = turned(p, T); return [q[0] * r, -q[1] * r, q[2]]; }, base0 = rockColor(look, kind), base = heat ? mix(base0, look.lava, heat) : base0, V = H.V.map(put), gloss = { obsidian: 0.75, slate: 0.22, marble: 0.2, schist: 0.25 }[kind] ?? 0.05;
  const lit = (n) => { const m = turned(n, T), v = [m[0], -m[1], m[2]], k = -0.56 * v[0] - 0.6 * v[1] + 0.57 * v[2], hl = Math.max(0, -0.3 * v[0] - 0.33 * v[1] + 0.9 * v[2]); return { front: v[2] > 0.001, k: lerp(-0.6, 0.24, clamp((k + 0.35) / 1.3)) + gloss * hl ** 9 }; }, face = H.F.map((f) => ({ ...f, ...lit(f.n), p: f.f.map((i) => V[i]) }));
  const banded = { sandstone: [look.ochre, mix(look.ochre, look.cream, 0.32), mix(look.ochre, look.rust, 0.34), look.ochre, mix(look.ochre, look.cream, 0.52), mix(look.ochre, look.rust, 0.16)], shale: [look.slate, shade(look.slate, -0.2), mix(look.slate, look.cream, 0.18), shade(look.slate, -0.08)], slate: [base0, shade(base0, -0.09), shade(base0, 0.07)], gneiss: [mix(look.cream, look.rust, 0.18), look.basalt, look.cream, mix(look.slate, look.basalt, 0.4)], schist: [rockColor(look, "schist"), shade(look.slate, -0.2), mix(look.slate, look.cream, 0.3)], marble: [base0, mix(base0, look.slate, 0.07)] }[kind], veined = kind === "marble";
  return g.with({ alpha: a }, () => {
    const low = Math.max(...V.map((p) => p[1])); if (rest) g.shadow([at[0] + r * 0.12, at[1] + low * 0.93], r * 1.35, r * 0.3, 0.6);
    g.with({ at }, () => {
      const sheets = []; for (const f of face) { if (!f.front) continue; const tri = f.p.map((p) => [p[0], p[1]]), c = dim(look, base, f.k), v3 = f.f.map((i) => H.V[i]), on = (u, v) => put([0, 1, 2].map((i) => v3[0][i] + (v3[1][i] - v3[0][i]) * u + (v3[2][i] - v3[0][i]) * v)); g.poly(tri, { fill: c, stroke: c, width: 0.8 });
        if (banded) { const n = veined ? 7 : bend > 0 ? 5 : 1, step = { slate: 0.056, shale: 0.075, sandstone: 0.105, marble: 0.36 }[kind] ?? 0.13, field = veined ? (q) => 0.55 * q[2] + 0.62 * q[0] + 0.3 * q[1] + 0.13 * Math.sin(q[1] * 4.1 + q[2] * 3) + 0.05 * Math.sin(q[0] * 11 + q[2] * 9) : (q) => q[2] + bend * (0.16 * Math.sin(q[0] * 4.2 + 0.6) + 0.08 * Math.sin(q[1] * 5.5 + q[0] * 3)) + 0.06 * q[0]; const pc = (u, v) => { const q = [0, 1, 2].map((i) => v3[0][i] + (v3[1][i] - v3[0][i]) * u + (v3[2][i] - v3[0][i]) * v); return { p: put(q), z: field(q) }; };
          for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) for (const s of i + j < n - 1 ? [0, 1] : [0]) { const A = (s ? [[i + 1, j], [i + 1, j + 1], [i, j + 1]] : [[i, j], [i + 1, j], [i, j + 1]]).map(([u, v]) => pc(u / n, v / n)), lo = Math.floor(Math.min(...A.map((q) => q.z)) / step), hi = Math.floor(Math.max(...A.map((q) => q.z)) / step);
            for (let b = lo; b <= hi; b++) { const part = cutZ(cutZ(A, b * step, 1), (b + 1) * step, -1); if (part.length > 2) { const e = dim(look, heat ? mix(banded[((b % banded.length) + banded.length) % banded.length], look.lava, heat) : banded[((b % banded.length) + banded.length) % banded.length], f.k); g.poly(part.map((q) => [q.p[0], q.p[1]]), { fill: e, stroke: e, width: 0.5 }); if (kind === "slate" || kind === "shale" || veined) { const cut = part.filter((q) => q.z === b * step); if (cut.length === 2) sheets.push(cut.map((q) => [q.p[0], q.p[1]])); } } } } }
        const fleck = (count, size, col, s, sides = 5, al = 0.85) => { const L = []; for (let i = 0; i < count * f.area; i++) { let u = hash(i + f.f[0] * 131, s + f.f[1]), v = hash(i + f.f[2] * 57, s + 1 + f.f[1]); if (u + v > 1) { u = 1 - u; v = 1 - v; } const e = size * (0.5 + 0.7 * hash(i, s + 2)), t0 = hash(i, s + 3) * TAU, l1 = Math.hypot(...v3[1].map((q, k) => q - v3[0][k])), l2 = Math.hypot(...v3[2].map((q, k) => q - v3[0][k])); L.push(range(sides, (k) => { const an = t0 + (k / sides) * TAU; const q = on(u + (Math.cos(an) * e) / l1, v + (Math.sin(an) * e) / l2); return [q[0], q[1]]; })); } if (L.length) g.with({ clip: tri }, () => g.poly(L, { fill: dim(look, heat ? mix(col, look.lava, heat * 0.8) : col, f.k), alpha: al })); };
        if (kind === "granite") { fleck(95 / coarse ** 2, 0.085 * coarse, mix(look.cream, look.rust, 0.5), 11); fleck(85 / coarse ** 2, 0.08 * coarse, look.cream, 21); fleck(70 / coarse ** 2, 0.05 * coarse, look.basalt, 31, 4, 1); fleck(40 / coarse ** 2, 0.055 * coarse, look.slate, 41, 5, 0.9); }
        else if (kind === "basalt" || kind === "pumice") { const many = kind === "pumice" ? 80 : 34; fleck(many, kind === "pumice" ? 0.05 : 0.038, shade(base, -0.5), 11, 7, 0.9); fleck(many * 0.5, 0.012, shade(base, 0.4), 51, 4, 0.7); }
        else if (kind === "sandstone") fleck(120, 0.012, shade(look.rust, -0.3), 11, 4, 0.55); else if (kind === "limestone") { fleck(26, 0.05, shade(base, -0.22), 11, 7, 0.55); fleck(14, 0.03, shade(base, 0.5), 31, 6, 0.9); } else if (kind === "schist") fleck(60, 0.02, look.ice, 11, 4, 0.8);
        else if (kind === "obsidian") g.with({ clip: tri }, () => g.line(range(7, (k) => { const u = 0.16 + k * 0.13; return range(9, (i) => { const v = i / 8, q = on(u * (1 - v) * (1 + 0.5 * v), u * v * (1 + 0.5 * (1 - v))); return [q[0], q[1]]; }); }), { stroke: shade(base, 0.42), width: 1, alpha: 0.3 }).poly([[0.1, 0.07], [0.62, 0.07], [0.4, 0.2], [0.09, 0.3]].map(([u, v]) => on(u, v).slice(0, 2)), { fill: look.ice, alpha: clamp((f.k + 0.02) * 2.2, 0, 0.7) })); }
      if (sheets.length) veined ? g.line(sheets, { stroke: mix(look.slate, look.cream, 0.4), thick: r * 0.034, alpha: 0.4 }).line(sheets, { stroke: look.slate, width: 1, alpha: 0.7 }) : g.line(sheets, { stroke: look.edge, width: kind === "slate" ? 1 : 0.7, alpha: kind === "slate" ? 0.5 : 0.32 }); const seenBy = new Map(); for (const f of face) for (let k = 0; k < 3; k++) { const A = f.f[k], B = f.f[(k + 1) % 3], key = Math.min(A, B) * 100 + Math.max(A, B); seenBy.set(key, [...(seenBy.get(key) ?? []), f.front]); }
      const inn = [], out = []; for (const [key, [p, q]] of seenBy) { const l = [V[Math.floor(key / 100)], V[key % 100]].map((v) => [v[0], v[1]]); if (p && q) inn.push(l); else if (p || q) out.push(l); } g.line(inn, { stroke: kind === "obsidian" ? shade(base, 0.35) : look.edge, width: 0.8, alpha: 0.4 }).line(out, { stroke: look.edge, width: 1.8 });
    });
  });
}
const cutZ = (poly, z, keep) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = (a.z - z) * keep, db = (b.z - z) * keep; if (da >= 0) out.push(a); if (da >= 0 !== db >= 0) { const u = da / (da - db); out.push({ p: a.p.map((v, k) => lerp(v, b.p[k], u)), z }); } } return out; };

/** Something that lived, turned to stone. kind: trilobite (the oldest), fern (coal swamps), ammonite (age of dinosaurs), shell (still around). r: half its size. color: default pale bone. */
export function fossil(g, look, kind, at, r, { rot = 0, alpha: a = 1, color = shade(look.cream, 0.15) } = {}) {
  const dark = shade(color, -0.5), E = { stroke: look.edge, width: 1.2 }; if (a <= 0) return g;
  return g.with({ at, rot, alpha: a, scale: r }, () => {
    if (kind === "ammonite") { const turns = 3.1, rad = (u) => 0.96 * Math.exp(-0.42 * u * TAU * 0.36), pt = (u, k) => polar(rad(u) * k, -u * TAU + 0.5), N = 150, outer = range(N, (i) => pt((i / (N - 1)) * turns, 1)), inner = range(N, (i) => pt((i / (N - 1)) * turns, 0.42)); g.poly([...range(48, (i) => pt(i / 47, 1))], { fill: shade(color, -0.12), ...E }); g.poly([...outer, ...inner.reverse()], { fill: color }); for (let k = 0; k < 74; k++) { const u = (k / 74) * turns, L = range(7, (i) => { const v = i / 6, w = u - 0.012 * Math.sin(v * Math.PI); return pt(w, lerp(0.45, 0.99, v)); }); g.line(L, { stroke: k % 2 ? dark : shade(color, 0.5), width: k % 2 ? 1 : 1.1, alpha: 0.75 }); } g.line(range(N, (i) => pt((i / (N - 1)) * turns, 1)), E).line([pt(0, 0.42), pt(0, 1)], E); }
    else if (kind === "trilobite") {
      const w = (y) => (y < -0.34 ? 0.68 * Math.sqrt(Math.max(0, 1 - ((y + 0.34) / 0.62) ** 2)) : 0.6 * Math.max(0, 1 - ((y + 0.34) / 1.32) ** 2) ** 0.62), ax = (y) => 0.2 * (1 - 0.5 * clamp((y + 0.34) / 1.2)), half = (s0) => range(25, (i) => { const an = (i / 24) * (Math.PI / 2); return [s0 * 0.68 * Math.sin(an), -0.34 - 0.62 * Math.cos(an)]; });
      g.poly([...range(31, (i) => { const y = lerp(-0.36, 0.98, i / 30); return [w(y), y]; }), ...range(31, (i) => { const y = lerp(0.98, -0.36, i / 30); return [-w(y), y]; })], { fill: color, ...E });
      for (let i = 0; i < 13; i++) { const y = -0.3 + i * 0.088, tip = 0.07 + 0.05 * (i / 13); g.line([-1, 1].map((s0) => range(7, (k) => [s0 * lerp(ax(y), w(y + tip) + 0.03 * (k === 6), k / 6), y + tip * (k / 6) ** 1.8])), { stroke: look.edge, width: 1, alpha: 0.8 }).line(range(5, (k) => [lerp(-ax(y), ax(y), k / 4), y - 0.03 * Math.sin((k / 4) * Math.PI)]), { stroke: look.edge, width: 1, alpha: 0.8 }); }
      g.line([-1, 1].map((s0) => range(12, (i) => { const y = lerp(-0.34, 0.84, i / 11); return [s0 * ax(y), y]; })), { ...E, width: 1 });
      g.poly([...half(1), [0.8, 0.02], [0.63, -0.2], [0.4, -0.29], [0, -0.32], [-0.4, -0.29], [-0.63, -0.2], [-0.8, 0.02], ...half(-1).reverse()], { fill: shade(color, -0.06), ...E });
      g.poly(range(28, (i) => { const an = (i / 28) * TAU; return [0.23 * Math.cos(an) * (1 - 0.18 * Math.sin(an)), -0.62 + 0.27 * Math.sin(an)]; }), { fill: shade(color, 0.35), stroke: look.edge, width: 1 }); for (const s0 of [-1, 1]) g.ellipse([s0 * 0.39, -0.58], 0.075, 0.13, { fill: dark, ...E }, s0 * -0.35).ellipse([s0 * 0.375, -0.61], 0.025, 0.05, { fill: color }, s0 * -0.35);
    }
    else if (kind === "fern") { const stem = through([[-0.1, 1], [0.02, 0.4], [0.02, -0.3], [-0.06, -1]], 10); for (let i = 1; i < 15; i++) { const q = along(stem, i / 15), l = 0.62 * Math.sin((0.16 + (0.84 * i) / 15) * Math.PI) ** 0.7 * (1 - 0.4 * (i / 15)); for (const s of [-1, 1]) { const d = unit(add(q.dir, perp(q.dir), s * 1.5)), n = perp(d), c = add(q.p, d, l / 2); g.poly(range(16, (k) => { const an = (k / 16) * TAU; return add(add(c, d, (Math.cos(an) * l) / 2), n, Math.sin(an) * 0.05 * (1.2 - 0.6 * Math.cos(an))); }), { fill: color, stroke: look.edge, width: 0.8 }); } } g.line(stem, { stroke: look.edge, thick: 0.05 }).line(stem, { stroke: color, thick: 0.025 }); }
    else { const fan = range(91, (i) => { const u = i / 90, an = lerp(-2.72, -0.42, u), k = 0.985 + 0.045 * Math.abs(Math.sin(u * Math.PI * 9)); return [0.98 * k * Math.cos(an), 0.72 + 1.6 * k * Math.sin(an)]; }); g.poly([[-0.24, 0.78], ...fan, [0.24, 0.78], [0, 0.88]], { fill: color, ...E }); g.line(range(10, (i) => { const f = fan[i * 10]; return [[f[0] * 0.08, 0.78], f]; }), { stroke: dark, width: 1.1, alpha: 0.8 }); for (const k of [0.45, 0.66, 0.84]) g.line(fan.map((p) => P([0, 0.78], p, k)), { stroke: dark, width: 0.9, alpha: 0.5 }); }
  });
}

// ---- 8. For scale
/** A small pine. at: the foot of its trunk. h: height. lean: radians. */
export function pine(g, look, at, h, { lean = 0, color = mix(look.moss, look.basalt, 0.42) } = {}) {
  if (h / g.px < 2.5) return g; return g.with({ at, rot: lean, scale: h }, () => {
    if (h / g.px < 15) return g.poly([[-0.3, -0.12], [-0.13, -0.42], [-0.22, -0.4], [-0.09, -0.68], [-0.15, -0.66], [0, -1], [0.15, -0.66], [0.09, -0.68], [0.22, -0.4], [0.13, -0.42], [0.3, -0.12], [0.04, -0.12], [0.04, 0], [-0.04, 0], [-0.04, -0.12]], { fill: color, stroke: look.edge, width: 0.6 }).poly([[0.02, -0.92], [0.13, -0.66], [0.07, -0.68], [0.2, -0.4], [0.11, -0.42], [0.27, -0.14], [0.03, -0.14]], { fill: shade(color, -0.34) }); g.line([[0, 0], [0, -0.3]], { stroke: look.basalt, thick: 0.07, cap: "butt" }); for (const [y, w, k] of [[-0.14, 0.3, 0.42], [-0.38, 0.24, 0.36], [-0.62, 0.17, 0.38]]) { g.poly([[-w, y], [0, y - k], [w, y]], { fill: color, stroke: look.edge, width: h / g.px > 14 ? 0.9 : 0.5 }); g.poly([[w * 0.1, y - 0.01], [0, y - k + 0.02], [w - 0.02, y - 0.01]], { fill: shade(color, -0.3) }); } });
}
/** A person seen from the side with a hat and a pack, for scale. at: between the feet. h: height (1.75 m in your units). step: 0-1 through a stride. */
export function person(g, look, at, h, { flip = false, step = 0.2, color = look.rust } = {}) {
  const s = 0.13 * Math.sin(step * TAU); return g.with({ at, scale: [flip ? -h : h, h] }, () => { const leg = (d) => g.line([[0, -0.48], [d * 0.55 + 0.02, -0.25], [d, -0.02], [d + 0.06, 0]], { stroke: look.basalt, thick: 0.075, cap: "round" }); leg(-s - 0.03); leg(s + 0.03); g.rect(-0.2, -0.82, 0.15, 0.3, { fill: look.ochre, r: 0.04, stroke: look.edge, width: 0.8 }); g.poly([[-0.085, -0.8], [0.02, -0.84], [0.085, -0.78], [0.09, -0.44], [-0.09, -0.44]], { fill: color, stroke: look.edge, width: 0.8 }); g.line([[0.02, -0.76], [0.08 + s * 0.4, -0.6], [0.16 + s * 0.3, -0.5]], { stroke: shade(color, -0.25), thick: 0.055 }); g.circle([0.02, -0.9], 0.062, { fill: mix(look.cream, look.rust, 0.4), stroke: look.edge, width: 0.8 }).poly([[-0.1, -0.93], [0.14, -0.93], [0.07, -0.95], [0.06, -1.01], [-0.03, -1.01], [-0.045, -0.95]], { fill: look.ochre, stroke: look.edge, width: 0.8 }); });
}
/** A broad arrow for a push or a movement. Its length is yours to compute: say what one unit stands for and keep it. thick: width of the shaft. */
export function push(g, look, from, to, { thick = 14, color = look.cream, alpha: a = 1 } = {}) {
  const L = dist(from, to), d = unit(sub(to, from)), n = perp(d), h = Math.min(thick * 1.5, L * 0.6), k = add(to, d, -h), q = [add(from, n, thick / 2), add(k, n, thick / 2), add(k, n, thick * 1.15), to, add(k, n, -thick * 1.15), add(k, n, -thick / 2), add(from, n, -thick / 2)]; if (L < 1 || a <= 0) return g;
  return g.poly(q.map((p) => add(p, [thick * 0.12, thick * 0.2])), { fill: look.shadow, alpha: 0.4 * a }).poly(q, { fill: color, stroke: look.edge, width: 1.3, alpha: a });
}
