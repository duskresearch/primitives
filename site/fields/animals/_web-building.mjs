// The web of web-building.mjs while it is being built. 1 unit is 1 mm, and the middle of the web is at [0, 0].
// Every thread stands in one order of building. T is the moment in that order, from 1 to 10, so the same T always
// gives the same web, whichever way the reader scrolls. She only ever puts a foot on a thread that is there at that moment and within reach of that leg.
import { add, clamp, dist, hash, hit, lerp, P, part, polar, range, rad, smooth, spread, TAU, through, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { skin } from "./parts.mjs";
import { N, REACH, spider } from "./_spider-web.mjs";

// ================================================================ the branches and the points where thread is tied to them
const LEFT = through([[-250, 900], [-176, 480], [-146, 228], [-157, 108], [-160, 12], [-152, -84], [-161, -228], [-190, -480], [-250, -900]], 14), RIGHT = through([[141.6, 15.6], [149, -7], [155, -43], [162, -89], [176, -146], [206, -228], [300, -420], [560, -820]], 14);
const LOW = through([[-900, 380], [-460, 268], [-190, 214], [-90, 204], [20, 199], [120, 189], [220, 176], [360, 163], [560, 160], [900, 110]], 12);
const at = (L, v, k = 1) => { let b = 1; for (let i = 1; i < L.length; i++) if ((L[i][k] - v) * (L[i - 1][k] - v) <= 0) { b = i; break; } const [p, q] = [L[b - 1], L[b]]; return P(p, q, clamp((v - p[k]) / (q[k] - p[k] || 1))); };
export const B0 = at(LEFT, -152), B1 = at(RIGHT, -138), FOOT = at(LOW, -5, 0), GAP = dist(B0, B1);
// the spokes: three of them are the arms of the Y. Below the middle they stand closer together
const armR = Math.atan2(B1[1], B1[0]), armD = Math.atan2(FOOT[1], FOOT[0]), armL = Math.atan2(B0[1], B0[0]) + TAU;
const fan = (a, b, n, s) => { const w = range(n, (i) => 1 - 0.2 * Math.sin(lerp(a, b, (i + 0.5) / n)) + 0.07 * spread(i, s)), sum = w.reduce((x, y) => x + y, 0); let v = a; return w.map((k) => { const r = v; v += (k / sum) * (b - a); return r; }); };
export const ANG = [...fan(armR, armD, 11, 5), ...fan(armD, armL, 12, 9), ...fan(armL, armR + TAU, 5, 4)], DIR = ANG.map((a) => polar(1, a));
const md = (j) => ((j % N) + N) % N, KNOT = [[0, 128], [3, 128], [7, 146], [11, 152], [15, 148], [19, 134], [23, 130], [25, 118]], CORNER = KNOT.map(([j, r]) => polar(r, ANG[j]));
const BOW = CORNER.map((a, i) => { const b = CORNER[(i + 1) % 8]; return range(13, (k) => add(P(a, b, k / 12), [-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2], 0.3 * (k / 12) * (1 - k / 12))); });
export const ENDS = DIR.map((d, j) => { const c = KNOT.findIndex((q) => q[0] === j); return c >= 0 ? CORNER[c] : BOW.flatMap((r) => r.slice(1).map((b, i) => hit([0, 0], d, r[i], b))).filter(Boolean).sort((a, b) => a.t - b.t)[0].p; }), LEN = ENDS.map((p) => Math.hypot(...p));
const RIM = KNOT.map(([j], i) => range(md((KNOT[i + 1]?.[0] ?? N) - j) + 1, (k) => ENDS[md(j + k)])); // each spoke pulls a corner into the frame
const TIE = [B1, at(RIGHT, 2), at(LOW, 150, 0), FOOT, at(LEFT, 150), at(LEFT, 8), B0, null]; TIE[7] = (() => { const h = hit([0, 0], DIR[25], B0, B1); return h.p; })();

// ================================================================ the two spirals
const G = 4.2, LAPS = 21, IN = 29, round = (j) => Math.min(LEN[md(j)] - 5, range(5, (i) => LEN[md(j + i - 2)]).reduce((a, b) => a + b, 0) / 5 - 4);
const LOWER = (j) => ({ 6: 0.45, 15: 0.8, 16: 0.42 })[md(j)] ?? (md(j) > 6 && md(j) < 15 ? 1 : 0), START = (j) => round(j) - 4 * G * LOWER(j);
const row = (j, lap) => lerp(START(j), IN, lap / LAPS);
/** The sticky thread, knot by knot: four passes back and forth below the middle, where the frame is farthest out, and then around and around. */
export const STICKY = [[0, 16, 6], [1, 6, 15], [2, 15, 7], [3, 7, 14]].flatMap(([k, a, b]) => range(Math.abs(b - a) + 1, (i) => { const j = a + i * Math.sign(b - a); return { j, r: round(j) - k * G, way: Math.sign(b - a) }; })).concat(range(LAPS * N + 1, (i) => ({ j: 14 - i, r: row(14 - i, i / N), way: -1, lap: i / N })));
export const ALL = STICKY.length - 1, ZIG = ALL - LAPS * N;
const DRY = range(127, (i) => { const j = 16 - 126 + i; return { j, r: lerp(15, START(16) - 4.5, (i / 126) ** 0.94) * lerp(1, (START(j) - 4.5) / (START(16) - 4.5), i / 126) }; }), Q = DRY.length - 1;
for (const c of [...STICKY, ...DRY]) c.p = polar(c.r, ANG[md(c.j)]);
/** When each knot of the dry spiral is cut: as soon as the sticky thread comes by close to it. */
const CUT = DRY.map((d) => { const n = STICKY.findIndex((s, i) => i >= ZIG && md(s.j) === md(d.j) && s.r <= d.r + 3.4); return n < 0 ? ALL - 27 + md(14 - d.j) : n; });
/** How far ahead of her middle a front foot lands. A gap wider than this she can't cross without a thread to walk on. */
export const STEP = REACH[0][1] * Math.cos(rad(REACH[0][0])), WIDE = range(N, (j) => (j === N - 1 ? ANG[0] + TAU : ANG[j + 1]) - ANG[j]);
/** Straight from each spoke to the next, both at the distance d from the middle. */
export const gaps = (d) => range(N, (j) => { const a = polar(d, ANG[j]), b = polar(d, ANG[md(j + 1)]), wide = dist(a, b); return { a, b, wide, far: wide > STEP }; });
export const RAIL = md(WIDE.indexOf(Math.max(...WIDE)) + 1); // on the last screen she stands on this spoke, with the widest gap in front of her
/** Her 21 places on that spoke, 0 at the edge and 20 near the middle, as distances from the middle. In between it slides evenly. */
export const PLACES = 21, placeAt = (r) => row(RAIL, md(14 - RAIL) / N + r) - 5;
// The last screen reads four things and nothing else: how far she is from the middle now, the gaps there, how far she reaches (STEP), and whether the dry spiral is gone.
// The dashed steps, her body, her front feet, the red legs, the grip and the spoken sentence all come from these. She has arrived at her place before the grip and the buttons wake up, halfway through the move.
export const ARRIVED = 10.5, where = (s) => placeAt(s.place) * smooth(part(s.T, 10, ARRIVED)), isGone = (s) => s.bridge < 0.5, tooWide = (s) => gaps(where(s)).filter((k) => k.far).length;

// ================================================================ when each thread is there
const P9 = ZIG + 29.39;
const sticky = (T) => (T < 7.1 ? 0 : T < 9 ? lerp(0, P9, (T - 7.1) / 1.9) : lerp(P9, ALL, part(T, 9, 9.84))), dry = (T) => Q * part(T, 6.2, 6.98);
const LINE = range(N, (j) => (j === 11 ? 3.97 : j === 0 || j === 23 ? 3.9 : j > 23 ? (j > 25 ? 4.55 + (j - 26) * 0.03 : 4.2 + (25 - j) * 0.02) : j > 11 ? 4.26 + (22 - j) * 0.023 : j < 5 ? 4.62 + j * 0.035 : j === 5 ? 4.8 : 5.3 + (j - 6) * 0.045)); // the moment each spoke is begun
const EDGE = [4.58, 4.7, 5.32, 4.46, 4.38, 4.28, 4.17, 4.5], KNOTS = [3.9, 4.66, 5.34, 3.97, 4.42, 4.34, 3.9, 4.14];
const spoke = (j, T) => part(T, LINE[j], LINE[j] + (j === 5 ? 0.18 : 0.035)), edge = (i, T) => part(T, EDGE[i], EDGE[i] + 0.06), tie = (i, T) => part(T, KNOTS[i], KNOTS[i] + 0.05);

// ================================================================ threads that hang and swing
const LOOSE = Math.hypot(...B0) + Math.hypot(...B1);
/** A slack thread of length l between two points. */
export function hang(a, b, l, sway = 0, n = 56) {
  const d = dist(a, b), curve = (s) => range(n + 1, (i) => { const u = i / n; return add(P(a, b, u), [0, 4 * s * u * (1 - u) + sway * Math.sin(TAU * u)]); }), long = (L) => L.reduce((t, p, i) => (i ? t + dist(L[i - 1], p) : 0), 0);
  if (l <= d * 1.0002) return [a, b]; let lo = 0, hi = l; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; long(curve(m)) < l ? (lo = m) : (hi = m); } return curve(lo);
}
const OUT = 356, pull = (wind) => 0.003 ** (1 - wind); // how strong the breeze is, 1 for the one in the story
export const windFor = (p) => clamp(1 - Math.log(0.042 / Math.tan(clamp(Math.atan2(p[1] - B0[1], p[0] - B0[0]), 0.042, 1.45))) / Math.log(0.003));
/** The first thread, let out into the breeze. The air pulls it out of her and drags it sideways, and its weight pulls it down, so it hangs at the angle where the two agree. */
export function drift(T, wind, t) {
  const w = lerp(wind, 1, part(T, 2, 2.1)), l = (110 + (OUT - 110) * Math.min(1, w / 0.6) ** 1.8) * smooth(part(T, 1.08, 1.92)), dip = 0.42 * Math.sin(Math.PI * part(T, 1.08, 1.8)) ** 2, a = Math.atan(0.042 / pull(w)) + dip, d = polar(1, a);
  const C = w === 1 && !dip ? (l >= GAP ? { t: GAP, p: B1 } : null) : RIGHT.slice(1).map((q, i) => hit(B0, d, RIGHT[i], q)).filter((h) => h && h.t <= l)[0];
  if (C) { const slack = lerp(l, C.t, smooth(part(T, 2.02, 2.2))), k = Math.min(1, (slack - C.t) / 12); return { L: hang(B0, C.p, slack, 5 * k * Math.sin(t * 1.3)), tip: C.p, caught: true }; }
  const f = 9 * (1 - part(T, 1.7, 1.84) * (T < 2)) * Math.min(1, l / 200), n = [-d[1], d[0]];
  const L = range(41, (i) => { const u = i / 40; return add(add(B0, d, l * u), n, f * u * Math.sin(u * 9 - t * 2.4)); }); return { L, tip: L[40], caught: false };
}

// ================================================================ her way through it all. Each piece: from, to, where she is (u 0 to 1), the way she faces, and whether that point is her middle or her tail
const TAIL = 12.4, way = (pts) => (u) => { const l = pts.map((p, i) => (i ? dist(pts[i - 1], p) : 0)), sum = l.reduce((a, b) => a + b, 0); let w = u * sum; for (let i = 1; i < pts.length; i++) { if (w <= l[i] || i === pts.length - 1) return P(pts[i - 1], pts[i], clamp(l[i] ? w / l[i] : 0)); w -= l[i]; } };
const tour = (a, b, r) => range(25, (i) => { const j = lerp(a, b, i / 24), k = Math.floor(j), t0 = ANG[md(k)] + TAU * Math.floor(k / N), t1 = t0 + WIDE[md(k)]; return polar(r, lerp(t0, t1, j - k)); });
const knot = (L, x, d) => { const i = Math.min(L.length - 2, Math.floor(x)), u = x - i, p = P(L[i].p, L[i + 1].p, u); return add(p, unit(p), -d(u)); };
const facing = (p, s) => Math.atan2(p[0] * s, -p[1] * s), dip = (u) => 1 + 5.5 * Math.sin(Math.PI * u) ** 2; // out along each spoke to tie the thread, and back in to cross
const front = (x) => { const s = STICKY[Math.min(ALL, Math.floor(x))], p = knot(STICKY, Math.min(x, ALL), dip); return { p, h: facing(p, STICKY[Math.min(ALL, Math.floor(x) + 1)].way || s.way) }; };
// Twenty rows go in on one move of the page. The thread keeps its order, and she goes around once beside it instead of twenty times
const rowTo = (a, lap) => { const v = (((a - ANG[0]) % TAU) + TAU) % TAU; let j = 0; while (j < N - 1 && v > ANG[j + 1] - ANG[0]) j++; return lerp(row(j, lap), row(j + 1, lap), (v - ANG[j] + ANG[0]) / WIDE[j]); };
const calm = (() => { const c = front(P9).p, a0 = Math.atan2(c[1], c[0]), off = Math.hypot(...c) - rowTo(a0, (P9 - ZIG) / N); return (u) => { const a = a0 - 6.6 * u; return polar(rowTo(a, (lerp(P9, ALL, u) - ZIG) / N) + lerp(off, -5, smooth(u * 4)), a); }; })();
const WAY = [
  [1, 2.2, () => B0, Math.PI / 2, 1], [2.2, 3, way([B0, P(B0, B1, 0.8)])], [3, 3.1, way([P(B0, B1, 0.8), B1])], [3.1, 3.5, way([B1, B0])], [3.5, 3.72, way([B0, [0, 0]])], [3.72, 3.9, way([[0, 0], [FOOT[0], FOOT[1] - 17]]), Math.PI / 2],
  [3.9, 3.97, way([[FOOT[0], FOOT[1] - 17], add(FOOT, [TAIL, 0])]), 0], [3.97, 4.03, () => add(FOOT, [TAIL, 0]), 0], [4.03, 4.18, way([add(FOOT, [TAIL, 0]), FOOT, [0, 0]])], [4.18, 4.52, way([[0, 0], ...tour(25, 12, 48), [0, 0]])], [4.52, 4.78, way([[0, 0], ...tour(26, 32, 46)])], [4.78, 4.95, way([polar(46, ANG[4]), ENDS[4]])], [4.95, 4.975, way([ENDS[4], ENDS[5]]), Math.atan2(ENDS[5][1] - ENDS[4][1], ENDS[5][0] - ENDS[4][0]), 1], [4.975, 5.03, () => ENDS[5], Math.atan2(ENDS[5][1] - ENDS[4][1], ENDS[5][0] - ENDS[4][0]), 1],
  [5.03, 5.28, way([ENDS[5], polar(46, ANG[5])])], [5.28, 5.56, way([...tour(5, 11, 46), [0, 0]])], [5.56, 5.9, way([[0, 0], polar(82, ANG[RAIL])])], [5.9, 6.05, () => polar(82, ANG[RAIL]), ANG[RAIL] - Math.PI / 2], [6.05, 6.17, way([polar(82, ANG[RAIL]), [0, 0]])], [6.17, 6.2, way([[0, 0], DRY[0].p]), facing(DRY[0].p, 1), 1],
  [6.2, 6.98, (u) => knot(DRY, u * Q, (v) => 2.5 * Math.sin(Math.PI * v) ** 2), 1, 2], [6.98, 7.03, () => DRY[Q].p, 1, 2], [7.03, 7.1, way([DRY[Q].p, STICKY[0].p]), -1, 2], [7.1, 9, (u) => front(sticky(7.1 + 1.9 * u)).p, "row", 2], [9, 9.84, (u) => calm(u), undefined, 1], [9.84, 10, way([calm(1), [0, 0]]), Math.PI / 2],
];
/** Her way as a table: where she is, which way she faces and how many steps she has taken, at every moment. */
function walk(pieces, a, b, n) {
  const X = [], H = [], T = [], F = []; let h = null;
  for (let i = 0; i <= n; i++) {
    const t = lerp(a, b, i / n), w = pieces.find((q) => t <= q[1] + 1e-9) ?? pieces.at(-1), u = part(t, w[0], w[1]), p = w[2](u), q = w[2](Math.min(1, u + 0.02)), o = w[2](Math.max(0, u - 0.02));
    let f = w[4] === 2 ? (w[3] === "row" ? front(sticky(t)).h : facing(p, w[3])) : w[3] ?? Math.atan2(q[1] - o[1], q[0] - o[0]); if (h !== null) while (f - h > Math.PI) f -= TAU; if (h !== null) while (h - f > Math.PI) f += TAU; h = f; X.push(p); H.push(f); T.push(w[4] ? 1 : 0);
  }
  const soften = (L, k) => { for (let pass = 0; pass < 2; pass++) { const S = [0]; for (const v of L) S.push(S.at(-1) + v); L = L.map((_, i) => { const lo = Math.max(0, i - k), hi = Math.min(L.length, i + k + 1); return (S[hi] - S[lo]) / (hi - lo); }); } return L; };
  const h2 = soften(H, Math.round((n / (b - a)) * 0.012)), t2 = soften(T, Math.round((n / (b - a)) * 0.012)), M = X.map((p, i) => add(p, polar(TAIL * t2[i], h2[i]))); F.push(0);
  for (let i = 1; i <= n; i++) F.push(F[i - 1] + (dist(M[i], M[i - 1]) + 9 * Math.abs(h2[i] - h2[i - 1])) / 17);
  const find = (L, v) => { let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; L[m] <= v ? (lo = m) : (hi = m); } return lo + clamp((v - L[lo]) / (L[hi] - L[lo] || 1)); }, get = (L, x) => { const i = Math.min(n - 1, Math.floor(x)); return Array.isArray(L[i]) ? P(L[i], L[i + 1], x - i) : lerp(L[i], L[i + 1], x - i); }, pos = (t) => part(t, a, b) * n;
  return { body: (t) => ({ at: get(M, pos(t)), heading: get(h2, pos(t)) }), steps: (t) => get(F, pos(t)), when: (c) => lerp(a, b, find(F, c) / n) };
}
const STORY = walk(WAY, 1, 10, 5400);
export const POSTER = ZIG + 28 * 10 + md(14 - 21) + 0.55; // the first screen: this much of the sticky thread is in
const HOME = (() => { const f = front(POSTER), c = add(f.p, polar(TAIL, f.h)), out = polar(Math.hypot(...c) + 4, ANG[21]); return walk([[0, 0.06, () => f.p, f.h, 1], [0.06, 0.9, way([c, out, ENDS[21], CORNER[6], B0])], [0.9, 1, () => B0, Math.PI / 2, 1]], 0, 1, 900); })();
const SIDE = walk([[0, 6, way([[0, 0], polar(6, ANG[RAIL])]), Math.PI / 2], [6, 130, way([polar(6, ANG[RAIL]), polar(130, ANG[RAIL])]), ANG[RAIL] - Math.PI / 2]], 0, 130, 1300);

// ================================================================ where the feet go
const NEAR = [20, 18, 16, 20], close = (p, a, b) => { const e = [b[0] - a[0], b[1] - a[1]], u = clamp(((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2 || 1)); return [a[0] + e[0] * u, a[1] + e[1] * u]; };
/** The point on a thread where leg i can stand, or null when nothing is near enough: then the foot is in the air. W: what is there. */
function stand(i, b, W) {
  const [a, r] = REACH[i >> 1], want = polar(r, b.heading + rad(a) * (i % 2 ? 1 : -1), b.at), most = i < 2 ? STEP * 1.02 : r * 1.16; let best = NEAR[i >> 1], got = null;
  const test = (p, q, k, side = 0) => { let c = close(want, p, q); if (dist(c, b.at) > most + side) c = close(b.at, p, q); const d = dist(c, want) - side; if (d < best && dist(c, b.at) <= most + side) { best = d; got = { p: c, k }; } };
  for (const [k, L] of W.free) for (let m = 1; m < L.length; m++) test(L[m - 1], L[m], k);
  for (const L of [LEFT, RIGHT, LOW]) for (let m = 1; m < L.length; m++) if (Math.abs(L[m][0] - want[0]) + Math.abs(L[m][1] - want[1]) < 40) test(L[m - 1], L[m], -1);
  for (let j = 0; j < N; j++) if (W.spoke[j] > 0.98) test(polar(4, ANG[j]), ENDS[j], -1);
  for (let k = 0; k < 8; k++) { if (W.edge[k] > 0.98) for (let m = 1; m < RIM[k].length; m++) test(RIM[k][m - 1], RIM[k][m], -1); if (W.tie[k] > 0.98) test(CORNER[k], TIE[k], -1); }
  for (let m = 1; m <= W.dry; m++) if (W.sticky < CUT[m] && Math.abs(DRY[m].p[0] - want[0]) + Math.abs(DRY[m].p[1] - want[1]) < 50 && W.bridge > 0.5) test(DRY[m - 1].p, DRY[m].p, -1, i < 2 ? 3.5 : 0); // to the side her front legs reach a little farther
  return got;
}
/** What is there at the moment T of the story. */
export function web(T, wind = 1, t = 0) {
  const S = STORY.body(clamp(T, 1, 10)), free = []; let first = null, loose = null;
  if (T < 3.12) { const d = drift(T, wind, t); if (T < 2.2) { first = d; if (d.caught) free.push([0, d.L]); } else free.push([0, [B0, add(S.at, [0, 0]), B1]]); } else if (T < 10.9) free.push([0, [B0, B1]]);
  const tail = add(S.at, polar(-TAIL, S.heading));
  if (T > 3.1 && T < 3.5) { const e = P(tail, B0, smooth(part(T, 3.46, 3.5))); loose = hang(e, B1, Math.max(dist(B1, e), (dist(B1, e) * LOOSE) / GAP)); } else if (T >= 3.5 && T < 3.9) { const m = T < 3.72 ? S.at : [0, 0]; loose = [B0, ...hang(m, B1, LOOSE - dist(B0, m))]; }
  if (loose && T >= 3.48) free.push([1, loose]); if (T > 3.72 && T < 3.97) free.push([2, [[0, 0], tail]]);
  return { T, S, tail, first, loose, free, spoke: range(N, (j) => spoke(j, T)), edge: range(8, (i) => edge(i, T)), tie: range(8, (i) => tie(i, T)), dry: dry(T), sticky: sticky(T), bridge: 1, story: true, held: 1 - part(T, 9, 9.04) };
}
const FULL = { free: [[0, [B0, B1]]], spoke: Array(N).fill(1), edge: Array(8).fill(1), tie: Array(8).fill(1), dry: Q, T: 11 };
/** The web of the first screen, half built. k: 1 is all of it, 0 nothing: threads go in the reverse order, and the ones she walks away on go last. */
export const poster = (k) => ({ ...FULL, T: 9.5, sticky: POSTER * part(k, 0.55, 0.97), dry: Q * part(k, 0.4, 0.62), curl: part(k, 0.6, 0.9), spoke: range(N, (j) => part(k, 0.24 + 0.26 * (md(j - 21) / N), 0.34 + 0.26 * (md(j - 21) / N))), edge: range(8, (i) => part(k, 0.1 + 0.01 * i, 0.2 + 0.01 * i)), tie: range(8, (i) => part(k, i === 6 ? 0.03 : 0.06, i === 6 ? 0.1 : 0.14)), free: [[0, [B0, P(B0, B1, part(k, 0, 0.12))]]], bridge: 1 });
/** The web on the last screen: spokes, the first short rows below the middle, and the dry spiral or none. */
export const yours = (bridge) => ({ ...FULL, sticky: ZIG, bridge });
/** Where the reader takes hold: on her own spoke, just outside her, so that all her legs stay in view. */
const HOLD = 27; export const grip = (d) => polar(d + HOLD, ANG[RAIL]), gripped = (p) => p[0] * DIR[RAIL][0] + p[1] * DIR[RAIL][1] - HOLD;
const steps = (R, x, look) => { const c = R.steps(x); return range(8, (i) => { const off = (((i >> 1) + i) % 2) * 0.5 + 0.04, k = Math.floor(c - off), u = c - off - k, plant = (m) => { const n = m + off; return stand(i, R.body(R.when(n < 0 ? 0 : n + 0.65)), look(R.when(Math.max(0, n)))); }; return [plant(k - 1), plant(k), smooth(part(u, 0, 0.42)), i]; }); };
/** Her middle, the way she faces and her eight feet. air: which feet found no thread. */
export function pose(R, x, W, look, t) {
  const b = R.body(x), hung = (q, i) => { if (!q) { const [a, r] = REACH[i >> 1], s = i % 2 ? 1 : -1; return polar(r * (i < 2 ? 0.94 + 0.05 * Math.sin(t * 2.6 + i * 2) : 0.72), b.heading + rad(a) * s + (i < 2 ? 0.1 * Math.sin(t * 3.4 + i * 1.7) : 0), b.at); } const L = q.k >= 0 && W.free.find((f) => f[0] === q.k)?.[1]; if (!L) return q.p; let best = null; for (let m = 1; m < L.length; m++) { const c = close(q.p, L[m - 1], L[m]); if (!best || dist(c, q.p) < dist(best, q.p)) best = c; } return best; };
  const S = steps(R, x, look); return { ...b, feet: S.map(([a, c, v, i]) => P(hung(a, i), hung(c, i), v)), air: S.map(([a, c, v]) => lerp(a ? 0 : 1, c ? 0 : 1, v)) };
}
let memo = new Map(); const known = (T) => { const k = Math.round(T * 5400); if (!memo.has(k)) { if (memo.size > 60) memo = new Map(); memo.set(k, web(T)); } return memo.get(k); };
/** While she lays the sticky thread, the hind leg on the outside holds it. */
const holds = (B, W, v) => { if (v <= 0) return B; const tail = add(B.at, polar(-TAIL, B.heading)), a = STICKY[Math.floor(W.sticky)].p, d = dist(a, tail); B.feet[7] = P(B.feet[7], add(tail, unit([a[0] - tail[0], a[1] - tail[1]]), Math.min(5.5, d)), v); return B; };
export const inStory = (T, W, t) => holds(pose(STORY, clamp(T, 1, 10), W, known, t), W, part(W.sticky, ZIG + 1, ZIG + 4) * W.held);
export const goingHome = (k, W, t) => { const B = pose(HOME, 1 - k, W, (v) => poster(1 - v), t); W.tail = add(B.at, polar(-TAIL, B.heading)); W.held = part(k, 0.95, 1); return holds(B, W, W.held); };
/** Her two front feet on the last screen, d from the middle. A gap within her reach: both stand on the next spoke. A wider one: they stand on the dry spiral, one stepping at a time, or without it both hang short of the spoke. */
const AHEAD = md(RAIL - 1), ROAD = range(Q, (i) => (md(DRY[i].j) === AHEAD ? [DRY[i + 1].p, DRY[i].p] : null)).filter(Boolean); // the pieces of dry spiral in the gap in front of her, from the middle outward
function ahead(d, bridge, t) {
  const { a: to, b: from, wide } = gaps(d)[AHEAD], over = wide - STEP, e = unit([to[0] - from[0], to[1] - from[1]]), out = DIR[AHEAD];
  return [0, 1].map((i) => {
    const m = i ? 6 : -6, spoke = add(to, out, m); if (over <= 0) return spoke;
    if (!bridge) return P(spoke, add(add(from, e, STEP * (0.86 + 0.04 * Math.sin(t * 2.6 + i * 2))), out, m * (1 + 0.2 * Math.sin(t * 3.4 + i * 1.7))), part(over, 0, 0.15));
    const at = ROAD.map(([a, b]) => P(a, b, 17 / wide)), r = at.map((p) => Math.hypot(...p)), want = d + (i ? 5 : -5); let k = 0; while (k < r.length - 2 && r[k + 1] < want) k++;
    return P(spoke, P(at[k], at[k + 1], part((want - r[k]) / (r[k + 1] - r[k]), 0.48, 0.52)), i ? part(over, 0.5, 0.8) : part(over, 0, 0.3));
  });
}
export const onRail = (d, W, t) => {
  const [a, b] = [1, 0].map((bridge) => { if (W.bridge === 1 - bridge) return null; const B = pose(SIDE, d, { ...W, bridge }, () => ({ ...W, bridge }), t); ahead(d, bridge, t).forEach((p, i) => (B.feet[i] = P(B.feet[i], p, smooth(part(d, 10, 24))))); return B; });
  return !a ? b : !b ? a : { ...a, feet: a.feet.map((p, i) => P(b.feet[i], p, smooth(part(W.bridge, 0, 0.5)))) };
};

// ================================================================ drawing it
/** A bramble stem with leaves in threes, dark against the dawn and lit along its left side. leaves: [where along it, which side, length, how far it droops] */
function branch(g, look, L, k, wide, sun, view, leaves, thorns) {
  const c = mix(look.night, look.river, 0.3), dark = shade(look.night, -0.4), lit = mix(mix(c, look.bone, 0.3), look.ember, 0.25 + 0.55 * sun), S = skin(L, wide), O = { fill: c, stroke: dark, width: 1.2 };
  for (const [v, side, l, droop] of leaves) {
    const a = at(L, v, k); if (a[0] < view[0] - 60 || a[0] > view[2] + 60 || a[1] < view[1] - 60 || a[1] > view[3] + 60) continue; const dir = side > 0 ? droop : Math.PI - droop, mid = polar(l * 0.36, dir, a); g.line(through([a, polar(l * 0.2, dir - 0.16 * side, a), mid], 5), { stroke: dark, thick: 1.5 }).line(through([a, polar(l * 0.2, dir - 0.16 * side, a), mid], 5), { stroke: c, thick: 1 });
    for (const [by, size] of [[-1.08 * side, 0.64], [1.08 * side, 0.6], [0, 1]]) {
      const e = dir + by, tip = polar(l * size * 0.95, e, mid), n = polar(1, e + Math.PI / 2), w = l * 0.24 * size, half = (q) => range(17, (i) => { const u = i / 16; return add(P(mid, tip, u), n, q * (w * Math.sin(Math.PI * u ** 0.78) ** 0.85 + (i % 2 ? 0.5 : 0) * size)); }), up = n[0] * 0.6 + n[1] * 0.8 < 0 ? 1 : -1;
      g.poly([...half(1), ...half(-1).reverse()], O).poly([...half(up), ...range(17, (i) => P(tip, mid, i / 16))], { fill: mix(c, lit, 0.2 + 0.16 * sun) }).line([mid, tip], { stroke: dark, width: 1 }).line([0.3, 0.5, 0.7].flatMap((u) => [1, -1].map((q) => [P(mid, tip, u), add(P(mid, tip, u + 0.13), n, q * w * 0.78 * Math.sin(Math.PI * (u + 0.13) ** 0.78) ** 0.85)])), { stroke: dark, width: 0.7, alpha: 0.6 }).line(half(up), { stroke: lit, width: 1, alpha: 0.75 });
    }
  }
  for (const [v, s] of thorns) { const a = at(L, v, k), b = at(L, v + 5, k), o = add(at(L, v - 1, k), k ? [s * 6.5, 1] : [1, s * 6.5]); g.poly([a, o, b], { ...O, width: 0.9 }); }
  g.poly(S.outline, O).line(range(120, (i) => S.at(i / 119, -0.6)), { stroke: lit, width: 1.6, alpha: 0.85 });
}
/** Dawn: the light comes from the upper left, and grows with the story. */
export function dawn(g, look, sun, view, tall) {
  const [x0, y0, x1, y1] = view, w = x1 - x0, h = y1 - y0, c = [x0 - 0.06 * w, y0 - 0.1 * h], R = tall ? h * 0.8 : w * 0.82;
  const plum = mix(mix(look.carmine, look.night, 0.42), look.river, 0.12), q = lerp(0.62, 1, sun); g.rect(x0, y0, w, h, { fill: g.radial(c, R * q, [[0, mix(look.ember, look.honey, 0.5 * sun)], [0.24 * sun, mix(look.ember, look.honey, 0.16 * sun)], [lerp(0.2, 0.42, sun), alpha(mix(look.ember, plum, 0.62), 0.86)], [0.62, alpha(plum, 0.55)], [0.82, alpha(plum, 0.18)], [1, alpha(plum, 0)]]) });
  branch(g, look, LOW, 0, () => 2.7, sun, view, [[-60, 1, 26, 0.75], [322, 1, 28, 0.85], [92, 1, 24, 0.95]], [[-120, -1], [-24, 1], [46, -1], [170, 1], [260, -1]]);
  branch(g, look, LEFT, 1, () => 2.9, sun, view, [[-196, -1, 36, 0.2], [-104, -1, 34, -0.25], [-48, -1, 38, 0.25], [146, -1, 36, 0.1], [206, -1, 36, 0.4]], [[-170, -1], [-128, 1], [-64, -1], [-34, 1], [30, -1], [56, 1], [118, -1], [136, 1], [190, -1]]);
  branch(g, look, RIGHT, 1, (t) => 0.5 + 3 * t ** 0.5, sun, view, [[-52, 1, 34, 0.35], [-116, 1, 38, 0], [-190, 1, 38, 0.4]], [[-6, -1], [-30, 1], [-74, -1], [-94, 1], [-160, -1]]);
}
/** The steps from spoke to spoke at her distance from the middle, as dashes. The ones too wide for her are red. */
export function leaps(g, look, d, show, hot) { if (show <= 0) return; const L = (far) => gaps(d).filter((s) => s.far === far).map((s) => [s.a, s.b]); g.line(L(false), { stroke: look.bone, width: 1.5, dash: [3, 5], cap: "butt", alpha: 0.75 * show }).line(L(true), { stroke: look.bone, width: 5.4, dash: [10, 4], dashAt: 1, cap: "butt", alpha: 0.85 * show }).line(L(true), { stroke: hot, width: 3.4, dash: [8, 6], cap: "butt", alpha: show }); }
/** Everything she has spun so far. */
export function silk(g, look, W, { view, dew = 0, tall, veil = [0, 0], quick }) {
  const white = mix(look.bone, shade(look.bone, 0.6), 0.5), gold = mix(look.ground, look.honey, 0.25), m = lerp(1, 1.75, part(g.px, 0.2, 0.05)), T = W.T, story = W.story, inks = new Map(), ink = (c) => { if (veil[0] + veil[1] <= 0) return c; if (!inks.has(c)) inks.set(c, g.linear([view[0], 0], [view[2], 0], [[0, 0.05, 1], [0.29, 0.05, 1], [0.45, 1, 1], [0.54, 1, 1], [0.68, 1, 0.05], [1, 1, 0.05]].map(([x, l, r]) => [x, alpha(c, lerp(1, l, veil[0]) * lerp(1, r, veil[1]))]))); return inks.get(c); }, pen = (w, c = white, a = 1) => ({ stroke: ink(c), width: w * m, alpha: a, cap: "round" }), inView = (a, b) => Math.max(a[0], b[0]) > view[0] && Math.min(a[0], b[0]) < view[2] && Math.max(a[1], b[1]) > view[1] && Math.min(a[1], b[1]) < view[3];
  const road = (a, b, c, d) => (story ? smooth(part(T, a, b)) * (1 - smooth(part(T, c, d))) : 0);
  // the first thread, the line she walks across on, the loose line and the thread she drops on
  if (W.first) g.line(W.first.L, pen(1.4)); else for (const [k, L] of W.free) if (k === 0) { if (story && T < 3.12) g.line([L[1], L[2]], pen(1.2, mix(white, gold, road(2.2, 2.4, 9, 10)))).line([L[0], L[1]], pen(2)); else g.line(L, pen(2, mix(white, gold, road(3.1, 3.2, 3.42, 3.5)))); }
  if (W.loose) g.line(W.loose, pen(1.6, mix(white, gold, road(3.5, 3.56, 3.7, 3.8)))); else if (story && T >= 3.9 && T < 3.96) g.line([B0, [0, 0], B1], pen(1.6));
  if (story && T > 3.72 && T < 3.98) g.line([[0, 0], W.tail], pen(1.6));
  const wound = (p, k, up, w = 3.2) => k > 0 && g.line([-1.5, 0, 1.5].map((d) => { const a = up ? [d - 0.5, -w] : [-w, d + 0.5], b = up ? [d + 0.5, w] : [w, d - 0.5]; return [add(p, a), add(p, P(a, b, k))]; }), pen(1.3));
  wound(B0, story ? part(T, 1.98, 2.1) : W.tie[6], false); wound(B1, story ? part(T, 2.2, 2.3) : W.tie[0], false, 2.5); for (const i of [1, 2, 3, 4, 5]) wound(TIE[i], part(W.tie[i], 0.7, 1), i === 2 || i === 3, i === 1 ? 1.7 : 3.2);
  RIM.forEach((L, i) => W.edge[i] > 0 && g.line(upto(L, W.edge[i]), pen(1.7)));
  TIE.forEach((b, i) => W.tie[i] > 0 && g.line([CORNER[i], P(CORNER[i], b, i === 6 || i === 0 || i === 3 ? 1 : W.tie[i])], pen(1.7, mix(white, gold, i === 3 ? road(3.98, 4.02, 4.1, 4.16) : 0))));
  for (let j = 0; j < N; j++) { const f = W.spoke[j]; if (f <= 0) continue; const c = mix(white, gold, j === 4 ? road(4.72, 4.8, 5, 5.12) : j === 11 ? road(3.98, 4.02, 4.1, 4.2) : j === 5 ? road(5, 5.04, 5.2, 5.28) : j === RAIL ? road(5.6, 5.7, 6.05, 6.2) : 0); if (j === 5 && story && f < 1) g.line([[0, 0], P([0, 0], W.tail, part(T, 4.8, 4.84))], pen(0.85)); else if (j === 5 && story && T < 5.36) { const q = polar(T < 5.28 ? Math.hypot(...W.S.at) : lerp(46, 4, part(T, 5.28, 5.36)), ANG[5]); g.line([q, polar(3.2, ANG[5])], pen(0.85, c)).line([ENDS[5], q], pen(1.4)); } // the first try is thin. On her way back she takes it in and leaves the final one
    else g.line([ENDS[j], P(ENDS[j], [0, 0], [0, 11, 23].includes(j) && (story || f === 1) ? 1 : f * (1 - 3.2 / LEN[j]))], pen(1.25, c)); }
  const hub = story ? 0.33 * part(T, 4.18, 4.5) + 0.67 * part(T, 5.3, 5.56) : W.spoke[20]; if (hub > 0) g.line(range(Math.round(85 * hub), (i) => polar(3.2 + 0.105 * i + 0.35 * spread(i, 6), ANG[md(24 - i)])), pen(0.9, white, 0.8));
  // the dry spiral, and the small curls that stay on the spokes where it was cut
  const n = W.dry, curls = [];
  if (n > 0) { const L = []; let run = [DRY[0].p]; for (let i = 1; i <= Math.ceil(n); i++) { const a = DRY[i - 1].p, b = DRY[i].p, gone = Math.max(clamp(W.sticky - CUT[i]), 1 - clamp(W.bridge * 2.2 - 1.2 * (i / Q))), end = i > n ? P(a, b, n - i + 1) : gone > 0 ? P(b, a, gone) : b; if (gone < 1) run.push(end); if (gone > 0 || i >= n) { if (run.length > 1) L.push(run); run = [b]; } if (W.sticky > CUT[i] && inView(b, b)) curls.push([b, i, clamp((W.sticky - CUT[i]) * 2)]); } if (run.length > 1) L.push(run); if (L.length) g.line(L, { stroke: ink(gold), width: 6 * m, alpha: 0.13 }).line(L, pen(1.7, gold)); if (story && T < 6.98 && n < Q) g.line([L.at(-1)?.at(-1) ?? DRY[0].p, W.tail], pen(1.5, gold)); }
  for (const [p, i, k] of curls) { const s = lerp(0.75, 1.1, hash(i, 3)) * k * (W.curl ?? 1), d = hash(i, 4) * TAU; if (s > 0.02) g.line(range(34, (q) => add(p, polar((0.62 + 0.4 * Math.sin(q * 0.83 + d)) * s, d + q * 0.62))), pen(0.9, gold)); }
  // the sticky spiral
  const x = W.sticky, R = []; if (x > 0) {
    let run = [STICKY[0].p]; for (let i = 0; i < x; i++) { const a = STICKY[i].p, b = STICKY[i + 1].p, f = Math.min(1, x - i); if (!inView(a, b) || f <= 0) { if (run.length > 1) R.push(run); run = [b]; continue; } run.push(f < 1 ? (x - i < 1 && W.held ? P(P(a, b, f), W.tail, W.held) : P(a, b, f)) : b); if (f < 1) { R.push(run); run = [b]; } } if (run.length > 1) R.push(run);
        const near = part(g.px, 0.34, 0.12), size = lerp(1.9, 4.2, near) + 0.6 * dew, gap = lerp(5.2, 9.5, near), bead = near > 0 ? { dash: [0.1, gap], cap: "round" } : { dash: [size, gap - size], dashAt: size / 2, cap: "butt" }, off = (d) => R.map((L) => L.map((p) => [p[0] + d * g.px, p[1] + d * g.px])); // drops, each with its dark side below and the light of the dawn on top
    if (near > 0) g.line(off(0.32 * size), { stroke: ink(shade(look.river, -0.42)), width: 0.4 * size, alpha: 0.6 * near }); g.line(R, pen(0.8, white, lerp(tall ? 0.5 : 0.62, 0.85, near)));
    g.line(R, { ...bead, stroke: ink(mix(white, look.ground, 0.25 * near)), width: size, alpha: lerp(0.95, 0.4, part(g.px, 0.5, 0.75)) }); if (near > 0.4 && !quick) g.line(off(-0.16 * size), { ...bead, stroke: ink(shade(look.bone, 0.85)), width: size * 0.45, alpha: part(near, 0.4, 0.7) });
  }
}
export { spider };
