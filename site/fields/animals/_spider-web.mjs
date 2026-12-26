// The web, the spider and the fly for spider-web.mjs. 1 unit is 1 mm.
// The web is a net of tight threads that is really shaken: every crossing has a weight, every thread between two crossings pulls, and the answer to
// "how far does each crossing swing when a fly shakes this one?" is worked out for the whole net at once. Nothing says which foot should feel it.
import { add, clamp, dist, hash, hit, lerp, P, part, polar, range, rad, smooth, spread, TAU, through, turn, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { mark, skin } from "./parts.mjs";

// ================================================================ the web of a garden spider: 28 spokes, closer together below the hub, and the hub a little above the middle
export const N = 28, HUB = 4, FREE = 2, TURNS = 21; const LV = HUB + FREE + TURNS, n = LV * N;
export const ANG = (() => { const w = range(N, (j) => 1 - 0.28 * Math.sin(-Math.PI / 2 + (TAU * (j + 0.5)) / N) + 0.09 * spread(j, 5)), sum = w.reduce((a, b) => a + b, 0); let a = -Math.PI / 2 + 0.07; return w.map((v) => { const r = a; a += (v / sum) * TAU; return r; }); })();
const CORNER = [[-86, -76], [8, -104], [84, -84], [111, -8], [86, 82], [-8, 126], [-92, 90], [-110, 2]], sag = (a, b, k) => range(13, (i) => add(P(a, b, i / 12), [-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2], k * 4 * (i / 12) * (1 - i / 12)));
export const RIM = CORNER.map((a, i) => sag(a, CORNER[(i + 1) % 8], 0.075));
const SEGS = RIM.flatMap((r) => r.slice(1).map((b, i) => [r[i], b])), DIR = ANG.map((a) => polar(1, a));
export const ENDS = DIR.map((d) => SEGS.map(([a, b]) => hit([0, 0], d, a, b)).filter(Boolean).sort((a, b) => a.t - b.t)[0].p), LEN = ENDS.map((p) => Math.hypot(...p));
/** How far from the hub crossing number l lies on spoke j. The dry mesh of the hub comes first, then bare spokes, then the sticky spiral. */
const R = (l, j) => (l < HUB ? 3.6 + (10.4 * (l + j / N)) / HUB : l < HUB + FREE ? 18.5 + 6 * (l - HUB) : 31 + (LEN[j] * 0.955 - 31) * ((l - HUB - FREE + j / N) / TURNS));
const RAD = range(n, (i) => R(Math.floor(i / N), i % N)), X0 = RAD.map((r, i) => r * DIR[i % N][0]), Y0 = RAD.map((r, i) => r * DIR[i % N][1]);
const ringed = (i) => (i + 1 < HUB * N || i >= (HUB + FREE) * N) && i + 1 < n;

// The fly in the story hangs on this spoke, and this is where the reader's scissors go.
export const SPOKE = ANG.reduce((b, a, j) => (Math.abs(a + 0.86) < Math.abs(ANG[b] + 0.86) ? j : b), 0), FLY = polar(80, ANG[SPOKE]);
const CUT = (HUB + FREE - 1) * N + SPOKE, RC = (RAD[CUT] + RAD[CUT + N]) / 2;

// ================================================================ shaking it
const TIGHT = 1, SOFT = 0.045, MESH = 0.2, OMEGA = 0.025; // the pull in a spoke, in the sticky thread and in the hub, and how fast the fly shakes. The spokes are pulled tightest
const made = new Map();
/** The net as equations, solved once for each speed of shaking and each state of the cut. */
function net(w, cut) {
  const key = w + "|" + cut.toFixed(3); if (made.has(key)) return made.get(key); if (made.size > 8) made.clear();
  const B = N + 1, Cr = new Float64Array(n * B), Ci = new Float64Array(n * B), Lr = new Float64Array(n * B), Li = new Float64Array(n * B), Dr = new Float64Array(n), Di = new Float64Array(n);
  const link = (i, j, k, m, loss) => { const heavy = (w * w * m) / 2, lost = w * loss; Dr[i] += k - heavy; Di[i] += lost; if (j >= 0) { Dr[j] += k - heavy; Di[j] += lost; Cr[j * B + (j - i)] -= k; } };
  for (let i = 0; i < n; i++) {
    const j = i % N, out = i + N < n ? RAD[i + N] - RAD[i] : LEN[j] - RAD[i], left = i === CUT ? 1 - cut : 1;
    if (i < N) link(i, -1, TIGHT / RAD[i], RAD[i], 0.002 * RAD[i]);
    link(i, i + N < n ? i + N : -1, (TIGHT / out) * left, out, 0.002 * out);
    if (ringed(i)) { const d = Math.hypot(X0[i + 1] - X0[i], Y0[i + 1] - Y0[i]), soft = i >= HUB * N; link(i, i + 1, (soft ? SOFT : MESH) / d, d * 0.15, d * (soft ? 0.0015 : 0.002)); }
  }
  for (let i = 0; i < n; i++) for (let j = Math.max(0, i - N); j <= i; j++) {
    let a = j < i ? Cr[i * B + i - j] : Dr[i], b = j < i ? 0 : Di[i];
    for (let k = Math.max(0, i - N); k < j; k++) { const p = i * B + i - k, q = j * B + j - k; a -= Cr[p] * Lr[q] - Ci[p] * Li[q]; b -= Cr[p] * Li[q] + Ci[p] * Lr[q]; }
    if (j < i) { const p = i * B + i - j, m = Dr[j] ** 2 + Di[j] ** 2; Cr[p] = a; Ci[p] = b; Lr[p] = (a * Dr[j] + b * Di[j]) / m; Li[p] = (b * Dr[j] - a * Di[j]) / m; } else { Dr[i] = a; Di[i] = b; }
  }
  const S = { B, Lr, Li, Dr, Di }; made.set(key, S); return S;
}
function shaken(at, w, cut) {
  const { B, Lr, Li, Dr, Di } = net(w, cut), re = new Float64Array(n), im = new Float64Array(n); for (const [i, k] of at) re[i] += k;
  for (let i = 0; i < n; i++) for (let k = Math.max(0, i - N); k < i; k++) { const p = i * B + i - k; re[i] -= Lr[p] * re[k] - Li[p] * im[k]; im[i] -= Lr[p] * im[k] + Li[p] * re[k]; }
  for (let i = 0; i < n; i++) { const m = Dr[i] ** 2 + Di[i] ** 2, a = re[i]; re[i] = (a * Dr[i] + im[i] * Di[i]) / m; im[i] = (im[i] * Dr[i] - a * Di[i]) / m; }
  for (let i = n - 1; i >= 0; i--) for (let k = i + 1; k < Math.min(n, i + N + 1); k++) { const p = k * B + k - i; re[i] -= Lr[p] * re[k] - Li[p] * im[k]; im[i] -= Lr[p] * im[k] + Li[p] * re[k]; }
  return { re, im };
}
const level = (j, r) => { let l = 0; while (l < LV - 2 && RAD[(l + 1) * N + j] <= r) l++; return [l, clamp((r - RAD[l * N + j]) / (RAD[(l + 1) * N + j] - RAD[l * N + j]), l ? 0 : -1, 1)]; };
/** The two spokes on either side of a point, and how far it is from the first to the second. */
export const beside = (p) => { let a = Math.atan2(p[1], p[0]); while (a < ANG[0]) a += TAU; let j = N - 1; while (ANG[j] > a) j--; const e = j === N - 1 ? ANG[0] + TAU : ANG[j + 1]; return [j, (j + 1) % N, (a - ANG[j]) / (e - ANG[j])]; };
const share = (p) => { const [a, b, v] = beside(p), r = Math.hypot(...p); return [[a, 1 - v], [b, v]].flatMap(([j, k]) => { const [l, u] = level(j, r); return [[l * N + j, k * (1 - Math.max(0, u))], [(l + 1) * N + j, k * Math.max(0, u)]]; }); };
const sizeOf = (q, at) => { let a = 0, b = 0; for (const [i, k] of at) { a += q.re[i] * k; b += q.im[i] * k; } return Math.hypot(a, b); }, PUSH = 1 / sizeOf(shaken(share(FLY), OMEGA, 0), share(FLY));
export const SWING = 5; // how far the thread under the fly swings, in millimeters on the drawing. The real swing is smaller, but every other thread keeps its true share of it

let last = {};
/** The whole net at one moment. f: where the fly is stuck. pull: how far it drags that point. cut: 0 to 1. shake: 0 to 1. t: seconds.
 *  Gives the crossings (X, Y), how far each swings (amp), and at(j, r): the point r along spoke j with its swing. */
export function weave({ f = FLY, pull = [0, 0], cut = 0, shake = 0, t = 0 }) {
  const key = [...f, ...pull, cut, shake, shake ? t : 0].join(); if (last.key === key) return last;
  const at = share(f), q0 = shaken(at, 0, cut), g0 = at.reduce((a, [i, k]) => a + q0.re[i] * k, 0), q = shaken(at, OMEGA, cut), c = Math.cos(TAU * 1.2 * t), s = Math.sin(TAU * 1.2 * t);
  const X = new Float64Array(n), Y = new Float64Array(n), SX = new Float64Array(n), SY = new Float64Array(n), amp = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const j = i % N, d = DIR[j], k = Math.sign(q0.re[i]) * Math.abs(q0.re[i] / g0) ** 1.7, u = (q.re[i] * c - q.im[i] * s) * PUSH * SWING * shake; amp[i] = Math.hypot(q.re[i], q.im[i]) * PUSH;
    let o = 0; if (cut > 0) { const e = ((j - SPOKE + N * 1.5) % N) - N / 2; o = (RAD[i] > RC ? 9 : -3) * cut * Math.exp(-Math.abs(RAD[i] - RC) / 17 - (e * e) / 0.9); }
    SX[i] = X0[i] + k * pull[0] + d[0] * o; SY[i] = Y0[i] + k * pull[1] + d[1] * o; X[i] = SX[i] - d[1] * u; Y[i] = SY[i] + d[0] * u;
  }
  const spot = (j, r) => { const [l, u] = level(j, r), i = l * N + j; if (u < 0) { const k = r / RAD[i]; return { p: [X[i] * k, Y[i] * k], amp: amp[i] * k }; } return { p: [lerp(X[i], X[i + N], u), lerp(Y[i], Y[i + N], u)], amp: lerp(amp[i], amp[i + N], u) }; };
  const fly = at.reduce((a, [i, k]) => [a[0] + X[i] * k, a[1] + Y[i] * k], [0, 0]);
  return (last = { key, X, Y, SX, SY, amp, at: spot, fly, cut, shake });
}
/** The nearest dry line to a point on the page: { j, r }. */
export const nearest = (p) => { let best = [1e9]; for (let j = 0; j < N; j++) { const d = DIR[j], r = p[0] * d[0] + p[1] * d[1], e = Math.abs(p[0] * d[1] - p[1] * d[0]); if (r > 4 && e < best[0]) best = [e, j, r]; } return { j: best[1], r: clamp(best[2], 5, LEN[best[1]] - 3) }; };

const STEM = [through([[-122, 190], [-131, 90], [-133, 10], [-127, -70], [-134, -190]], 14), through([[118, 13], [124, -6], [129, -36], [135, -74], [147, -122], [172, -190]], 14)];
const onStem = (k, y) => STEM[k].reduce((b, p) => (Math.abs(p[1] - y) < Math.abs(b[1] - y) ? p : b)), TIES = [[CORNER[0], onStem(0, -96)], [CORNER[7], onStem(0, 6)], [CORNER[6], onStem(0, 112)], [CORNER[2], onStem(1, -104)], [CORNER[3], onStem(1, -14)], [CORNER[4], [112, 210]], [CORNER[1], [14, -200]], [CORNER[5], [-14, 210]]];
/** Two rose stems that hold the web. */
export function stems(g, look, sun) {
  const c = mix(look.night, look.river, 0.42), dark = shade(look.night, -0.35), rim = mix(mix(c, look.bone, 0.35), look.ember, sun * 0.8);
  STEM.forEach((C, k) => {
    const m = k ? -1 : 1, S = skin(C, (t) => (k ? 0.4 + 2 * t ** 0.6 : 2.5 - 0.9 * t));
    for (const [u, side, l, d] of (k ? [[0.36, -1, 28, 0.5], [0.7, -1, 30, 0.1]] : [[0.2, 1, 34, 0.5], [0.44, 1, 30, 0.1], [0.68, 1, 27, -0.5], [0.86, 1, 24, -0.7]])) {
      const a = S.at(u, 0), out = side * (k ? 1 : -1), dir = out > 0 ? d - 0.3 : Math.PI - d + 0.3, mid = polar(9, dir, a);
      g.line(through([a, polar(5, dir + 0.12 * out, a), mid], 5), { stroke: c, thick: 1 });
      for (const [turnBy, size] of [[-1.05 * out, 0.62], [1.05 * out, 0.62], [0, 1]]) { const e = dir + turnBy, tip = polar(l * size * 0.72, e, mid), n2 = polar(1, e + Math.PI / 2), w = 5.6 * size, half = (q) => range(13, (i) => { const v = i / 12, r = w * Math.sin(Math.PI * v ** 0.8) ** 0.85 + (i % 2 ? 0.45 : 0) * size; return add(P(mid, tip, v), n2, q * r); }); g.poly([...half(1), ...half(-1).reverse()], { fill: c, stroke: dark, width: 1 }).poly([...half(-out), ...range(13, (i) => P(tip, mid, i / 12))], { fill: shade(c, -0.22) }).line([mid, tip], { stroke: dark, width: 0.9 }); }
    }
    for (let i = 0; i < 9; i++) { const u = 0.08 + i * 0.1, q = i % 2 ? 1 : -1, a = S.at(u, q * 0.8), b = S.at(u + 0.022, q * 0.8), o = S.at(u + 0.004, q * 2.7); g.poly([a, o, b], { fill: c, stroke: dark, width: 0.9 }); }
    g.poly(S.outline, { fill: c, stroke: dark, width: 1.2 }).line(range(60, (i) => S.at(0.01 + i / 61, k ? -0.62 : 0.62)), { stroke: rim, width: 1.5, alpha: 0.8 });
  });
}
/** All the silk. The spokes are dry. The spiral carries glue, seen from far off as small lights along the thread. */
export function silk(g, look, W, { hot, light = 0, view }) {
  const { X, Y, SX, SY, amp, cut, shake } = W, white = mix(look.bone, shade(look.bone, 0.6), light), at = (i) => [X[i], Y[i]], fine = Math.max(0.0055, 0.85 * g.px);
  const wind = range(TURNS * N, (i) => at((HUB + FREE) * N + i));
  g.line([...RIM, ...TIES.map(([a, b]) => [a, b])], { stroke: white, thick: Math.max(0.02, 1.7 * g.px), alpha: 0.95 });
  g.line(wind, { stroke: white, thick: fine, alpha: 0.5 + 0.2 * light }); if (g.px > 0.05) g.line(wind, { stroke: white, width: 2, dash: [0.1, 5.2], cap: "round", alpha: 0.75 * part(g.px, 0.05, 0.12) });
  // nearer, every bead of glue in its real place, 0.112 mm from the next
  const bead = (1 - part(g.px, 0.044, 0.075)) * part(g.px, 0.003, 0.006); if (bead > 0) g.line(wind.slice(1).flatMap((b, i) => { const a = wind[i]; return Math.max(a[0], b[0]) < view[0] || Math.min(a[0], b[0]) > view[2] || Math.max(a[1], b[1]) < view[1] || Math.min(a[1], b[1]) > view[3] ? [] : [[a, b]]; }), { stroke: mix(look.honey, look.bone, 0.42), thick: Math.max(0.068, 2 * g.px), dash: [0.0005, 0.1115], dashAt: 0.056, cap: "round", alpha: bead });
  g.line(range(HUB * N, at), { stroke: white, thick: fine, alpha: 0.75 });
  for (let j = 0; j < N; j++) {
    const I = range(LV, (l) => l * N + j), most = Math.max(...I.map((i) => amp[i])) * shake, line = I.map(at), red = clamp(most * 1.25);
    if (most > 0.03) { const e = DIR[j], side = (q) => [[0, 0], ...I.map((i) => [SX[i] - e[1] * q * amp[i] * SWING * shake, SY[i] + e[0] * q * amp[i] * SWING * shake]), ENDS[j]]; const a = clamp(most * 1.6), near = part(g.px, 0.02, 0.05); g.poly([...through(side(1), 2), ...through(side(-1), 2).reverse()], { fill: hot, alpha: 0.2 * a * near }); for (const [q, v] of [[1, 0.85], [0.72, 0.5], [0.4, 0.34]]) g.line([through(side(q), 2), through(side(-q), 2)], { stroke: hot, width: 1.1, alpha: v * a * near }); }
    const o = { stroke: mix(white, hot, red), thick: Math.max(0.008, (1.25 + 1.1 * red) * g.px), cap: "round" };
    if (j === SPOKE && cut > 0.01) { // the two ends spring back and curl
      const l = Math.floor(CUT / N), curl = (p, e, q) => through([p, add(p, [e[0] * 2.2 - e[1] * 1.6 * q, e[1] * 2.2 + e[0] * 1.6 * q], cut), add(p, [e[0] * 1.6 - e[1] * 3.6 * q, e[1] * 1.6 + e[0] * 3.6 * q], cut)], 5), e = DIR[j];
      g.line([...line.slice(0, l + 1), ...curl(line[l], e, 1).slice(1)], o).line([...curl(line[l + 1], [-e[0], -e[1]], 1).slice(1).reverse(), ...line.slice(l + 1), ENDS[j]], o);
    } else g.line([...line, ENDS[j]], o);
    if (g.px < 0.006) g.line(line, { stroke: mix(look.night, look.bone, 0.4), width: 1, alpha: 0.8 * part(g.px, 0.006, 0.003) }); // up close it is two threads, side by side
  }
}

// ================================================================ the spider: a female garden spider, Araneus diadematus, with a cross of white marks on her back
export const REACH = [[17, 25], [47, 22.5], [97, 14.5], [150, 22.5]]; // for each pair of legs: degrees from straight ahead, and how far from her middle the foot stands
/** at: her middle. heading: radians, the way she faces. feet: eight page points, left and right of each pair in turn. lit: how strongly each foot is shaken, 0 to 1. dusk: 1 is a silhouette against the sun. */
export function spider(g, look, { at, heading, feet, lit, shook = null, dusk = 0, hot }) {
  const D = (c) => mix(c, look.coal, dusk), rot = heading + Math.PI / 2, loc = (x, y) => add(turn([x, y], rot), at), O = { stroke: mix(look.edge, look.coal, 0.5), width: 1.2 }, pale = D(mix(look.bone, look.tawny, 0.45)), brown = D(mix(look.tawny, look.coal, 0.5)), out = turn([1, 0], rot);
  const hips = [[1.5, -4.2], [2.1, -3.1], [2.2, -1.9], [1.7, -0.8]], long = [29, 26, 17, 27];
  const leg = (i) => {
    const pair = i >> 1, m = i % 2 ? 1 : -1, a = loc(hips[pair][0] * m, hips[pair][1]), f = feet[i], d = dist(a, f), e = unit([f[0] - a[0], f[1] - a[1]]), k = (-e[1] * out[0] + e[0] * out[1]) * m > 0 ? 1 : -1, nn = [-e[1] * k, e[0] * k], bow = clamp(0.42 * Math.sqrt(Math.max(0, long[pair] ** 2 - d * d)), 1.4, 9), hotness = clamp(lit[i]);
    const C = through([a, add(add(a, e, d * 0.3), nn, bow * 0.95), add(add(a, e, d * 0.62), nn, bow * 0.8), f], 9), S = skin(C, (t) => (t < 0.36 ? 0.82 - 0.2 * Math.abs(t - 0.16) : t < 0.44 ? 0.72 : lerp(0.68, 0.2, (t - 0.44) / 0.56)));
    if (shook) { const w = shook[i]; if (Math.hypot(...w) > 0.12) for (const q of [-1, -0.55, 0.55, 1]) g.line(through([a, add(C[9], w, q * 0.25), add(C[18], w, q * 0.6), add(f, w, q)], 7), { stroke: hot, width: 1.3, alpha: 0.75 * clamp(hotness * 1.4) }); }
    if (g.px < 0.16) g.line(range(30, (q) => { const t = 0.08 + q * 0.03, side = q % 2 ? 1 : -1, p = S.at(t, side), r = S.at(Math.min(1, t + 0.022), side * 2.5); return [p, r]; }), { stroke: mix(pale, hot, hotness), width: 0.8, alpha: 0.75 });
    g.poly(S.outline, { fill: mix(pale, hot, hotness), ...O });
    const ring = (u, v) => g.poly([...range(4, (q) => S.at(lerp(u, v, q / 3), -1)), ...range(4, (q) => S.at(lerp(v, u, q / 3), 1))], { fill: mix(brown, mix(hot, look.coal, 0.5), hotness) });
    if (g.px > 0.14 && hotness > 0.03) { const far = part(g.px, 0.14, 0.24); g.line(C.slice(3), { stroke: hot, width: 0.8 + 4.4 * hotness, alpha: far * clamp(0.25 + hotness), cap: "round" }).circle(f, (1.5 + 5 * hotness) * g.px, { fill: hot, alpha: far * clamp(0.25 + hotness) }); if (hotness > 0.5) return; }
    ring(0.2, 0.31); ring(0.37, 0.46); ring(0.58, 0.67); ring(0.77, 0.83); ring(0.93, 1);
  };
  for (const i of [6, 7, 4, 5, 2, 3, 0, 1]) leg(i);
  g.with({ at, rot }, () => {
    const both = (L) => through([...L, ...L.slice(1, -1).reverse().map(([x, y]) => [-x, y])], 6, true), rust = D(mix(look.tawny, look.ember, 0.35));
    for (const m of [-1, 1]) g.poly(mark([[0.7 * m, -5.6], [1.7 * m, -7.1], [1.2 * m, -8.7]], 0.42), { fill: pale, ...O });
    const front = both([[0, -6.6], [1.25, -6.2], [1.8, -4.9], [2.75, -2.9], [2.3, -0.7], [0, 0.4]]); g.poly(front, { fill: pale, ...O });
    g.with({ clip: front }, () => { g.poly([[-0.9, -6.6], [0.9, -6.6], [0.5, -3], [0.9, 0.6], [-0.9, 0.6], [-0.5, -3]], { fill: brown }); for (const m of [-1, 1]) g.line([[2.7 * m, 0], [2.7 * m, -3], [1.7 * m, -5.4]], { stroke: brown, thick: 0.8 }); });
    for (const [x, y, r] of [[0.42, -6.05, 0.3], [0.5, -5.3, 0.27], [1.12, -5.75, 0.21], [1.32, -5.35, 0.2]]) for (const m of [-1, 1]) g.circle([x * m, y], r, { fill: look.coal, stroke: D(look.bone), width: 0.7 }).circle([x * m - r * 0.3, y - r * 0.3], r * 0.32, { fill: D(shade(look.bone, 0.5)) });
    const back = both([[0, -0.3], [2.4, 0.1], [4.5, 2], [5.1, 4.6], [4.3, 8.2], [2.4, 11.2], [0, 12.6]]);
    if (g.px < 0.16) g.line(range(46, (i) => { const p = back[Math.floor((i / 46) * back.length)], c = [0, 6], e = unit([p[0] - c[0], p[1] - c[1]]); return [p, add(p, e, 0.65 + 0.3 * hash(i, 8))]; }), { stroke: pale, width: 0.8, alpha: 0.7 });
    g.poly(back, { fill: rust, ...O });
    g.with({ clip: back }, () => {
      const moon = (a, r, s) => [...range(25, (i) => { const v = a + (i / 24 - 0.5) * s; return [6 * Math.cos(v), 6 + 7.4 * Math.sin(v)]; }), ...range(25, (i) => { const v = a - (i / 24 - 0.5) * s; return [5.1 * r * Math.cos(v), 6 + 6.4 * r * Math.sin(v)]; })]; g.poly(moon(0.78 - rot, 0.74, 3), { fill: brown, alpha: 0.6 });
      // the leaf-shaped shade along her back, and the white cross on the front of it
      const leaf = (k) => [[0, -0.4], [1.5, 0.6], [2.5, 2.6], [3.3, 4], [2.6, 5.4], [3, 6.3], [2.1, 7.5], [2.4, 8.4], [1.5, 9.6], [1.6, 10.4], [0, 12]].map(([x, y]) => [x * k, y]); g.poly([...leaf(1), ...leaf(-1).reverse()], { fill: D(mix(look.coal, look.tawny, 0.32)), stroke: D(mix(look.bone, look.honey, 0.4)), width: 1.1 });
      for (let i = 0; i < 34; i++) { const x = 5 * spread(i, 31), y = 12 * hash(i, 32); g.circle([x, y], 0.16 + 0.1 * hash(i, 33), { fill: pale, alpha: 0.7 }); }
      const w = D(shade(look.bone, 0.4)); for (const [x, y, a, b] of [[0, 1.1, 0.34, 0.7], [0, 2.7, 0.42, 0.75], [0, 4.2, 0.55, 0.65], [0, 5.7, 0.38, 0.72], [0, 7.2, 0.28, 0.55], [1.15, 3.95, 0.62, 0.36], [-1.15, 3.95, 0.62, 0.36], [2.35, 3.6, 0.5, 0.3], [-2.35, 3.6, 0.5, 0.3]]) g.ellipse([x, y], a, b, { fill: w });
      const L0 = -2.36 - rot; g.poly(range(20, (i) => { const u = i / 19, v = L0 + (u - 0.5) * 1.5; return [4.45 * Math.cos(v), 6 + 5.7 * Math.sin(v)]; }).concat(range(20, (i) => { const u = i / 19, v = L0 - (u - 0.5) * 1.5, w2 = 1 - 0.13 * Math.sin(Math.PI * u); return [4.45 * w2 * Math.cos(v), 6 + 5.7 * w2 * Math.sin(v)]; })), { fill: D(look.bone), alpha: 0.5 * (1 - dusk) });
    });
    g.poly(back, { ...O });
  });
}

// ================================================================ the fly: a house fly, with red eyes and four dark stripes on its back
/** at: its middle. heading: radians. buzz: 0 to 1 blurs the wings. feet: page points for the six feet, or null in the air. */
export function fly(g, look, { at, heading, buzz = 0, t = 0, feet = null, way = null, hot, wrap = 0 }) {
  const rot = heading + Math.PI / 2, loc = (x, y) => add(turn([x, y], rot), at), O = { stroke: mix(look.edge, look.coal, 0.5), width: 1.2 }, gray = mix(look.bone, look.coal, 0.42), dark = mix(look.coal, look.bone, 0.16);
  const wing = (m, a, k) => { const p = (x, y) => add(turn([x * m, y], a * m), [1.1 * m, -1.6]), W = through([[0, 0], [1.7, 0.4], [3.4, 2.6], [3.8, 5.4], [2.7, 7.2], [1.1, 6.6], [0.2, 3.4]].map(([x, y]) => p(x, y)), 6, true); g.poly(W, { fill: look.bone, alpha: k * 0.42 }).poly(W, { stroke: look.bone, width: 1, alpha: k }).line([[[0, 0], [2.4, 3], [3.1, 6.6]], [[0, 0], [1.5, 3.4], [1.9, 7]], [[0, 0], [0.8, 3.4], [0.9, 6.4]], [[1.2, 2.7], [2.2, 2.7]]].map((L) => L.map(([x, y]) => p(x, y))), { stroke: look.bone, width: 0.8, alpha: k * 0.75 }); };
  const hips = [[1.1, -2.9], [1.5, -1.7], [1.2, -0.4]], rest = [[4.6, -6.4], [6, -1.6], [4.4, 4.6]];
  for (let i = 0; i < 6; i++) { const m = i % 2 ? 1 : -1, k = i >> 1, a = loc(hips[k][0] * m, hips[k][1]), f = feet?.[i] ?? loc(rest[k][0] * m * 0.7, rest[k][1] * 0.8 + 1), last = i === 0 && way ? [add(f, way, 3), add(f, way, 2), add(f, way, 1)] : null, e = unit([f[0] - a[0], f[1] - a[1]]), q = m * (k === 2 ? 1 : -1), kn = add(P(a, f, 0.45), [e[1] * q, -e[0] * q], -1.5); g.poly(skin(through([a, kn, ...(last ?? [add(P(kn, f, 0.55), [e[1] * q, -e[0] * q], -0.5)]), f], 8), (u) => lerp(0.3, 0.05, u ** 0.8)).outline, { fill: dark, stroke: mix(look.bone, look.coal, 0.5), width: 0.8 }); }
  g.with({ at, rot }, () => {
    for (const m of [-1, 1]) if (buzz > 0) for (const k of [-1, 0, 1]) wing(m, -0.55 + 0.42 * k * buzz + 0.12 * buzz * Math.sin(t * 40 + k), 0.75 - 0.25 * buzz * Math.abs(k) - 0.2 * buzz); else if (wrap < 0.98) wing(m, lerp(-0.25, 0.3, wrap), 0.75 * (1 - wrap));
    const tail = through([[0, 0], [1.6, 0.6], [2, 2.2], [1.3, 4.3], [0, 5.1], [-1.3, 4.3], [-2, 2.2], [-1.6, 0.6]], 6, true); g.poly(tail, { fill: mix(look.tawny, look.bone, 0.35), ...O }); g.with({ clip: tail }, () => { g.rect(-0.35, 0, 0.7, 5.4, { fill: dark }); g.line([1.5, 2.8, 4].map((y) => [[-2, y - 0.2], [0, y + 0.25], [2, y - 0.2]]), { stroke: dark, width: 0.9 }); });
    const mid = through([[0, -3.6], [1.4, -3.2], [1.9, -1.6], [1.3, 0.2], [0, 0.7], [-1.3, 0.2], [-1.9, -1.6], [-1.4, -3.2]], 6, true); g.poly(mid, { fill: gray, ...O }); g.with({ clip: mid }, () => { for (const x of [-1.15, -0.42, 0.42, 1.15]) g.line([[x, -3.4], [x * 1.05, 0.4]], { stroke: dark, thick: 0.28, cap: "butt" }); });
    g.ellipse([0, -4.3], 1.45, 0.95, { fill: gray, ...O }); for (const m of [-1, 1]) g.ellipse([1.05 * m, -4.35], 0.72, 0.98, { fill: hot, ...O }, 0.3 * m).circle([1.05 * m - 0.22, -4.7], 0.2, { fill: mix(look.bone, hot, 0.2) });
    // silk, wound around it from one end to the other
    if (wrap > 0) { const E = range(40, (i) => [4 * Math.cos((i / 40) * TAU), 6 * Math.sin((i / 40) * TAU) - 0.4]); g.with({ clip: [[-9, -9], [9, -9], [9, lerp(-7, 6.5, wrap)], [-9, lerp(-7, 6.5, wrap) + 1.5]] }, () => { g.poly(E, { fill: look.bone, alpha: 0.62, stroke: look.bone, width: 1.4 }); g.with({ clip: E }, () => g.line(range(34, (i) => { const y = -7 + i * 0.42, k = 2.2 * spread(i, 61); return through([[-4.2, y + k], [0, y + 0.8], [4.2, y - k]], 4); }), { stroke: shade(look.bone, 0.5), width: 1, alpha: 0.9 })); }); }
  });
}
/** Up close, under a millimeter: glue sits in beads on the spiral thread, the spoke that crosses it is bare, and a foot of the fly is stuck in the beads.
 *  Called twice, so that the fly is between: first the thread with its beads, then the foot.
 *  c: the crossing. along: unit vector of the sticky thread. out: unit vector of the spoke. foot: where the foot touches, from: the way its leg comes. */
export function glue(g, look, { c, along, back, foot, from }, layer) {
  if (g.px > 0.013) return; const show = part(g.px, 0.013, 0.006), white = shade(look.bone, 0.5), amber = mix(look.honey, look.bone, 0.35), O = { stroke: look.coal, width: 1 }, nn = [-along[1], along[0]], turnTo = Math.atan2(along[1], along[0]);
  const F = (x, y) => [foot[0] + from[0] * y - from[1] * x, foot[1] + from[1] * y + from[0] * x]; // x across the foot, y up the leg
  if (layer === "thread") return void g.with({ alpha: show }, () => {
    // glue pulled out into strings where the foot tugs at it
    for (const [d, x, y] of [[-0.23, -0.055, 0.17], [-0.13, -0.05, 0.07], [0.11, 0.05, 0.08], [0.2, 0.055, 0.2], [0.26, 0.058, 0.27]]) { const a = add(foot, along, d), b = F(x, y); g.poly(skin([a, add(P(a, b, 0.33), nn, 0.004), P(a, b, 0.66), b], (u) => 0.0032 + 0.012 * (2 * u - 1) ** 6).outline, { fill: amber, stroke: look.coal, width: 0.7 }); }
    const bead = (d, r) => { const p = add(d < 0 ? add(c, back, -d) : add(c, along, d), nn, 0.0015 * Math.sin(d * 40)); g.ellipse(p, r * 1.22, r, { fill: g.linear(add(p, [0, -r]), add(p, [0, r]), [[0, mix(amber, white, 0.35)], [0.55, amber], [1, shade(look.honey, -0.3)]]), ...O }, turnTo).ellipse(add(p, [-r * 0.34, -r * 0.42]), r * 0.34, r * 0.2, { fill: white }, turnTo).ellipse(add(p, [r * 0.3, r * 0.5]), r * 0.4, r * 0.14, { fill: mix(look.honey, white, 0.5), alpha: 0.8 }, turnTo); };
    for (let i = -20; i <= 20; i++) { const d = (i + 0.5) * 0.112 + 0.012 * spread(i + 40, 51); if (Math.abs(d) < 0.035) continue; bead(d, 0.034 + 0.007 * spread(i + 40, 52)); if (hash(i + 40, 53) > 0.25) bead(d + 0.056, 0.0105 + 0.003 * hash(i + 40, 54)); }
  });
  // the foot: five short joints, two claws, two pads and many hairs. It comes once the fly's head is out of the way
  g.with({ alpha: part(g.px, 0.0055, 0.003) }, () => {
    const coal = mix(look.coal, look.bone, 0.13), S = (y) => 0.05 + 0.016 * y + 0.011 * Math.abs(Math.sin((y / 0.2) * Math.PI)), H = { stroke: mix(look.bone, look.coal, 0.35), width: 1 };
    g.line(range(84, (i) => { const y = 0.05 + (i >> 1) * 0.052, m = i % 2 ? 1 : -1, l = 0.05 + 0.05 * hash(i, 55); return through([F(S(y) * m * 0.9, y), F((S(y) + l * 0.6) * m, y - l * 0.3), F((S(y) + l) * m, y - l * 1.05)], 3); }), H);
    for (const m of [-1, 1]) { g.ellipse(F(0.032 * m, -0.018), 0.036, 0.024, { fill: mix(look.bone, look.tawny, 0.4), ...O }, Math.atan2(from[1], from[0]) + 0.5 * m); g.poly(mark([F(0.036 * m, 0.02), F(0.082 * m, -0.02), F(0.07 * m, -0.085)], 0.011), { fill: coal, stroke: mix(look.bone, look.coal, 0.4), width: 0.9 }); }
    const ys = range(90, (i) => -0.03 + (i / 89) ** 1.3 * 2.43), R = (y) => S(Math.max(0, y)) * Math.sqrt(clamp((y + 0.03) / 0.05)), strip = (a, b) => [...ys.map((y) => F(a * R(y), y)), ...ys.map((y) => F(b * R(y), y)).reverse()]; g.poly(strip(-1, 1), { fill: coal }).poly(strip(0.25, 1), { fill: look.coal, alpha: 0.75 }).poly(strip(-0.95, -0.35), { fill: mix(coal, look.tawny, 0.45), alpha: 0.7 }).poly(strip(-1, 1), { stroke: mix(look.bone, look.coal, 0.45), width: 1.2 }); g.line(range(11, (i) => [F(-S(0.2 * i + 0.2) * 0.96, 0.2 * i + 0.2), F(0, 0.2 * i + 0.185), F(S(0.2 * i + 0.2) * 0.96, 0.2 * i + 0.2)]), { stroke: mix(look.bone, look.coal, 0.5), width: 1 }); g.line([range(20, (i) => F(-0.55 * S(0.03 + i * 0.08), 0.03 + i * 0.08))], { stroke: look.bone, width: 1.6, alpha: 0.5 });
  });
}
