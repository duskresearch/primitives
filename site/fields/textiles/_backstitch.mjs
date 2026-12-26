// The snail, the hoop it is sewn in, and the cloth cut open along its foot.
// The line starts in the middle of the shell and ends where the neck meets it. The foot is straight, on y = 0, and that is where the cloth is cut.
import { TAU, P as P2, add, clamp, dist, lerp, mod, perp, phase, rad, range, smooth, sub, through, turn as spinAt, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R, STITCH, bend, cloth, dusk, long, needle, on, yarn } from "./parts.mjs";
import { cutCloth } from "./_cutcloth.mjs";

export const P = STITCH, C = [45, -166], HUB = C, RIM = 408;            // the hoop
const CELL = P / 4, TAIL = -290, TH = 7.4, UP = TH + R * 0.86; // the cloth: four threads to a stitch, 15 thick
// ---- the line
const S0 = [-20, -238], spiral = range(261, (i) => { const t = i / 260, a = rad(90 - 940 * (1 - t)), r = lerp(14, 184, t); return [S0[0] + r * Math.cos(a), S0[1] + r * Math.sin(a)]; });
const flat = (pts) => bend(pts, 14).map(([x, y]) => [x, y]);
const parts = [
  [...spiral, ...flat([[-20, -54], [-94, -50], [-176, -33], [-242, -14], [TAIL, 0]]).slice(3)],
  range(101, (i) => [TAIL + (10 * P * i) / 100, 0]),
  flat([[190, 0], [244, -6], [290, -34], [312, -84], [318, -140], [336, -184], [330, -222]]),
  flat([[330, -222], [352, -262], [378, -300], [392, -328], [377, -340], [360, -320], [332, -276], [306, -236]]),
  flat([[306, -236], [308, -284], [310, -330], [308, -358], [294, -360], [287, -334], [279, -284], [272, -236]]),
  flat([[272, -236], [252, -196], [232, -150], [198, -120], [152, -118], [128, -142]]),
];
/** Holes along one part: shorter stitches where the line turns tightly, as a sewer would. */
function pierce(pts) {
  const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + dist(pts[i], pts[i - 1]));
  const long = run.at(-1), at = (s) => { let i = 1; while (i < pts.length - 1 && run[i] < s) i++; const u = clamp((s - run[i - 1]) / (run[i] - run[i - 1] || 1)); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; };
  const size = (s) => { const a = at(Math.max(0, s - 9)), b = at(clamp(s, 9, long - 9)), c = at(Math.min(long, s + 9)), d1 = unit(sub(b, a)), d2 = unit(sub(c, b)), bendy = Math.abs(d1[0] * d2[1] - d1[1] * d2[0]) / 9; return clamp(0.95 / (bendy + 1e-4), 21, P); };
  const sum = [0], M = 400; for (let i = 0; i < M; i++) sum.push(sum[i] + long / M / size(((i + 0.5) * long) / M));
  const n = Math.round(sum[M]), out = [0]; for (let k = 1, i = 0; k <= n; k++) { const want = (k / n) * sum[M]; while (i < M && sum[i + 1] < want - 1e-9) i++; out.push((clamp(i + (want - sum[i]) / (sum[i + 1] - sum[i] || 1), 0, M) * long) / M); }
  return out.map(at);
}
export const holes = [], line = []; let foot = 0; parts.forEach((p, i) => { if (i === 1) foot = holes.length - 1; const h = pierce(p); holes.push(...(i ? h.slice(1) : h)); line.push(...(i ? p.slice(1) : p)); });
export const N = holes.length - 1, FOOT = foot; // stitches in all, and the hole at the tip of the tail

let done = 0; parts.slice(0, 5).forEach((p) => { done += pierce(p).length - 1; });
export const PARKED = done; // the snail but for the back of its neck
const slack = bend([[...holes[done], 6], [250, -206, 16], [226, -150, 18], [214, -86, 18], [212, -18, 20], [196, 44, 12], [142, 92, 6], [62, 112, 5], [-22, 106, 5], [-70, 92, 6]], 14);

// ---- the needle. One stitch: under the cloth two steps forward (first half), then over it one step back (second half).
const NS = 0.95, TIP = 96 * NS; // its size, and how far the point is from the eye
/** Where the needle is after n stitches: { k, over, a, b (holes it goes between), w (how far from a to b), h (height of its eye), tilt (which way it points: 0 along a to b, up is positive) } */
export function hand(n) {
  const k = clamp(Math.floor(n), 0, N - 1), f = clamp(n - k), over = f >= 0.5, u = over ? f * 2 - 1 : f * 2, a = over ? k + 1 : Math.max(0, k - 1), b = over ? k : k + 1;
  const w = (1 - Math.cos(Math.PI * u)) / 2, L = Math.max(20, dist(holes[a], holes[b])), top = over ? 52 : -46, h = top * Math.sin(Math.PI * u), s = over ? 1 : -1;
  const aim = Math.atan2(-h, L * (1 - w) + 1e-3), lie = lerp(s * Math.PI / 2, -s * 0.2, smooth(u / 0.3)), tilt = lerp(lie, aim, smooth((u - 0.55) / 0.25)); // it comes out standing up, swings down to lie along the line, then points at the next hole
  return { k, over, a, b, u, w, h, tilt };
}
export const eye = (n) => { const q = hand(n); return [lerp(holes[q.a][0], holes[q.b][0], q.w), lerp(holes[q.a][1], holes[q.b][1], q.w)]; };

/** The needle seen from straight above (or below), at a point, with whatever is on this side of the cloth. */
function fromAbove(g, look, n, side, map) {
  const q = hand(n), A = map(holes[q.a]), B = map(holes[q.b]), E = [lerp(A[0], B[0], q.w), lerp(A[1], B[1], q.w)], d = unit(sub(B, A)), c = Math.cos(q.tilt), s = Math.sin(q.tilt), h = q.h * side, tip = h + s * side * TIP, back = h - s * side * 10, dir = c < 0 ? [-d[0], -d[1]] : d, wide = Math.max(0.16, Math.abs(c));
  const lift = (z) => [z * 0.3, z * 0.46]; // height shows as distance from the shadow
  let from = 0, to = 1; if (back < 0 && tip < 0) to = 0; else if (back < 0) from = clamp(-back / (tip - back)); else if (tip < 0) to = clamp(back / (back - tip));
  return { q, A, B, E, h, draw: () => { if (to <= from) return; const put = (at, f) => g.with({ at, rot: Math.atan2(dir[1], dir[0]), scale: [wide, 1] }, f); g.with({ alpha: 0.22 }, () => put(add(E, lift(Math.max(0, h))), () => g.poly([[10 + 0, -3], [TIP * to, -0.6], [TIP * to, 0.6], [10, 3]].map(([x, y]) => [Math.max(x, TIP * from), y]), { fill: look.shadow }))); put(E, () => needle(g, look, [0, 0], [1, 0], { size: NS, show: [[from, to]] })); } };
}

// ---- the sewn line, seen flat
/** The holes a needle leaves in the cloth. */
const pricks = (g, look, at, k = 1) => { for (const p of at) g.circle(p, R * 1.28 * k, { fill: look.shadow, alpha: 0.13 }).circle(p, R * 0.98 * k, { fill: dusk(look, look.linen, 0.95) }); };
/** Backstitches from hole to hole, touching end to end. pairs: [[from, to], ...] */
function beads(g, look, pairs, holed = true, flat = 1) {
  const near = pairs.filter(([a, b]) => { const [x0, y0, x1, y1] = g.env.view, e = P; return Math.max(a[0], b[0]) > x0 - e && Math.min(a[0], b[0]) < x1 + e && Math.max(a[1], b[1]) > (y0 - e) / flat - 2 * e && Math.min(a[1], b[1]) < (y1 + e) / flat + 2 * e; }); // flat: how squashed the cloth looks as it tips away
  if (holed) pricks(g, look, near.flat());
  g.line(near.map(([a, b]) => [add(P2(a, b, 0.1), [1.8, 3]), add(P2(a, b, 0.9), [1.8, 3])]), { stroke: look.shadow, thick: R * 2.5, alpha: 0.2 });
  for (const [a, b] of near) {
    const L = dist(a, b), rot = Math.atan2(b[1] - a[1], b[0] - a[0]), e = Math.min(R * 0.78, L * 0.45), end = (x, m, k = 1) => range(9, (i) => { const t = -Math.PI / 2 + (Math.PI * i) / 8; return [x + m * e * k * Math.cos(t), Math.sin(t) * R * 1.1 * k]; }), shape = [...end(L - e - 0.2, 1), ...end(e + 0.2, -1).reverse()];
    const path = range(7, (i) => [a[0] + ((b[0] - a[0]) * i) / 6, a[1] + ((b[1] - a[1]) * i) / 6, R * (2.2 * Math.min(1, Math.sin((i / 6) * Math.PI) * 1.7) - 1.4)]), inside = path.map((p) => [p[0] - a[0], p[1] - a[1], p[2]]);
    g.with({ at: a, rot }, () => { g.with({ clip: shape }, () => { g.with({ rot: -rot }, () => yarn(g, look, inside, { fuzz: 0 })); for (const [x, m] of [[e, -1], [L - e, 1]]) g.poly([...end(x, m, 1.1), ...end(x - m * 3.4, m, 1.1).reverse()], { fill: look.edge, alpha: 0.26 }); }); g.poly(shape, { stroke: mix(look.edge, look.yarn, 0.1), width: 1.3 }); });
  }
}
/** The foot with only its first q stitches left in, the last one part way out, and the small holes the others leave. */
function unpick(g, look, q, open = 1) { const left = (k) => clamp(q - k), X = (k) => [TAIL + k * P, 0]; for (let k = 0; k <= 10; k++) pricks(g, look, [X(k)], (k ? lerp(0.5, 1, left(k - 1)) : 1) * open); beads(g, look, range(Math.ceil(q), (k) => [X(k + 1), [lerp(X(k + 1)[0], X(k)[0], left(k)), 0]]), false); }
const isFoot = (k) => k >= FOOT && k < FOOT + 10;
/** Front: every stitch runs back to the hole where the last one began. */
function front(g, look, n, skip, flat) { beads(g, look, range(Math.floor(n)).filter((k) => !skip?.(k)).map((k) => [holes[k + 1], holes[k]]), true, flat); }
/** Back: every thread runs forward past one hole to the next, so two lie side by side all the way. Each lies on one side of the line first, then on the other. */
const lay = (u) => R * 0.92 * (1 - 2 * smooth((u - 0.3) / 0.4)) * smooth(Math.min(u, 1 - u) * 9);
const under = (k, map) => { const a = map(holes[Math.max(0, k - 1)]), b = map(holes[k + 1]), d = unit(sub(b, a)), q = perp(d), L = dist(a, b), o = map([0, 0]), e = sub(map([1, 0]), o), f = sub(map([0, 1]), o), s = e[0] * f[1] - e[1] * f[0] < 0 ? 1 : -1; return range(25, (i) => { const u = i / 24; return [...add(add(a, d, L * u), q, s * lay(u)), 4 * Math.sin(Math.PI * u)]; }); };
function back(g, look, n, map, skip) {
  const ks = range(Math.floor(n + 0.5)).filter((k) => !skip?.(k)), all = ks.map((k) => under(k, map)); // a hole at the end of every thread, and at the start of any that follows a gap
  all.forEach((p, i) => { for (const q of ks[i - 1] === ks[i] - 1 ? [p.at(-1)] : [p[0], p.at(-1)]) g.circle(q, R * 1.1, { fill: dusk(look, look.linen, 0.9), alpha: 0.75 }); });
  for (const p of all) yarn(g, look, p, { shadow: 3 });
}

// ---- the hoop
const COLS = Math.ceil((2 * RIM) / CELL) + 8, X0 = TAIL - CELL * Math.round((TAIL - (C[0] - RIM)) / CELL + 3), Y0 = -CELL * Math.round((RIM - C[1]) / CELL + 3);
export const rimAt = (turn) => [C[0] + (RIM + 17) * Math.cos(turn), C[1]];
/** The wooden ring. */
function ring(g, look, { turn = 0, spin = 0, C = HUB, D = 30 } = {}) {
  const c = Math.cos(rad(turn)), wide = Math.max(1e-3, Math.abs(c)); space(g, { yaw: turn, pitch: 0, at: C }).cylinder({ at: [0, -D / 2, 0], axis: "y", r: RIM + 34, inner: RIM, h: D, color: look.wood, n: 140 }).done();
  g.with({ at: [C[0] + D * 0.5 * Math.sin(rad(turn)), C[1]], scale: [wide, 1] }, () => {
    g.circle([0, 0], RIM + 17, { stroke: g.linear([-RIM, -RIM], [RIM, RIM], [[0, alpha(shade(look.wood, 0.5), 0.7)], [0.5, alpha(look.wood, 0)], [1, alpha(shade(look.wood, -0.5), 0.6)]]), thick: 33 });
    g.line(range(9, (i) => range(80, (j) => { const a = i * 2.1 + (j / 79) * (2.4 + (i % 3)) + rad(spin), r = RIM + 5 + i * 3 + Math.sin(a * 3 + i) * 1.6; return [r * Math.cos(a), r * Math.sin(a)]; })), { stroke: shade(look.wood, -0.45), width: 0.8, alpha: 0.5 });
    g.circle([0, 0], RIM + 3, { stroke: shade(look.wood, 0.55), thick: 1.6, alpha: 0.6 });
  });
}
/** The shade the ring throws on the cloth inside it. */
const inset = (g, look, C = HUB) => g.circle(C, RIM, { fill: g.radial([C[0] + 7, C[1] + 11], RIM + 14, [[0, alpha(look.shadow, 0)], [0.9, alpha(look.shadow, 0)], [0.955, alpha(look.shadow, 0.16)], [1, alpha(look.shadow, 0.46)]]) });
/** turn: 0 the front, 180 the back. n: stitches sewn. foot: how many of the foot's ten are left in. spin: how far the hoop is turned in its own plane, around the middle of the foot. */
export function hoop(g, look, { turn, n, loose = 0, spin = 0, detail = 34, foot = 10 }) {
  const c = Math.cos(rad(turn)), behind = c < 0, wide = Math.max(1e-3, Math.abs(c)), spun = (p) => (spin ? spinAt(p, rad(spin), [HUB[0], 0]) : p), C = spun(HUB), map = behind ? ([x, y]) => spun([2 * HUB[0] - x, y]) : spun, D = 30, near = D * 0.5 * Math.sin(rad(turn)), disc = range(120, (i) => [C[0] + RIM * Math.cos((i / 120) * TAU), C[1] + RIM * Math.sin((i / 120) * TAU)]);
  g.with({ alpha: 0.9 }, () => g.shadow([C[0] + 16, C[1] + 26], (RIM + 60) * wide + 24, RIM + 66, 0.55));
  const linen = () => g.with({ at: [C[0] * (1 - wide) - near * 0.8, 0], scale: [wide, 1] }, () => {
    (() => {
      cloth(g, look, { cols: COLS, rows: COLS, map: (u, v) => map([X0 + u * CELL, Y0 + v * CELL]), clip: disc, detail, fine: 0.5, warp: behind ? dusk(look, look.linen, 0.08) : look.linen });
      inset(g, look, C);
      if (!behind) g.line(line, { stroke: mix(look.ink, look.linen, 0.35), width: 1.5, alpha: 0.75 });
      const h = fromAbove(g, look, n, behind ? -1 : 1, map), live = n < N - 1e-6 && n > 1e-6, seen = h.h > 0;
      if (behind) back(g, look, Math.floor(n + 0.5) - (h.q.over ? 0 : 0.5), map); else { front(g, look, n, foot < 10 ? isFoot : null); if (foot < 10) unpick(g, look, foot); }
      if (!behind && loose > 0) { const D = loose * long(slack), e = on(slack, D); g.with({ alpha: Math.min(1, loose * 8) }, () => { yarn(g, look, slack, { to: D, shadow: 5 }); needle(g, look, e.p, e.dir, { size: 1.05, shadow: 5 }); }); return; }
      if (!live) return;
      const thread = [h.A, h.E]; if (dist(h.A, h.E) > 1) { if (seen) yarn(g, look, thread, { shadow: 3 + h.h * 0.3 }); else if (!behind) g.line(thread, { stroke: look.yarn, thick: 2 * R, alpha: 0.2 }); }
      if (!seen && !behind) g.with({ alpha: 0.18 }, () => g.with({ at: h.E, rot: Math.atan2(h.B[1] - h.A[1], h.B[0] - h.A[0]), scale: [Math.max(0.16, Math.abs(Math.cos(h.q.tilt))), 1] }, () => needle(g, look, [0, 0], [1, 0], { size: NS })));
      h.draw();
    })();
    g.circle(C, RIM, { stroke: look.edge, width: 1.2 });
  });
  if (behind) linen(); ring(g, look, { turn, spin, C, D }); if (!behind) linen();
  // the brass screw that closes the outer ring
  return g.with({ at: C, rot: rad(spin) }, () => {
    const y = -RIM - 34, B = look.ochre; g.rect(-25, y - 21, 15, 30, { fill: shade(look.wood, -0.05), stroke: look.edge, width: 1.2, r: 3 }).rect(10, y - 21, 15, 30, { fill: shade(look.wood, -0.05), stroke: look.edge, width: 1.2, r: 3 });
    g.rect(-36, y - 13, 72, 8, { fill: g.linear([0, y - 13], [0, y - 5], [[0, shade(B, 0.5)], [0.5, B], [1, shade(B, -0.4)]]), stroke: look.edge, width: 1.1 }).rect(36, y - 20, 24, 22, { fill: g.linear([0, y - 20], [0, y + 2], [[0, shade(B, 0.2)], [0.3, shade(B, 0.5)], [0.6, B], [1, shade(B, -0.42)]]), stroke: look.edge, width: 1.2, r: 3 }).line(range(5, (i) => [[40 + i * 4, y - 18], [40 + i * 4, y]]), { stroke: shade(B, -0.5), width: 0.9 });
  });
}

// ---- the cloth cut open along the foot of the snail
const EDGE = 3.6; // the two threads that share a hole stand this far to each side of it
/** Rounded corners for a path of [x, h, d] points. */
const round = (pts, r = 7) => { const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, la * 0.48, lc * 0.48), A = b.map((v, j) => lerp(v, a[j], q / (la || 1))), Z = b.map((v, j) => lerp(v, c[j], q / (lc || 1))); for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t; out.push(b.map((v, j) => u * u * A[j] + 2 * u * t * v + t * t * Z[j])); } } out.push(pts.at(-1)); return out; };
const X = (k) => TAIL + k * P;
/** The path of the thread along the foot after q stitches. Below zero: running stitches, straight ahead. Above zero: backstitches. Points are [x, height, toward the reader].
 *  rise: the needle comes up through its first hole. below, flat: 0 to 1 as the reader looks from underneath, then straight up, where the thread lies as it does on the back of the hoop. */
function sewn(q, { rise = 1, side = 8, below = 0, flat = 0 }) {
  const low = UP + 9.5, E = EDGE * (1 - flat), pts = below ? [] : [[X(-3), -UP, 0], [X(0), -UP, 0]];
  if (q < 0) { // hole by hole: over, under, over, under
    const m = -q, whole = Math.floor(m), f = m - whole; pts.push([X(0), UP, 0]);
    for (let j = 1; j <= whole; j++) { const s = j % 2 ? 1 : -1; pts.push([X(j), s * UP, 0], [X(j), -s * UP, 0]); }
    const s = whole % 2 ? -1 : 1, w = (1 - Math.cos(Math.PI * f)) / 2, end = [lerp(X(whole), X(whole + 1), w), s * (TH + 44 * Math.sin(Math.PI * f)) - (1 - rise) * 130, 0], aim = Math.atan2(-end[1], X(whole + 1) - end[0] + 1e-3);
    pts.pop(); if (rise === 1) pts.push([X(whole), s * TH, 0]); return { pts: [...round(pts), end], E: end, tilt: lerp(s * Math.PI / 2, aim, smooth(f / 0.36) * rise), over: s > 0 };
  }
  const whole = Math.floor(q), f = q - whole, over = f >= 0.5, u = over ? f * 2 - 1 : f * 2, w = (1 - Math.cos(Math.PI * u)) / 2; let end;
  const dive = (k) => { if (!k) return []; const a = X(k - 1) + E, b = X(k + 1) - E, at = (x) => { const v = (x - a) / (b - a), near = smooth((x - X(k) - 4) / 12); return [x, -lerp(low, UP, near), lerp(side * (1 - near), -lay(v), below)]; }; return [at(a), ...range(14, (i) => at(lerp(a + 14, b - 8, i / 13)))]; };
  for (let k = 0; k < whole; k++) pts.push(...dive(k), [X(k + 1) - E, -UP, 0], [X(k + 1) - E, UP, 0], [X(k) + E, UP, 0], ...(k === whole - 1 && !over && f < 1e-6 ? [[X(k) + E, -UP, 0]] : []));
  if (over) { pts.push(...dive(whole), [X(whole + 1) - E, -UP, 0], [X(whole + 1) - E, TH, 0]); end = [lerp(X(whole + 1) - E, X(whole) + E, w), TH + 46 * Math.sin(Math.PI * u), 0]; }
  else { const a = whole ? X(whole - 1) + E : X(0), b = X(whole + 1) - E; if (whole) pts.push([a, -TH, 3]); end = [lerp(a, b, w), -(TH + 40 * Math.sin(Math.PI * u)), 4 * (1 - below)]; const tight = smooth((u - 0.55) / 0.45); if (tight > 0 && whole) pts.push(...dive(whole).map((p) => { const t = clamp((p[0] - a) / (end[0] - a || 1), 0, 1); return [Math.min(p[0], end[0]), lerp(lerp(-TH, end[1], t), p[1], tight), p[2] * tight]; })); }
  const goal = over ? X(whole) + E : X(whole + 1) - E, aim = Math.atan2(-end[1], (goal - end[0]) * (over ? -1 : 1) + 1e-3), tilt = lerp((over ? 1 : -1) * Math.PI / 2, aim, smooth(u / 0.36));
  return { pts: [...round(pts), end], E: end, tilt: over ? Math.PI - tilt : tilt, over };
}
const ACROSS = Math.asin(-C[1] / RIM), nearRim = range(61, (i) => { const a = lerp(ACROSS, Math.PI - ACROSS, i / 60); return [C[0] + RIM * Math.cos(a), C[1] + RIM * Math.sin(a)]; }); // the part of the rim nearer than the cut
/** pitch: 90 looks straight down on the front, 0 along the cloth, below 0 up at the back. open: 0 to 1, the near half of the cloth slides away. */
export function block(g, look, { q, pitch, open, n, rise = 1 }) {
  const [vx0, vy0, vx1, vy1] = g.env.view, sp = Math.sin(rad(pitch)), cp = Math.cos(rad(pitch)), above = pitch >= 0, at = ([x, h, d]) => [x, -h * cp + d * sp, h * sp + d * cp], from = TAIL + P * Math.floor((vx0 - TAIL) / P) - 3 * P, to = vx1 + P;
  const face = (above ? -1 : 1) * TH * cp, cols = Math.ceil((to - from) / CELL), i0 = Math.round((from - X0) / CELL), rows = Math.ceil((vy1 - vy0) / CELL / Math.max(0.3, Math.abs(sp))) + 4, tone = above ? look.linen : dusk(look, look.linen, 0.08);
  const half = (s, slide) => { // one half of the cloth, seen from above or below
    const Y = (v) => face + (v * CELL * s + slide) * sp, far = Y(rows), clip = s > 0 && above ? nearRim.map(([x, y]) => [x, Y(y / CELL)]) : [[from, Y(0)], [to, Y(0)], [to, far], [from, far]], par = Math.round(-Y0 / CELL), over = (i, j) => mod(i + i0 + (s < 0 ? par - 1 - j : par + j), 2) === 0;
    cloth(g, look, { cols, rows, over, map: (u, v) => [from + u * CELL, Y(v)], clip, warp: tone, detail: 4, fine: 0.5 });
    if (s < 0) g.poly(clip, { fill: g.linear([0, Y(0)], [0, Y(rows)], [[0, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.3 * cp)]]) });
    return Y;
  }, near = () => {
    if (open >= 1) return; const slide = 260 * open, Y = half(1, slide), a = nearRim.at(-1)[0], b = nearRim[0][0];
    if (above && Y(0) < vy1) g.with({ at: [0, face + slide * sp], scale: [1, sp], clip: [[from, 0], [to, 0], [to, 400], [from, 400]] }, () => { inset(g, look); if ([vx0, vx1].some((x) => dist([x, (vy1 - face) / sp - slide], C) > RIM - 4)) ring(g, look); });
    if (open > 0.01) g.line([[Math.max(from, a), Y(0)], [Math.min(to, b), Y(0)]], { stroke: look.edge, width: 1.2 });
  };
  const S = sewn(q, { rise, side: 8 * clamp(sp * 2, -1, 1), below: smooth(-sp * 2.4), flat: smooth((-sp - 0.75) * 4) }), p2 = S.pts.map(at), run = [0]; for (let i = 1; i < p2.length; i++) run.push(run[i - 1] + dist(p2[i], p2[i - 1]));
  const kinds = S.pts.map((p) => (p[1] > TH - 0.5 ? 1 : p[1] < -TH + 0.5 ? -1 : 0)), bits = []; for (let i = 1; i < p2.length; i++) { const kind = kinds[i] === kinds[i - 1] ? kinds[i] : 0, l = bits.at(-1); if (l && l.kind === kind) l.b = run[i]; else bits.push({ kind, a: run[i - 1], b: run[i] }); }
  const show = (kind, o = {}) => bits.filter((b) => b.kind === kind && b.b > b.a + 0.02).forEach((b) => yarn(g, look, p2, { from: b.a, to: b.b + (kind ? 0.6 : 0), ...o }));
  // the cloth hangs a little above the page
  if (open > 0.02 && above) g.rect(vx0, 0, vx1 - vx0, 70, { fill: g.linear([0, 0], [0, 64], [[0, alpha(look.shadow, 0.34 * cp)], [1, alpha(look.shadow, 0)]]) });
  const rest = (f) => g.with({ at: [0, face], scale: [1, Math.max(0.02, Math.abs(sp))] }, f), cutline = () => { if (cp > 0.03) g.with({ scale: [1, cp] }, () => cutCloth(g, look, { from, to, gap: CELL, r: 2.6, holes: range(15, (k) => X(k - 1)).filter((x) => x > from && x < to && (q < 0 ? x <= X(-q) + 1 : x <= X(Math.floor(q + 0.5)) + 1)) })); };
  const thing = (part) => { const e = at(S.E), d = [Math.cos(S.tilt), -Math.sin(S.tilt) * cp], l = Math.hypot(...d) || 1e-6; g.with({ at: e, rot: Math.atan2(d[1], d[0]), scale: [Math.max(0.2, l), 1] }, () => needle(g, look, [0, 0], [1, 0], { size: 0.72, show: part && [part] })); };
  if (above) {
    const under = S.over && S.E[1] < TH ? clamp((TH - S.E[1]) / 76) : 0; show(-1); if (under) thing(); half(-1, 0); if (open < 1) rest(() => g.with({ clip: [[from, -900], [to, -900], [to, 0], [from, 0]] }, () => inset(g, look))); rest(() => front(g, look, n, isFoot, Math.max(0.02, sp))); cutline(); near(); if (open < 0.4) rest(() => unpick(g, look, 0, 1 - smooth(open * 3)));
    g.line(bits.filter((b) => b.kind === 1).map((b) => [on(p2, b.a).p[0], on(p2, b.b).p[0]].map((x) => [x + 3, face + 1])), { stroke: look.shadow, thick: 15, alpha: 0.22 }); show(0); show(1); if (under < 1) thing([under, 1]);
  } else {
    show(1); if (S.over) thing(); near(); half(-1, 0);
    rest(() => back(g, look, n, ([x, y]) => [x, -y], (k) => k > FOOT && k < FOOT + 10)); cutline(); show(0); show(-1); if (!S.over) thing();
  }
  return g;
}
