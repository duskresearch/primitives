// The metal of the spring page: wire drawn from its own geometry, a copper coil that can be pulled out straight, and the same wire cut into coins.
import { add3, unit3 } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const blend = (a, b, u, v) => [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v], HALF = Math.PI / 2;

/** Polished metal: the color of a surface that faces n. dim: how deep inside the coil it lies. A dark band runs beside the bright one, and the underside picks up the yellow of the page. */
function metal(w, look, color, polish = 1) {
  const half = unit3(add3(w.light, w.eye));
  return (n, dim = 0) => { const k = dot(n, w.light), v = lerp(-0.5, 0.16, smooth((k + 0.55) / 1.4)) - polish * 0.13 * Math.exp(-(((k - 0.04) / 0.2) ** 2)) + polish * 0.72 * Math.max(0, dot(n, half)) ** 22 - dim, c = shade(color, v); return k < -0.2 ? mix(c, look.ground, 0.42 * smooth((-0.2 - k) / 0.45) * clamp(1 - dim * 4)) : c; };
}

const FINE = [[1.1, 4, 26], [0.95, 6, 36], [0.7, 10, 54], [0.6, 14, 72], [0.45, 20, 96]]; // how far a run may turn on the page, bands of light across the wire, points in a turn
/** How closely to draw a wire of radius r at this size, 0 to 4, and how many points one turn needs. */
export const near = (r, env) => { const px = r / env.px; return px < 11 ? 0 : px < 18 ? 1 : px < 28 ? 2 : px < 45 ? 3 : 4; };
export const points = (fine) => FINE[fine][2];
/** Cut a wire into short runs of lit bands, measured from its own origin, so the same runs can be laid down again somewhere else.
 *  paint(i): the way the painted stripe faces at point i. side: how far the stripe reaches around the wire, in radians each way. lo, hi: draw only this part of the points. */
export function wire(w, look, pts, { r, color, fine = 0, bands = FINE[fine][1], dim = () => 0, paint, coat, side = 0.6, lo = 0, hi = pts.length - 1, ends = true }) {
  const { eye } = w, o = w.p([0, 0, 0]), flat = (v) => { const q = w.p(v); return [q[0] - o[0], q[1] - o[1]]; }, N = pts.length, tone = metal(w, look, color), cover = paint && metal(w, look, coat, 0.35), wide = Math.PI / bands;
  const see = (p, t, i) => { const s = unit3(cross(eye, t)), f = cross(t, s); return { p, t, s, f, i, c: flat(p), S: flat(s), F: flat(f), T: flat(cross(s, eye)) }; }, apart = (a, b) => Math.acos(clamp(dot(a.s, b.s), -1, 1));
  const tan = pts.map((_, i) => unit3(add3(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)], -1))), raw = pts.map((p, i) => see(p, tan[i], i)), E = [];
  // where the wire points almost straight at you its edges swing around fast, so it gets more points there. So does paint seen from close by, which keeps the edge of the stripe smooth
  raw.forEach((a, i) => { E.push(a); const b = raw[i + 1]; if (!b) return; const m = Math.min(16, Math.max(paint && fine > 2 ? 4 : 1, Math.ceil(apart(a, b) / (fine > 1 ? 0.14 : 0.26)))); for (let j = 1; j < m; j++) { const u = j / m; E.push(see(blend(a.p, b.p, 1 - u, u), unit3(blend(tan[i], tan[i + 1], 1 - u, u)), i + u)); } });
  const at = (e, a) => { const c = r * Math.cos(a), s = r * Math.sin(a); return [e.c[0] + c * e.F[0] + s * e.S[0], e.c[1] + c * e.F[1] + s * e.S[1]]; };
  // on the inside of a sharp turn an edge can run backward against the wire. That piece lies behind the wire itself, so it is never drawn
  const seen = [-HALF, HALF].map((v) => E.slice(0, -1).map((a, k) => { const b = E[k + 1], p = at(a, v), q = at(b, v); return (q[0] - p[0]) * (a.T[0] + b.T[0]) + (q[1] - p[1]) * (a.T[1] + b.T[1]) > 0; }));
  const start = E.findIndex((e) => e.i >= lo), stop = E.length - 1 - [...E].reverse().findIndex((e) => e.i <= hi), cuts = [];
  for (let a = start, b; a < stop; a = b) { let sum = 0; b = a; while (b < stop && (b === a || (sum < FINE[fine][0] && seen[0][b] === seen[0][a] && seen[1][b] === seen[1][a]))) { sum += apart(E[b], E[b + 1]); b++; } const m = E[(a + b) >> 1]; cuts.push({ a, b, m, deep: w.depth(m.p) }); }
  return cuts.map(({ a, b, m, deep }, c) => {
    // a run reaches a little way under the neighbor that is painted over it, so no gap shows between them
    const under = (k, edge) => (cuts[k] ? cuts[k].deep < deep : edge), from = Math.max(0, a - under(c - 1, true)), to = Math.min(E.length - 1, b + under(c + 1, true)), q = E.slice(from, to + 1);
    const rail = (v) => q.map((e) => at(e, v)), L = rail(-HALF), R = rail(HALF).reverse(), fills = [], n = Math.min(7, b - a + 1), mark = range(n, (k) => E[Math.round(lerp(a, b, k / (n - 1)))]);
    // the light along one band, blended from point to point
    const light = (T, v) => { const cs = Math.cos(v), sn = Math.sin(v), col = mark.map((e) => T(blend(e.f, e.s, cs, sn), dim(e.i))); if (col.every((c) => c === col[0])) return col[0]; const p = at(mark[0], v), z = at(mark[n - 1], v), dx = z[0] - p[0], dy = z[1] - p[1], l2 = dx * dx + dy * dy || 1; let last = 0; return { p, z, stops: mark.map((e, k) => { const m = at(e, v); last = k === n - 1 ? 1 : clamp(Math.max(last, ((m[0] - p[0]) * dx + (m[1] - p[1]) * dy) / l2)); return [last, col[k]]; }) }; };
    const edge = (j) => -HALF + wide * Math.min(bands, j); // each band also lies under the next one, so no seam shows
    const A = q[0], Z = q.at(-1); for (let j = 0; j < bands; j++) fills.push([[...(j ? rail(edge(j)) : L), at(Z, edge(j + 1)), ...(j + 2 < bands ? rail(edge(j + 2)).reverse() : R), at(A, edge(j + 1))], light(tone, edge(j + 0.5))]);
    if (cover) {
      let was = null; const way = q.map((e) => { const n = paint(e.i); let v = Math.atan2(dot(n, e.s), dot(n, e.f)); if (was != null) v += TAU * Math.round((was - v) / TAU); return (was = v); });
      for (const lap of range(9, (i) => (i - 4) * TAU)) for (let j = 0; j < bands; j++) { const lim = (v, z) => clamp(v + lap, edge(j), edge(z)), inside = way.some((v) => v + lap + side > edge(j) && v + lap - side < edge(j + 1)); if (inside) fills.push([[...q.map((e, k) => at(e, lim(way[k] - side, j + 2))), at(Z, clamp(edge(j + 1), lim(way.at(-1) - side, j + 2), lim(way.at(-1) + side, j + 2))), ...q.map((e, k) => at(e, lim(way[k] + side, j + 2))).reverse(), at(A, clamp(edge(j + 1), lim(way[0] - side, j + 2), lim(way[0] + side, j + 2)))], light(cover, edge(j + 0.5))]); }
    }
    const lines = [-HALF, HALF].flatMap((v, k) => { const out = []; let on = null; for (let j = from; j < to; j++) if (seen[k][j]) { if (!on) out.push((on = [at(E[j], v)])); on.push(at(E[j + 1], v)); } else on = null; return out; });
    const caps = ends ? [[0, a === 0, -1], [E.length - 1, b === E.length - 1, 1]].filter((c) => c[1]).map(([i, , k]) => { const e = E[i], open = dot(e.t, eye) * k > 0, arc = range(open ? 25 : 13, (j) => { const v = (j / 24) * TAU, c = r * Math.sin(v), s = r * Math.cos(v); return [e.c[0] + c * e.F[0] + s * e.S[0], e.c[1] + c * e.F[1] + s * e.S[1]]; }); return [arc, open && tone(e.t.map((v) => v * k), dim(e.i) + 0.06)]; }) : [];
    const xs = [...L, ...R].map((p) => p[0]), ys = [...L, ...R].map((p) => p[1]); return { mid: m.p, fills, lines, caps, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
}
/** Lay the runs down with their origin at a place in space. Runs off the page are left out, and the rest sort by depth, so turns pass over and under each other. */
export function lay(w, look, runs, at, { layer = 0, view, pen = 1.3 } = {}) {
  const { g } = w, o = w.p(at);
  for (const { mid, fills, lines, caps, box } of runs) {
    if (view && (box[0] + o[0] > view[2] || box[2] + o[0] < view[0] || box[1] + o[1] > view[3] || box[3] + o[1] < view[1])) continue;
    w.paint(add3(mid, at), () => g.with({ at: o }, () => { for (const [p, f] of fills) g.poly(p, { fill: typeof f === "string" ? f : (f.paint ??= g.linear(f.p, f.z, f.stops)) }); if (lines.length) g.line(lines, { stroke: look.edge, width: pen }); for (const [arc, f] of caps) { if (f) g.poly(arc, { fill: f }); g.line(arc, { stroke: look.edge, width: pen }); } }), { layer });
  }
}
const kept = new Map();
/** Work out runs once and use them again while nothing about them changes. */
export const keep = (key, make) => { let v = kept.get(key); if (!v) { if (kept.size > 90) kept.clear(); kept.set(key, (v = make())); } return v; };

// ---- The copper coil. Every turn slopes gently, except where it has been pulled straight. Its length and its number of turns never change, and neither end is allowed to turn
export const RW = 21, THICK = 11.5;                       // radius of the coil, radius of the wire
const LONG = 5, LEAD = 0.45, STEP = 60, FLAT = 0.1782;    // turns, the part of a turn that leads down from the beam, points in a turn, slope of a closed coil
let START = 0; const memo = {};
/** The wire's path from the beam down. pull: 0 is a closed coil, 1 is pulled out. a: which way the outside of the coil faces, and so the paint. */
export function copper(pull) {
  if (memo.k === pull) return memo.v; const from = lerp(LONG + 0.05, 1.5, smooth(pull)), out = []; let z = 1;
  for (let i = 0; i <= (LONG + LEAD) * STEP; i++) { const u = i / STEP - LEAD, up = u < 0 ? lerp(HALF, FLAT, smooth((u + LEAD) / LEAD)) : lerp(FLAT, HALF, phase(u, from, from + 1)), a = START + TAU * u, rho = RW * Math.cos(up); out.push({ p: [rho * Math.cos(a), rho * Math.sin(a), z], a }); z -= (Math.sin(up) * TAU * RW) / STEP; }
  memo.k = pull; memo.v = out; return out;
}
START = -0.5 - TAU * LONG; memo.k = -1;                    // the closed coil ends at the right, where the hand can take it
const FRONT = -1.36, facing = copper(1).filter((c) => c.a % TAU > FRONT - 0.053 && c.a % TAU <= FRONT + 0.053); memo.k = -1; // the way that faces the reader
/** Where the straight wire's paint faces the reader, about halfway down. The page looks closer here. */
export const SPOT = facing.at(-2).p[2];

/** The copper wire hanging at x. sliced: 0 is whole wire, 1 is a stack of coins with gaps between them. */
export function copperWire(w, look, x, { pull, sliced, env }) {
  const q = copper(pull), layer = 7, pts = q.map((c) => c.p), fine = near(THICK, env), view = env.view, reach = (COINS / 2) * PITCH;
  if (w.p([x - RW - THICK, 0, 0])[0] > view[2]) return add3([x, 0, 0], pts.at(-1)); // off the page, so nothing to draw
  const o = { r: THICK, color: look.bronze, coat: look.cream, fine, bands: fine > 3 ? 32 : undefined, side: SIDE, paint: (i) => { const v = START + TAU * (i / STEP - LEAD); return [Math.cos(v), Math.sin(v), 0]; }, dim: (i) => { const p = pts[Math.round(i)]; return 0.2 * clamp(-(w.eye[0] * p[0] + w.eye[1] * p[1]) / RW); } };
  const part = (lo, hi) => lay(w, look, wire(w, look, pts, { ...o, lo, hi }), [x, 0, 0], { layer, view, pen: 1.4 });
  if (sliced > 0.001) { part(0, q.findIndex((c) => c.p[2] < SPOT + reach)); part(q.findIndex((c) => c.p[2] < SPOT - reach), q.length - 1); coins(w, look, x, sliced, o, layer, view); } else part(0, q.length - 1);
  w.cylinder({ at: [x, 0, -26], r: 17, h: 26, n: 48, color: look.iron, layer: layer + 0.1 });
  return add3([x, 0, 0], pts.at(-1));
}

// ---- The coins
const COINS = 15, PITCH = 10.5, GAP = 5.2, SIDE = 0.62, BONDS = 13, ATOM = 1.05; // how many, from one to the next, the open gap, half the width of the stripe in radians, atoms around each coin and their size
/** Each coin is turned past the one above by its own share of the twist: one radian for every RW of wire. */
function coins(w, look, x, sliced, o, layer, view) {
  const { g } = w, turn = (i) => FRONT + (i * PITCH) / RW, at = (rho, a, z) => [x + rho * Math.cos(a), rho * Math.sin(a), z];
  range(COINS, (k) => {
    const i = (COINS - 1) / 2 - k, mid = SPOT - i * PITCH, half = (PITCH - GAP * sliced) / 2, top = mid + half, L = layer + 0.2 + k * 0.1, own = (1 - sliced) * half, y = w.p([x, 0, mid])[1]; if (y > view[3] + 14 || y < view[1] - 14) return;
    lay(w, look, wire(w, look, [[0, 0, half], [0, 0, 0], [0, 0, -half]], { ...o, bands: 34, ends: false, dim: () => 0, paint: (j) => { const a = turn(i) + ((j - 1) * own) / RW; return [Math.cos(a), Math.sin(a), 0]; } }), [x, 0, mid], { layer: L, pen: 1.4 });
    const rim = range(64, (j) => w.p(at(THICK, (j / 64) * TAU, top))), foot = range(33, (j) => w.p(at(THICK, FRONT - HALF + (j / 32) * Math.PI, mid - half)));
    w.paint([x, 0, top], () => { g.poly(rim, { fill: g.linear(w.p([x, 0, top]), w.p(at(THICK, FRONT, top)), [[0, shade(look.bronze, -0.34)], [0.45, shade(look.bronze, -0.08)], [1, shade(look.bronze, 0.14)]]), stroke: look.edge, width: 1.3 }).line(foot, { stroke: look.edge, width: 1.4 }); }, { layer: L + 0.02 });
    if (k < COINS - 1) w.paint([x, 0, top], () => { const rho = THICK * 0.86, up = top + GAP * sliced, all = range(BONDS, (j) => (j * TAU) / BONDS).map((c) => [at(rho, turn(i) + c, top + ATOM * 0.7), at(rho, turn(i - 1) + c, up - ATOM * 0.7)]).sort((p, q) => w.depth(q[0]) - w.depth(p[0]));
      for (const [p, q] of all) { const e = [w.p(p), w.p(q)]; g.line(e, { stroke: look.edge, thick: 0.95 + 2.6 * g.px }).line(e, { stroke: look.push, thick: 0.95 }); for (const c of e) g.circle(c, ATOM, { fill: g.radial(c, ATOM, [[0, shade(look.iron, 0.5)], [0.5, look.iron], [1, shade(look.iron, -0.4)]], [c[0] - 0.4, c[1] - 0.45]), stroke: look.edge, width: 1.1 }); } }, { layer: L + 0.04 });
  });
}
