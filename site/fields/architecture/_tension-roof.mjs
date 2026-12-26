// The model for tension-roof.mjs: a cloth between four masts, on a round stone base. 100 units are 1 meter.
//
// Plan: the high corners are at [R, 0] and [-R, 0], the low ones at [0, R] and [0, -R]. z = MID + h (x x - y y) / (R R) is flat for h = 0 and a saddle
// for h > 0. With the same pull in every direction that saddle is in balance everywhere, and so is an edge cable that runs along a circle.
import { add, clamp, dist, hash, lerp, phase, range, solve, spread, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { force, person } from "./parts.mjs";

export const R = 700, MID = 430, RISE = 240, BASE = 1230, PULL = 0.3, STIFF = 40; // PULL: tons on each meter of tight cloth. STIFF: tons per meter that would double its length
const SIDE = R * Math.SQRT2, BOW = SIDE * 0.1, RHO = (SIDE * SIDE) / (8 * BOW) + BOW / 2, D = (R / Math.SQRT2 - BOW + RHO) / Math.SQRT2, TH = Math.asin(SIDE / 2 / RHO);
export const CORNERS = [[R, 0], [0, R], [-R, 0], [0, -R]], OUT = [420, 220, 420, 220], IN = [110, 30, 110, 30]; // how far out each cable is tied down, how far in each mast stands

// ---- Seeing ----------------------------------------------------------------------------------------------------------------------
/** A view from the side: yaw turns the model, pitch lifts the eye (degrees). at([x, y, z]) is a page point, far(p) grows away from you. */
export function eye(yaw, pitch) {
  const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(b), sp = Math.sin(b);
  return { at: ([x, y, z = 0]) => [x * ca - y * sa, -z * cp - (x * sa + y * ca) * sp], far: ([x, y, z = 0]) => (x * sa + y * ca) * cp - z * sp, back: (p) => p[0] * sa + p[1] * ca, turn: ([x, y, z]) => [x * ca - y * sa, x * sa + y * ca, z], home: ([x, y]) => [x * ca + y * sa, -x * sa + y * ca], sa, ca, cp, sp };
}

// ---- The cloth -------------------------------------------------------------------------------------------------------------------
/** Where the edge is: half the width of the cloth on the line y (or x). */
export const half = (y) => { const q = Math.abs(y); return q >= R ? 0 : D - Math.sqrt(RHO * RHO - (q - D) ** 2); };
const edge = (k) => { const [a, b] = [CORNERS[k], CORNERS[(k + 1) % 4]], d = unit(add(a, b)), e = unit([b[0] - a[0], b[1] - a[1]]), c = [d[0] * D * Math.SQRT2, d[1] * D * Math.SQRT2]; return (t) => { const q = (2 * t - 1) * TH; return add(add(c, d, -RHO * Math.cos(q)), e, RHO * Math.sin(q)); }; };
export const EDGES = range(4, edge), hub = [[D, D], [-D, D], [-D, -D], [D, -D]], own = (p) => hub.reduce((m, c) => m * Math.max(0, dist(p, c) - RHO), 1), whole = own([0, 0]);
/** 1 in the middle of the cloth, 0 along the edge. */
export const slack = (p) => Math.sqrt(own(p) / whole);
const N = 28, PLAN = range(N + 1, (i) => range(N + 1, (j) => { const u = i / N, v = j / N, [a, b, c, d] = CORNERS, A = EDGES[0](u), B = EDGES[2](1 - u), L = EDGES[3](1 - v), Q = EDGES[1](v); return [0, 1].map((n) => (1 - v) * A[n] + v * B[n] + (1 - u) * L[n] + u * Q[n] - ((1 - u) * (1 - v) * a[n] + u * (1 - v) * b[n] + u * v * c[n] + (1 - u) * v * d[n])); }));
const SOFT = PLAN.map((r) => r.map(slack));

/** How far the middle moves, in units, when p tons press on each square meter, and the pull of the two sets of threads in tons per meter.
 *  A flat cloth has to stretch into a bowl first. On a saddle one set tightens at once and the other lets go. */
export function gives(h, p) {
  const q = Math.abs(p), k = (2 * h) / 100 / 49, a = SIDE / 100, wave = (Math.PI / a) ** 2, bowl = (w) => STIFF * 2.467 * (w / a) ** 2, back = (w) => { const d = STIFF * k * 0.64 * w; return wave * w * (2 * PULL + 2 * bowl(w)) + k * (Math.min(d, PULL + bowl(w)) + d); };
  const w = q < 1e-6 ? 0 : solve((x) => back(x) - q, 0, 3, 34), d = STIFF * k * 0.64 * w, s = Math.sign(p);
  return { w: -s * w * 100, hang: Math.max(0, PULL + bowl(w) + s * d), arch: Math.max(0, PULL + bowl(w) - s * d) };
}
/** The height of the cloth over plan point p. o: { h, w: how far the middle has moved, flap, t } */
export const height = ([x, y], o, k = slack([x, y])) => MID + (o.h * (x * x - y * y)) / (R * R) + k * ((o.w ?? 0) + (o.flap ? o.flap * (Math.sin(x * 0.0105 + y * 0.004 - o.t * 5.2) + 0.55 * Math.sin(x * 0.017 - y * 0.008 - o.t * 8.1 + 1)) : 0));
/** One thread as points in space: along "x" from high corner to high corner at y = c, or along "y" at x = c. */
export const thread = (axis, c, o, n = 26) => { const b = half(c); return range(n + 1, (i) => { const q = lerp(-b, b, i / n), p = axis === "x" ? [q, c] : [c, q]; return [...p, height(p, o)]; }); };
export const rim = (k, o, n = 28) => range(n + 1, (i) => { const p = EDGES[k](i / n); return [...p, height(p, o, 0)]; });

// ---- What holds the corners ------------------------------------------------------------------------------------------------------
/** Corner k: top and foot of its mast, where its cable is tied down, and the tons in the edge cables, the mast (push) and the cable (pull). */
export function corner(k, h) {
  const [cx, cy] = CORNERS[k], u = [cx / R, cy / R], z = MID + (k % 2 ? -h : h), spot = (r, q) => [u[0] * r, u[1] * r, q], along = PULL * (RHO / 100), a = Math.PI / 4 - TH, slope = ((k % 2 ? -2 : 2) * h) / R, l = Math.hypot(1, slope);
  const F = 2 * along * Math.cos(a), f = [-F / l, (-F * slope) / l], m = unit([IN[k], z]), c = unit([OUT[k], -z]), det = m[0] * c[1] - m[1] * c[0], push = (-f[0] * c[1] + f[1] * c[0]) / det, pull = (-m[0] * f[1] + m[1] * f[0]) / det;
  return { top: spot(R, z), foot: spot(R - IN[k], 0), tie: spot(R + OUT[k], 0), along, push, pull };
}

// ---- Drawing ---------------------------------------------------------------------------------------------------------------------
const disc = (V, r, z) => range(97, (i) => V.at([r * Math.cos((i / 96) * 2 * Math.PI), r * Math.sin((i / 96) * 2 * Math.PI), z]));
/** The round base, its paving, and the shadow of the cloth on it. */
export function base(g, look, V, o) {
  const top = disc(V, BASE, 0), low = 70, view = g.env.view; g.shadow([60, BASE * V.sp * 0.25 + low * V.cp + 30], BASE * 1.12, BASE * V.sp * 0.98 + 30, 0.3); if (view[3] < -900) return;
  const side = look.slate, x = BASE, rock = shade(look.slate, 0.12);
  if (V.sp > 0) {
    g.poly([...range(49, (i) => [x * Math.cos((i / 48) * Math.PI), x * V.sp * Math.sin((i / 48) * Math.PI)]), ...range(49, (i) => [-x * Math.cos((i / 48) * Math.PI), x * V.sp * Math.sin((i / 48) * Math.PI) + low * V.cp])], { fill: g.linear([-x, 0], [x, 0], [[0, shade(side, -0.2)], [0.3, shade(side, -0.05)], [1, shade(side, -0.5)]]), stroke: look.edge, width: 1.1 });
    g.poly(top, { fill: rock, stroke: look.edge, width: 1.1 });
    g.with({ clip: top }, () => {
      const lines = []; for (const r of [250, 500, 750, 1000]) lines.push(disc(V, r, 0)); const n = [12, 24, 36, 48, 60]; n.forEach((m, j) => { for (let i = 0; i < m; i++) { const a = ((i + (j % 2) / 2) / m) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), r0 = j * 250, r1 = Math.min(BASE, r0 + 250); lines.push([V.at([c * r0, s * r0, 0]), V.at([c * r1, s * r1, 0])]); } });
      g.line(lines, { stroke: shade(rock, -0.28), width: 0.8, alpha: 0.5 });
      const cast = (p) => { const z = p[2], q = V.home([0.42 * z, 0.3 * z]); return V.at([p[0] + q[0], p[1] + q[1], 0]); }, dark = alpha(look.shadow, 0.34);
      if (o.shade > 0) g.with({ alpha: o.shade }, () => g.poly(range(4, (k) => rim(k, o).slice(0, -1)).flat().map(cast), { fill: dark }));
      for (const k of range(4)) { const c = corner(k, o.h); g.line([[cast(c.foot), cast(c.top)]], { stroke: dark, thick: 16, cap: "butt" }).line([[V.at(c.tie), cast(c.top)]], { stroke: dark, thick: 6, cap: "butt" }); }
    });
  } else g.poly([[-x, 0], [x, 0], [x, low], [-x, low]], { fill: side, stroke: look.edge, width: 1.1 });
}
/** Mast, cable and iron of corner k. */
export function mast(g, look, V, k, h) {
  const c = corner(k, h), a = V.at(c.foot), b = V.at(c.top), e = V.at(c.tie), u = unit([b[0] - a[0], b[1] - a[1]]), n = [-u[1], u[0]], q = [add(a, n, 15), add(b, n, 9), add(b, n, -9), add(a, n, -15)], top = add(b, u, 14), wood = look.timber, foot = (p, r) => g.ellipse(add(p, [0, 5]), r, r * Math.max(0.12, V.sp), { fill: shade(look.iron, -0.3) }).ellipse(p, r, r * Math.max(0.12, V.sp), { fill: look.iron, stroke: look.edge, width: 1 });
  foot(e, 26); g.line([e, b], { stroke: look.edge, thick: 9 + 1.6 * g.px }).line([e, b], { stroke: look.iron, thick: 9 }).line([add(e, [-2, -1]), add(b, [-2, -1])], { stroke: shade(look.iron, 0.5), thick: 2.4 });
  foot(a, 34); g.poly(q, { fill: g.linear(add(a, n, 15), add(a, n, -15), [[0, shade(wood, -0.35)], [0.6, shade(wood, 0.12)], [1, shade(wood, -0.1)]]), stroke: look.edge, width: 1.1 }).line([add(b, u, -20), top], { stroke: look.edge, thick: 25 + 2 * g.px, cap: "butt" }).line([add(b, u, -20), top], { stroke: look.iron, thick: 25, cap: "butt" });
}
/** Is point p of the cloth hidden from you by another part of it? This follows the line of sight from p toward your eye, and looks whether it goes through the cloth. */
function hidden(V, o, p) {
  const rise = V.sp / V.cp; let side = 0;
  for (let s = 14; s < 1500; s += 34) {
    const x = p[0] - s * V.sa, y = p[1] - s * V.ca; if (Math.abs(x) + Math.abs(y) > R) return false;
    const w = own([x, y]); if (w <= 0) { side = 0; continue; } // it has passed over or under the edge
    const d = p[2] + s * rise - height([x, y], o, Math.sqrt(w / whole)); if (Math.abs(d) < 3) continue;
    if (side && Math.sign(d) !== side) return true; side = Math.sign(d);
  }
  return false;
}
/** The parts of a line on the cloth that you can see, as lists of page points. curve(u) is its point in space, for u from 0 to 1. */
function seen(V, o, curve, n) {
  const out = []; let last = null;
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = curve(u), h = hidden(V, o, p);
    if (last && h !== last[1]) { let [a, b] = [last[0], u]; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (hidden(V, o, curve(m)) === last[1]) a = m; else b = m; } if (h) out.at(-1).push(V.at(curve(a))); else out.push([V.at(curve(b))]); }
    if (!h) { if (!last) out.push([]); out.at(-1).push(V.at(p)); } last = [u, h];
  }
  return out.filter((l) => l.length > 1);
}
/** A point p of the edge, as you see it: where wind blows the cloth up in front of the edge, the outline runs over the top of that swelling. */
function brow(V, o, p) {
  const rise = V.sp / V.cp; let top = 0;
  for (let s = 5; s < 300; s += 11) {
    const x = p[0] - s * V.sa, y = p[1] - s * V.ca, w = own([x, y]); if (w <= 0) return p; // you see this edge from below
    const e = height([x, y], o, Math.sqrt(w / whole)) - p[2] - s * rise; if (e < 0) return [p[0], p[1], p[2] + top]; top = Math.max(top, e);
  }
  return p;
}
/** The cloth. o: { h, w, flap, t, ghost, hang, arch: 0-1 how much of each set of threads shows its pull, tons: [hang, arch], wide } */
export function cloth(g, look, V, o) {
  const P = PLAN.map((r, i) => r.map((p, j) => [...p, height(p, o, SOFT[i][j])])), Q = P.map((r) => r.map(V.at)), items = [], light = unit3([-0.5, -0.45, 0.85]), ghost = o.ghost ?? 0, lin = mix(look.linen, look.ground, ghost * 0.6), v = g.env.view, line = mix(look.edge, look.ground, ghost * 0.5), under = mix(mix(look.linen, look.timber, 0.42), look.ground, ghost * 0.6), thin = Math.max(0, 1 - ghost);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const q = Q[i][j]; if (q[0] < v[0] - 60 || q[0] > v[2] + 60 || q[1] < v[1] - 60 || q[1] > v[3] + 60) continue;
    const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1], m = V.turn(cross(sub3(c, a), sub3(d, b))), n = unit3(m[2] < 0 ? m.map((v) => -v) : m), up = n[2] * V.sp - n[1] * V.cp > 0, k = n[0] * light[0] + n[1] * light[1] + n[2] * light[2];
    items.push([V.back([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]), [q, Q[i + 1][j], Q[i + 1][j + 1], Q[i][j + 1]], up ? shade(lin, lerp(-0.4, 0.1, clamp((k - 0.35) / 0.65)) * thin) : shade(under, lerp(0.05, -0.3, clamp((k - 0.3) / 0.7)) * thin)]);
  }
  items.sort((a, b) => b[0] - a[0]); for (const [, q, c] of items) g.poly(q, { fill: c, stroke: c, width: 0.9 });
  const turned = ([a, b, c, d]) => ((c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0]) < 0 ? [d, c, b, a] : [a, b, c, d]);
  const show = { x: o.hang ?? 0, y: o.arch ?? 0 }, blue = show.x + show.y > 0, all = (fn) => (blue ? g.with({ clip: items.map((i) => turned(i[1])) }, fn) : fn()); // blue threads run on a little, and are cut off by the edge of the cloth
  const cuts = range(13, (i) => (i - 6) * 100), along = (axis, c) => { const b = half(c) + (blue ? 12 : 0); return (u) => { const q = lerp(-b, b, u), p = axis === "x" ? [q, c] : [c, q]; return [...p, height(p, o)]; }; };
  const runs = {}; for (const axis of ["x", "y"]) runs[axis] = cuts.map((c) => seen(V, o, along(axis, c), 22));
  all(() => {
    g.line([...runs.x, ...runs.y].flat(), { stroke: shade(lin, -0.34), width: 0.9, alpha: 0.75 * thin + 0.25 });
    for (const [axis, tons] of [["x", o.tons?.[0] ?? PULL], ["y", o.tons?.[1] ?? PULL]]) if (show[axis] > 0) cuts.forEach((c, i) => { const a = clamp(show[axis] * 2.2 - Math.abs(c) / 600); for (const q of runs[axis][i]) force(g, look, q, { tons: tons * (o.wide ?? 8), pull: true, marks: false, alpha: a, min: 0.4 }); });
  });
  // where the cloth folds out of sight, draw its outline
  const face = P.map((r, i) => r.map((p, j) => { const n = cross(sub3(P[Math.min(N, i + 1)][j], P[Math.max(0, i - 1)][j]), sub3(r[Math.min(N, j + 1)], r[Math.max(0, j - 1)])); return Math.sign(n[2] || 1) * (n[2] * V.sp - (n[0] * V.sa + n[1] * V.ca) * V.cp); })), folds = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], hit = []; q.forEach(([a, b], n) => { const [c, d] = q[(n + 1) % 4], f = face[a][b], e = face[c][d]; if (f > 0 !== e > 0) hit.push(P[a][b].map((x, k) => lerp(x, P[c][d][k], f / (f - e)))); });
    if (hit.length === 2 && !hidden(V, o, hit[0].map((x, k) => (x + hit[1][k]) / 2))) folds.push(hit.map(V.at));
  }
  g.line(folds, { stroke: line, thick: 4.6, cap: "round" }).line(range(4).flatMap((k) => seen(V, o, (u) => { const p = EDGES[k](u); return brow(V, o, [...p, height(p, o, 0)]); }, N)), { stroke: line, thick: 6, cap: "butt", join: "round" });
}
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit3 = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/** The weave around the middle of the cloth, at the true curve of the roof. to: how far it has come in. Two threads are picked out in blue. */
export function weave(g, look, V, o, to) {
  const n = 17, gap = 13, z = (x, y) => MID + (o.h * (x * x - y * y)) / (R * R), v = g.env.view, near = g.env.tall ? 1 : 1 - phase(g.px, 0.155, 0.195), fine = near > 0, round = fine ? 20 : 12, sets = [[], [], [], []], ends = [[], [], [], []], fibers = [[], [], [], []], lit = [[], [], [], []];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const ax = (((i + j) % 2) + 2) % 2, x = i * gap, y = j * gap, c = V.at([x, y, z(x, y)]); if (c[0] < v[0] - 20 || c[0] > v[2] + 20 || c[1] < v[1] - 20 || c[1] > v[3] + 20) continue;
    const at = (a, b) => { const q = ax ? [x + b * gap, y + a * gap] : [x + a * gap, y + b * gap]; return V.at([...q, z(...q) + 2.2 * Math.cos(a * 2)]); }, k = ax + ((ax ? i : j) === 0 ? 2 : 0), long = 0.66, wide = 0.43;
    sets[k].push(range(round, (m) => { const t = ((m + 0.5) / round) * 2 * Math.PI, e = (q) => Math.sign(q) * Math.abs(q) ** 0.45; return at(long * e(Math.cos(t)), wide * e(Math.sin(t))); }));
    if (!fine) continue;
    for (const d of [-1, 1]) ends[k].push([at(d * 0.36, -wide * 0.98), at(d * 0.6, -wide * 0.86), at(d * 0.64, 0), at(d * 0.6, wide * 0.86), at(d * 0.36, wide * 0.98), at(d * 0.44, 0)]);
    for (const b of [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3]) fibers[k].push(range(7, (m) => { const a = lerp(-0.58, 0.58, m / 6); return at(a, b * (1 - 0.35 * a * a) + a * 0.1); }));
    lit[k].push(range(7, (m) => { const a = lerp(-0.34, 0.34, m / 6); return at(a, ax ? -0.16 : 0.16); }));
  }
  const tones = [shade(look.linen, -0.03), shade(look.linen, -0.15), look.pull, look.pull];
  g.with({ alpha: to }, () => {
    g.circle(V.at([0, 0, MID]), 900, { fill: shade(look.linen, -0.74) });
    for (const k of [0, 2, 1, 3]) if (sets[k].length) { const c = tones[k]; g.poly(sets[k], { fill: c, stroke: look.edge, width: 1 }).poly(ends[k], { fill: shade(c, -0.5), alpha: 0.32 * near }).line(lit[k], { stroke: shade(c, 0.6), thick: 3, alpha: 0.5 * near }).line(fibers[k], { stroke: shade(c, -0.45), width: 0.8, alpha: 0.5 * near }); }
  });
}
/** Rain. In a storm of 100 kilometers an hour a big drop is blown three meters along for every meter it falls. front: the rain between you and the roof. */
export function rain(g, look, t, a, front) {
  if (a <= 0) return; const { view: v, w, h, px, tall, thumb } = g.env, u = px * (thumb ? 0.42 : tall ? 0.62 : 1), big = tall ? 0 : clamp(1 - g.env.pos), // it stays clear of the words, and the title takes more room
    d = [0.951, 0.309], span = Math.hypot(w, h) * px * 1.25, mid = [(v[0] + v[2]) / 2, (v[1] + v[3]) / 2], bins = [[], [], [], []];
  for (let i = 0; i < (front ? 110 : 260); i++) {
    const s = front ? i + 500 : i, lane = (spread(s, 1) * span) / 2, run = (((hash(s, 2) + (t * (front ? 1400 : 1000) * u * lerp(0.8, 1.2, hash(s, 3))) / span) % 1) - 0.5) * span, p = [mid[0] + d[0] * run - d[1] * lane, mid[1] + d[1] * run + d[0] * lane];
    const low = p[0] < mid[0] ? big * 0.2 : 0, k = a * phase((p[1] - v[1]) / (v[3] - v[1]), 0.14 + low, 0.4 + low) * lerp(0.3, 1, hash(s, 5)); if (k > 0.04) bins[Math.min(3, Math.floor(k * 4))].push([p, add(p, d, lerp(50, front ? 260 : 170, hash(s, 4)) * u)]);
  }
  bins.forEach((b, j) => g.line(b, { stroke: look.soft, width: front ? 1.4 : 1, alpha: ((j + 1) / 4) * 0.6, cap: "butt" }));
}
/** Sheets of paper that the wind has pulled out of somebody's hand. */
export function papers(g, look, V, from, t, a) {
  if (a <= 0) return; const o = V.at([...from, 105]);
  range(8, (i) => { const u = (((i + 0.5) / 8 + t * 0.09) % 1) ** 1.15, r = i * 1.9 + t * (1.4 + hash(i, 21)), c = Math.cos(i * 2.3 + t * (1.9 + hash(i, 22))), k = [20, Math.abs(c) < 0.14 ? 2 : 14 * c]; g.with({ at: [o[0] + u * 1750, o[1] - 430 * u ** 0.7 - 70 * Math.sin(u * 9 + i * 0.8)], rot: r, alpha: a * phase(u, 0, 0.05) * (1 - phase(u, 0.88, 1)) }, () => g.poly([[-k[0], -k[1]], [0, -k[1] - 2.5], [k[0], -k[1]], [k[0], k[1]], [0, k[1] - 2.5], [-k[0], k[1]]], { fill: c > 0 ? look.linen : shade(look.linen, -0.14), stroke: look.edge, width: 0.9 })); });
}
/** People on the base, at true size. lean: how many degrees they lean into the wind. */
export const people = (g, look, V, list, lean = 0) => { for (const [x, y, coat, face, step = 0.1] of [...list].sort((a, b) => V.back(b) - V.back(a))) g.with({ at: V.at([x, y, 0]), rot: (-lean * Math.PI) / 180 }, () => person(g, look, [0, 0], { h: 170 * V.cp, coat, face, step })); };
