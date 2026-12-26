// The animals and materials shared by the Animals drawings. 1 unit is 1 cm for everything with a backbone.
// Side views face right with the ground at y = 0, so a zebra's back is near y = -128. Every part returns the points other things need.
import { P, TAU, add, clamp, dist, hash, lerp, mod, perp, phase, polar, rad, range, smooth, spread, sub, through, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

// ================================================================ bodies along a curve
/** A body along a backbone: snakes, fish, tails, necks, antennae. spine: points from tail to head (or head to tail).
 *  wide: half width, as a number or a function of t (0 to 1), or [left, right] for an uneven body.
 *  Gives { outline, left, right, at(t, k) }: at() is the point t of the way along and k across (-1 left edge, 0 middle, 1 right edge). */
export function skin(spine, wide) {
  const n = spine.length - 1, d = spine.map((_, i) => unit(sub(spine[Math.min(i + 1, n)], spine[Math.max(i - 1, 0)]))), W = (t) => { const v = typeof wide === "function" ? wide(t) : wide; return Array.isArray(v) ? v : [v, v]; };
  const at = (t, k = 0) => { const q = clamp(t) * n, i = Math.min(n - 1, Math.floor(q)), u = q - i, [l, r] = W(clamp(t)); return add(P(spine[i], spine[i + 1], u), perp(unit(P(d[i], d[i + 1], u))), k < 0 ? k * l : k * r); };
  const left = range(n + 1, (i) => at(i / n, -1)), right = range(n + 1, (i) => at(i / n, 1));
  return { spine, left, right, outline: [...left, ...[...right].reverse()], at };
}
/** One brush mark that swells and tapers: a stripe, a hair, a blade of grass. pts: 2 or more points. wide: half width at its widest, or a function of t. */
export const mark = (pts, wide, n = 5) => skin(pts.length > 2 ? through(pts, n) : range(6, (i) => P(pts[0], pts[1], i / 5)), typeof wide === "function" ? wide : (t) => wide * Math.max(0.04, Math.sin(Math.PI * (0.05 + 0.92 * t))) ** 0.62).outline;

// ================================================================ how four legs move
// Legs are numbered 0 hind far, 1 hind near, 2 fore far, 3 fore near (near is the side toward the reader).
// lands: the moment in the stride, 0 to 1, when each foot comes down. duty: the share of the stride a foot stays down. stride: cm covered per stride.
export const GAITS = {
  stand: { stride: 0, duty: 1, lands: [0, 0, 0, 0], lift: 0, fold: 0, place: [9, -7, -6, 5], bob: 0, rock: 0, flex: 0, neck: -56, head: 40, tail: 0 },
  graze: { stride: 0, duty: 1, lands: [0, 0, 0, 0], lift: 0, fold: 0, place: [12, -9, -13, 12], bob: 0, rock: 0, flex: 0, neck: 57, head: 87, tail: 0 },
  walk: { stride: 160, duty: 0.62, lands: [0.5, 0, 0.75, 0.25], lift: 0.3, fold: 0.62, bob: 1.2, rock: 0.8, flex: 0, neck: -42, head: 42, tail: 0.1 },
  trot: { stride: 250, duty: 0.37, lands: [0.5, 0, 0, 0.5], lift: 0.62, fold: 0.85, bob: 3.5, rock: 0, flex: 0, neck: -48, head: 38, tail: 0.45 },
  gallop: { stride: 430, duty: 0.21, lands: [0, 0.12, 0.34, 0.5], lift: 1, fold: 1, bob: 5, rock: 4.6, flex: 7, neck: -31, head: 31, tail: 1 },
  bound: { stride: 520, duty: 0.17, lands: [0, 0.09, 0.42, 0.52], lift: 0.8, fold: 0.9, bob: 5, rock: 4, flex: 20, neck: -12, head: 16, tail: 1 }, // a cat at full speed: off the ground twice in each stride
  swim: { stride: 170, duty: 0.44, lands: [0.5, 0, 0, 0.5], lift: 1.05, fold: 0.85, afloat: 22, bob: 1.5, rock: 1, flex: 0, neck: -47, head: 30, tail: 0.5 },
};
const FORE = [[0, -1, 0, 52], [0.13, -1.2, -17, 84], [0.33, -0.62, -43, 108], [0.54, 0.16, -49, 88], [0.74, 0.92, -36, 36], [0.9, 1.34, -14, -2], [1, 1, 0, 0]];
const HIND = [[0, -1, 0, 50], [0.13, -1.28, -14, 74], [0.33, -0.7, -31, 84], [0.54, 0.1, -35, 62], [0.74, 0.8, -26, 24], [0.9, 1.22, -10, 0], [1, 1, 0, 0]];
const glide = (K, v, c) => { let i = 1; while (i < K.length - 1 && v > K[i][0]) i++; const a = K[i - 1], b = K[i], h = b[0] - a[0], u = clamp((v - a[0]) / h), m = (j) => (j <= 0 || j >= K.length - 1 ? 0 : (K[j + 1][c] - K[j - 1][c]) / (K[j + 1][0] - K[j - 1][0])), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * m(i - 1) + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * m(i); };
/** Where one foot is at this moment of the stride: { x (cm ahead of its hip or shoulder), y (up is negative), roll (degrees the foot is folded back), down }.
 *  While it is down it moves back exactly as fast as the ground, so feet never slide: the ground passes one `stride` for each turn of `phase`. */
export function foot(gait, leg, ph) {
  const G = typeof gait === "string" ? GAITS[gait] : gait; if (!G.stride) return { x: G.place?.[leg] ?? 0, y: 0, roll: 0, down: true, since: 0 };
  const u = mod(ph - G.lands[leg], 1), R = (G.stride * G.duty) / 2;
  if (u < G.duty) { const k = u / G.duty; return { x: lerp(R, -R, k), y: G.afloat ? -G.afloat * 0.4 : 0, roll: (G.afloat ? 30 : 50) * phase(k, 0.55, 1), down: !G.afloat, since: u }; }
  const v = (u - G.duty) / (1 - G.duty), K = leg < 2 ? HIND : FORE;
  return { x: R * glide(K, v, 1), y: glide(K, v, 2) * G.lift - (G.afloat ?? 0) * 0.4, roll: glide(K, v, 3) * lerp(1, G.fold, smooth(v * 6)), down: false, since: u };
}

// ================================================================ skeletons
// Every outline is drawn standing, then carried by the skeleton. Segments of a leg: [which bone, how far along it, front edge, back edge].
const EQUID = {
  back: [[36, -131], [14, -126.5], [-12, -125.5], [-34, -129], [-52, -129], [-65, -121], [-71, -110]], under: [[-73.5, -98], [-71, -86], [-60, -76], [-34, -76], [-18, -70], [4, -64.5], [24, -66], [42, -72], [57, -80], [66, -92], [67, -105], [58, -121]],
  hip: [-46, -101], shoulder: [38, -75], hind: [31.6, 34, 33, -8.5, 8.2], fore: [34, 29], rootH: -53, rootF: 42, pastern: [-5.5, -13.5],
  neck: [[26, -96], [49, -109]], reach: 62, girth: [24, 26.5, 20.5, 16, 13.4], poll: [3.5, 9], rump: [-68, -117],
  hindleg: [[0, 0.1, 16, 21], [0, 0.6, 14, 25.5], [1, 0.02, 9.5, 27], [1, 0.3, 8.5, 16.5], [1, 0.62, 6.6, 8.5], [1, 0.9, 5.4, 6.2], [2, 0.02, 5.4, 7], [2, 0.18, 4.4, 5], [2, 0.5, 3.4, 4], [2, 0.84, 3.6, 4.2], [3, 0.0, 4.5, 5.2], [3, 0.5, 3.6, 3.6], [3, 1, 4.1, 4.1]],
  foreleg: [[0, -0.42, 14, 13], [0, 0, 10.5, 11.5], [0, 0.28, 8.2, 7.8], [0, 0.62, 6, 5.4], [0, 0.9, 4.9, 4.6], [1, 0.02, 5.9, 4.8], [1, 0.2, 4.2, 4.4], [1, 0.52, 3.4, 3.8], [1, 0.86, 3.6, 4.2], [2, 0, 4.5, 5.2], [2, 0.5, 3.6, 3.6], [2, 1, 4.1, 4.1]],
  toe: [[-4.8, 0], [7, 0], [6.6, -1.6], [3.7, -7.2], [-4.4, -6.6]],
  head: [[-4, 1], [1, -4], [8, -6.8], [16, -6.6], [26, -4.2], [36, -1.6], [44, 0.2], [49.5, 2.8], [52.4, 7], [51.8, 11.4], [49.6, 13.6], [48.6, 16.6], [45, 18.8], [40, 18], [35, 16.6], [28, 18.4], [20, 22.2], [12, 25], [4, 24], [-2, 19]],
};
const CAT = {
  back: [[34, -101], [14, -98], [-10, -97], [-30, -100], [-46, -99], [-58, -92], [-63, -82]], under: [[-62, -70], [-54, -60], [-42, -56], [-30, -60], [-16, -58], [4, -53], [22, -50], [36, -51], [48, -57], [56, -68], [57, -80], [50, -93]],
  hip: [-44, -78], shoulder: [34, -56], hind: [30, 34, 27, -14, 20], fore: [33, 20], rootH: -47, rootF: 38, pastern: [-3, -7],
  neck: [[24, -74], [42, -83]], reach: 36, girth: [18, 19, 16.5, 15, 14], poll: [3, 10], rump: [-61, -86],
  hindleg: [[0, 0.1, 15, 17], [0, 0.6, 13, 21], [1, 0.02, 9, 21], [1, 0.32, 7.4, 11], [1, 0.66, 5.4, 6], [1, 0.92, 4.4, 5.2], [2, 0.03, 4.4, 5.4], [2, 0.3, 4, 4.2], [2, 0.75, 4, 3.8], [3, 0, 4.6, 4.2], [3, 1, 5.4, 4.6]],
  foreleg: [[0, -0.42, 13, 12], [0, 0, 9.5, 10], [0, 0.3, 7.4, 7], [0, 0.66, 5.8, 5.4], [0, 0.94, 5.2, 5], [1, 0.1, 5, 4.8], [1, 0.5, 4.8, 4.2], [2, 0, 5, 4.2], [2, 1, 5.6, 4.8]],
  toe: [[-5.6, 0], [2, 0], [9, -0.4], [10.4, -3.4], [7.4, -6.6], [1.5, -8.2], [-5, -7]],
  head: [[-5, 2], [0, -4], [7, -6.6], [13, -6], [17, -3.8], [23, -1.2], [29, 0.4], [32.4, 3], [32.4, 7], [30.6, 10], [30, 13.8], [26, 16.4], [19, 17], [12, 20], [4, 20.6], [-4, 16]],
};
const two = (A, T, l1, l2, s) => { const d = clamp(dist(A, T), Math.abs(l1 - l2) + 0.5, (l1 + l2) * 0.9995), u = unit(sub(T, A)), a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); return { mid: turn(add(A, u, l1), s * a, A), end: add(A, u, d) }; };
/** A leg's edges from its joints: the width follows the bones and bends with them. */
function limb(J, prof) {
  const D = range(J.length - 1, (i) => unit(sub(J[i + 1], J[i]))), front = [], back = [], bend = (i) => (i < 1 || i >= D.length ? 0 : Math.acos(clamp(D[i - 1][0] * D[i][0] + D[i - 1][1] * D[i][1], -1, 1))), tuck = (i, u) => 1 - 0.5 * phase(Math.max(bend(i) * (1 - u * 1.6), bend(i + 1) * (u * 1.6 - 0.6)), 1, 2.1);
  for (const [i, u, f, b] of prof) { const c = add(J[i], sub(J[i + 1], J[i]), u), a = D[Math.max(0, i - 1)], z = D[Math.min(D.length - 1, i + 1)], v = clamp(u), n = perp(unit(v < 0.5 ? P(unit(P(a, D[i], 0.5)), D[i], v * 2) : P(D[i], unit(P(D[i], z, 0.5)), v * 2 - 1))); front.push(add(c, n, -f)); back.push(add(c, n, b > 14 ? b * tuck(i, u) : b)); }
  const F = through(front, 4), K = through(back, 4), n = F.length - 1; return { F, K, outline: [...F, ...[...K].reverse()], at: (t, k) => { const q = clamp(t) * n, i = Math.min(n - 1, Math.floor(q)), v = q - i; return P(P(F[i], F[i + 1], v), P(K[i], K[i + 1], v), (k + 1) / 2); }, n };
}
/** The posed skeleton of a "zebra" or a "lion", without paint. o: gait (a name, or [from, to, how far] to change gait), phase (turns of the stride),
 *  neck and head (degrees added), ears [near, far] (degrees), crouch (cm lower), tail (0 hangs, 1 streams back), sway. For shadows, cutaways and anything drawn over the animal. */
export function pose(kind, o = {}) {
  const K = kind === "lion" ? CAT : EQUID, ph = o.phase ?? 0, g = o.gait ?? "stand", mixd = Array.isArray(g) ? [[GAITS[g[0]], 1 - g[2]], [GAITS[g[1]], g[2]]].filter((q) => q[1] > 0) : [[GAITS[g], 1]];
  const sum = (f) => mixd.reduce((s, [G, w]) => s + f(G) * w, 0), wave = (c, k) => sum((G) => G[k] * Math.cos(TAU * ((G === GAITS.trot || G === GAITS.walk || G === GAITS.swim ? 2 : 1) * (ph - c))));
  const bob = wave(0.88, "bob") + (o.crouch ?? 0), rock = rad(wave(0.17, "rock")), flex = rad(wave(0.95, "flex")) - rad(sum((G) => G.flex) * 0.2), afloat = sum((G) => (G.afloat ? 1 : 0)), tilt = rock + rad(7) * afloat;
  const mid = [-8, K.back[2][1] + 14], c = [0, mid[1] + 16], lift = kind === "lion" ? bob * 0.8 : bob;
  const B = (p) => { const w = smooth((mid[0] + 14 - p[0]) / 34), q = w ? turn(p, -flex * w, mid) : p, r = turn(q, -tilt, c); return [r[0], r[1] + (o.crouch ?? 0) - (lift - (o.crouch ?? 0))]; };
  const feet = [], legs = range(4, (j) => {
    const hind = j < 2, far = j % 2 === 0, f = mixd.reduce((s, [G, w]) => { const q = foot(G, j, ph); return { x: s.x + q.x * w, y: s.y + q.y * w, roll: s.roll + q.roll * w, down: s.down && q.down, since: q.since }; }, { x: 0, y: 0, roll: 0, down: true });
    const S = [far ? 4 : 0, far ? -3.5 : 0], h = add([(hind ? K.rootH + (kind === "lion" ? 8 : 6) * sum((G) => G.flex / 7) : K.rootF) + f.x, f.y], S), tp0 = K.toe[1][0], R = (q) => add(h, turn(q, rad(f.roll), f.y > -1 ? [tp0, 0] : [tp0 * clamp(1 + f.y / 12), 0])), T = R(K.pastern), cor = R([-0.4, -6]); feet.push({ ...f, at: h });
    if (hind) { const [a, b, m, fo, co] = K.hind, H = add(B(K.hip), S), L = add([a * Math.cos(rad(fo)), a * Math.sin(rad(fo))], [m * Math.cos(rad(co)), m * Math.sin(rad(co))]), l1 = Math.hypot(...L), off = Math.atan2(L[1], L[0]), q = two(H, T, l1, b, -1), th = Math.atan2(q.mid[1] - H[1], q.mid[0] - H[0]) - off, st = polar(a, th + rad(fo), H), hk = add(st, sub(q.end, q.mid)); return { ...limb([H, st, hk, q.end, cor], K.hindleg), J: [H, st, hk, q.end, cor], f, h, toe: K.toe.map(R) }; }
    const E = add(add(B(K.shoulder), S), [f.x * 0.3, Math.min(0, f.y * 0.12) - Math.abs(f.x) * 0.03]), q = two(E, T, K.fore[0], K.fore[1], -1); return { ...limb([E, q.mid, q.end, cor], K.foreleg), J: [E, q.mid, q.end, cor], f, h, toe: K.toe.map(R) };
  });
  const back = K.back.map(B), under = K.under.map(B), trunk = through([...back, ...under], 6, true);
  const na = rad(sum((G) => G.neck) + (o.neck ?? 0) + wave(0.52, "rock") * 1.3) - tilt * 0.4, N0 = B(K.neck[0]), N1 = B(K.neck[1]), arch = 0.16, ns = through([N0, N1, polar(K.reach * 0.36, na - arch, N1), polar(K.reach * 0.7, na - arch * 0.3, N1), polar(K.reach, na + arch * 0.3, N1)], 7), nk = skin(ns, (t) => { const q = t * 4, i = Math.min(3, Math.floor(q)); return lerp(K.girth[i], K.girth[i + 1], smooth(q - i)); });
  const ha = rad(sum((G) => G.head) + (o.head ?? 0)) - tilt * 0.3, O = sub(ns.at(-1), turn(K.poll, ha)), Hd = (p) => add(O, turn(p, ha)), head = through(K.head, 5, true).map(Hd);
  const tl = clamp(sum((G) => G.tail) + (o.tail ?? 0)), tp = B(K.rump), long = kind === "lion" ? 78 : 58, tail = through(range(6, (i) => { const u = i / 5, sw = Math.sin(TAU * (ph - u * 0.55) + (o.sway ?? 0)) * (3 + 7 * tl) * u + (o.sway ? Math.sin(o.sway) * 5 * u : 0); return kind === "lion" ? add(tp, [-long * (0.35 + 0.6 * tl) * u - 4 * u, long * (0.85 - 0.75 * tl) * Math.sin(u * 1.9) - 14 * u * u + sw]) : add(tp, [-long * Math.sin(u * 1.5) * lerp(0.2, 0.86, tl) - 3 * u, long * u * lerp(1, 0.34, tl) + sw]); }), 5);
  return { kind, K, B, Hd, legs, feet, trunk, neck: nk, head, ha, na, tail, back: B([-4, K.back[2][1]]), withers: B(K.back[0]), eye: Hd(kind === "lion" ? [15.5, 1.6] : [15.5, 2.6]), nose: Hd(K.head[kind === "lion" ? 8 : 8]), ear: Hd([2, -2]), rump: tp };
}
const ears = (K, near, far) => (K === EQUID ? [far, near].map((a, i) => ({ c: [i ? 1.5 : 5.5, i ? -2 : -4], a: rad(-100 + a), l: 18, w: 4.6 })) : [far, near].map((a, i) => ({ c: [i ? 1 : 6, i ? -1 : -4], a: rad(-104 + a), l: 9.5, w: 5.2 })));
const leaf = (c, a, l, w, k = 1) => { const d = [Math.cos(a), Math.sin(a)], n = perp(d); return through([c, add(add(c, n, -w * k), d, l * 0.34), add(add(c, n, -w * 0.72 * k), d, l * 0.74), add(c, d, l), add(add(c, n, w * 0.78 * k), d, l * 0.68), add(add(c, n, w * k), d, l * 0.28)], 5, true); };
const wind = (m) => { let a = 0; for (let i = 0; i < m.length; i++) { const [x0, y0] = m[i], [x1, y1] = m[(i + 1) % m.length]; a += x0 * y1 - x1 * y0; } return a > 0 ? m : [...m].reverse(); };
/** The animal as one flat shape: a list of rings for g.poly. map moves every point, so a shadow is silhouette(p, ([x, y]) => [x + y * 0.4, y * -0.3]). */
export function silhouette(p, map = (q) => q, step = 1) {
  const E = ears(p.K, 0, 0).map((e) => leaf(e.c, e.a, e.l, e.w).map(p.Hd)), T = skin(p.tail, p.kind === "lion" ? (t) => (t > 0.86 ? 4 : 2) : (t) => (t < 0.4 ? 2.4 : 6 * Math.sin(Math.PI * (0.35 + 0.62 * t)))).outline;
  return ((p.kept ??= {})["rings" + step] ??= [p.trunk, p.neck.outline, p.head, T, ...E, ...p.legs.flatMap((L) => [L.outline, L.toe])].map((r) => wind(step > 1 && r.length > 24 ? r.filter((_, i) => i % step === 0) : r))).map((r) => r.map(map));
}

// ================================================================ the zebra
// Stripes are drawn on a standing zebra and carried by its skeleton. Each is a path and a half width.
const BARREL = [
  [[[45, -119], [47, -109], [51, -99], [59, -90]], 2.7], [[[30, -131], [31, -112], [34, -94], [41, -79]], 3.6], [[[19, -129], [19, -108], [21, -88], [27, -67]], 3.7], [[[8, -127], [7, -106], [8, -86], [13, -65]], 3.7],
  [[[-3, -127], [-6, -106], [-6, -86], [-1, -65]], 3.6], [[[-14, -127], [-18, -108], [-19, -90], [-14, -68]], 3.4], [[[-24, -128], [-27, -119], [-28, -112]], 2.6], [[[-34, -130], [-37, -125], [-38, -121]], 2.2]];
const HAUNCH = [
  [[[-23, -71], [-30, -90], [-41, -108], [-57, -122], [-63, -124]], 3.5], [[[-29, -73], [-37, -86], [-48, -99], [-62, -110], [-71, -113]], 3.6], [[[-32, -71], [-42, -80], [-53, -89], [-66, -97], [-74, -100]], 3.6]];
const FACE = [
  [[[2, -3], [-1, 8], [3, 21]], 1.5], [[[8.5, -6.4], [6, 5], [8.5, 15], [13, 24]], 1.5], [[[14.5, -6.6], [11, -2.4], [10.2, 3]], 1.2], [[[14, 6.8], [13.5, 13], [18.5, 21.6]], 1.4], [[[19.5, 5.4], [19.5, 12], [24.5, 19.4]], 1.35], [[[25, 4.4], [25.6, 11], [30, 17]], 1.2], [[[30.6, 4], [31.4, 9.6], [34.6, 15]], 1.1],
  [[[17, -5.6], [27, -2.6], [39, 0.4]], 1], [[[20.5, -2], [29, 0], [39, 2.8]], 0.95]];
const LEGS = { 1: [[0, 0.285, 3.6], [0, 0.385, 3.1], [0, 0.48, 2.5], [0, 0.565, 2.2], [0, 0.645, 2], [0, 0.72, 1.8], [0, 0.79, 1.7], [0, 0.855, 1.6]], 3: [[0, 0.195, 2.9], [0, 0.275, 2.7], [0, 0.35, 2.4], [0, 0.43, 2.2], [0, 0.51, 2], [0, 0.59, 1.8], [0, 0.665, 1.7], [0, 0.74, 1.6], [0, 0.81, 1.5], [0, 0.875, 1.4]] };
/** A plains zebra, seen from the side and facing right. at: the point on the ground under its middle. size: 1 is an adult mare, 0.62 a foal. flip: face left.
 *  Everything pose() takes, plus seed (no two coats are the same), dim (0 to 1, sinks toward the color `into`), look for a ghost with alpha. Returns pose points in page coordinates. */
export function zebra(g, look, o = {}) {
  const { at = [0, 0], size = 1, flip = false, seed = 0, dim = 0, into = look.ground } = o, p = o.pose ?? pose("zebra", o), px = g.px / size, fine = px < 0.55, quick = px > 0.8, keep = (k, f) => (quick ? ((p.kept ??= {})[k] ??= f()) : f()); // small zebras that share a pose share their shapes
  const low = p.na > 0.3, barrel = () => keep("barrel", () => (low ? [[[[46, -124], [51, -110], [53, -96], [52, -82]], 3], ...BARREL.slice(1)] : BARREL).map(([q, w], i) => mark(q.map((v, k) => p.B(add(v, [j(i, 3 + k), 0]))), (t) => w * (i ? (t < 0.12 ? 0.75 + 2 * t : 1) : Math.min(1, 0.1 + t * 3)) * (1 - 0.82 * smooth((t - 0.45) / 0.55)))));
  const c = (k) => (dim ? mix(k, into, dim) : k), bone = c(look.bone), coal = c(look.coal), edge = c(look.edge), under = c(shade(mix(look.bone, look.tawny, 0.34), -0.16)), j = (i, s) => spread(i + seed * 53, s) * 1.5;
  const thigh = () => { g.poly([wind(p.legs[1].outline), wind(p.legs[3].outline)], { fill: g.linear(p.B([0, -96]), p.B([0, -28]), [[0, alpha(look.tawny, 0)], [0.275, alpha(look.tawny, 0.2)], [0.5, alpha(mix(look.tawny, look.coal, 0.35), 0.55)], [0.72, alpha(look.tawny, 0.16)], [1, alpha(look.tawny, 0)]]), blend: "multiply" }); }, belly = () => { const lo = p.B([0, -62]), hi = p.B([0, -96]); g.poly(p.trunk, { fill: g.linear(hi, lo, [[0, alpha(look.tawny, 0)], [0.55, alpha(look.tawny, 0.2)], [1, alpha(mix(look.tawny, look.coal, 0.35), 0.55)]]), blend: "multiply" }); };
  g.with({ at, scale: [flip ? -size : size, size], alpha: o.alpha }, () => {
    const O = { stroke: edge, width: 2.5 }, Oo = quick && px > 1.2 ? {} : O, leg = (n) => {
      const L = p.legs[n], far = n % 2 === 0, k = far ? n + 1 : n, from = Math.round(L.n * (n < 2 ? 0.27 : 0.16));
      if (quick) { if (px <= 1.2 || !far) g.poly([L.toe, L.outline], { ...O, width: 2 }); } else { g.poly(L.toe, { ...O }); if (far) g.poly(L.outline, O); else g.line([L.F.slice(from), L.K.slice(from)], O); }
      g.poly(L.outline, { fill: far ? under : bone });
      if (!far && !quick) g.with({ clip: L.outline }, () => g.line(L.K.slice(from + (n < 2 ? 9 : 5)), { stroke: under, thick: 3.4, alpha: 0.75, cap: "butt" }));
      if (px > 1.3 && far) return void g.poly(L.toe, { fill: coal });
      const bands = keep("leg" + n, () => LEGS[k].filter((_, i) => !far || i > 0).map(([, t, w], i) => { const slope = n < 2 ? lerp(0.075, 0.01, clamp(t * 1.5)) : 0.028, u = t + j(i, k) * 0.004, dt = w / 118, up = range(7, (q) => { const x = q / 6; return L.at(u + slope * (0.5 - x) * 1.6 - dt * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.8 * x))), x * 2.04 - 1.02); }), dn = range(7, (q) => { const x = 1 - q / 6; return L.at(u + slope * (0.5 - x) * 1.6 + dt * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.8 * x))), x * 2.04 - 1.02); }); return [...up, ...dn]; }));
      g.poly(bands, { fill: far ? mix(coal, under, 0.16) : coal });
      g.poly(L.toe, { fill: coal });
    };
    const T = keep("tail", () => skin(p.tail.slice(0, 13), (t) => 2.7 - 0.9 * t)), tuft = keep("tuft", () => skin(p.tail.slice(10), (t) => 0.5 + 6 * Math.max(0, Math.sin(Math.PI * (0.07 + 0.9 * t))) ** 1.1));
    // a line around the whole animal, then the paint over it, so parts join without seams
    leg(0); leg(2);
    if (Oo === O) g.poly(T.outline, O); g.poly(tuft.outline, { ...Oo, fill: coal });
    const nape = p.neck.at(1, -0.42);
    if (quick) g.poly([p.trunk, p.neck.outline, p.head], O); else for (const r of [p.legs[1].outline, p.legs[3].outline, p.trunk, p.neck.outline, p.head]) g.poly(r, O);
    g.poly(T.outline, { fill: bone }).poly(tuft.outline, { fill: coal }); if (fine) g.poly(range(5, (i) => { const a = T.at(i / 6 + 0.05, -1), b = T.at(i / 6 + 0.05, 1), e = T.at(i / 6 + 0.12, 1), f = T.at(i / 6 + 0.12, -1); return [a, b, e, f]; }), { fill: coal });
    const [far, near] = ears(p.K, ...(o.ears ?? [0, 0])), ear = (e, back) => { const E = leaf(e.c, e.a, e.l, e.w).map(p.Hd); g.poly(E, { fill: back ? under : bone, ...Oo, width: 1.3 }); if (px > 1.6) return; g.poly(leaf(add(e.c, [Math.cos(e.a), Math.sin(e.a)], 2), e.a, e.l * 0.62, e.w * 0.5).map(p.Hd), { fill: mix(coal, bone, back ? 0.2 : 0.34) }); const tip = leaf(add(e.c, [Math.cos(e.a), Math.sin(e.a)], e.l * 0.7), e.a, e.l * 0.32, e.w * 0.62).map(p.Hd); g.poly(tip, { fill: coal }); };
    ear(far, true);
    // mane: an upright brush that carries on the stripes of the neck
    const mt = [0.3, 1.0], crest = range(33, (i) => { const t = lerp(...mt, i / 32); return p.neck.at(t, -0.985); }), hd = [[0.5, -1.6], [2.6, -3.6], [4.6, -5]].map(p.Hd), base = [...crest, ...hd], N = base.length, up = (i, h) => { const a = base[Math.max(0, i - 1)], b = base[Math.min(N - 1, i + 1)], n = perp(unit(sub(b, a))), q = i / (N - 1), H = h * Math.min(1, 0.25 + q * 5, (1 - q) * 5.5 + 0.18) * (1 + 0.05 * Math.sin(i * 2.4)); return add(add(base[i], n, -H), unit(sub(b, a)), -H * 0.05); };
    const crown = keep("crown", () => range(N, (i) => up(i, 11))); if (Oo === O) g.line(crown, O); g.poly([...base, ...[...crown].reverse()], { fill: bone });
    const lum = range(10, (i) => [0.33 + i * 0.079, 0.0265]);
    const H = p.legs[1].J[0], th = Math.atan2(p.legs[1].J[1][1] - H[1], p.legs[1].J[1][0] - H[0]) - rad(71.5), carry = (v) => { const a = p.B(v), w = smooth((v[1] + 118) / 46) * 0.85; return P(a, add(H, turn(sub(v, p.K.hip), th)), w); };
    const haunch = () => keep("haunch", () => HAUNCH.map(([q, w], i) => mark(q.map((v, k) => carry(add(v, [0, j(i, 11 + k) * 0.7]))), (t) => w * lerp(0.28, 1, smooth(t * 2.4))))), ridge = [[34, -131], [10, -127], [-12, -126], [-34, -129], [-56, -128], [-69, -117]].map(p.B);
    // coat
    if (quick) { leg(1); leg(3); }
    for (const r of [p.trunk, p.neck.outline]) g.poly(r, { fill: bone, stroke: bone, width: 0.5 });
    g.circle(nape, 8.5, { fill: bone });
    g.with({ clip: p.trunk }, () => {
      g.poly(barrel(), { fill: coal }); if (!quick) belly(); else g.poly(haunch(), { fill: coal }).line(ridge, { stroke: coal, thick: 2.6 });
    });
    // legs on this side, then the stripes that run over the haunch
    if (!quick) { leg(1); leg(3); }
    if (!quick) for (const [n, k] of [[1, 0.27], [3, 0.165]]) { const L = p.legs[n], top = unit(sub(L.at(0, 0), L.at(0.06, 0))), area = (m, w) => [add(L.at(0, -w), top, 3), ...range(13, (q) => L.at((m * q) / 12, -w)), ...range(13, (q) => L.at(m * (1 - q / 12), w)), add(L.at(0, w), top, 3)]; g.with({ clip: p.trunk }, () => { g.with({ clip: area(k, 1.05) }, () => g.poly(barrel(), { fill: coal })); }); }
    if (!quick) thigh();
    if (!quick) {
      g.with({ clip: [wind(p.trunk), wind(p.legs[1].outline)] }, () => g.with({ clip: [[-18.5, -140], [-20.5, -112], [-22, -92], [-19, -72], [-10, -58], [-10, -20], [-130, -20], [-130, -140]].map(p.B) }, () => g.poly(haunch(), { fill: coal })));
      g.with({ clip: p.trunk }, () => g.line(ridge, { stroke: coal, thick: 2.6 }));
    }
    // neck
    g.poly(keep("brush", () => lum.map(([t, w]) => { const i0 = clamp((t - w - mt[0]) / (mt[1] - mt[0]), 0, 1.09) * 32, i1 = clamp((t + w - mt[0]) / (mt[1] - mt[0]), 0, 1.09) * 32, S = range(4, (k) => lerp(i0, i1, k / 3)), at = (arr, q) => { const i = Math.min(arr.length - 2, Math.floor(q)); return P(arr[i], arr[i + 1], q - i); }; return [...S.map((q) => at(base, q)), ...S.reverse().map((q) => at(crown, q))]; })), { fill: coal });
    g.line(crown, { stroke: coal, thick: 1.6 });
    g.with({ clip: [wind(p.neck.outline), wind([...base, ...[...crown].reverse()])] }, () => {
      g.poly(keep("neck", () => lum.slice(0, 9).map(([t, w], n) => [t, w, n]).slice(low ? 1 : 0).map(([t, w, i]) => { const lean = lerp(-0.1, 0.05, i / 8), W = (k) => w * lerp(1, 0.62, (k + 1) / 2) * (0.94 + 0.12 * hash(i + seed * 7, 5)); const top = low && i < 4 ? lerp(-0.1, 1.03, (i - 1) / 3) : 1.03, ks = range(9, (q) => lerp(-1.02, top, q / 8)); return [...ks.map((k) => p.neck.at(t + lean * (k + 1) * 0.5 - W(k), k)), ...ks.reverse().map((k) => p.neck.at(t + lean * (k + 1) * 0.5 + W(k), k))]; })), { fill: coal });
      g.poly(mark(p.neck.right.slice(low ? 15 : 8), (t) => 3.6 * Math.min(1, t * 2.4, 0.4 + (1 - t) * 5)), { fill: under, alpha: 0.5 });
    });
    // head
    g.poly(p.head, { fill: bone });
    if (quick && px > 1.2) { g.circle(p.Hd([45.5, 9]), 7.6, { fill: coal }); if (px < 1.6) g.poly(keep("face", () => FACE.map(([q, w]) => mark(q.map(p.Hd), w))), { fill: coal }); } else g.with({ clip: p.head }, () => {
      const S = p.Hd; g.line([[30, 17], [20, 21.5], [12, 24.4], [3, 23]].map(S), { stroke: under, thick: 6, alpha: 0.6 });
      if (px < 1.6) g.poly(keep("face", () => FACE.map(([q, w]) => mark(q.map(S), w))), { fill: coal });
      g.poly(through([[38, -4], [36.4, 3], [38, 9], [35.6, 14], [36, 22], [58, 24], [58, -4]], 5, true).map(S), { fill: coal });
      if (fine) { g.line(through([[38, -4], [36.4, 3], [38, 9], [35.6, 14], [36, 22]], 5).map(S), { stroke: mix(coal, look.tawny, 0.62), thick: 1.5, alpha: 0.9 * (1 - dim) }); g.line(through([[50.6, 12.8], [46.6, 13.6], [42, 12.8]], 6).map(S), { stroke: mix(coal, bone, 0.32), width: 1.1 }); g.poly(mark([[46.4, 4.4], [49, 5.4], [48.8, 8]].map(S), 1.25), { fill: shade(coal, -0.5) }); g.line([[45.6, 3.4], [48.6, 3.6], [50.4, 6]].map(S), { stroke: mix(coal, bone, 0.4), width: 1 }); }
    });
    if (px < 1.6) { const e = p.eye; g.poly(through([[-3.6, 0.6], [-1.4, -2], [1.4, -2], [3.4, 0.4], [1, 2], [-1.6, 1.9]], 5, true).map((q) => add(e, turn(q, p.ha - 0.2))), { fill: coal }); g.circle(add(e, [-0.5, -0.7]), 0.62, { fill: bone }); }
    ear(near, false);
  });
  const f = (q) => add(at, [q[0] * size * (flip ? -1 : 1), q[1] * size]);
  return { pose: p, back: f(p.back), withers: f(p.withers), rump: f(p.rump), eye: f(p.eye), nose: f(p.nose), ear: f(p.ear), feet: p.feet.map((q) => ({ ...q, at: f(q.at) })), to: f };
}

// ================================================================ the lioness
/** A lioness, from the side, facing right. Takes the same as zebra(). Gaits: "stand", "walk", "trot", "bound" (full speed). crouch: 26 stalks low through grass. */
export function lioness(g, look, o = {}) {
  const { at = [0, 0], size = 1, flip = false, dim = 0, into = look.ground } = o, p = o.pose ?? pose("lion", o), px = g.px / size, c = (k) => (dim ? mix(k, into, dim) : k);
  const coat = c(look.tawny), pale = c(mix(look.bone, look.tawny, 0.32)), dark = c(mix(look.tawny, look.coal, 0.34)), coal = c(look.coal), edge = c(look.edge), O = { stroke: edge, width: 2.5 };
  g.with({ at, scale: [flip ? -size : size, size], alpha: o.alpha }, () => {
    const leg = (n) => { const L = p.legs[n], far = n % 2 === 0, from = Math.round(L.n * (n < 2 ? 0.24 : 0.2)), fill = far ? dark : coat; g.poly(L.toe, O); if (far) g.poly(L.outline, O); else g.line([L.F.slice(from), L.K.slice(from)], O); g.poly([wind(L.outline), wind(L.toe)], { fill }); if (!far) g.with({ clip: L.outline }, () => g.line(L.K.slice(from), { stroke: dark, thick: 3, alpha: 0.4 })); g.line([[4, -1], [4.4, -4]].map((q) => add(L.toe[0], sub(add(L.toe[2], [q[0] - 8, q[1]]), L.toe[0]))), { stroke: edge, width: 0.8, alpha: 0.6 }); };
    const T = skin(p.tail, (t) => 2.6 - 1.2 * t), tuft = skin(p.tail.slice(18), (t) => 0.8 + 3.4 * Math.sin(Math.PI * (0.1 + 0.86 * t))), [far, near] = ears(p.K, ...(o.ears ?? [0, 0])), ear = (e, back) => { g.poly(leaf(e.c, e.a, e.l, e.w).map(p.Hd), { fill: back ? dark : coat, ...O, width: 1.3 }).poly(leaf(e.c, e.a, e.l * 0.7, e.w * 0.56).map(p.Hd), { fill: back ? coal : pale }); };
    leg(0); leg(2); g.poly(T.outline, O).poly(tuft.outline, { ...O, fill: coal }).poly(T.outline, { fill: coat }); ear(far, true);
    for (const r of [p.legs[1].outline, p.legs[3].outline, p.trunk, p.neck.outline, p.head]) g.poly(r, O);
    g.circle(p.neck.at(1, -0.3), 10.5, O).poly([wind(p.trunk), wind(p.neck.outline), wind(p.head)], { fill: coat }).circle(p.neck.at(1, -0.3), 10.5, { fill: coat });
    const lo = p.B([0, -50]), hi = p.B([0, -84]); g.poly(p.trunk, { fill: g.linear(hi, lo, [[0, alpha(pale, 0)], [0.6, alpha(pale, 0.25)], [1, alpha(pale, 0.95)]]) });
    leg(1); leg(3); g.poly([wind(p.legs[1].outline), wind(p.legs[3].outline)], { fill: g.linear(p.B([0, -84]), p.B([0, -44]), [[0, alpha(pale, 0)], [0.5, alpha(pale, 0.24)], [1, alpha(pale, 0)]]) });
    g.line([through([[-26, -90], [-24, -76], [-31, -62]].map(p.B), 6), through([[20, -88], [27, -76], [24, -62]].map(p.B), 6)], { stroke: dark, width: 1.4, alpha: 0.6 });
    g.with({ clip: p.head }, () => { const S = p.Hd; g.poly(through([[21, 5], [27, 4.4], [34, 6], [33, 18], [20, 19], [17, 12]], 5, true).map(S), { fill: pale }); g.poly(through([[28.6, 0], [34, 0], [34, 6.4], [31, 5.4]], 4, true).map(S), { fill: coal }); g.line(through([[32, 8.4], [28, 10.4], [22.6, 10.6]], 5).map(S), { stroke: edge, width: 1.1 }); });
    if (px < 1.2) { g.poly(through([[-2.8, 0.7], [-0.6, -1.5], [2.2, -0.6], [2.6, 0.8], [0, 1.5]], 5, true).map((q) => add(p.eye, turn(q, p.ha))), { fill: coal }); g.circle(add(p.eye, [0.2, -0.1]), 0.95, { fill: c(look.honey) }); g.circle(add(p.eye, [0.3, -0.1]), 0.45, { fill: coal }); }
    ear(near, false);
  });
  const f = (q) => add(at, [q[0] * size * (flip ? -1 : 1), q[1] * size]);
  return { pose: p, back: f(p.back), eye: f(p.eye), nose: f(p.nose), ear: f(p.ear), to: f };
}
/** A lioness's face from the front, centered between the eyes, 27 wide and 40 tall. shine: 0 to 1, the light her eyes send back. lids: 0 shut to 1 open.
 *  gaze: [x, y] -1 to 1 moves the pupils. dim and into sink the coat into the dark while the eyes stay bright. pupil: 0.3 (day) to 0.9 (night). */
export function lionFace(g, look, o = {}) {
  const { at = [0, 0], size = 1, shine = 0, lids = 1, gaze = [0, 0], dim = 0, into = look.night, pupil = 0.55, rot = 0 } = o, c = (k, q = 1) => mix(k, into, dim * q), px = g.px / size;
  const coat = c(look.tawny), pale = c(mix(look.bone, look.tawny, 0.3)), dark = c(shade(look.tawny, -0.32)), lit = c(shade(look.tawny, 0.16)), coal = c(look.coal, 0.7), edge = c(look.edge, 0.4), both = (pts, n = 6) => [through(pts, n), through(pts.map(([x, y]) => [-x, y]), n)];
  g.with({ at, rot, scale: size, alpha: o.alpha }, () => {
    for (const s of [-1, 1]) { const E = through([[5.2 * s, -12], [6.6 * s, -18], [11 * s, -21.4], [16.2 * s, -19.4], [17 * s, -13.4], [13.2 * s, -7]], 7, true); g.poly(E, { fill: dark, stroke: edge, width: 1.3 }).poly(through([[7.4 * s, -13], [9 * s, -17.6], [12 * s, -18.8], [14.8 * s, -16.8], [14.6 * s, -12.6], [11.6 * s, -9]], 6, true), { fill: c(shade(look.coal, 0.12)) }); g.poly([[6.4, -12, 9.6, -17], [7.6, -11, 11.6, -16], [9, -10, 13.4, -14.6], [10.4, -9, 14, -12.6]].map(([a, b, d, e]) => mark([[a * s, b], [((a + d) / 2 + 0.6) * s, (b + e) / 2], [d * s, e]], 0.62)), { fill: pale }); }
    const H = through([[0, -15.4], [6, -14.6], [10.6, -10.8], [13.2, -4], [13.4, 3], [11.4, 9], [8.4, 13.4], [6, 17.6], [2.6, 19.6], [0, 19.9], [-2.6, 19.6], [-6, 17.6], [-8.4, 13.4], [-11.4, 9], [-13.4, 3], [-13.2, -4], [-10.6, -10.8], [-6, -14.6]], 6, true);
    g.poly(H, { fill: coat, stroke: edge, width: 1.5 });
    g.with({ clip: H }, () => {
      for (const s of [-1, 1]) { g.poly(through([[13.6 * s, -5], [10.4 * s, 1], [9.4 * s, 8], [6.4 * s, 15], [7 * s, 20], [15 * s, 14]], 6, true), { fill: dark, alpha: 0.55 }); g.poly(through([[2.6 * s, -14.6], [4.4 * s, -9], [3.4 * s, -4], [1.8 * s, -8]], 6, true), { fill: dark, alpha: 0.4 }); }
      g.poly(through([[-2.6, -2], [2.6, -2], [3.4, 6], [0, 9], [-3.4, 6]], 6, true), { fill: lit, alpha: 0.75 });
      for (const s of [-1, 1]) g.poly(through([[1.6 * s, 3.4], [6 * s, 2.8], [8.6 * s, 0.6], [8 * s, 4], [4.6 * s, 5.6]], 6, true), { fill: pale, alpha: 0.9 }).poly(through([[4 * s, -3.2], [7.4 * s, -4.2], [9.6 * s, -2.4], [6.6 * s, -2.8]], 5, true), { fill: pale, alpha: 0.8 });
      g.poly(through([[0, 8.6], [4.2, 8.4], [7, 11.6], [5.6, 15], [3.4, 19], [0, 20.6], [-3.4, 19], [-5.6, 15], [-7, 11.6], [-4.2, 8.4]], 6, true), { fill: pale });
      g.poly(through([[-3.6, 14.8], [0, 13.6], [3.6, 14.8], [2.4, 16.2], [0, 15.6], [-2.4, 16.2]], 5, true), { fill: dark, alpha: 0.7 });
      const dots = []; for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) dots.push([(2.8 + k * 1.1) * s, 10.4 + r * 1.1 + k * 0.2]); if (px < 0.12) for (const d of dots) g.circle(d, 0.22, { fill: coal });
    });
    g.line([[[0, 10.4], [0, 12.8]], ...both([[0, 12.8], [2.2, 14.4], [5, 13.8]])], { stroke: edge, width: 1.6 });
    g.poly(through([[0, 5.8], [2.8, 5.9], [3.3, 7.6], [1.4, 9.6], [0, 10.5], [-1.4, 9.6], [-3.3, 7.6], [-2.8, 5.9]], 5, true), { fill: c(mix(look.coal, look.carmine, 0.25), 0.7), stroke: edge, width: 1 });
    for (const s of [-1, 1]) {
      const E = [5.7 * s, 0], op = clamp(lids), top = [[-3.1 * s, 1.5], [-1.4 * s, -1.6 * op + 0.7 * (1 - op)], [1.2 * s, -1.9 * op + 0.7 * (1 - op)], [3.1 * s, -0.7]], bot = [[1.6 * s, 1.3], [-0.6 * s, 1.9]], almond = through([...top, ...bot], 6, true).map((q) => add(E, q));
      g.poly(through([[-4.6 * s, 3.2], [-2 * s, -2.4], [1.4 * s, -2.8], [4 * s, -1.2], [1.8 * s, 2], [-1 * s, 2.7]], 6, true).map((q) => add(E, q)), { fill: coal });
      if (op > 0.05) g.with({ clip: almond }, () => { const e = add(E, [gaze[0] * 0.7, gaze[1] * 0.5]), glow = mix(look.honey, look.bone, 0.55); g.circle(E, 4, { fill: mix(c(look.honey, 0.5), glow, shine) }).circle(e, 1.9 * lerp(0.45, 1, pupil), { fill: mix(look.edge, glow, shine) }); if (shine) g.circle(e, 1.2, { fill: mix(glow, "#fffaf0", 0.6), alpha: shine }); g.circle(add(e, [-0.8, -0.8]), 0.42, { fill: look.bone, alpha: 1 - shine }); });
      if (shine) g.with({}, () => { const G = g.radial(E, 15, [[0, alpha(look.honey, 0.5 * shine * op)], [0.3, alpha(look.honey, 0.2 * shine * op)], [1, alpha(look.honey, 0)]]); g.circle(E, 15, { fill: G, blend: "screen" }); });
      if (px < 0.2) g.line(range(5, (k) => { const y = 10.6 + k * 0.7; return through([[4.4 * s, y], [11 * s, y - 1.6 + k * 1.1], [17 * s, y + k * 1.6]], 6); }), { stroke: c(look.bone, 0.6), width: 0.9, alpha: 0.8 });
    }
  });
}

// ================================================================ any runner from any height
/** The two together: a zebra or lioness standing up from the ground, seen from the side (pitch 0) to straight overhead (pitch 90), with its shadow on the ground.
 *  at: [x, y] on the ground, y away from the reader. heading: degrees, 0 runs right, 90 runs away. sun: where the shadow of a point 1 cm up falls, on the ground.
 *  For a herd, first call every one with layer: "shadow" (it paints nothing and returns { rings }), fill all the rings as one g.poly so overlapping shadows stay one tone,
 *  then call every one with layer: "body", farthest first. Returns { page(ahead, across, up), pose }. */
export function runner(g, look, o = {}) {
  const { kind = "zebra", at = [0, 0], heading = 0, pitch = 90, sun = [-0.1, 1.05], layer, seed = 0, size = 1 } = o, th = rad(heading), C = Math.cos(th), S = Math.sin(th), sp = Math.sin(rad(pitch)), cp = Math.cos(rad(pitch)), p = o.pose ?? pose(kind, o);
  const page = (a, c, z) => { const x = at[0] + (a * C - c * S) * size, y = at[1] + (a * S + c * C) * size; return [x, -y * sp - z * size * cp]; };
  const cast = () => silhouette(p, ([a, y]) => { const z = -y; return [at[0] + (a * C + sun[0] * z) * size, -(at[1] + (a * S + sun[1] * z) * size) * sp]; }, g.px > 2 ? 4 : g.px > 1.2 ? 3 : g.px > 0.7 ? 2 : 1);
  if (layer === "shadow") return { page, pose: p, rings: sp > 0.04 ? cast() : [] };
  if (!layer && sp > 0.04) g.poly(cast(), { fill: look.shadow, alpha: 0.6 * smooth(sp * 3) });
  const coat = kind === "lion" ? look.tawny : look.bone, coal = look.coal, side = cp > 0.06;
  if (side) g.with({ at: page(0, 0, 0), scale: [Math.max(0.05, Math.abs(C)), cp] }, () => (kind === "lion" ? lioness : zebra)(g, look, { ...o, at: [0, 0], size, pose: p, flip: C < 0 }));
  if (sp < 0.2) return { page, pose: p };
  // the back, seen from above. Every point is [ahead, across, up] on the animal and goes through page() at the end
  const lion = kind === "lion", k = smooth((sp - 0.18) / 0.5), tiny = g.px / size > 1.5, L3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), M = (pts) => pts.map(([a, c, z]) => page(a, c * k, z)), O = { stroke: look.edge, width: 1.1 };
  const shape = () => {
    const hd = p.nose, top = p.neck.at(1, 0), W = lion ? [3, 12.5, 14, 11.5, 16, 12, 9, 12.5, 9.5, 5] : [4, 15, 20, 22.5, 16.5, 9.5, 6.4, 9.4, 6.4, 5], spine = [[p.rump[0] - 2, p.rump[1]], p.B([lion ? -56 : -60, p.K.back[4][1]]), p.B([lion ? -40 : -42, p.K.back[3][1]]), p.B([-6, p.K.back[2][1]]), p.B([32, p.K.back[0][1]]), p.neck.at(0.62, 0), p.neck.at(0.95, 0), P(top, hd, lion ? 0.42 : 0.3), P(top, hd, 0.68), hd];
    const flat = through(spine.map(([a, y], i) => [a, y, W[i]]), tiny ? 3 : 5), N = flat.length, up = (i, q) => [flat[i][0], flat[i][2] * q, -flat[i][1]], F = (t) => { const q = clamp(t) * (N - 1), i = Math.min(N - 2, Math.floor(q)); return (x) => L3(up(i, x), up(i + 1, x), q - i); }, across = tiny ? [-1, 0, 1] : [-1, -0.6, 0, 0.6, 1], nape = P(top, hd, 0.1);
    const out = { body: [...range(N, (i) => up(i, 1)), ...range(N, (i) => up(N - 1 - i, -1))], shade: [...range(N, (i) => up(i, -1)), ...range(N, (i) => up(N - 1 - i, -0.45))], tail: p.tail.map(([a, y], i) => [a, Math.sin(i * 0.4 + (o.phase ?? 0) * TAU) * 3, -y]), ears: [-1, 1].map((e) => (lion ? [[4, 8], [2, 13], [-4, 15], [-7, 11], [-4, 7]] : [[3, 3.6], [1, 8], [-4, 12.6], [-10, 15.4], [-8, 9.6], [-4, 4.4]]).map(([a, w]) => [nape[0] + a, e * w, -nape[1] + 6])) };
    out.legs = p.legs.map((L, n) => { const c = (n % 2 ? -1 : 1) * (lion ? 11 : 9), J = L.J; return [J[J.length - 4] ?? J[0], J[J.length - 3], J[J.length - 2], L.h].map(([a, y]) => [a, c, -y]); });
    if (lion) return { ...out, line: range(9, (i) => F(0.06 + i * 0.08)(0)), nose: F(0.985)(0) };
    out.bars = range(17, (i) => { const t = 0.07 + i * 0.047 + spread(i, seed) * 0.006, w = (i > 9 ? 0.0115 : 0.0135) * (0.85 + 0.3 * hash(i, seed + 3)), bow = i < 5 ? lerp(-0.075, -0.02, i / 4) : i > 9 ? 0.02 : 0; return [...across.map((x) => F(t - w * (1.1 - 0.5 * Math.abs(x)) + bow * Math.abs(x))(x)), ...[...across].reverse().map((x) => F(t + w * (1.1 - 0.5 * Math.abs(x)) + bow * Math.abs(x))(x))]; });
    return { ...out, line: range(tiny ? 9 : 27, (i) => F(0.04 + (i / (tiny ? 8 : 26)) * 0.44)(0)), mane: range(tiny ? 6 : 12, (i) => F(0.47 + (i / (tiny ? 5 : 11)) * 0.264)(0)), nose: [...[0.92, 0.96, 1].map((t) => F(t)(1)), ...[1, 0.96, 0.92].map((t) => F(t)(-1))] };
  };
  const T = tiny ? ((p.kept ??= {}).above ??= shape()) : shape();
  if (sp > 0.93) { const legs = T.legs.map((q) => q.map(([a, c, z]) => page(a, c, z))); g.line(legs, { stroke: look.edge, thick: 7.4 * size }).line(legs, { stroke: lion ? mix(coat, coal, 0.12) : shade(coat, -0.18), thick: 5.6 * size }); for (const q of legs) g.circle(q[3], (lion ? 4.6 : 4) * size, { fill: lion ? coat : coal, stroke: lion ? look.edge : undefined, width: 0.8 }); }
  g.poly(skin(M(T.tail), (t) => (lion ? 1.8 + (t > 0.85 ? 1.8 : 0) : 1.6 + 3.6 * smooth((t - 0.35) * 2)) * size).outline, { fill: lion ? coat : coal, ...O });
  if (lion) g.poly(M(T.body), { fill: coat, ...O }).poly(M(T.shade), { fill: mix(coat, coal, 0.4), alpha: 0.4 }).line(M(T.line), { stroke: shade(coat, 0.22), thick: 5 * size, alpha: 0.4 }).poly(T.ears.map(M), { fill: mix(coat, coal, 0.45), ...O }).circle(M([T.nose])[0], 2.6 * size, { fill: coal });
  else { g.poly(T.ears.map(M), { fill: coal, ...O }).poly(M(T.body), { fill: coat, ...O }).poly(T.bars.map(M), { fill: coal }).line(M(T.line), { stroke: coal, thick: 2.2 * size }).poly(skin(M(T.mane), (t) => 3.2 * size * Math.sin(Math.PI * (0.12 + 0.76 * t))).outline, { fill: coal }).poly(M(T.nose), { fill: coal }).poly(M(T.shade), { fill: look.tawny, alpha: 0.28 }); }
  return { page, pose: p };
}

// ================================================================ the bird
/** A carmine bee-eater, 36 cm from bill to tail streamers. It rides on big animals and eats the insects they stir up.
 *  at: the middle of its body. phase: turns of the wingbeat (0 wings up, 0.5 wings down). heading: degrees, 0 flies right. pitch: 14 from the side, 90 from above. climb: degrees nose up.
 *  perch: 0 flying to 1 sitting with wings shut (its feet are then 5 cm below `at`). Returns { feet, bill }. */
export function beeEater(g, look, o = {}) {
  const { at = [0, 0], size = 1, phase: ph = 0, heading = 0, pitch = 14, climb = 4, perch = 0, dim = 0, into = look.night, flip = false, amp = 1 } = o, c = (k) => (dim ? mix(k, into, dim) : k), red = c(look.carmine), blue = c(mix(look.river, look.bone, 0.22)), coal = c(look.coal), edge = c(look.edge), pink = c(mix(look.carmine, look.bone, 0.42));
  const th = rad(heading), sp = Math.sin(rad(pitch)), cp = Math.cos(rad(pitch)), cl = rad(lerp(climb, 46, perch)), pt = (a, w, h) => { const A = a * Math.cos(cl) - h * Math.sin(cl), z = a * Math.sin(cl) + h * Math.cos(cl), X = A * Math.cos(th) - w * Math.sin(th), Y = A * Math.sin(th) + w * Math.cos(th); return [X, -Y * sp - z * cp]; };
  const up = rad(6 + 46 * amp * Math.cos(TAU * ph)), lag = rad(30 * amp * Math.sin(TAU * ph)), fold = 0.5 - 0.5 * Math.cos(TAU * (ph - 0.62)), O = { stroke: edge, width: 1.2 };
  const wing = (s) => { const V = (w, a) => { const inner = Math.min(w, 7.4), outer = Math.max(0, w - 7.4) * lerp(1, 0.8, fold), e = up + lag; return pt(a - outer * 0.34 * fold + 1.4, s * (inner * Math.cos(up) + outer * Math.cos(e) + 1.6), inner * Math.sin(up) + outer * Math.sin(e) + 1); };
    const lead = through([[0, 4.6], [3.6, 6.2], [7.4, 6.4], [13, 3.4], [18, -0.6], [21.4, -4.6]], 5).map((q) => V(...q)), trail = through([[21.4, -4.6], [16.6, -5.4], [11.6, -6.6], [7.4, -7.2], [3.4, -6.4], [0, -4.6]], 5).map((q) => V(...q)), W = [...lead, ...trail]; let A = 0; for (let i = 0; i < W.length; i++) { const [x0, y0] = W[i], [x1, y1] = W[(i + 1) % W.length]; A += x0 * y1 - x1 * y0; } const top = A * s < 0;
    g.poly(W, { fill: top ? red : pink, ...O }); const n = trail.length - 1;
    g.poly([...trail.slice(1), ...range(n, (i) => P(trail[n - i], lead[Math.round((i / n) * (lead.length - 1))], 0.16))], { fill: coal, alpha: top ? 0.85 : 0.5 });
    if (g.px / size < 0.5) g.line(range(8, (i) => { const u = 0.1 + i * 0.115, a = lead[Math.round(u * (lead.length - 1))], b = trail[Math.round((1 - u) * n)]; return [P(a, b, 0.34), P(a, b, 0.96)]; }), { stroke: edge, width: 0.8, alpha: 0.4 }); };
  g.with({ at, scale: [flip ? -size : size, size], alpha: o.alpha }, () => {
    const line = (list) => { const q = through(list.map(([a, h]) => pt(a, 0, h)), 5), w = through(list.map((v) => [v[2], 0]), 5).map((v) => v[0]); return skin(q, (t) => w[Math.min(w.length - 1, Math.round(t * (w.length - 1)))]).outline; };
    if (perch < 0.5) wing(1);
    if (perch > 0.5) g.line([[pt(-1.6, 0, -2.4), add(pt(-1.6, 0, -2.4), [0.4, 2.6])], [pt(-0.2, 0, -2.6), add(pt(-0.2, 0, -2.6), [0.6, 3])]], { stroke: coal, thick: 0.7 });
    const bend = lerp(0, -5, perch); g.poly(line([[-8, 0, 1.5], [-15, bend * 0.4, 1.7], [-17, bend * 0.55, 1.1], [-24, bend, 0.35]]), { fill: red, ...O });
    const body = line([[-9.5, 0, 1.4], [-6, 0, 2.7], [-1, 0, 3.7], [3, 0.3, 3.3], [5.6, 0.9, 2.8], [7.8, 1.2, 2.7], [9.6, 1, 1.8], [10.4, 0.8, 0.9]]); g.poly(line([[9.4, 1, 0.95], [12.4, 0.6, 0.55], [15.6, -0.7, 0.12]]), { fill: coal, ...O }); g.poly(body, { fill: red, ...O });
    g.with({ clip: body }, () => { g.poly(line([[5.2, 1.4, 4.4], [7, 1.5, 4.4], [12, 1, 4]]), { fill: blue }).poly(line([[-10, 0, 3], [-8, 0, 3], [-6.6, 0, 3]]), { fill: blue }); if (sp < 0.7) g.poly(line([[-4, -2.6, 1.6], [0, -3, 2], [4, -2, 1]]), { fill: pink, alpha: 0.8 }); g.poly(line([[5.6, 1.1, 0.5], [7.8, 1.5, 0.75], [11, 1, 0.5]]), { fill: coal }); });
    if (sp < 0.7) g.circle(pt(8, 0, 1.75), 0.42, { fill: c(look.bone) });
    if (perch < 0.5) wing(-1); else { const Q = [[4.2, 1], [1.4, 2.5], [-6, 1.4], [-14.4, -0.8 + bend * 0.3], [-7, -1.8], [0, -2.4], [3.6, -1.2]]; g.poly(through(Q.map(([a, h]) => pt(a, 0, h)), 6, true), { fill: shade(red, -0.14), ...O }).line([through([[2, 0], [-5, -0.4], [-12.6, -1.4]].map(([a, h]) => pt(a, 0, h)), 5), through([[1.6, 1.2], [-5, 0.7], [-12, -0.6]].map(([a, h]) => pt(a, 0, h)), 5)], { stroke: edge, width: 0.9, alpha: 0.6 }); }
  });
  const f = (q) => add(at, [q[0] * size * (flip ? -1 : 1), q[1] * size]); return { feet: f([0.6, 5]), bill: f(pt(15.6, 0, -0.7)) };
}

// ================================================================ small creatures. 1 unit is 1 mm for the bee and the ant, 1 cm for the mouse
/** A honeybee worker from above, 15 long, facing right. rot: radians. wag: -1 to 1 swings the tail end from side to side. wings: 0 folded to 1 spread. walk: turns of the step. pollen: 0 to 1. */
export function bee(g, look, o = {}) {
  const { at = [0, 0], size = 1, rot = 0, wag = 0, wings = 0.15, walk = 0, pollen = 0 } = o, coal = look.coal, edge = look.edge, gold = look.honey, fuzz = mix(look.honey, look.bone, 0.35), O = { stroke: edge, width: 1.1 };
  g.with({ at, rot, scale: size, alpha: o.alpha }, () => {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const st = Math.sin(TAU * (walk + (i + (s > 0 ? 1 : 0)) / 2)) * 0.9, a = [[2.6, 1.4], [1, 1.6], [-0.6, 1.4]][i], b = [[4.4 + st, 3.6], [1 + st, 4.4], [-2.6 + st, 3.8]][i], e = [[6 + st, 4.6], [1.6 + st, 6.4], [-5 + st, 5.6]][i]; g.line([a, b, e].map(([x, y]) => [x, y * s]), { stroke: coal, thick: i === 2 ? 0.75 : 0.55 }); if (i === 2 && pollen) g.ellipse([(b[0] + e[0]) / 2, ((b[1] + e[1]) / 2) * s], 1.1 * pollen, 0.8 * pollen, { fill: fuzz, ...O }); }
    const sw = wag * 0.42, ab = skin(range(9, (i) => { const u = i / 8; return turn([-1 - 7.6 * u, 0], -sw * u, [-1, 0]); }), (t) => 2.75 * Math.max(0.05, Math.sin(Math.PI * (0.2 + 0.77 * t))) ** 0.75);
    g.poly(ab.outline, { fill: gold, ...O }); g.with({ clip: ab.outline }, () => { g.poly(range(5, (i) => { const t = 0.2 + i * 0.17, w = 0.042 + i * 0.007; return [ab.at(t - w, -1.1), ab.at(t - w - 0.03, 0), ab.at(t - w, 1.1), ab.at(t + w, 1.1), ab.at(t + w - 0.03, 0), ab.at(t + w, -1.1)]; }), { fill: coal }); g.line(range(9, (i) => ab.at(i / 8, -0.45)), { stroke: look.bone, thick: 0.7, alpha: 0.4 }); });
    g.ellipse([5.1, 0], 1.45, 1.9, { fill: coal, ...O }); for (const s of [-1, 1]) g.ellipse([5.2, 1.45 * s], 0.95, 0.62, { fill: mix(coal, look.carmine, 0.3), stroke: edge, width: 0.8 }, 0.3 * s).line(through([[6.2, 0.5 * s], [7.4, 1.1 * s], [8.8, 1.9 * s]], 4), { stroke: coal, thick: 0.34 });
    g.circle([1.6, 0], 2.55, { fill: g.radial([1.6, 0], 2.6, [[0, mix(coal, fuzz, 0.35)], [0.5, fuzz], [1, mix(fuzz, coal, 0.3)]]), ...O }); g.line(range(26, (i) => { const a = (i / 26) * TAU, q = [1.6, 0]; return [polar(2.2, a, q), polar(2.95 + 0.25 * hash(i, 3), a + 0.1, q)]; }), { stroke: mix(fuzz, edge, 0.35), width: 0.8 });
    for (const s of [-1, 1]) for (const [l, w, a0, a1, x] of [[7, 1.5, 2.86, 1.75, 0.6], [9.8, 1.9, 2.72, 1.42, 1.8]]) { const a = lerp(a0, a1, wings), W = leaf([x, 1.1], a, l, w, 1).map(([X, Y]) => [X, Y * s]); g.poly(W, { fill: alpha(look.bone, 0.5), stroke: edge, width: 0.8 }); g.line([[0.95, 0], [0.8, 0.5], [0.7, -0.45]].map(([u, v]) => { const d = [Math.cos(a), Math.sin(a)], n = perp(d); return [[x, 1.1], add(add([x, 1.1], d, l * u), n, w * v)].map(([X, Y]) => [X, Y * s]); }), { stroke: edge, width: 0.6, alpha: 0.6 }); }
  });
}
/** An ant from above, 9 long, facing right. walk: turns of the step (three feet down, three feet moving). load: a color to carry a crumb. */
export function ant(g, look, o = {}) {
  const { at = [0, 0], size = 1, rot = 0, walk = 0, load, color = look.coal } = o, O = { stroke: look.edge, width: 0.9 };
  g.with({ at, rot, scale: size, alpha: o.alpha }, () => {
    g.line([-1, 1].flatMap((s) => range(3, (i) => { const u = mod(walk + ((i + (s > 0 ? 1 : 0)) % 2) / 2, 1), sw = u < 0.6 ? lerp(0.8, -0.8, u / 0.6) : lerp(-0.8, 0.8, smooth((u - 0.6) / 0.4)), r = [[0.9, 0.5], [0.3, 0.6], [-0.3, 0.5]][i], k = [[2.1, 2.2], [0.3, 2.7], [-1.7, 2.3]][i], f = [[3.6, 3.4], [0.4, 4.4], [-3.4, 3.8]][i]; return through([r, [k[0] + sw * 0.6, k[1]], [f[0] + sw, f[1]]].map(([x, y]) => [x, y * s]), 3); })), { stroke: color, thick: 0.3 });
    g.line([-1, 1].map((s) => [[3.2, 0.4 * s], [4.4, 1.3 * s], [6, 1.1 * s + 0.25 * Math.sin(walk * TAU + s)]]), { stroke: color, thick: 0.24 });
    if (load) g.poly(through([[4.4, -1], [5.8, -1.3], [6.6, 0.1], [5.6, 1.3], [4.3, 0.9]], 4, true), { fill: load, ...O });
    g.ellipse([-2.9, 0], 2, 1.45, { fill: g.radial([-2.9, 0], 2, [[0, shade(color, 0.3)], [0.6, color], [1, color]], [-3.2, -0.6]), ...O }).ellipse([-0.7, 0], 0.5, 0.45, { fill: color, ...O }).ellipse([0.7, 0], 1.25, 0.8, { fill: color, ...O }).poly(through([[1.9, -0.7], [3, -1.05], [3.9, -0.5], [4, 0.5], [3, 1.05], [1.9, 0.7]], 4, true), { fill: color, ...O });
    g.line([[[3.9, -0.45], [4.6, -0.1]], [[3.9, 0.45], [4.6, 0.1]]], { stroke: color, thick: 0.28 });
  });
}
/** A field mouse from the side, facing right, 9 cm and a tail, its feet on y = 0. run: turns of the step, still at 0. up: 0 crouched to 1 sitting up. dim and into for the dark. */
export function mouse(g, look, o = {}) {
  const { at = [0, 0], size = 1, flip = false, run = 0, up = 0, dim = 0, into = look.night } = o, c = (k) => (dim ? mix(k, into, dim) : k), fur = c(mix(look.tawny, look.coal, 0.22)), pale = c(mix(look.bone, look.tawny, 0.2)), pink = c(mix(look.carmine, look.bone, 0.62)), O = { stroke: c(look.edge), width: 1.2 };
  g.with({ at, scale: [flip ? -size : size, size], alpha: o.alpha }, () => {
    const st = Math.sin(run * TAU) * 1.1 * (run ? 1 : 0), R = (q, k = 1) => turn(q, -0.75 * up * k, [-3.2, -1]);
    g.poly(skin(through([[-4.2, -1.2], [-7, -0.5], [-10, -1 - st * 0.4], [-13.4, -0.4]], 6), (t) => 0.34 - 0.24 * t).outline, { fill: pink, ...O });
    for (const [x, k] of [[2.4, 1], [-2.6, -1]]) g.line([R([x, -1.4], x > 0 ? 1 : 0), R([x + st * k, -0.25], x > 0 ? 1 : 0)], { stroke: c(look.edge), thick: 0.9 }).line([R([x, -1.4], x > 0 ? 1 : 0), R([x + st * k, -0.25], x > 0 ? 1 : 0)], { stroke: pink, thick: 0.6 });
    const B = through([[-4.8, -1.3], [-4.4, -3.6], [-2, -5], [0.6, -4.6], [2.4, -4.2], [4, -4.1], [5.6, -3], [6.6, -2], [6.2, -1.4], [4.4, -1.2], [2.6, -0.9], [-1, -0.4], [-3.8, -0.4]].map((q) => R(q)), 6, true);
    g.poly(B, { fill: fur, ...O }); g.with({ clip: B }, () => g.poly(through([[-4, 0], [-1, -1.3], [2.4, -1.7], [6.6, -1.8], [6, 1], [-2, 1]].map((q) => R(q)), 5, true), { fill: pale }));
    g.circle(R([2.2, -5.1]), 1.25, { fill: fur, ...O }).circle(R([2.2, -5.1]), 0.8, { fill: pink }).circle(R([1.3, -4.7]), 1.45, { fill: fur, ...O }).circle(R([1.35, -4.7]), 0.98, { fill: pink });
    g.circle(R([4.4, -3.1]), 0.42, { fill: c(look.coal) }).circle(R([4.55, -3.25]), 0.13, { fill: look.bone }).circle(R([6.6, -1.9]), 0.32, { fill: pink });
    g.line([[8.6, -2.7], [8.9, -1.8], [8.4, -1]].map((q) => [R([6, -1.8]), R(q)]), { stroke: c(look.edge), width: 0.7, alpha: 0.7 });
    for (const [x, k] of [[3, -1], [-1.8, 1]]) { const w = x > 0 ? 1 : 0; g.line([R([x, -1.2], w), R([x + st * k + 0.4, -0.2], w)], { stroke: c(look.edge), thick: 1 }).line([R([x, -1.2], w), R([x + st * k + 0.4, -0.2], w)], { stroke: pink, thick: 0.7 }); }
  });
}
/** Six corners of a cell with a point at the top, R from the middle to a corner. */
export const hexagon = (c, R) => range(6, (i) => polar(R, ((i + 0.5) / 6) * TAU, c));
/** Where the middle of cell (column, row) is, for cells of size R packed without gaps. */
export const cellAt = (col, row, R) => [R * Math.sqrt(3) * (col + (mod(row, 2) ? 0.5 : 0)), R * 1.5 * row];
/** One cell of honeycomb seen from the front. fill: "empty", "honey" (level 0 to 1), "capped" or "brood". wall: thickness of the wax as a share of R. */
export function cell(g, look, c, R, o = {}) {
  const { fill = "empty", level = 1, wall = 0.09 } = o, wax = mix(look.honey, look.bone, 0.5), H = hexagon(c, R), I = hexagon(c, R * (1 - wall)), deep = hexagon(c, R * 0.66).map((q) => add(q, [0, R * 0.06]));
  g.poly(H, { fill: wax, stroke: shade(wax, -0.3), width: 0.8 });
  g.poly(I, { fill: shade(look.honey, fill === "honey" ? -0.2 : -0.36) });
  if (fill !== "capped") { for (let i = 0; i < 6; i++) g.poly([I[i], I[(i + 1) % 6], deep[(i + 1) % 6], deep[i]], { fill: shade(look.honey, [-0.02, -0.1, -0.3, -0.42, -0.36, -0.16][i]) }); g.poly(deep, { fill: shade(look.honey, -0.44) }); g.line([0, 2, 4].map((i) => [add(c, [0, R * 0.06]), deep[i]]), { stroke: shade(look.honey, -0.1), width: 0.9, alpha: 0.7 }); }
  if (fill === "honey" && level > 0) g.with({ clip: I }, () => { const q = hexagon(c, R * (0.66 + 0.26 * level)); g.poly(q, { fill: g.linear(add(c, [0, -R]), add(c, [0, R]), [[0, shade(look.honey, 0.12)], [0.6, look.honey], [1, shade(look.honey, -0.22)]]), alpha: 0.4 + 0.6 * level }); g.poly(mark([[-0.5, -0.1], [-0.42, -0.42], [-0.08, -0.62]].map(([x, y]) => add(c, [x * R, y * R])), R * 0.07), { fill: look.bone, alpha: 0.75 * level }); });
  if (fill === "capped") g.poly(hexagon(c, R * 0.9), { fill: g.radial(c, R, [[0, shade(wax, 0.2)], [0.7, wax], [1, shade(wax, -0.16)]], add(c, [-R * 0.3, -R * 0.35])) });
  if (fill === "brood") g.poly(skin(range(13, (i) => polar(R * 0.34, -2.4 + (i / 12) * 4.4, add(c, [0, R * 0.04]))), (t) => R * 0.17 * Math.sin(Math.PI * (0.14 + 0.72 * t))).outline, { fill: look.bone, stroke: shade(look.bone, -0.3), width: 0.9 });
}

// ================================================================ long bodies that push with a wave, and birds in numbers
/** A fish, 1 long, its nose at the front and its middle on `at`. phase: turns of the tail beat. view: "top" shows the wave that drives it, "side" shows its shape.
 *  size: length in cm. rot: radians. amp: how far the tail swings, as a share of the length. color: the body. Returns { spine } in page coordinates, nose first. */
export function fish(g, look, o = {}) {
  const { at = [0, 0], size = 30, rot = 0, flip = false, phase: ph = 0, view = "top", amp = 0.1, color = mix(look.river, look.bone, 0.3), dim = 0, into = look.night } = o, c = (k) => mix(k, into, dim), body = c(color), dark = c(shade(color, -0.34)), pale = c(mix(color, look.bone, 0.55)), O = { stroke: c(look.edge), width: 1.2 }, top = view === "top", f = flip ? -1 : 1;
  const spine = range(37, (i) => { const u = i / 36, swing = amp * (0.12 + 0.1 * u + 0.78 * u * u) * Math.sin(TAU * (ph - u)); return [0.5 - u, top ? swing : swing * 0.12]; }), nose = (u) => Math.sqrt(1 - (1 - clamp(u / 0.13)) ** 2) * (1 - 0.6 * smooth((u - 0.5) / 0.42)), wide = top ? (u) => nose(u) * (0.012 + 0.074 * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.8)) ** 0.9 * (1 - 0.25 * u)) : (u) => 0.012 + nose(u) * 0.128 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.84)) ** 0.95, S = skin(spine.slice(0, 33), (t) => wide((t * 32) / 36)), end = S.at(1), back = unit(sub(spine[36], spine[30])), n = perp(back);
  g.with({ at, rot, scale: [size * f, size], alpha: o.alpha }, () => {
    if (top) {
      for (const q of [-1, 1]) { const b = S.at(0.3, q * 0.8), w = 0.4 + 0.12 * Math.sin(TAU * ph + q); g.poly(through([b, add(b, [-0.05, -q * 0.1 * w * 2]), add(b, [-0.13, -q * 0.13 * w * 2]), add(b, [-0.1, -q * 0.03])], 5, true), { fill: c(mix(color, look.bone, 0.3)), ...O, width: 0.9 }); }
      g.poly(skin(through([add(end, back, -0.03), add(end, back, 0.06), add(add(end, back, 0.16), n, 0.02 * Math.cos(TAU * (ph - 1)))], 5), (t) => 0.008 + 0.011 * Math.sin(Math.PI * t)).outline, { fill: dark, ...O }).poly(S.outline, { fill: body, ...O });
      g.with({ clip: S.outline }, () => g.poly(skin(spine.slice(0, 33), (t) => wide((t * 32) / 36) * 0.42).outline, { fill: dark, alpha: 0.7 })); for (const q of [-1, 1]) g.circle(S.at(0.1, q * 0.72), 0.013, { fill: c(look.coal) });
    } else {
      const k = 0.62 + 0.38 * Math.cos(TAU * ph), e = S.at(0.93); g.poly([e, add(e, [-0.05, -0.02]), ...through([[-0.12 * k, -0.07], [-0.2 * k, -0.145], [-0.16 * k, -0.05], [-0.12 * k, 0], [-0.16 * k, 0.05], [-0.2 * k, 0.145], [-0.12 * k, 0.07]].map((q) => add(e, q)), 4), add(e, [-0.05, 0.02])], { fill: dark, ...O });
      g.poly(through([S.at(0.3, 0.8), [0.1, -0.185], [0.02, -0.19], [-0.1, -0.145], S.at(0.66, 0.8)], 6), { fill: dark, ...O }).poly(through([S.at(0.6, -0.8), [-0.14, 0.16], [-0.2, 0.13], S.at(0.78, -0.8)], 6), { fill: dark, ...O });
      g.poly(S.outline, { fill: body, ...O }); g.with({ clip: S.outline }, () => { g.poly([...range(16, (i) => S.at(i / 15, -0.2)), ...range(16, (i) => S.at(1 - i / 15, -1.1))], { fill: pale, alpha: 0.8 }).poly([...range(16, (i) => S.at(i / 15, 0.5)), ...range(16, (i) => S.at(1 - i / 15, 1.1))], { fill: dark, alpha: 0.45 }); g.line(through([S.at(0.27, 0.8), S.at(0.31, 0), S.at(0.25, -0.9)], 6), { stroke: dark, width: 1.3 }).line(through([S.at(0.005, -0.3), S.at(0.05, -0.5), S.at(0.09, -0.4)], 5), { stroke: dark, width: 1.1 }); }); g.circle(S.at(0.13, 0.25), 0.021, { fill: pale }).circle(S.at(0.13, 0.25), 0.013, { fill: c(look.coal) }); g.poly(through([[0.17, 0.02], [0.08, 0.075], [0.03, 0.055], [0.1, 0.01]], 5, true), { fill: dark, ...O, width: 0.9 });
    }
  });
  const to = ([x, y]) => add(at, turn([x * size * f, y * size], rot)); return { spine: spine.map(to) };
}
/** A snake from above. spine: page points from nose to tail (you work out the curve, 40 points or more). wide: half its thickness in cm. slide: moves the pattern along the body, 0 to 1 is one mark, so keep it fixed unless the skin itself moves. */
export function snake(g, look, spine, { wide = 3, marks = 26, color = look.tawny, slide = 0, tongue = 0, alpha: a } = {}) {
  const W = (t) => wide * (t < 0.045 ? 1.04 * (0.06 + 0.94 * Math.sqrt(1 - (1 - clamp(t / 0.038)) ** 2)) : t < 0.085 ? lerp(1.04, 0.72, smooth((t - 0.045) / 0.04)) : lerp(0.72, 1, smooth((t - 0.085) / 0.2)) * (1 - 0.93 * smooth((t - 0.62) / 0.38))), S = skin(spine, W), O = { stroke: look.edge, width: 1.4 }, dark = mix(color, look.coal, 0.66), pale = mix(color, look.bone, 0.5);
  g.with({ alpha: a }, () => {
    if (tongue > 0) { const n = S.at(0), d = unit(sub(spine[0], spine[Math.min(2, spine.length - 1)])), e = add(n, d, wide * 1.6 * tongue); g.line([[n, e], [e, add(add(e, d, wide * 0.6 * tongue), perp(d), wide * 0.35)], [e, add(add(e, d, wide * 0.6 * tongue), perp(d), -wide * 0.35)]], { stroke: look.carmine, width: 1.5 }); }
    g.poly(S.outline, { fill: color, ...O });
    g.with({ clip: S.outline }, () => {
      for (const q of [-1, 1]) g.poly([...range(60, (i) => S.at(i / 59, q * 0.72)), ...range(60, (i) => S.at(1 - i / 59, q * 1.2))], { fill: pale, alpha: 0.6 });
      const step = 0.86 / marks, D = range(marks, (i) => 0.1 + (i + mod(slide, 1)) * step).filter((t) => t < 0.965); g.poly(D.map((t) => [S.at(t - step * 0.4), S.at(t - step * 0.12, -0.62), S.at(t + step * 0.12, -0.62), S.at(t + step * 0.4), S.at(t + step * 0.12, 0.62), S.at(t - step * 0.12, 0.62)]), { fill: dark }).poly(D.map((t) => [S.at(t - step * 0.18), S.at(t, -0.24), S.at(t + step * 0.18), S.at(t, 0.24)]), { fill: color });
      g.line([-1, 1].map((q) => [S.at(0.022, q * 0.5), S.at(0.075, q * 0.66)]), { stroke: dark, thick: wide * 0.24 });
    });
    for (const q of [-1, 1]) g.circle(S.at(0.021, q * 0.62), wide * 0.13, { fill: look.coal });
  });
  return S;
}
/** Many small birds in one call, cheap enough for a thousand. list: [[x, y, heading in radians, beat 0 to 1], ...]. size: wingspan in cm. */
export function birds(g, look, list, { size = 20, color = look.coal, alpha: a = 1 } = {}) {
  g.poly(list.map(([x, y, h, beat = 0]) => { const w = 0.5 * (0.62 + 0.38 * Math.cos(TAU * beat)), C = Math.cos(h) * size, S = Math.sin(h) * size; return [[0.3, 0], [0.1, 0.06], [0.06, w * 0.55], [-0.14, w], [-0.1, w * 0.42], [-0.12, 0.05], [-0.36, 0.09], [-0.36, -0.09], [-0.12, -0.05], [-0.1, -w * 0.42], [-0.14, -w], [0.06, -w * 0.55], [0.1, -0.06]].map(([p, q]) => [x + p * C - q * S, y + p * S + q * C]); }), { fill: color, alpha: a });
}

// ================================================================ the ground, the air and what they carry
/** A tuft of dry grass standing on `at`. size: height in cm. sway: leans the tips (cm). lit: 0 to 1 paler, dim and into for the dark. */
export function grass(g, look, at, { size = 30, seed = 0, sway = 0, n = 9, color, dim = 0, into = look.night, lit = 0.25 } = {}) {
  const base = color ?? mix(look.tawny, look.honey, 0.35), c = (k) => mix(k, into, dim), blades = [[], [], []];
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0, h = size * (0.55 + 0.45 * hash(i, seed + 5)) * (1 - 0.5 * Math.abs(u)), x = u * size * 0.3, lean = u * size * 0.95 + spread(i, seed) * size * 0.16 + sway * (h / size); blades[i % 3].push(mark([[at[0] + x, at[1] + size * 0.02], [at[0] + x + lean * 0.28, at[1] - h * 0.6], [at[0] + x + lean, at[1] - h]], (t) => size * 0.021 * (1 - t) ** 0.6 + size * 0.002, 4)); }
  blades.forEach((b, i) => b.length && g.poly(b, { fill: c([shade(base, -0.22), base, shade(base, lit)][i]) }));
}
/** A puff of dust thrown up where a foot landed. age: 0 to 1, from the strike until it has settled. */
export function dust(g, look, at, age, { size = 22, seed = 0, color = mix(look.bone, look.honey, 0.3) } = {}) {
  if (age <= 0 || age >= 1) return; const k = 1 - (1 - age) ** 2.4, ball = range(14, (i) => polar(1, (i / 14) * TAU));
  g.poly(range(7, (i) => { const u = i / 6, r = size * (0.09 + 0.2 * k * Math.sin(Math.PI * (0.12 + 0.7 * u)) * (0.75 + 0.5 * hash(i, seed))) * (1 - 0.55 * age * age), x = at[0] - size * k * (1.5 * u - 0.1), y = at[1] - r * 0.86 - size * 0.16 * k * hash(i, seed + 3); return ball.map(([a, b]) => [x + a * r, Math.min(at[1], y + b * r)]); }), { fill: color, alpha: 0.8 * (1 - age) ** 1.1 });
}
/** Sound: thin rings leaving a point. t: how many rings have left (rises with time). gap: cm between two rings. reach: where they end, and fade: how early they thin out. from, to: radians, to send them one way only. */
export function rings(g, look, at, { t = 0, gap = 40, reach = 400, color = look.bone, width = 1.6, from = 0, to = TAU, strength = 0.8, fade = 1.2 } = {}) {
  for (let r = mod(t, 1) * gap; r < reach; r += gap) g.arc(at, r, from, to, { stroke: color, width: lerp(width, width * 0.6, r / reach), alpha: strength * (1 - r / reach) ** fade * clamp(r / gap) });
}
/** A hoofprint in the ground seen from above, heading right. size: cm across. */
export const hoofprint = (g, look, at, { size = 11, rot = 0, alpha: a = 0.5 } = {}) => g.with({ at, rot, scale: size / 11, alpha: a }, () => g.poly(through([[-5, -3.4], [0, -5], [4.6, -3.6], [6, 0], [4.6, 3.6], [0, 5], [-5, 3.4], [-1.6, 0]], 6, true), { fill: look.shadow }));
