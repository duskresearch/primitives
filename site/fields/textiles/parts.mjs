// Objects shared by the Textiles drawings. One yarn is 12 units thick everywhere (R = 6), so everything else is sized from it.
// Everything is seen flat, from the front, lit from the upper left. Depth is a third number on a point: [x, y, z], z toward you.
import { TAU, add, clamp, dist, hash, lerp, mod, perp, phase, range, rad, smooth, spread, sub, through, turn, unit } from "../../engine/math.mjs";
import { alpha, lab, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";

export const R = 6;        // half the thickness of a yarn
export const CELL = 10;    // from one thread to the next in fine cloth
export const STITCH = 48;  // one sewn stitch: 32 on top of the cloth, 16 under it
export const LOOP = [48, 35]; // one knitted stitch, across and up
const LIGHT = [-0.5, -0.866];
/** A color in shade (k from 0 to 1). Pale wool, linen and wood go warm and brown in the shade, not gray. Use it in place of shade(c, -k). */
export const dusk = (look, c, k) => mix(shade(c, -k), mix(c, look.shadow, k * 0.86), clamp((lab(c)[0] - 0.62) / 0.24));
const tint = (look, c, k) => (k < 0 ? dusk(look, c, -k) : shade(c, k));

// ---- Paths. A path is a list of [x, y] or [x, y, z] points. `track` resamples it evenly so twist, shade and crossings can be read off by length.
const tracks = new WeakMap();
function track(pts, r = R) {
  const h0 = r * 0.5, kept = tracks.get(pts); if (kept?.h0 === h0) return kept;
  const N = pts.length, run = new Float64Array(N); for (let i = 1; i < N; i++) run[i] = run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const long = run[N - 1] || 0, n = Math.max(2, Math.ceil(long / h0)), h = long / n || 1e-6, x = new Float64Array(n + 1), y = new Float64Array(n + 1), z = new Float64Array(n + 1), nx = new Float64Array(n + 1), ny = new Float64Array(n + 1);
  for (let i = 0, k = 1; i <= n; i++) { const s = i * h; while (k < N - 1 && run[k] < s) k++; const a = pts[k - 1], b = pts[k] ?? a, u = clamp((s - run[k - 1]) / (run[k] - run[k - 1] || 1)); x[i] = lerp(a[0], b[0], u); y[i] = lerp(a[1], b[1], u); z[i] = lerp(a[2] ?? 0, b[2] ?? 0, u); }
  for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 2), b = Math.min(n, i + 2), dx = x[b] - x[a], dy = y[b] - y[a], l = Math.hypot(dx, dy) || 1; nx[i] = -dy / l; ny[i] = dx / l; }
  const T = { h0, h, n, long, x, y, z, nx, ny }; tracks.set(pts, T); return T;
}
const spot = (T, s, off = 0) => { const f = clamp(s / T.h, 0, T.n), i = Math.min(T.n - 1, Math.floor(f)), u = f - i, m = (a) => a[i] + (a[i + 1] - a[i]) * u; return [m(T.x) + m(T.nx) * off, m(T.y) + m(T.ny) * off]; };
const deep = (T, s) => { const f = clamp(s / T.h, 0, T.n), i = Math.min(T.n - 1, Math.floor(f)); return lerp(T.z[i], T.z[i + 1], f - i); };
/** What the reader can see, in the units being drawn right now, even inside g.with(). */
function seen(g) {
  const M = g.ctx.getTransform(), v = g.env.view, W = g.ctx.canvas?.width, H = g.ctx.canvas?.height, det = M.a * M.d - M.b * M.c; if (!W || (M.a === 1 && !M.e && !M.f) || Math.abs(det) < 1e-12) return v;
  const c = [[0, 0], [W, 0], [W, H], [0, H]].map(([x, y]) => [(M.d * (x - M.e) - M.c * (y - M.f)) / det, (M.a * (y - M.f) - M.b * (x - M.e)) / det]), X = c.map((p) => p[0]), Y = c.map((p) => p[1]);
  return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)];
}
/** How long a path is. */
export const long = (pts) => track(pts).long;
/** The point, direction and depth at a distance along a path: { p, dir, z }. */
export const on = (pts, s) => { const T = track(pts), a = spot(T, s), n = sub(spot(T, s, 1), a); return { p: a, dir: [n[1], -n[0]], z: deep(T, s) }; };
/** A smooth path through a few points. Give z to say which part passes in front. */
export const bend = (pts, n = 14, closed = false) => through(pts.map((p) => [p[0], p[1], p[2] ?? 0]), n, closed);

// ---- Yarn. The plies are true helices, so the slanted bumps, the notched edge and the shine follow any bend.
// Draws the stretch from a to b. Detail follows its size on the screen.
function strand(g, look, T, o, a, b) {
  const { r = R, color = look.yarn, plies = 3, hand = 1, dim = 1 } = o, turnLong = o.turn ?? r * 9, q = r / g.px, edge = o.edge ?? mix(look.edge, color, 0.18), v = o.view;
  if (b - a < 1e-3) return;
  const step = q > 9 ? T.h : T.h * 2, line = (off, f = 1) => { const p = []; for (let s = a; s < b; s += step) p.push(spot(T, s, typeof off === "function" ? off(s) : off * f)); p.push(spot(T, b, typeof off === "function" ? off(b) : off * f)); return p; };
  const facing = (s) => { const i = Math.round(clamp(s / T.h, 0, T.n)); return T.nx[i] * LIGHT[0] + T.ny[i] * LIGHT[1]; };
  const lit = (s) => (clamp(deep(T, s) / r, -1.4, 1.4) + 1) * 0.15 - 0.24;
  if (q < 2.6) {
    const c = line(0); if (q > 0.8) g.line(c, { stroke: edge, thick: 2 * r + 1.6 * g.px, cap: "butt" });
    g.line(c, { stroke: color, thick: 2 * r, cap: "butt" }); if (q > 1.2) g.line(line((s) => facing(s) * r * 0.42), { stroke: shade(color, 0.5), thick: r * 0.42, alpha: 0.6, cap: "butt" }); return;
  }
  const fine = clamp((q - 27) / 6); // hairs and fuzz come in as you get close
  const sp = turnLong / plies, half = turnLong / 2, sh = -mod(o.start ?? 0, sp), m = q > 14 ? 10 : 6, k0 = Math.floor((a - sh - half) / sp), k1 = Math.ceil((b - sh) / sp), at = (s, off) => spot(T, clamp(s, a, b), off * hand), near = (s) => { const p = spot(T, clamp(s, a, b)), e = r * 4 + sp; return p[0] > v[0] - e && p[0] < v[2] + e && p[1] > v[1] - e && p[1] < v[3] + e; };
  const bumps = range(q > 12 ? 7 : 3, (i) => { const f = (i + 1) / (q > 12 ? 8 : 4); return [f, 0.95 + 0.15 * Math.sin(Math.PI * f)]; }), wave = (k, f = 0, p0 = 0, p1 = Math.PI, w = 0.95, n = m) => { const p = []; for (let j = 0; j <= n; j++) { const ph = lerp(p0, p1, j / n); p.push(at((k + f) * sp + sh + (turnLong * ph) / TAU, -r * w * Math.cos(ph))); } return p; };
  const inside = (k, f = 0) => { const s = (k + f) * sp + sh; return s + half > a && s < b; };
  const cutWave = (k, f, p0, p1, w) => { // only the part that lies in this stretch, so cuts between stretches never show
    const s0 = (k + f) * sp + sh, lo = clamp(((a - s0) * TAU) / turnLong, p0, p1), hi = clamp(((b - s0) * TAU) / turnLong, p0, p1); return hi - lo > 0.02 ? wave(k, f, lo, hi, w) : null; };
  const fills = new Map(), seams = [], seamsCut = [], shine = [], shineCut = [], hair = [], hairLit = [];
  for (let k = k0; k <= k1; k++) {
    const mid = (k + 0.5) * sp + sh + half / 2; if (!near(mid)) continue;
    const c = tint(look, color, lit(mid) * dim), ring = [...wave(k), ...bumps.map(([f, w]) => at((k + f) * sp + sh + half, r * w)), ...wave(k + 1).reverse(), ...bumps.map(([f, w]) => at((k + 1 - f) * sp + sh, -r * w))];
    if (!fills.has(c)) fills.set(c, []); fills.get(c).push(ring);
    if (inside(k)) { const w = cutWave(k, 0, 0.12, Math.PI - 0.12, 0.95), s0 = k * sp + sh; if (w) (s0 < a || s0 + half > b ? seamsCut : seams).push(w); }
    if (q > 4) { const f = facing(mid) * hand, c0 = Math.acos(clamp(-f * 0.42, -1, 1)), s0 = (k + 0.5) * sp + sh, w = cutWave(k, 0.5, c0 - 0.62, c0 + 0.62, 0.96); if (w) (s0 + (turnLong * (c0 - 0.62)) / TAU < a || s0 + (turnLong * (c0 + 0.62)) / TAU > b ? shineCut : shine).push(w); }
    if (fine > 0) for (const f of [0.17, 0.33, 0.67, 0.83]) { const j = hash(k * 7 + f * 100, 3), w = cutWave(k, f, 0.25 + j * 0.5, 2.5 + j * 0.5, 0.97); if (w) (f < 0.5 ? hairLit : hair).push(w); }
  }
  const rims = [-1, 1].map((sd) => { const p = []; for (let k = k0; k <= k1 + 1; k++) for (const [f, w] of [[0, 0.95], ...bumps]) { const s = (k + f) * sp + sh + (sd * hand > 0 ? half : 0); if (s > a && s < b) p.push(spot(T, s, sd * r * w)); } return [spot(T, a, sd * r), ...p, spot(T, b, sd * r)]; });
  g.line(rims, { stroke: edge, width: clamp(q * 0.3, 1.6, 3), cap: "butt" });
  g.poly([...rims[0], ...[...rims[1]].reverse()], { fill: tint(look, color, lit((a + b) / 2) * dim) }); // the body, so no gap shows between the plies
  for (const [c, rings] of fills) g.poly(rings, { fill: c });
  if (hair.length) g.line(hair, { stroke: dusk(look, color, 0.42), thick: r * 0.045, alpha: 0.5 * fine }).line(hairLit, { stroke: shade(color, 0.4), thick: r * 0.05, alpha: 0.5 * fine });
  for (const [w, al] of q > 28 ? [[1, 0.07], [0.8, 0.07], [0.6, 0.08], [0.4, 0.09]] : [[0.95, 0.13], [0.5, 0.17]]) for (const sd of [-1, 1]) { const p = [], e = []; let any = 0; for (let s = a; ; s = Math.min(b, s + step)) { const d = Math.max(0, -sd * facing(s)); any = Math.max(any, d); p.push(spot(T, s, sd * r * 1.02)); e.push(spot(T, s, sd * r * (1.02 - w * d))); if (s >= b) break; } if (any > 0.05) g.poly([...p, ...e.reverse()], { fill: look.shadow, alpha: al }); }
  for (const [l, cap] of [[seams, "round"], [seamsCut, "butt"]]) if (l.length) g.line(l, { stroke: dusk(look, color, 0.66), thick: Math.max(r * 0.09, g.px * 0.8), alpha: 0.9, cap });
  for (const [l, cap] of [[shine, "round"], [shineCut, "butt"]]) if (l.length) g.line(l, { stroke: shade(color, 0.55), thick: r * 0.2, alpha: 0.62, cap });
  if (fine > 0 && o.fuzz !== 0) {
    const f = []; for (let k = Math.floor(a / (r * 0.8)); k * r * 0.8 < b; k++) { const s = k * r * 0.8, d = spread(k, 5) > 0 ? 1 : -1, l = r * (0.25 + hash(k, 6) ** 2 * 0.95), w = spread(k, 8) * r; if (s < a || !near(s)) continue; const p0 = spot(T, s, d * r * 0.8), p1 = spot(T, s + w * 0.6 + l * 0.5, d * (r + l * 0.35)), p2 = spot(T, s + w + l, d * (r + l * (0.1 + 0.5 * hash(k, 9)))); f.push(through([p0, p1, p2], 5)); }
    g.line(f, { stroke: shade(color, 0.12), thick: r * 0.03, alpha: 0.55 * fine });
  }
}
const seenPart = (v, T, a, b, e) => { for (let s = a; ; s = Math.min(b, s + e)) { const p = spot(T, s); if (p[0] > v[0] - e * 1.5 && p[0] < v[2] + e * 1.5 && p[1] > v[1] - e * 1.5 && p[1] < v[3] + e * 1.5) return true; if (s >= b) return false; } };
const pieces = (view, T, a, b, r) => { const l = []; for (let s = a; s < b - 1e-6; s += r * 24) { const e = Math.min(b, s + r * 24); if (seenPart(view, T, s, e, r * 4)) { const p = l.at(-1); if (p && p[1] === s) p[1] = e; else l.push([s, e]); } } return l; }; // the stretches in view
const drop = (g, look, T, r, a, b, h) => { const p = []; for (let s = a; s < b; s += T.h * 2) p.push(add(spot(T, s), [h * 0.55, h * 0.85])); p.push(add(spot(T, b), [h * 0.55, h * 0.85])); g.line(p, { stroke: look.shadow, thick: r * 2.7, alpha: 0.09, cap: "butt" }).line(p, { stroke: look.shadow, thick: r * 1.9, alpha: 0.14, cap: "butt" }); };

/** One yarn that doesn't cross anything. o: { r, color, plies (3), hand (1 or -1, which way it twists), turn (length of one full twist),
 *  from, to (draw only this stretch, as lengths), shadow (height above the page), start (length of yarn before this path, so the twist runs on across a join) } */
export function yarn(g, look, pts, o = {}) {
  const r = o.r ?? R, T = track(pts, r), a = clamp(o.from ?? 0, 0, T.long), b = clamp(o.to ?? T.long, 0, T.long), view = seen(g), parts = pieces(view, T, a, b, r);
  if (o.shadow) for (const [s, e] of parts) drop(g, look, T, r, s, e, o.shadow);
  for (const [s, e] of parts) strand(g, look, T, { ...o, view }, s, e);
  return g;
}

// Finds every place where the yarns in a list cross, and cuts each yarn halfway between crossings. The lower stretch runs on under the next, so no join shows. Kept as long as the list is the same object.
const tangles = new WeakMap();
function tangle(list, cuts = []) { // cuts: depths at which other things stand. A yarn that passes from behind one to in front of it is cut there too, or all of it would be painted on one side
  const band = (z) => cuts.filter((c) => z > c).length;
  let W = tangles.get(list); if (W) return W;
  const cells = new Map(), T = list.map((y) => track(y.pts, y.r ?? R)), size = 14, seg = [], hits = list.map(() => []);
  T.forEach((t, k) => { for (let i = 0; i < t.n; i += 2) { const j = Math.min(t.n, i + 2), id = seg.push([k, i, j]) - 1, x0 = Math.floor(Math.min(t.x[i], t.x[j]) / size), x1 = Math.floor(Math.max(t.x[i], t.x[j]) / size), y0 = Math.floor(Math.min(t.y[i], t.y[j]) / size), y1 = Math.floor(Math.max(t.y[i], t.y[j]) / size); for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const c = x * 100003 + y; if (!cells.has(c)) cells.set(c, []); cells.get(c).push(id); } } });
  const done = new Set();
  for (const ids of cells.values()) for (let p = 0; p < ids.length; p++) for (let u = p + 1; u < ids.length; u++) {
    const [ka, ia, ja] = seg[ids[p]], [kb, ib, jb] = seg[ids[u]]; if (ka === kb && Math.abs(ia - ib) < 6) continue;
    const A = T[ka], B = T[kb], dx = A.x[ja] - A.x[ia], dy = A.y[ja] - A.y[ia], ex = B.x[jb] - B.x[ib], ey = B.y[jb] - B.y[ib], det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) continue;
    const fx = B.x[ib] - A.x[ia], fy = B.y[ib] - A.y[ia], s = (fx * ey - fy * ex) / det, t = (fx * dy - fy * dx) / det; if (s < 0 || s >= 1 || t < 0 || t >= 1) continue;
    const key = ids[p] * 1e6 + ids[u]; if (done.has(key)) continue; done.add(key);
    const sa = (ia + (ja - ia) * s) * A.h, sb = (ib + (jb - ib) * t) * B.h, za = deep(A, sa), zb = deep(B, sb); hits[ka].push({ s: sa, z: za, over: za > zb, under: [kb, sb] }); hits[kb].push({ s: sb, z: zb, over: zb >= za, under: [ka, sa] });
  }
  const runs = []; hits.forEach((c, k) => {
    const t = T[k], w = (list[k].r ?? R) * 2.6; c.sort((a, b) => a.s - b.s);
    const rest = (a, b) => { let from = a; for (let s = a + t.h; s < b; s += t.h) if (deep(t, s) * deep(t, s - t.h) < 0 || band(deep(t, s)) !== band(deep(t, s - t.h))) { runs.push({ k, a: from, b: s, s: -1, z: deep(t, (from + s) / 2) }); from = s; } runs.push({ k, a: from, b, s: -1, z: deep(t, (from + b) / 2) }); }; // no crossing here, but a needle may pass through
    let end = 0; c.forEach((x, i) => { const lo = i ? (c[i - 1].s + x.s) / 2 : 0, hi = i < c.length - 1 ? (x.s + c[i + 1].s) / 2 : t.long, a = Math.max(lo, x.s - w), b = Math.min(hi, x.s + w); if (a > end + 1e-6) rest(end, a); runs.push({ k, a, b, ...x }); end = b; }); if (end < t.long) rest(end, t.long);
  });
  for (let i = 0; i < runs.length - 1; i++) { const x = runs[i], y = runs[i + 1]; if (x.k !== y.k || (x.s >= 0 && y.s >= 0) || band(x.z) !== band(y.z) || (x.z * y.z < 0 && Math.min(Math.abs(x.z), Math.abs(y.z)) > 0.3)) continue; const keep = x.s >= 0 ? x : y; runs.splice(i, 2, { ...keep, a: x.a, b: y.b }); i--; } // a stretch with no crossing joins its neighbor
  runs.forEach((x, i) => { x.a0 = x.a; x.b0 = x.b; for (const y of [runs[i - 1], runs[i + 1]]) if (y && y.k === x.k && y.z > x.z) { const more = Math.min(T[x.k].h0 * 2.4, (y.b - y.a) * 0.8); if (Math.abs(y.a - (x.b0 ?? x.b)) < 1e-6) x.b1 = x.b0 + more; else x.a1 = x.a0 - more; } });
  runs.forEach((x) => { x.a = x.a1 ?? x.a; x.b = x.b1 ?? x.b; }); runs.sort((a, b) => a.z - b.z); W = { T, runs }; tangles.set(list, W); return W;
}
/** Yarns or ropes that cross each other or themselves: woven, knitted, knotted. list: [{ pts: [[x, y, z], ...], and anything yarn() takes }].
 *  The larger z is in front at each crossing, so give real depths and every over and under comes out right.
 *  Keep `list` in a constant when it doesn't change: the crossings are then found only once.
 *  o: { shadow (height above the page), to: [lengths to draw each one to], between: [{ z, draw }] (other things at a depth, such as a needle), split: true (a yarn may pass from behind one of them to in front of it) } */
export function yarns(g, look, list, o = {}) {
  const { T, runs } = tangle(list, o.split ? o.between.map((x) => x.z) : []), end = (k) => Math.min(T[k].long, o.to?.[k] ?? list[k].to ?? Infinity), extra = [...(o.between ?? [])].sort((a, b) => a.z - b.z), view = seen(g), own = list.map((y) => ({ ...y, view })), dark = (l) => l.map(([w, k]) => [w, alpha(look.shadow, k)]), soft = dark([[3.8, 0.09], [3.2, 0.12], [2.6, 0.17]]), hard = dark([[3.4, 0.13], [2.6, 0.2]]);
  if (o.shadow) list.forEach((y, k) => { const r = y.r ?? R; for (const [s, e] of pieces(view, T[k], 0, end(k), r)) drop(g, look, T[k], r, s, e, o.shadow); });
  for (const x of runs) {
    while (extra.length && extra[0].z < x.z) extra.shift().draw();
    const y = list[x.k], r = y.r ?? R, b = Math.min(x.b, end(x.k)); if (b <= x.a || !seenPart(view, T[x.k], x.a, b, r * 4)) continue;
    if (x.over && x.s < b && r / g.px > 1.5) { // the shade it casts, only on the yarn below
      const cast = [], [uk, us] = x.under, U = T[uk], ur = (list[uk].r ?? R) * 1.04, w = r * 3.4, sides = [-1, 1].map((sd) => range(9, (i) => spot(U, us - w + (i * w) / 4, sd * ur)));
      for (let s = Math.max(x.a, x.s - r * 3), e = Math.min(b, x.s + r * 3); s <= e; s += T[x.k].h * 2) cast.push(spot(T[x.k], s));
      const paint = () => { for (const [w, c] of r / g.px > 28 ? soft : hard) g.line(cast, { stroke: c, thick: r * w, cap: "butt" }); };
      if (cast.length > 1 && us < end(uk)) r / g.px > 5 ? g.with({ clip: [...sides[0], ...sides[1].reverse()] }, paint) : paint();
    }
    strand(g, look, T[x.k], own[x.k], x.a, b);
  }
  extra.forEach((x) => x.draw());
  return g;
}

// ---- Weaving
/** Which threads pass over. over(i, j) is true where weft j (across) lies over warp i (up and down). */
export const WEAVES = {
  plain: (i, j) => mod(i + j, 2) === 0,
  twill: (i, j) => mod(i - j, 4) < 2,
  satin: (i, j) => mod(i * 2 - j, 5) !== 0,        // the weft floats over four and dips under one
  basket: (i, j) => mod(Math.floor(i / 2) + Math.floor(j / 2), 2) === 0,
};
/** Paths for a few thick threads woven together, for yarns(). at is the crossing of the first warp and first weft.
 *  Returns { warps: [paths], wefts: [paths], one: the wefts as a single yarn going back and forth }. head and foot say how far the warps run past, side how far the wefts do. */
export function woven({ cols, rows, over = WEAVES.plain, at = [0, 0], gapX = 24, gapY = 15, r = R, side = gapX, head = 40, foot = 40, lift = 0.95 }) {
  const X = (i) => at[0] + i * gapX, Y = (j) => at[1] + j * gapY, up = (i, j) => (over(i, j) ? 1 : -1) * r * lift, ease = (a, b) => range(6, (k) => lerp(a, b, smooth(k / 6)));
  const warps = range(cols, (i) => { const p = [[X(i), Y(0) - head, 0]]; for (let j = 0; j < rows; j++) { const z = -up(i, j), n = j < rows - 1 ? -up(i, j + 1) : 0; ease(z, n).forEach((q, k) => p.push([X(i), Y(j) + ((j < rows - 1 ? gapY : foot) * k) / 6, q])); } p.push([X(i), Y(rows - 1) + foot, 0]); return p; });
  const wefts = range(rows, (j) => { const p = [[X(0) - side, Y(j), 0]]; for (let i = 0; i < cols; i++) { const z = up(i, j), n = i < cols - 1 ? up(i + 1, j) : 0; ease(z, n).forEach((q, k) => p.push([X(i) + ((i < cols - 1 ? gapX : side) * k) / 6, Y(j), q])); } p.push([X(cols - 1) + side, Y(j), 0]); return p; });
  const one = wefts.flatMap((w, j) => { const p = (j % 2 ? [...w].reverse() : w).slice(1, -1), e = p.at(-1), d = j % 2 ? -1 : 1; return j < rows - 1 ? [...p, ...range(7, (k) => { const a = -Math.PI / 2 + (Math.PI * (k + 0.5)) / 7; return [e[0] + d * gapY * 0.75 * (0.35 + Math.cos(a)), Y(j) + (gapY / 2) * (1 + Math.sin(a)), 0]; })] : p; });
  return { warps, wefts, one };
}
/** Finished cloth seen from the front, any size. Every float is drawn when you are close, and melts to fine lines when you are far.
 *  o: { cols, rows (threads across and down), map(u, v) -> page point (u counts warps, v counts wefts; bend or slant the cloth here),
 *  over, warp, weft (a color, or (index) => color), clip (outline to cut it to), alpha, fine: 0-1 (how strong the threads show from far away),
 *  bends (points along each far-away thread: raise it when map folds the cloth),
 *  detail (how many screen pixels wide a thread must be before single threads are drawn, default 14: raise it if a frame is slow, lower it to about 5 to show the pattern from farther off) } */
export function cloth(g, look, o) {
  const tone = (c, i) => (typeof c === "function" ? c(i) : c);
  const { cols, rows, map = (u, v) => [u * CELL, v * CELL], over = WEAVES.plain, warp = look.linen, weft = dusk(look, tone(warp, 0), 0.07), fine = 0.35, bends = 12, detail = 14 } = o, v = seen(g);
  const c0 = map(cols / 2, rows / 2), q = Math.min(dist(c0, map(cols / 2 + 1, rows / 2)), dist(c0, map(cols / 2, rows / 2 + 1))) / g.px, close = clamp((q - detail) / 8), striped = typeof warp === "function" || typeof weft === "function";
  let top = 0; for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) top += over(i, j) ? 1 / 400 : 0; // how much of the face is weft
  const base = mix(tone(warp, 0), tone(weft, 0), top); // from far away the two colors blend by how much of each shows
  const rim = [...range(25, (k) => map((cols * k) / 24, 0)), ...range(25, (k) => map(cols, (rows * k) / 24)), ...range(25, (k) => map(cols - (cols * k) / 24, rows)), ...range(25, (k) => map(0, rows - (rows * k) / 24))];
  const paint = () => {
    g.poly(o.clip ?? rim, { fill: mix(base, dusk(look, base, 0.62), close) });
    if (close < 1 && striped) { const band = (f, n, of, k) => { for (let i = 0; i < n; i++) g.poly([...range(bends + 1, (m) => f(i, m / bends)), ...range(bends + 1, (m) => f(i + 1, 1 - m / bends))], { fill: tone(of, i), alpha: k * (1 - close) }); }; band((j, t) => map(cols * t, j), rows, weft, 1); band((i, t) => map(i, rows * t), cols, warp, 1 - top); }
    if (close < 1) { const step = q < 2.5 ? 4 : q < 5 ? 2 : 1, a = [], b = []; for (let i = 0; i <= cols; i += step) a.push(range(bends + 1, (k) => map(i, (rows * k) / bends))); for (let j = 0; j <= rows; j += step) b.push(range(bends + 1, (k) => map((cols * k) / bends, j))); g.line(a, { stroke: dusk(look, base, 0.6), width: clamp(q * 0.07, 0.7, 1.6), alpha: fine * (1 - close) }).line(b, { stroke: dusk(look, base, 0.6), width: clamp(q * 0.07, 0.7, 1.6), alpha: fine * 0.8 * (1 - close) }); }
    if (close <= 0) return;
    const grid = new Map(), at = (i, j) => { const k = i * 4096 + j; let p = grid.get(k); if (!p) grid.set(k, (p = map(i, j))); return p; };
    const B = 6, fills = new Map(), w = 0.455, e0 = w - 0.5;
    for (let bi = 0; bi < cols; bi += B) for (let bj = 0; bj < rows; bj += B) {
      const m = map(bi + B / 2, bj + B / 2), e = q * g.px * B * 1.3; if (m[0] < v[0] - e || m[0] > v[2] + e || m[1] < v[1] - e || m[1] > v[3] + e) continue;
      for (let i = bi; i < Math.min(cols, bi + B); i++) for (let j = bj; j < Math.min(rows, bj + B); j++) {
        const p0 = at(i, j), p1 = at(i + 1, j), p2 = at(i, j + 1), p3 = at(i + 1, j + 1), size = q * g.px, far = Math.max(dist(p0, p3), dist(p1, p2)); if (far > size * 5 || far < size * 0.2 || p0[0] < v[0] - size * 2 || p0[0] > v[2] + size * 2 || p0[1] < v[1] - size * 2 || p0[1] > v[3] + size * 2) continue;
        const F = over(i, j), before = F ? i > 0 && over(i - 1, j) : j > 0 && !over(i, j - 1), after = F ? i < cols - 1 && over(i + 1, j) : j < rows - 1 && !over(i, j + 1), mix4 = (x, y) => { const c = x * y, d = x - c, e = y - c, f = 1 - x - e; return [p0[0] * f + p1[0] * d + p2[0] * e + p3[0] * c, p0[1] * f + p1[1] * d + p2[1] * e + p3[1] * c]; }, M = F ? (a, c) => mix4(a, 0.5 + c) : (a, c) => mix4(0.5 - c, a);
        const s0 = before ? [[0, -w], [0, w]] : [[0.13, -w], [e0, -w * 0.72], [e0, w * 0.72], [0.13, w]], s1 = after ? [[1, w], [1, -w]] : [[0.87, w], [1 - e0, w * 0.72], [1 - e0, -w * 0.72], [0.87, -w]], ring = [...s0, ...s1].map((p) => M(...p)), c = F ? tone(weft, j) : tone(warp, i);
        if (!fills.has(c)) fills.set(c, [[], [], [], [], [], []]); const [bodies, dip, dip2, sides, hi, tw] = fills.get(c); bodies.push(ring);
        if (q > 13) { const n0 = s0.length; sides.push([ring[n0 - 1], ring[n0]], [ring[0], ring.at(-1)]); if (!before) { sides.push(ring.slice(0, n0)); dip.push([M(0.17, w), M(0.17, -w), M(0.34, -w), M(0.34, w)]); dip2.push([ring[1], ring[2], M(0.17, w), M(0.17, -w)]); } if (!after) { sides.push(ring.slice(n0)); dip.push([M(0.83, -w), M(0.83, w), M(0.66, w), M(0.66, -w)]); dip2.push([ring[n0 + 1], ring[n0 + 2], M(0.83, -w), M(0.83, w)]); } hi.push([M(before ? 0 : 0.26, F ? -0.2 : 0.2), M(after ? 1 : 0.74, F ? -0.2 : 0.2)]); }
        if (q > 17) for (const f of [0.2, 0.5, 0.8]) tw.push([M(f - 0.17, -w * 0.9), M(f - 0.07, -w * 0.4), M(f + 0.07, w * 0.4), M(f + 0.17, w * 0.9)]);
      }
    }
    g.with({ alpha: close }, () => { // solid colors, not see-through ones: thousands of threads have to draw fast
      for (const [c, [bodies, dip, dip2]] of fills) { g.poly(bodies, { fill: c }); if (dip.length && q > 34) g.poly(dip, { fill: mix(c, look.shadow, 0.1) }); if (dip2.length) g.poly(dip2, { fill: mix(c, look.shadow, 0.23) }); }
      for (const [c, [, , , sides, hi, tw]] of fills) { const d = dusk(look, c, 0.72); if (tw.length) g.line(tw, { stroke: mix(c, d, 0.36), width: 0.8, cap: "butt" }); if (hi.length) g.line(hi, { stroke: mix(c, shade(c, 0.6), 0.62), thick: q * g.px * 0.13 }); if (sides.length) g.line(sides, { stroke: mix(c, d, 0.85), width: clamp(q / 22, 0.6, 1.3) }); }
    });
  };
  g.with({ alpha: o.alpha, ...(o.clip ? { clip: o.clip } : {}) }, paint); return g;
}

// ---- Knitting
/** The path of one yarn through knitted cloth, from its first end at the lower left, back and forth, row by row upward.
 *  o: { cols, rows, at (lower left corner), w (stitch width), h (row height), purl(c, r) -> true for a purl (to pull the loops wide, raise w and lower h),
 *  pin: true (the top row sits on a knitting needle: draw one with pin() at z 0, pinRise() above the foot of that row), row (only this row), shift(c, r) -> [dx, dy],
 *  grow(c) -> 0 to 1 (how far the top row is made at column c: at 0 the yarn lies behind the needle and the row below still hangs on it) }
 *  Knit side: the legs of each loop come forward through the loop below, and its feet and head lie behind. */
export function knit({ cols, rows, at = [0, 0], w = LOOP[0], h = LOOP[1], purl = () => false, pin = false, row, grow = () => 1, shift = () => [0, 0], n = 16, a = 0.215, tall = 0.86, lift = 0.9 }) {
  const H = h * tall, D = R * lift, gone = (c) => -(1 - clamp(grow(c))), put = (c, r, t) => { // t runs 0 to 1 along one stitch
    const q = t * TAU, top = r === rows - 1, made = top || r === rows - 2 ? clamp(grow(c + t)) : 1, up = top ? lerp(H - 15, -H * Math.cos(q), made) : -H * Math.cos(q), held = !pin ? 0 : top ? 1 : r === rows - 2 ? 1 - made : 0, side = purl(c, r) ? -1 : 1, other = purl(t < 0.5 ? c - 1 : c + 1, r) ? -1 : 1, k = side === other ? side : lerp((side + other) / 2, side, smooth(Math.min(t, 1 - t) * 7));
    let z = -D * Math.cos(2 * q) * k; if (held) z = lerp(z, D * 1.5 * (top ? lerp(-1, clamp((t - 0.5) * 9, -1, 1), made) : clamp((t - 0.5) * 9, -1, 1)), held * (top ? lerp(1, smooth((up / H + 0.25) * 1.6), made) : smooth((up / H + 0.25) * 1.6)));
    const [dx, dy] = shift(c + t, r); return [at[0] + (c + t) * w + a * w * Math.sin(2 * q) * (top ? made : 1) + dx, at[1] - (r - (top ? 0 : gone(c + t))) * h - H - up + dy, z];
  };
  const line = (r) => { const p = []; for (let c = 0; c < cols; c++) for (let k = 0; k < n; k++) p.push(put(c, r, k / n)); p.push(put(cols - 1, r, 1)); return r % 2 ? p.reverse() : p; };
  if (row != null) return line(row);
  const out = []; for (let r = 0; r < rows; r++) { const l = line(r), d = r % 2 ? -1 : 1; if (r) { const p = out.at(-1), q = l[0], e = -d; out.push(...range(5, (k) => { const u = (k + 1) / 6; return [lerp(p[0], q[0], u) + e * w * 0.3 * Math.sin(u * Math.PI), lerp(p[1], q[1], u), lerp(p[2], q[2], u)]; })); } out.push(...l); }
  return out;
}
/** How far above the foot of the top row the middle of the knitting needle lies. */
export const pinRise = (h = LOOP[1], tall = 0.86) => h * tall * 2 - 15;

// ---- Tools and wood
const flat = (a, b) => { const d = unit(sub(b, a)), n = perp(d), s = n[0] * LIGHT[0] + n[1] * LIGHT[1] > 0 ? 1 : -1; return { d, n: [n[0] * s, n[1] * s], L: dist(a, b) }; }; // n points to the light
/** A round wooden rod from a to b: a post to tie around, a bar, a handle. r is half its thickness. o: { color, ends: false to leave them open, shadow } */
export function rod(g, look, a, b, r, o = {}) {
  const c = o.color ?? look.wood, { d, n, L } = flat(a, b), at = (s, k) => add(add(a, d, s), n, k * r), body = [at(0, 1), at(L, 1), at(L, -1), at(0, -1)];
  if (o.shadow) g.poly(body.map((p) => add(p, [o.shadow * 0.55, o.shadow * 0.85])), { fill: look.shadow, alpha: 0.2 });
  g.poly(body, { fill: g.linear(at(0, 1), at(0, -1), [[0, shade(c, 0.02)], [0.22, shade(c, 0.24)], [0.5, c], [0.84, shade(c, -0.32)], [1, shade(c, -0.24)]]) });
  const k = Math.round(r / 2.2), grain = range(k, (i) => { const y = lerp(0.82, -0.82, (i + 0.5) / k), s0 = hash(i, 21) * L * 0.4, s1 = L * (0.6 + 0.4 * hash(i, 22)); return range(13, (j) => { const s = lerp(s0, s1, j / 12); return at(s, y + 0.05 * Math.sin(s / (r * 2.2) + i)); }); });
  g.line(grain, { stroke: shade(c, -0.45), width: 0.8, alpha: 0.42 }); g.line([[at(0, 1), at(L, 1)], [at(0, -1), at(L, -1)], ...(o.ends === false ? [] : [[at(0, 1), at(0, -1)], [at(L, 1), at(L, -1)]])], { stroke: look.edge, width: 1.2, cap: "butt" });
  return g;
}
/** A knitting needle: knob at a, point at b. r is half its thickness. */
export function pin(g, look, a, b, r = 8.5, o = {}) {
  const { d, n } = flat(a, b), t = add(b, d, -r * 5), c = o.color ?? look.wood, tip = [add(add(t, d, -0.5), n, r), add(t, n, r), add(add(b, d, -r * 1.2), n, r * 0.42), b, add(add(b, d, -r * 1.2), n, -r * 0.42), add(t, n, -r), add(add(t, d, -0.5), n, -r)];
  if (o.shadow) g.with({ at: [o.shadow * 0.55, o.shadow * 0.85] }, () => g.poly([add(a, n, r), ...tip, add(a, n, -r)], { fill: look.shadow, alpha: 0.2 }).circle(a, r * 1.9, { fill: look.shadow, alpha: 0.2 }));
  rod(g, look, a, t, r, { color: c, ends: false }); g.poly(tip, { fill: g.linear(add(t, n, r), add(t, n, -r), [[0, shade(c, 0.02)], [0.22, shade(c, 0.24)], [0.5, c], [0.84, shade(c, -0.32)], [1, shade(c, -0.24)]]) }).line(tip, { stroke: look.edge, width: 1.2 });
  g.circle(a, r * 1.9, { fill: g.radial(add(a, LIGHT, r * 0.4), r * 2.6, [[0, shade(look.madder, 0.36)], [0.45, look.madder], [1, shade(look.madder, -0.45)]], add(a, LIGHT, r * 0.8)), stroke: look.edge, width: 1.2 });
  return g;
}
/** A big-eyed steel needle. eye is the middle of its eye, dir points to the tip. Draw the yarn first, ending at `eye`, and it shows through.
 *  o: { size (110 long at 1), show: [[from, to], ...] (parts of its length to draw, 0 at the eye end, 1 at the tip; leave out what is under the cloth), shadow } */
export const NEEDLE = 110;
export function needle(g, look, eye, dir, o = {}) {
  const k = o.size ?? 1, L = NEEDLE, rot = Math.atan2(dir[1], dir[0]), up = -Math.sin(rot) * LIGHT[0] + Math.cos(rot) * LIGHT[1] > 0 ? 1 : -1, w = (x) => (x < 4 ? 5.6 * Math.sqrt(clamp((x + 14) / 9)) : x < 26 ? lerp(5.6, 3.5, smooth((x - 4) / 22)) : 3.5 * Math.sqrt(clamp((L - 14 - x) / 62)));
  const xs = [-14, -13.4, -12, -9, -5, 0, 6, 12, 18, 26, 40, 56, 68, 78, 86, 91, 94, 95.6, 96], side = (m) => xs.map((x) => [x, m * w(x)]), slot = range(24, (i) => { const a = (i / 24) * TAU; return [-1 + Math.sign(Math.cos(a)) * 5 + Math.cos(a) * 3, Math.sin(a) * 2.9]; }), all = [...side(1), ...side(-1).reverse()];
  const body = () => g.poly([all, slot], { fill: look.steel, rule: "evenodd" }).poly([...side(up), ...side(up * 0.35).reverse()], { fill: shade(look.steel, 0.72) }).poly([...side(-up), ...side(-up * 0.25).reverse()], { fill: shade(look.steel, -0.34) }).line([[-9, up * 3.9], [8, up * 3.9]], { stroke: shade(look.steel, 0.8), thick: 0.8 }).poly([all, slot], { stroke: look.edge, width: 1.2 }).line([[16, 0], [27, 0]], { stroke: shade(look.steel, -0.5), thick: 1, alpha: 0.7 });
  const draw = () => g.with({ at: eye, rot, scale: k }, body);
  if (o.shadow) g.with({ at: add(eye, [o.shadow * 0.55, o.shadow * 0.85]), rot, scale: k }, () => g.poly(all, { fill: look.shadow, alpha: 0.22 }));
  if (!o.show) draw(); else for (const [a, b] of o.show) if (b > a) g.with({ at: eye, rot, scale: k }, () => { const x0 = -14 + a * L, x1 = -14 + b * L; g.with({ clip: [[x0, -9], [x1, -9], [x1, 9], [x0, 9]] }, body); });
  return g;
}
/** A wooden frame with nails, strung for weaving. Give it the same options as woven(), with head and foot at least 40: the warps end on its nails. */
export function frame(g, look, { cols, rows, at = [0, 0], gapX = 24, gapY = 15, head = 40, foot = 40, bar = 38, shadow = 12 }) {
  const x0 = at[0] - gapX * 1.6 - bar, x1 = at[0] + (cols - 1) * gapX + gapX * 1.6 + bar, y0 = at[1] - head - bar * 0.5, y1 = at[1] + (rows - 1) * gapY + foot + bar * 0.5, W = look.wood;
  g.poly([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [[x0 + bar, y0 + bar], [x0 + bar, y1 - bar], [x1 - bar, y1 - bar], [x1 - bar, y0 + bar]]].map((r) => r.map((p) => add(p, [shadow * 0.55, shadow * 0.85]))), { fill: look.shadow, alpha: 0.22, rule: "evenodd" });
  const plank = (x, y, w, h, seed) => { const wide = w > h, c = wide ? shade(W, 0.12) : W; g.rect(x, y, w, h, { fill: c });
    g.line(range(7, (i) => { const u = (i + 0.3 + 0.5 * hash(i, seed)) / 7; return range(25, (j) => { const t = j / 24, k = 1.6 * Math.sin(t * 7 + i * 0.7 + seed) + 1.1 * Math.sin(t * 17 + seed * 2); return wide ? [x + w * t, y + h * u + k] : [x + w * u + k, y + h * t]; }); }), { stroke: shade(c, -0.38), width: 0.9, alpha: 0.45 });
    g.line(wide ? [[x, y + 1.4], [x + w, y + 1.4]] : [[x + 1.4, y], [x + 1.4, y + h]], { stroke: shade(c, 0.5), thick: 1.6, alpha: 0.7, cap: "butt" }).rect(wide ? x : x + w - 4, wide ? y + h - 4 : y, wide ? w : 4, wide ? 4 : h, { fill: shade(c, -0.35), alpha: 0.6 }).rect(x, y, w, h, { stroke: look.edge, width: 1.2 }); };
  plank(x0, y0, bar, y1 - y0, 3); plank(x1 - bar, y0, bar, y1 - y0, 8); plank(x0, y0, x1 - x0, bar, 12); plank(x0, y1 - bar, x1 - x0, bar, 17);
  for (const y of [y0 + bar * 0.5, y1 - bar * 0.5]) for (const x of [x0 + bar / 2, x1 - bar / 2]) g.circle([x, y], 5, { fill: shade(W, -0.3), stroke: look.edge, width: 1 }).line([[x - 3.4, y + 1.6], [x + 3.4, y - 1.6]], { stroke: look.edge, width: 1.1 });
  return g;
}
/** The nails of that frame. Draw them after the warps. */
export function nails(g, look, { cols, rows, at = [0, 0], gapX = 24, gapY = 15, head = 40, foot = 40 }) {
  for (const y of [at[1] - head, at[1] + (rows - 1) * gapY + foot]) for (let i = 0; i < cols; i++) { const c = [at[0] + i * gapX, y]; g.circle(add(c, [2.4, 3.6]), 6, { fill: look.shadow, alpha: 0.3 }).circle(c, 5.6, { fill: look.ochre, stroke: look.edge, width: 1 }).circle(add(c, LIGHT, 1.8), 2, { fill: shade(look.ochre, 0.7) }); }
  return g;
}

// ---- A ball of yarn. Belts of parallel turns, each belt wound over the last at its own angle, all of it turning as one solid.
const BELTS = [[0, 0], [0, 40], [0, -40], [40, 0], [-40, 0], [90, 0], [0, 90], [45, 90], [-45, 90], [62, -20], [-60, -44], [12, -62], [-30, 66], [78, 24], [34, -72], [48, 46]], balls = new Map();
function wind(size, r, N) { // the turns that can be seen: parts covered by a later belt are left out
  const key = size + "/" + r + "/" + N; if (balls.has(key)) return balls.get(key);
  const sp = 1.98 * r, S = size - r, dir = BELTS.map(([t, y]) => { const a = rad(t), b = rad(y); return [Math.cos(a) * Math.sin(b), -Math.sin(a), Math.cos(a) * Math.cos(b)]; }), out = [];
  BELTS.forEach(([t, y], b) => { const ct = Math.cos(rad(t)), st = Math.sin(rad(t)), cy = Math.cos(rad(y)), sy = Math.sin(rad(y)), shell = S - Math.min(6, BELTS.length - 1 - b) * r * 0.1;
    for (let k = -N; k <= N; k++) { const h = k * sp, c = Math.sqrt(shell * shell - h * h), n = Math.ceil((c * TAU) / (r * 1.4)); let cur = [];
      for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, x = c * Math.cos(a), y0 = c * Math.sin(a), y1 = y0 * ct - h * st, z1 = y0 * st + h * ct, p = [x * cy + z1 * sy, y1, -x * sy + z1 * cy]; const hid = dir.some((d, e) => e > b && Math.abs(p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) < (N - 0.9) * sp); if (!hid) cur.push(p); if ((hid || i === n) && cur.length) { if (cur.length > 2) out.push({ b, k, p: cur, run: (i - cur.length) * r * 1.4 }); cur = []; } } } });
  balls.set(key, out); return out;
}
/** o: { r (half the thickness of its yarn), spin (degrees it has rolled), color, wide (turns on each side of a belt) }. The yarn that leaves it can start at [at + size - r, 0] and go down. */
export function ball(g, look, at, size, o = {}) {
  const { r = R, spin = 0, color = look.yarn, wide: N = Math.max(2, Math.round(size / r / 6.2)) } = o, edge = mix(look.edge, color, 0.45), q = r / g.px, tw = r * 3, cs = Math.cos(rad(spin)), sn = Math.sin(rad(spin)), turns = wind(size, r, N);
  g.circle(at, size - r * 0.62, { fill: shade(color, -0.42) });
  const tone = (m) => Math.round(((m[0] - at[0]) * -0.46 + (m[1] - at[1]) * -0.62 + m[2] * 0.64) / size * 16 - 7 * (1 - clamp(m[2] / size)) ** 4) / 16;
  for (const front of [false, true]) for (const { b, k, p: P3, run: r0 } of turns) {
    let cur = [], start = 0; const arcs = [], keep = (z) => (front ? z > -r * 0.2 : z < r && z > -r * 7);
    P3.forEach((p, i) => { if (keep(p[2])) { if (!cur.length) start = i; cur.push([at[0] + p[0] * cs - p[1] * sn, at[1] + p[0] * sn + p[1] * cs, p[2]]); } if ((!keep(p[2]) || i === P3.length - 1) && cur.length) { if (cur.length > 1) arcs.push([cur, start]); cur = []; } });
    for (const [p, i0] of arcs) {
      g.line(p, { stroke: edge, thick: 2 * r + 2.2 * g.px, cap: front ? "butt" : "round" });
      const tones = new Map(); for (let i = 1; i < p.length; i += 2) { const c = shade(color, clamp(tone(p[i]) * 0.62 - 0.36 - (Math.abs(k) === N ? 0.06 : 0), -0.42, 0.2)); if (!tones.has(c)) tones.set(c, []); tones.get(c).push(p.slice(Math.max(0, i - 1), i + 2)); }
      for (const [c, l] of tones) g.line(l, { stroke: c, thick: 2 * r, cap: "butt" });
      if (q < 1.6 || !front) continue;
      const side = (f) => p.map((m, i) => { const A = p[Math.max(0, i - 1)], B = p[Math.min(p.length - 1, i + 1)], d = unit([B[0] - A[0], B[1] - A[1]]), t = d[1] * -LIGHT[0] + d[0] * LIGHT[1]; return [m[0] - d[1] * f * r * Math.sign(t || 1), m[1] + d[0] * f * r * Math.sign(t || 1)]; });
      g.line(side(-0.66), { stroke: look.edge, thick: r * 0.66, alpha: 0.24, cap: "butt" }).line(side(0.42), { stroke: shade(color, 0.5), thick: r * 0.5, alpha: 0.2, cap: "butt" });
      const seams = [], shine = []; let run = mod(r0 + i0 * r * 1.4 + hash(k + 20, b) * tw, tw);
      for (let i = 1; i < p.length - 1; i++) { run += r * 1.4; if (run < tw) continue; run -= tw; const A = p[i - 1], B = p[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1e-6, d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], w = clamp(L / (r * 1.4), 0.25, 1), m = [-d[1], d[0]], f = Math.sign(m[0] * LIGHT[0] + m[1] * LIGHT[1]) || 1, e = r * 1.8 * w, pt = (u, v) => [B[0] + d[0] * u + m[0] * v, B[1] + d[1] * u + m[1] * v]; seams.push([pt(-e, -r * 0.95), pt(-e * 0.5, -r * 0.62), pt(e * 0.5, r * 0.62), pt(e, r * 0.95)]); if (tone(B) > 0.3) shine.push([pt(e * 0.15 + f * r * 0.15, f * r * 0.2), pt(e * 0.62 + f * r * 0.15, f * r * 0.62)]); }
      g.line(seams, { stroke: shade(color, -0.6), width: clamp(q * 0.15, 0.7, 2), alpha: 0.75, cap: "butt" }).line(shine, { stroke: shade(color, 0.5), thick: r * 0.2, alpha: 0.32 });
    }
  }
  return g;
}

// ---- Loose fibers
/** A yarn drawn hair by hair, to open up and twist shut. o: { r, color, from, to, loose(s) -> 0 (spun tight) to 1 (open), pull(s) -> how far the hairs near s have slid along,
 *  count (hairs side by side), hair (length of one), turn, plies, shadow,
 *  fade (the hairs thin out over this length at both ends, so they melt into the yarn: draw yarn() first, up to from + fade and on from to - fade) } */
export function fibers(g, look, pts, o = {}) {
  const { r = R, color = look.yarn, loose = () => 1, pull = () => 0, count = 84, hair = r * 13, turn: tl = r * 9, plies = 3, seed = 0, fade = 0 } = o, T = track(pts, r), a = o.from ?? 0, b = o.to ?? T.long, h = r * 0.42, M = Math.ceil((b - a) / h), wind = [0], LV = 6, bins = range(LV * 3, () => []);
  for (let i = 1; i <= M; i++) wind.push(wind[i - 1] + ((1 - loose(a + i * h)) * h * TAU) / tl);
  const total = Math.round((count * (b - a + hair)) / hair);
  for (let i = 0; i < total; i++) {
    const mid = lerp(a - hair / 2, b + hair / 2, (i + hash(i, seed + 1)) / total), l = hair * (0.7 + 0.6 * hash(i, seed + 2)), ply = i % plies, a0 = hash(i, seed + 3) * TAU, rho = Math.sqrt(hash(i, seed + 4)), slip = pull(mid), tint = Math.floor(hash(i, seed + 5) * 3); let last = null, bin = -1, cur = null;
    for (let s = Math.max(a + fade * hash(i, seed + 6), mid - l / 2), e = Math.min(b - fade * hash(i, seed + 7), mid + l / 2) + 0.01; s <= e; s += h) {
      const u = clamp(loose(s)), w = wind[clamp(Math.round((s - a) / h), 0, M)], A = w + (ply * TAU) / plies + a / tl * TAU, B = w * 2.2 + a0, near = 1 - Math.abs(s - mid) / (l / 2), wave = u * r * (1.1 * Math.sin(s / (r * 2.6) + a0 * 3) + 0.8 * Math.sin(s / (r * 1.3) + a0 * 7) * (1.2 - near)), open = 1 + u * 1.9;
      const across = r * (0.5 * Math.cos(A) + 0.5 * rho * Math.cos(B)) * open + wave, z = r * (0.5 * Math.sin(A) + 0.5 * rho * Math.sin(B)), p = spot(T, s + slip, across), k = clamp(Math.floor(((z / r + 1) / 2) * LV), 0, LV - 1) * 3 + tint;
      if (k !== bin) { if (cur?.length > 1) bins[bin].push(cur); cur = last ? [last] : []; bin = k; } cur.push(p); last = p;
    }
    if (cur?.length > 1) bins[bin].push(cur);
  }
  if (o.shadow) drop(g, look, T, r, a + fade, b - fade, o.shadow);
  const core = [[]]; for (let s = a + fade; s <= b - fade; s += h * 2) { const w = r * 1.02 * smooth(1 - clamp(loose(s)) * 2.4); if (w > 0.02) core.at(-1).push([s, w]); else if (core.at(-1).length) core.push([]); }
  for (const c of core) if (c.length > 1) g.poly([...c.map(([s, w]) => spot(T, s, w)), ...c.map(([s, w]) => spot(T, s, -w)).reverse()], { fill: shade(color, -0.42), stroke: look.edge, width: 1.4 });
  bins.forEach((l, k) => l.length && g.line(l, { stroke: shade(color, lerp(-0.55, 0.12, Math.floor(k / 3) / (LV - 1)) + (k % 3) * 0.08), thick: r * 0.105, cap: "round" }));
  return g;
}

// ---- Cloth and yarn cut through
/** The cut end of a yarn: its plies, end on. */
export function cut(g, look, at, r = R, color = look.wool, o = {}) {
  g.circle(at, r + 0.6 * g.px, { fill: dusk(look, color, 0.5), stroke: look.edge, width: 1.2 }); const n = o.plies ?? 3;
  for (let i = 0; i < n; i++) { const c = add(at, [Math.cos((i / n) * TAU + 0.5) * r * 0.46, Math.sin((i / n) * TAU + 0.5) * r * 0.46]); g.circle(c, r * 0.5, { fill: shade(color, 0.05), stroke: dusk(look, color, 0.6), width: 0.8 }); if (r / g.px > 9) for (let k = 0; k < 9; k++) g.circle(add(c, [Math.cos(k * 2.4) * r * 0.13 * Math.sqrt(k), Math.sin(k * 2.4) * r * 0.13 * Math.sqrt(k)]), r * 0.05, { fill: shade(color, -0.42), alpha: 0.8 }); }
  return g;
}
/** Plain cloth cut across, seen edge on: the cut ends of one set of threads, with a thread of the other set waving over and under them.
 *  o: { at (left end, middle of the cloth), cells, gap (between threads), r, warp, weft, phase: 0 or 1 (which goes over first), clip }. The cloth is about 5.5r thick. Keep gap near 4.6r, so the threads touch. */
export function section(g, look, { at = [0, 0], cells = 12, gap = 23, r = 5, warp = look.wool, weft = dusk(look, look.linen, 0.12), phase: ph = 0, clip } = {}) {
  const wave = (f) => range(cells * 8 + 1, (i) => [at[0] + (i / 8) * gap, at[1] + r * 1.9 * Math.cos((i / 8) * Math.PI - Math.PI / 2 + f * Math.PI)]);
  return g.with(clip ? { clip } : {}, () => { yarn(g, look, wave(ph + 1), { r: r * 0.8, color: dusk(look, weft, 0.3), fuzz: 0 }); for (let i = 0; i < cells; i++) cut(g, look, [at[0] + (i + 0.5) * gap, at[1]], r, warp); yarn(g, look, wave(ph), { r: r * 0.8, color: weft, fuzz: 0 }); });
}

// ---- Sewing and tying
/** One sewn stitch lying on the cloth, from the hole at a to the hole at b. o: { r, color, cloth (the color of the cloth), to: 0-1 (how much of it is there yet) } */
export function stitch(g, look, a, b, o = {}) {
  const { r = R, color = look.yarn, cloth: c = look.linen, to = 1 } = o, L = dist(a, b), rot = Math.atan2(b[1] - a[1], b[0] - a[0]), big = r / g.px > 3.5, x1 = L * to, end = (x, m, k = 1, n = 10) => range(n + 1, (i) => { const t = -Math.PI / 2 + (Math.PI * i) / n; return [x + m * r * 0.95 * k * Math.cos(t), Math.sin(t) * r * 1.12 * k]; });
  if (to <= 0.02) return g; const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], path = range(9, (i) => { const u = i / 8; return [...add(a, d, L * u), r * (2.2 * Math.min(1, Math.sin(u * Math.PI) * 1.7) - 1.4)]; });
  if (!big) return yarn(g, look, path, { r, color, to: x1 });
  const done = to >= 1, shape = [...end(r * 0.9, -1).reverse(), ...(done ? end(L - r * 0.9, 1) : [[x1, r * 1.12], [x1, -r * 1.12]])]; if (!done) shape.splice(11, 2, [x1, -r * 1.12], [x1, r * 1.12]);
  g.with({ at: a, rot }, () => { for (const [x, m] of done ? [[0, -1], [L, 1]] : [[0, -1]]) g.ellipse([x - m * r * 0.1, 0], r * 1.25, r * 1.3, { fill: look.shadow, alpha: 0.16 }).ellipse([x - m * r * 0.35, 0], r * 0.8, r * 1.06, { fill: dusk(look, c, 0.92) }).line([-0.75, 0, 0.75].map((k) => [[x + m * r * 1.0, k * r * 0.8], [x + m * r * 1.9, k * r * 1.7]]), { stroke: dusk(look, c, 0.8), width: 1, alpha: 0.5 }); });
  yarn(g, look, path, { r, color, shadow: 3, from: r * 0.8, to: Math.min(x1, L - r * 0.8) - 0.01, fuzz: 0, edge: "rgba(0,0,0,0)" });
  g.with({ at: a, rot }, () => g.with({ clip: shape }, () => g.with({ rot: -rot }, () => yarn(g, look, path.map((p) => [p[0] - a[0], p[1] - a[1], p[2]]), { r, color, to: x1 }))).line(end(r * 0.9, -1), { stroke: look.edge, width: 1.4 }).line(done ? end(L - r * 0.9, 1) : [], { stroke: look.edge, width: 1.4 }));
  return g.with({ at: a, rot }, () => { for (const [x, m] of done ? [[r * 0.9, -1], [L - r * 0.9, 1]] : [[r * 0.9, -1]]) for (const [k, al] of [[0.75, 0.2], [0.3, 0.26]]) g.poly([...end(x, m), ...end(x - m * r * k * 0.6, m, 0.98).map(([u, v]) => [u - m * r * 0.35, v]).reverse()], { fill: look.edge, alpha: al }); });
}
/** The path of an overhand knot tied in a yarn that runs down the page through [0, 0]. tight: 0 (an open loop) to 1 (pulled hard). size: how far its ends reach, up and down.
 *  Draw it with yarns(): the end passes over itself, behind the loop, and out through the front. */
export function overhand({ at = [0, 0], tight = 0, size = 190, open = 1 } = {}) {
  const k = lerp(open, 0.155, tight), z = R * 1.25, mid = [[-26, -66, -1], [-56, -26, 0.5], [-60, 18, 1], [-38, 54, 0.2], [6, 66, -1], [50, 44, 0], [64, -2, 0], [46, -46, 0.2], [4, -68, 0.8], [-42, -72, 1], [-82, -52, 0.4], [-98, -10, 0], [-86, 22, -0.6], [-52, 30, -1], [-18, 36, 0], [8, 62, 1]];
  const p = mid.map(([x, y, d]) => [x * k, y * k * lerp(1, 1.36, tight), d * z]);
  return bend([[-2, -size, 0], [-3, lerp(-size, p[0][1], 0.5), 0], [lerp(-14, -3, tight), p[0][1] - 26, -z * 0.5], ...p, [lerp(18, 3, tight), p.at(-1)[1] + 26, z * 0.5], [4, lerp(p.at(-1)[1], size, 0.6), 0], [2, size, 0]], 10).map(([x, y, d]) => [x + at[0], y + at[1], d]);
}

// ---- Bigger things
/** A drop spindle hanging from its yarn. at is the hook at the top of the shaft. o: { turn (degrees), full: 0-1 (how much yarn is wound on), color } */
export function spindle(g, look, at, o = {}) {
  const { turn: t = 0, full = 0.6, color = look.yarn } = o, w = space(g, { yaw: 0, pitch: 14, at }), n = 40;
  w.cylinder({ at: [0, 0, -190], r: 4.6, h: 190, color: look.wood, n: 20 }).lathe({ at: [0, 0, -206], profile: [[0, 0], [2.6, 5], [4.6, 16]], color: look.wood, n: 20 });
  w.lathe({ at: [0, 0, -44], profile: [[0, 0], [48, 0], [52, 4], [50, 11], [30, 15], [0, 16]], color: shade(look.wood, 0.16), n: 64, creases: [2, 4], layer: 2 });
  w.paint([0, -52, -34], () => { const m = range(3, (k) => { const a = rad(t) + (k * TAU) / 3; return [26, 44].map((r) => w.p([r * Math.cos(a), r * Math.sin(a), -30])); }); g.line(m, { stroke: shade(look.wood, -0.5), width: 1.4, alpha: 0.7 }); }, { layer: 3 });
  w.paint([0, 0, 0], () => g.line([[at[0], at[1] + 2], [at[0], at[1] - 5], [at[0] + 5, at[1] - 9], [at[0] + 6, at[1] - 3]], { stroke: look.edge, thick: 3.6 }).line([[at[0], at[1] + 2], [at[0], at[1] - 5], [at[0] + 5, at[1] - 9], [at[0] + 6, at[1] - 3]], { stroke: look.steel, thick: 2.2 }), { layer: 4 });
  w.done();
  if (full > 0) for (let i = 0; i < 13; i++) { const u = i / 12, y = at[1] + 56 + i * 8.6, k = (7 + 30 * full * Math.sin(Math.PI * (0.12 + 0.8 * u))) * 1; const pts = range(n / 2 + 1, (j) => { const a = lerp(0.36, Math.PI - 0.36, j / (n / 2)); return [at[0] - k * Math.cos(a), y + 4 * Math.sin(a) + (j / (n / 2)) * 3, 0]; }); g.circle(pts[0], 5.3, { fill: dusk(look, color, 0.12), stroke: look.edge, width: 1.2 }).circle(pts.at(-1), 5.3, { fill: dusk(look, color, 0.36), stroke: look.edge, width: 1.2 }); yarn(g, look, pts, { r: 5, color, fuzz: 0 }); }
  return g;
}
/** Outline of the body form from neck to hips. [0, 0] is the middle of the waist, 284 wide (142 each side). Points run down the right side; mirror x for the left. */
export const FORM = through([[54, -492], [55, -468], [78, -444], [140, -420], [172, -396], [178, -352], [166, -296], [176, -240], [182, -204], [168, -130], [148, -48], [142, 0], [150, 44], [178, 116], [198, 190], [194, 238]], 8);
/** A linen dress form on a wooden stand. o: { drop (from the waist to the floor, default 1010), stand: false for the body alone } */
export function form(g, look, at = [0, 0], o = {}) {
  const { drop: fall = 1010, stand = true } = o, c = look.linen, all = [...FORM, ...FORM.map(([x, y]) => [-x, y]).reverse()];
  return g.with({ at }, () => {
    if (stand) { g.shadow([12, fall + 14], 220, 26, 0.5); rod(g, look, [0, 200], [0, fall - 30], 11); const w = space(g, { yaw: 0, pitch: 14, at: [0, fall] }); w.lathe({ profile: [[150, 0], [156, 6], [150, 16], [60, 26], [26, 40], [18, 64]], color: look.wood, n: 72, creases: [1, 3, 4] }); w.done(); }
    g.poly(all, { fill: g.linear([-210, 0], [212, 0], [[0, dusk(look, c, 0.16)], [0.24, shade(c, 0.24)], [0.55, c], [0.86, dusk(look, c, 0.26)], [1, dusk(look, c, 0.38)]]), stroke: look.edge, width: 1.4 });
    for (const u of [0, -0.52, 0.52]) g.line(FORM.slice(16).map(([x, y]) => [x * u, y]), { stroke: dusk(look, c, 0.6), width: 1, alpha: 0.8 }); g.line([[-142, 2], [-70, 9], [0, 11], [70, 9], [142, 2]], { stroke: dusk(look, c, 0.6), width: 1, alpha: 0.8 });
    for (const m of [-1, 1]) g.ellipse([m * 172, -366], 13, 30, { fill: dusk(look, c, 0.24), stroke: look.edge, width: 1.2 }, m * -0.16).ellipse([m * 172, -366], 9.5, 25, { stroke: dusk(look, c, 0.6), width: 0.8, alpha: 0.7 }, m * -0.16).circle([m * 172, -366], 3, { fill: look.steel, stroke: look.edge, width: 0.9 });
    const w = space(g, { yaw: 0, pitch: 14, at: [0, -494] }); w.lathe({ profile: [[55, 0], [58, 5], [54, 12], [24, 17], [12, 24], [15, 34], [22, 44], [20, 56], [8, 64], [0, 66]], color: look.wood, n: 56, creases: [1, 2, 4] }); w.done();
  });
}
