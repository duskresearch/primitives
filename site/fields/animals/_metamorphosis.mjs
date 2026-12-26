// One painted lady, from caterpillar to butterfly, for metamorphosis.mjs. 1 unit is 1 mm. It hangs from a twig whose underside is y = 0.
// Everything inside the body is placed by (m, k): m runs from the tail (0) to the head (1), k across it from the back (-1) to the belly (1). The body bends, shortens and
// sheds its skin, and whatever sits in it goes along, so one red pad can be followed from the caterpillar to the finished wing without ever being swapped for another drawing.
import { add, clamp, hash, lerp, P, part, polar, rad, range, smooth, smoother, spread, sub, TAU, through, turn, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { mark, skin } from "./parts.mjs";

const pick = (K, V, x) => { let i = 1; while (i < K.length - 1 && x > K[i]) i++; return lerp(V[i - 1], V[i], clamp((x - K[i - 1]) / (K[i] - K[i - 1]))); };
// ================================================================ time: the drawing runs on a clock from 0 to 100 that spends longest on the days when most happens. Day 1 is the first day as a chrysalis
const CLOCK = [0, 10, 22, 30, 42, 78, 84, 90, 100], DAY = [-4, -2, -1, -0.1, 0.2, 14, 16, 16.03, 16.1];
export const dayOf = (c) => pick(CLOCK, DAY, c);

// ================================================================ the body
const MAT = [0, 0.08, 0.8, 0.94, 1], PUP = [0, 0.06, 0.53, 0.86, 1]; // where a part sits along the caterpillar, and where it sits in the shorter chrysalis
const EDGE = [0, 0.05, 0.13, 0.26, 0.4, 0.49, 0.57, 0.66, 0.75, 0.84, 0.92, 0.965, 0.988, 1], BELLY = [0.45, 0.9, 2.2, 3.4, 4, 4.2, 4.3, 4.25, 4, 3.4, 2.4, 1.6, 0.95, 0.05], BACK = [0.45, 0.9, 2.1, 3.2, 3.5, 3.15, 3.5, 4.5, 4.4, 3.5, 2.7, 1.9, 1.1, 0.05];
export const SEG = [...range(11, (i) => i * 0.08).slice(0, 11), 0.847, 0.893, 0.94]; // the rings of the body
const inRing = (m) => { const i = SEG.findIndex((v) => v > m); return i < 1 ? 0.5 : (m - SEG[i - 1]) / (SEG[i] - SEG[i - 1]); };
const round = (K, V) => { const Q = through(K.map((k, i) => [k, V[i]]), 9); return [Q.map((q) => q[0]), Q.map((q) => q[1])]; }, ROUND = [round(EDGE, BACK), round(EDGE, BELLY)];
const fat = (m) => 3.35 * pick([0, 0.008, 0.02, 0.045, 0.12, 0.3, 0.75, 0.86, 0.93, 0.955, 1], [0.12, 0.42, 0.6, 0.76, 0.92, 1, 1, 0.88, 0.7, 0.6, 0.4], m) * (0.87 + 0.16 * Math.sin(Math.PI * inRing(m)) ** 0.6);
export function body(c, t = 0) {
  const drop = part(c, 10, 22), trim = smooth(part(c, 22, 31)), set = smooth(part(c, 30, 42)), q = smooth(part(c, 24, 42)), alive = 1 - part(c, 20, 30), n = 88;
  const L = lerp(lerp(lerp(41, 37, smooth(drop)), 30, trim), 23.5, set), KU = MAT.map((m, i) => lerp(m, PUP[i], q)), pts = [P([0, 4.1], [0, 0.7], smooth(drop))];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, crawl = Math.PI + 0.1 * Math.sin(u * 8 + 0.6) + alive * 0.05 * Math.sin(u * 9 - t * 1.6) + 0.22 * smooth(part(u, 0.8, 1)) * Math.sin(t * 2.2) * alive * (1 - drop), J = Math.PI / 2 + rad(168) * smooth((u - 0.42) / 0.62), a = lerp(lerp(crawl, J, smoother(drop * 1.7 - 0.7 * u)), Math.PI / 2, trim); pts.push(add(pts[i], polar(L / n, a))); }
  const S = skin(pts, (u) => { const w = fat(pick(KU, MAT, u)); return [lerp(w, pick(...ROUND[0], u), q), lerp(w, pick(...ROUND[1], u), q)]; }), u = (m) => pick(MAT, KU, m);
  return { c, S, q, drop, u, U: (v, k) => S.at(v, k), at: (m, k) => S.at(u(m), k), region: (a, b, k0 = -1, k1 = 1, n = 88) => { const e = (i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / n); return [...range(n + 1, (i) => S.at(lerp(a, b, e(i)), k0)), ...range(n + 1, (i) => S.at(lerp(b, a, e(i)), k1))]; } };
}

// ================================================================ a wing: one sheet with two edges and a rim, addressed by a (root 0 to rim 1) and b (front edge 0 to back edge 1)
const even = (L, n) => { const Q = through(L, 10); return range(n, (i) => { const q = (i / (n - 1)) * (Q.length - 1), k = Math.min(Q.length - 2, Math.floor(q)); return P(Q[k], Q[k + 1], q - k); }); };
const sheet = ({ C, D, E }) => ({ C: even(C, 25), D: even(D, 25), E: even(E, 17) }), get = (L, v) => { const q = clamp(v) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(q)); return P(L[i], L[i + 1], q - i); };
const patch = ({ C, D, E }) => (a, b) => { const p = P(get(C, a), get(D, a), b), e = sub(get(E, b), P(C[24], D[24], b)); return add(p, e, a ** 3); };
const move = (S, f) => ({ C: S.C.map(f), D: S.D.map(f), E: S.E.map(f) }), blend = (A, B, k) => ({ C: A.C.map((p, i) => P(p, B.C[i], k)), D: A.D.map((p, i) => P(p, B.D[i], k)), E: A.E.map((p, i) => P(p, B.E[i], k)) });
// as a pad in the caterpillar (m, k), under the case (u, k), and full grown, in millimeters from the middle of the butterfly's back
const PAD = [sheet({ C: [[0.874, -0.52], [0.895, -0.3], [0.896, 0.02], [0.878, 0.3]], D: [[0.862, -0.52], [0.846, -0.3], [0.846, 0.02], [0.86, 0.3]], E: [[0.878, 0.3], [0.869, 0.37], [0.86, 0.3]] }), sheet({ C: [[0.826, -0.52], [0.845, -0.32], [0.844, -0.02], [0.828, 0.22]], D: [[0.814, -0.52], [0.8, -0.32], [0.8, -0.02], [0.812, 0.22]], E: [[0.828, 0.22], [0.82, 0.29], [0.812, 0.22]] })];
const CASED = [sheet({ C: [[0.72, -0.42], [0.82, -0.02], [0.81, 0.42], [0.68, 0.76], [0.52, 0.84], [0.37, 0.7]], D: [[0.67, -0.5], [0.61, -0.56], [0.55, -0.5], [0.5, -0.36]], E: [[0.37, 0.7], [0.345, 0.5], [0.38, 0.22], [0.44, -0.08], [0.5, -0.36]] }), sheet({ C: [[0.68, -0.5], [0.6, -0.54], [0.51, -0.34], [0.42, 0.1]], D: [[0.66, -0.66], [0.56, -0.74], [0.47, -0.58], [0.39, -0.06]], E: [[0.42, 0.1], [0.4, 0.05], [0.39, -0.06]] })];
const GROWN = [sheet({ C: [[1.6, -1.6], [9, -8.4], [19, -14.6], [27, -18.4], [30.4, -18.9]], D: [[1.8, 1.6], [9, 3.4], [16.5, 4.8], [23.2, 4.6]], E: [[30.4, -18.9], [31.9, -16.4], [30.6, -12.4], [27.6, -7.4], [25.6, -2.4], [24.8, 2], [23.2, 4.6]] }), sheet({ C: [[1.4, 0.6], [8, 0.6], [16, 1.4], [22.6, 4.4]], D: [[1.1, 3], [2.2, 9], [3.6, 15.5], [6.4, 21.8]], E: [[22.6, 4.4], [24.2, 8.8], [23, 14.4], [19, 19.4], [13, 22.6], [6.4, 21.8]] })];
const ribs = [0.05, 0.19, 0.33, 0.47, 0.6, 0.72, 0.84, 0.95];
const FORE = [[[0.58, 0], [0.62, 0.12], [0.7, 0.26], [0.77, 0.42], [0.8, 0.58], [0.86, 0.75], [0.92, 0.9], [0.95, 1], [1, 1], [1, 0.8], [1, 0.6], [1, 0.4], [1, 0.2], [1, 0], [0.8, 0]], [[0.38, 0], [0.62, 0], [0.63, 0.1], [0.53, 0.13], [0.51, 0.3], [0.57, 0.42], [0.6, 0.6], [0.52, 0.72], [0.45, 0.56], [0.43, 0.38], [0.4, 0.2]], [[0.22, 0.03], [0.3, 0.02], [0.33, 0.22], [0.28, 0.4], [0.21, 0.28]], [[0.62, 0.72], [0.7, 0.7], [0.72, 0.84], [0.63, 0.9]]];
const LIGHT = [[[0.665, 0.02], [0.715, 0.03], [0.745, 0.18], [0.74, 0.33], [0.7, 0.3], [0.675, 0.16]], ...[[0.83, 0.09, 1.25], [0.875, 0.22, 0.9], [0.885, 0.35, 0.8], [0.87, 0.5, 1.15]].map(([a, b, r]) => range(12, (i) => [a + 0.019 * r * Math.cos((i / 12) * TAU), b + 0.04 * r * Math.sin((i / 12) * TAU)]))];
const HIND = [[[0.3, 0], [0.92, 0], [0.86, 0.1], [0.6, 0.13], [0.36, 0.2]], ...[0.2, 0.36, 0.52, 0.68, 0.84].map((b) => range(12, (i) => [0.72 + 0.036 * Math.cos((i / 12) * TAU), b + 0.05 * Math.sin((i / 12) * TAU)])), ...range(7, (i) => { const b = 0.07 + i * 0.143; return [[0.84, b - 0.05], [0.875, b], [0.84, b + 0.05], [0.865, b + 0.06], [0.9, b], [0.865, b - 0.06]]; }), ...range(7, (i) => { const b = 0.07 + i * 0.143; return [[0.93, b - 0.07], [0.96, b], [0.93, b + 0.07], [1, b + 0.07], [1, b], [1, b - 0.07]]; })];
/** W: a wing as (a, b) => point. warm: 0 red pad to 1 orange. black: 0 to 1, the dark marks. tubes: 1 shows its breathing tubes in blue. */
function wing(g, look, W, hind, { warm = 0, black = 0, tubes = 0, width = 1.3, alpha = 1 }) {
  const line = (f, n = 24) => range(n + 1, (i) => W(...f(i / n))), edge = [...line((v) => [v, 0]), ...line((v) => [1, v], 30), ...line((v) => [1 - v, 1])], orange = shade(mix(look.ember, look.honey, 0.3), 0.06), coal = mix(look.coal, look.tawny, 0.1), base = mix(mix(look.carmine, look.bone, 0.07), orange, warm);
  const ink = (list, color, k) => { if (k > 0.01) for (const L of list) { const c = L.reduce((s, q) => add(s, q, 1 / L.length), [0, 0]); g.poly(through(L.map((q) => W(...P(c, q, k))), 5, true), { fill: color, alpha }); } };
  g.poly(edge, { fill: base, alpha });
  g.with({ clip: edge }, () => {
    if (warm > 0.01) ink([[[-0.02, -0.02], [0.2, -0.02], [0.24, 0.3], [0.2, 0.6], [hind ? 0.5 : 0.3, 1.02], [-0.02, 1.02]]], mix(orange, mix(look.tawny, look.coal, 0.35), 0.75), warm);
    ink(hind ? HIND : FORE, coal, black); if (!hind) ink(LIGHT, shade(look.bone, 0.35), black);
    if (hind && black > 0.5) ink([0.36, 0.68].map((b) => range(8, (i) => [0.72 + 0.013 * Math.cos((i / 8) * TAU), b + 0.018 * Math.sin((i / 8) * TAU)])), mix(look.river, look.bone, 0.45), part(black, 0.5, 1));
    const veins = ribs.map((b) => range(13, (i) => { const a = 0.05 + (0.95 * i) / 12; return W(a, lerp(0.45, b, a ** 0.55)); }));
    g.line(veins, { stroke: shade(base, -0.45), width: 0.8, alpha: 0.55 * alpha }); if (tubes > 0.01) g.line(veins.map((v) => v.slice(0, 11)), { stroke: mix(look.river, look.bone, 0.3), width: 1.5, alpha: tubes });
    if (black > 0) g.line(range(30, (i) => W(0.995, (i + 0.5) / 30)).flatMap((p, i, L) => (i % 4 === 0 && i < 29 ? [[p, L[i + 1]]] : [])), { stroke: shade(look.bone, 0.3), width: 3 * black, alpha: black });
  });
  g.poly(edge, { stroke: mix(look.edge, look.carmine, 0.25 * (1 - warm)), width });
}

// ================================================================ what is inside
const MUSCLE = range(13, (s) => s).flatMap((s) => { const a = SEG[s], b = SEG[s + 1]; return [-0.87, -0.68, 0.66, 0.86].flatMap((k, r) => range(7, (i) => { const v = (i + 0.5) / 7, id = s * 28 + r * 7 + i; return { m: lerp(a, b, 0.06 + 0.88 * v), k: k + 0.02 * spread(id, 3), r: 0.56 * Math.sin(Math.PI * (0.12 + 0.76 * v)) ** 0.7, c: (s + r) % 3, h: hash(id, 4), g: hash(id, 5), to: [0.1 + 0.8 * hash(id, 6), 0.1 + 0.8 * hash(id, 7)], d: [spread(id, 8), spread(id, 9)] }; })); });
const HOLES = [0.917, ...range(8, (i) => 0.76 - i * 0.08)], AIR = HOLES.flatMap((m, i) => { const b = (list, w) => ({ list, w }), s = i % 2 ? 1 : -1; return [b([[m, 0.12], [m + 0.012, -0.2], [m - 0.004, -0.5], [m + 0.008, -0.86]], 0.24), b([[m, 0.12], [m - 0.012, 0.4], [m + 0.004, 0.62], [m - 0.006, 0.9]], 0.22), ...[[-0.28, 0.026], [-0.28, -0.024], [-0.55, 0.027 * s], [-0.68, -0.022 * s], [0.42, 0.026], [0.45, -0.025], [0.66, 0.024 * s]].map(([k, d]) => b([[m + 0.004, k], [m + d * 0.6, k + Math.sign(k) * 0.07], [m + d * 1.15, k + Math.sign(k) * 0.2]], 0.11))]; });
/** Muscles: one band for each ring and row. They come apart into crumbs, and the crumbs are carried to the red parts. over: the ones on their way. */
function crumbs(g, look, B, { t, feed, over }) {
  const { c, at, u, S } = B, melt = part(c, 42.5, 61), tone = [mix(look.tawny, look.carmine, 0.22), mix(look.tawny, look.coal, 0.18), mix(look.tawny, look.bone, 0.2)];
  if (melt < 1) for (const pass of over ? [1] : [0, 1]) for (const [i, b] of MUSCLE.entries()) {
    const loose = clamp(melt * 2.6 - b.h), p = at(b.m, b.k), go = smooth(part(melt, 0.22 + 0.5 * b.g, 0.5 + 0.5 * b.g)), r = b.r * (1 - 0.42 * loose) * (1 - 0.45 * go) * (1 - part(go, 0.75, 1)); if (r < 0.02 || go > 0 !== over) continue;
    const e = unit(sub(S.at(u(b.m) + 0.012, b.k), S.at(u(b.m) - 0.012, b.k))), home = add(p, add([1.1 * b.d[0], 1.1 * b.d[1]], [0.18 * Math.sin(t * 0.9 + i), 0.18 * Math.cos(t * 0.8 + i * 2)]), loose), q = go > 0 ? add(P(home, feed(...b.to), go), [0, -1.4 * Math.sin(Math.PI * go) * b.d[0]]) : home;
    const o = pass ? { fill: mix(tone[b.c], tone[i % 3], loose) } : { fill: look.edge }, rim = pass ? 0 : 1.1 * g.px; if (pass && loose > 0.04) { o.stroke = look.edge; o.width = 0.95 * loose; }
    g.ellipse(q, r * (1.9 - 0.9 * loose) + rim, r * (0.78 + 0.22 * loose) + rim, o, Math.atan2(e[1], e[0])); if (pass && loose < 0.5) g.ellipse(add(q, [-e[1], e[0]], -0.22 * r), r * 1.5, r * 0.14, { fill: look.bone, alpha: 0.3 * (1 - loose * 2) }, Math.atan2(e[1], e[0]));
  }
}
/** The food, the muscles and the breathing tubes. */
function deep(g, look, B, { t }) {
  const { c, at, u, S } = B, olive = mix(look.honey, look.river, 0.42), O = { stroke: look.edge, width: 1 };
  // the gut empties before the caterpillar hangs, then shrinks to a short sack
  const g7 = smooth(part(c, 43, 60)), m0 = lerp(0.07, 0.3, g7), m1 = lerp(0.9, 0.66, g7), G = range(61, (i) => { const v = i / 60, m = lerp(m0, m1, v), w = lerp(0.47, 0.4, g7) * Math.sin(Math.PI * (0.001 + 0.998 * v)) ** 0.3 * (1 + lerp(0.035, 0.11, g7) * Math.sin(v * lerp(70, 62, g7))); return [m, w]; }), gut = [...G.map(([m, w]) => at(m, -w)), ...G.map(([m, w]) => at(m, w)).reverse()];
  g.line([range(12, (i) => at(lerp(m1 - 0.02, 0.97, i / 11), 0.05)), range(12, (i) => at(lerp(m0 + 0.02, 0.012, i / 11), 0))], { stroke: look.edge, thick: 0.52 + 2.4 * g.px }).line([range(12, (i) => at(lerp(m1 - 0.02, 0.97, i / 11), 0.05)), range(12, (i) => at(lerp(m0 + 0.02, 0.012, i / 11), 0))], { stroke: olive, thick: 0.52 });
  g.poly(gut, { fill: olive, ...O }); const full = 1 - part(c, 6, 20);
  g.with({ clip: gut }, () => { g.poly([...G.map(([m, w]) => at(m, -w)), ...G.map(([m, w]) => at(m, -w * 0.3)).reverse()], { fill: look.edge, alpha: 0.2 }); if (full > 0) for (let i = 0; i < 70; i++) { const m = 0.1 + 0.78 * ((hash(i, 21) + 1 - ((t * 0.012) % 1)) % 1), p = at(m, 0.66 * spread(i, 22) * 0.5); g.ellipse(p, 0.42 * full, 0.24 * full, { fill: mix(olive, i % 3 ? look.edge : look.honey, 0.45) }, hash(i, 23) * 3); } });
  g.line([at(lerp(m0, m1, 0.1), 0.24), ...range(20, (i) => at(lerp(m0, m1, 0.12 + i * 0.04), 0.27))], { stroke: look.bone, width: 1.3, alpha: 0.45 });
  crumbs(g, look, B, { t, over: false });
  // breathing tubes: a trunk along each side, with a branch to every hole in the skin
  const blue = look.river, pale = mix(look.river, look.bone, 0.45); g.line(range(50, (i) => at(lerp(0.19, 0.94, i / 49), 0.12)), { stroke: blue, thick: 0.42 });
  g.line(AIR.filter((v) => v.w < 0.2).map((v) => through(v.list.map((q) => at(...q)), 3)), { stroke: blue, thick: 0.13, cap: "round" }); g.line(AIR.filter((v) => v.w > 0.2).map((v) => through(v.list.map((q) => at(...q)), 5)), { stroke: blue, thick: 0.25, cap: "round" }).line(range(50, (i) => at(lerp(0.19, 0.94, i / 49), 0.1)), { stroke: pale, width: 1, alpha: 0.8 });
  for (const m of HOLES) g.ellipse(at(m, 0.12), 0.42, 0.3, { fill: pale, stroke: look.edge, width: 1 }, 1);
}
/** Legs, feelers, tongue and eye, from small buds to full size. */
function limbs(g, look, B, warm) {
  const { c, at, U, u } = B, k = smooth(part(c, 30, 47)), red = mix(mix(look.carmine, look.bone, 0.07), mix(look.tawny, look.coal, 0.45), warm), rod = (pts, w) => { const S = skin(through(pts, 3), (v) => w * (1 - 0.45 * v) * Math.min(1, Math.sqrt(v * 7), Math.sqrt((1 - v) * 9))); g.poly(S.outline, { fill: red, stroke: look.edge, width: 1 }); };
  for (const [i, m] of [0.917, 0.87, 0.823].entries()) rod(range(12, (j) => { const v = j / 11; return P(at(m, lerp(0.52, 0.86, v)), U(lerp(u(m), [0.5, 0.45, 0.4][i], v), lerp(0.8, [0.97, 0.91, 0.85][i], Math.min(1, v * 3))), k); }), lerp(0.55, 0.3, k));
  rod(range(12, (j) => { const v = j / 11; return P(at(0.962 + 0.012 * v, lerp(-0.35, 0, v)), U(lerp(0.9, 0.47, v), lerp(0.1, 0.8, Math.min(1, v * 2.4) ** 0.8)), k); }), lerp(0.4, 0.24, k));
  const eye = P(P(at(0.965, 0.32), U(0.905, 0.32), k), [-1.1, 20.9], warm); g.circle(eye, lerp(0.45, 0.98, k), { fill: mix(red, look.coal, 0.5 * warm), stroke: look.edge, width: 1 }); if (k > 0.5) g.line(range(3, (i) => range(8, (j) => add(eye, polar(0.3 + i * 0.24, 2.4 + j * 0.35)))), { stroke: look.bone, width: 0.7, alpha: 0.5 * part(k, 0.5, 1) });
}

// ================================================================ the outside
/** The caterpillar's skin. from: only this part of it, up to the head. z: 0 worn to 1 pushed up into a bundle. under: only the legs and spines along its outline, to stand behind the opened body. */
function hide(g, look, B, { from = 0, z = 0, t = 0, under = false }) {
  const { S, u, drop } = B, V = (m) => u(m) * (1 - 0.94 * z), pt = (m, k) => S.at(V(m), k * (1.03 + 0.22 * z * (1 + 0.5 * Math.sin(m * 170)) + (z > 0 ? 0.25 * z * part(m, 0, 0.3) : 0))), dark = mix(look.coal, look.tawny, 0.34), gold = mix(look.honey, look.bone, 0.45), out = (m, k) => unit(sub(pt(m, k * 1.4 || -0.4), pt(m, k)));
  const rows = SEG.slice(1, 13).map((m, i) => (m + SEG[i]) / 2 + (i === 0 ? 0.02 : 0)), thorn = (m, k, l, side = 0) => { const a = pt(m, side ? k : 0.86 * k), thin = side ? 0.7 : 1, lean = 0.55 * spread(Math.round(m * 300), 17 + Math.round(k * 10)), e0 = side ? unit(add(out(m, -1), sub(pt(m - 0.02, k), a), 0.7)) : out(m, k), e = turn(e0, 0.35 * lean + 0.12), b = add(a, e, l * (1 + 0.3 * lean)), n = [-e[1], e[0]]; return { stem: [a, b], spike: [add(a, n, 0.27 * thin), add(P(a, b, 0.6), n, 0.13 * thin), add(b, n, 0.03), add(b, n, -0.03), add(P(a, b, 0.6), n, -0.13 * thin), add(a, n, -0.27 * thin)], hair: range(8, (i) => { const v = 0.25 + (i >> 1) * 0.23, q = i % 2 ? 1 : -1, p = P(a, b, v); return [p, add(add(p, e, l * 0.26), n, q * l * 0.3)]; }) }; };
  const edge = rows.filter((m) => m > 0.03 && m >= from).map((m) => thorn(m, -1, 2.9 * (1 - 0.35 * z))), n2 = 80, side = (k) => range(n2 + 1, (i) => pt(lerp(from, 0.965, i / n2), k));
  g.line(edge.flatMap((h) => h.hair), { stroke: look.edge, width: 1 }).poly(edge.map((h) => h.spike), { fill: look.edge, stroke: look.edge, width: 0.8 }); if (from < 0.944) {
  const k = 1 - 0.55 * drop - 0.4 * z; for (const m of [0.6, 0.52, 0.44, 0.36, 0.03]) if (m >= from - 0.02) { const a = pt(m - 0.022, 0.9), b = pt(m + 0.022, 0.9), e = out(m, 1), l = 1.5 * k; g.poly([a, add(a, e, l * 0.8), add(P(a, b, 0.2), e, l * 1.15), add(P(a, b, 0.8), e, l * 1.15), add(b, e, l * 0.8), b], { fill: mix(look.tawny, look.bone, 0.25), stroke: look.edge, width: 1.1 }).line(range(5, (i) => [add(P(a, b, 0.2 + i * 0.15), e, l * 1.05), add(P(a, b, 0.2 + i * 0.15), e, l * 1.32)]), { stroke: look.edge, width: 0.9 }); }
  for (const m of [0.917, 0.87, 0.823]) if (m >= from) { const a = pt(m, 0.9), e = out(m, 1), f = unit(sub(pt(Math.min(1, m + 0.03), 0.9), a)); g.poly(mark([a, add(add(a, e, 1.1 * k), f, 0.35), add(add(a, e, 1.9 * k), f, -0.15)], (v) => 0.5 * (1 - 0.75 * v)), { fill: look.coal, stroke: look.edge, width: 1 }); }
  if (under) return;
  const hem = range(33, (i) => { const v = -1 + i / 16; return pt(0.965 + Math.min(1, z * 5) * (0.018 * Math.sin(v * 11 + 1) + 0.012 * Math.sin(v * 23)), v); }), shape = [...side(-1), ...hem, ...side(1).reverse()]; g.poly(shape, { fill: dark, stroke: look.edge, width: 1.4 });
  g.with({ clip: shape }, () => {
    const band = (a, b, fill, al = 1) => g.poly([...side(a), ...side(b).reverse()], { fill, alpha: al }); band(0.5, 1.1, mix(look.tawny, look.bone, 0.3)); band(0.42, 0.52, dark);
    for (const m of rows) if (m > from - 0.05) { for (const [k0, k1, w] of [[0.24, 0.42, 0.034], [-0.52, -0.4, 0.028]]) g.poly([pt(m - w, k0 + 0.05), pt(m, k0), pt(m + w, k0 + 0.05), pt(m + w, k1), pt(m - w, k1)], { fill: gold }); }
    for (let i = 0; i < 230; i++) { const m = hash(i, 11) * 0.95, k0 = -0.95 + 1.3 * hash(i, 12); if (m > from) g.circle(pt(m, k0), 0.1 + 0.1 * hash(i, 13), { fill: gold, alpha: 0.75 }); }
    for (const m of SEG.slice(1)) if (m > from) g.line(range(9, (i) => pt(m - 0.006 * Math.sin((i / 8) * Math.PI), -1.05 + i * 0.265)), { stroke: look.edge, width: 1.2, alpha: 0.75 }); band(-1.1, -0.66, look.edge, 0.32);
  });
  for (const [k0, l] of [[-0.62, 2], [-0.12, 1.8], [0.3, 1.3]]) { const L = rows.filter((m) => m > Math.max(from, 0.05)).map((m) => thorn(m, k0, l * (1 - 0.35 * z), 1)); g.line(L.flatMap((h) => h.hair), { stroke: gold, width: 1 }).poly(L.map((h) => h.spike), { fill: mix(gold, look.ember, 0.2), stroke: look.edge, width: 0.9 }); }
  }
  // the head, a hard black cap with hairs and a few tiny eyes
  const h = pt(0.972, 0.06), f = unit(sub(pt(0.99, 0), pt(0.95, 0))), nn = [-f[1], f[0]], hp = (x, y) => add(add(h, f, x), nn, y); g.line(range(22, (i) => { const a = -1.9 + i * 0.18, d = add([f[0] * Math.cos(a), f[1] * Math.cos(a)], nn, Math.sin(a)); return [add(h, d, 1.9), add(h, d, 2.7 + 0.4 * hash(i, 14))]; }), { stroke: look.edge, width: 0.9 });
  g.poly(through([hp(-1.5, -1.5), hp(0.2, -2), hp(1.7, -1.3), hp(2, 0.4), hp(1.2, 1.9), hp(-0.6, 2), hp(-1.7, 0.8)], 6, true), { fill: look.coal, stroke: look.edge, width: 1.3 }).line(through([hp(-0.7, 1.45), hp(0.5, 1.5), hp(1.35, 0.85)], 5), { stroke: look.bone, width: 1.5, alpha: 0.4 }); for (let i = 0; i < 5; i++) g.circle(hp(0.85 + 0.26 * Math.cos(i * 1.1), 0.1 + 0.26 * Math.sin(i * 1.1)), 0.09, { fill: mix(look.bone, look.tawny, 0.4) }); g.poly([hp(1.7, 0.7), hp(2.3 + 0.12 * Math.sin(t * 7), 1.2), hp(1.4, 1.7)], { fill: mix(look.coal, look.tawny, 0.4), stroke: look.edge, width: 0.9 });
}
/** The case of the chrysalis. solid: 1 hard and closed to 0 as clear as glass. lit: 0 to 1, the sun behind it. */
function shell(g, look, B, { solid = 1, lit = 0 }) {
  const { U, region } = B, c = mix(look.bone, look.tawny, 0.4), dark = mix(look.edge, look.tawny, 0.18), all = region(0, 1), fade = lerp(0.35, 1, solid), seams = (L, w = 1, a = 0.7) => g.line(L, { stroke: dark, width: w, alpha: a * fade });
  g.poly(all, { fill: g.linear(U(0.5, 1), U(0.5, -1), [[0, shade(look.bone, 0.1)], [0.4, c], [1, mix(c, look.coal, 0.42)]]), alpha: lerp(0.16, 1, solid) });
  g.with({ clip: all }, () => {
    if (solid > 0.02) for (let i = 0; i < 260; i++) { const v = hash(i, 41), k = spread(i, 42), p = U(v, k), r = 0.1 + 0.24 * hash(i, 43) ** 2; g.ellipse(p, r * 1.5, r, { fill: i % 3 ? mix(look.tawny, look.coal, 0.35) : look.bone, alpha: 0.5 * solid }, 1.2); }
    if (lit > 0) { g.poly(all, { fill: g.radial(U(0.36, -0.1), 11, [[0, look.honey], [0.55, look.ember], [1, mix(look.ember, look.coal, 0.6)]]), alpha: 0.72 * lit }); const W = patch(move(CASED[0], ([a, b]) => U(a, b))); g.poly([...range(25, (i) => W(i / 24, 0)), ...range(17, (i) => W(1, i / 16)), ...range(25, (i) => W(1 - i / 24, 1))], { fill: look.edge, alpha: 0.32 * lit }); }
    // the rings of the belly, then the wing, a feeler, two legs and the tongue, pressed into the case
    seams([0.1, 0.165, 0.23, 0.295, 0.36, 0.425, 0.49].map((v) => range(15, (i) => { const k = -1.02 + (i / 14) * 2.04; return U(v + 0.014 * Math.cos(k * 1.5), k); })).map((L, i) => (i > 3 ? L.slice(0, 9 - i) : L)), 1.1, 0.75);
    const W = patch(move(CASED[0], ([a, b]) => U(a, b))); seams([[...range(25, (i) => W(i / 24, 0)), ...range(17, (i) => W(1, i / 16)), ...range(25, (i) => W(1 - i / 24, 1))]], 1.3, 0.95); seams(ribs.map((b) => range(12, (i) => { const a = 0.1 + (0.88 * i) / 11; return W(a, lerp(0.45, b, a ** 0.55)); })), 0.8, 0.5);
    seams([range(20, (i) => U(lerp(0.9, 0.42, i / 19), lerp(0.2, 0.86, Math.min(1, (i / 19) * 2.4) ** 0.8))), range(16, (i) => U(lerp(0.86, 0.38, i / 15), 0.93)), through([[0.9, -0.95], [0.86, -0.3], [0.83, 0.1]].map((q) => U(...q)), 5), through([[0.68, -1], [0.66, -0.7], [0.69, -0.46]].map((q) => U(...q)), 5)], 1, 0.7);
    g.poly([...range(20, (i) => U(lerp(0.06, 0.9, i / 19), 0.96)), ...range(20, (i) => U(lerp(0.9, 0.06, i / 19), 0.72))], { fill: shade(look.bone, 0.5), alpha: 0.4 * fade * (1 - 0.6 * lit) });
  });
  // points of gold down its back, and the small horns on its head
  for (const [v, k] of [[0.13, -0.95], [0.2, -0.93], [0.265, -0.92], [0.33, -0.92], [0.4, -0.95], [0.6, -0.96], [0.7, -1]]) { const p = U(v, k), e = unit(sub(U(v, -1.4), p)), n = [-e[1], e[0]]; g.poly([add(add(p, n, 0.62), e, -0.12), add(add(p, n, 0.24), e, 0.5), add(add(p, n, -0.24), e, 0.5), add(add(p, n, -0.62), e, -0.12)], { fill: mix(c, look.coal, 0.35 * solid), stroke: look.edge, width: 1, alpha: solid }).circle(add(p, e, 0.14), 0.37, { fill: look.honey, stroke: look.edge, width: 0.8, alpha: fade }).circle(add(add(p, e, 0.2), [-0.1, -0.12]), 0.13, { fill: shade(look.bone, 0.6), alpha: fade }); }
  g.poly(all, { stroke: look.edge, width: 1.5 });
}

// ================================================================ the butterfly, seen from its back
function trunk(g, look, { at, rot, fresh, feel, alpha = 1 }) {
  const fur = mix(look.tawny, look.bone, 0.18), O = { stroke: look.edge, width: 1.2 }, long = lerp(12.5, 14.5, fresh), wide = lerp(1.9, 2.6, fresh), tail = through([[0, 1.5], [wide * 0.95, 3.4], [wide, 6], [wide * 0.72, long * 0.78], [0, long], [-wide * 0.72, long * 0.78], [-wide, 6], [-wide * 0.95, 3.4]], 6, true);
  g.with({ at, rot, alpha }, () => {
    if (feel > 0) for (const m of [-1, 1]) { const tip = (v) => polar(12.5 * v, lerp(Math.PI / 2 - 0.2, -Math.PI / 2 + 0.52, feel) , [0.6, -5.2]), L = range(9, (i) => { const p = tip(i / 8); return [p[0] * m, p[1]]; }); g.line(L, { stroke: look.edge, thick: 0.34 }).poly(mark([L[7], P(L[7], L[8], 0.6), L[8]], 0.62), { fill: look.coal, stroke: look.edge, width: 0.8 }).circle(L[8], 0.3, { fill: look.bone }); }
    g.poly(tail, { fill: fur, ...O }); g.with({ clip: tail }, () => { g.line(range(7, (i) => { const y = 3 + i * (long - 3.5) * 0.14; return [[-3, y + 0.2], [0, y + 0.6], [3, y + 0.2]]; }), { stroke: mix(look.coal, look.tawny, 0.3), thick: 0.55, alpha: 0.8 }); const s = Math.cos(rot); g.poly([[0.7 * s, 0], [3.7 * s, 0], [3.7 * s, 16], [0.7 * s, 16]], { fill: look.edge, alpha: 0.24 }); });
    const chest = through([[0, -3.4], [1.9, -2.8], [2.6, -0.6], [2.1, 1.8], [0, 2.7], [-2.1, 1.8], [-2.6, -0.6], [-1.9, -2.8]], 6, true); g.poly(chest, { fill: fur, ...O }).line(range(44, (i) => { const a = hash(i, 71) * TAU, r = 2.1 * Math.sqrt(hash(i, 72)), p = [r * Math.cos(a), r * 1.2 * Math.sin(a) - 0.3]; return [p, add(p, [0.35 * spread(i, 73), 0.9])]; }), { stroke: mix(look.tawny, look.coal, 0.55), width: 1, alpha: 0.7 });
    for (const m of [-1, 1]) g.circle([1.15 * m, -4.5], 0.95, { fill: mix(look.coal, look.tawny, 0.3), ...O }).circle(add([1.15 * m, -4.5], turn([-0.3, -0.3], -rot)), 0.25, { fill: look.bone, alpha: 0.8 }); g.ellipse([0, -4.2], 1.15, 1.2, { fill: fur, ...O });
  });
}

/** The whole animal at clock c. open: how much of it, from the tail up, is cut away to show the inside. */
export function creature(g, look, c, { open = 0, t = 0, lit = 0 }) {
  const B = body(c, t), { U, at, region } = B, z = smooth(part(c, 31, 42)), clear = smooth(part(c, 76.5, 82)), warm = smooth(part(c, 71, 78)), black = smooth(part(c, 75.5, 81)), gone = part(c, 41.8, 44.8), out = part(c, 84, 90.5), young = c < 42;
  const grow = smooth(part(c, 29, 44)), S = [0, 1].map((i) => patch(blend(move(PAD[i], ([m, k]) => at(m, k)), move(CASED[i], ([v, k]) => U(v, k)), grow)));
  // where the butterfly is: folded head down in the case, sliding out below, then turned over and holding on to the empty case
  const slide = smooth(part(c, 84, 87.3)), flip = smoother(part(c, 86.8, 91)), e = smooth(part(c, 91, 99.5)), rot = Math.PI * (1 - flip), mid = [-5.5 * Math.sin(Math.PI * flip) + 0.05, lerp(16.4 + 10.8 * slide, 26, flip)], spreadOut = smooth(part(c, 86.8, 91.5)), flap = e > 0.99 ? 1 - 0.09 * (0.5 - 0.5 * Math.cos(t * 1.1)) : 1;
  const sheetOf = (i, side) => { const W = patch(GROWN[i]), s = lerp(0.41, 1, e), cr = 1 - e; return (a, b) => { let [x, y] = W(a, b); const w = cr * a * (0.4 + 0.6 * spreadOut); x = x * s * flap + w * 0.85 * Math.sin(b * 14 + a * 9 + i); y = y * s + w * 0.95 * Math.sin(a * 16 - b * 8); [x, y] = turn([x, y], cr * (rad(i ? 46 : 78) + (1 - spreadOut) * rad(i ? -14 : 36))); if (i && x < 1) x = lerp(x, 1 - (1 - x) * 0.12, cr); x *= lerp(0.24, 1, spreadOut); return add(turn([x * side, y], rot), mid); }; };
  const [near, nearHind] = [0, 1].map((i) => { const k = smooth(part(c, 83.5, 88)), W = sheetOf(i, 1); return (a, b) => (k <= 0 ? S[i](a, b) : k >= 1 ? W(a, b) : P(S[i](a, b), W(a, b), k)); }), look2 = { warm: 1, black: 1 };
  if (out > 0) { // the empty case, split at the head end, and four legs that hold on to it
    const run = (a, b, k) => range(60, (i) => U(lerp(a, b, i / 59), k)), rip = range(60, (i) => { const v = lerp(1, 0.46, i / 59); return U(v, lerp(1, 0.12, smooth(part(v, 0.46, 0.66)))); }), L = [[[...run(0, 1, -1), ...rip, ...run(0.46, 0, 1)], null, 0], [[...rip, ...run(0.46, 1, 1)], U(0.46, 1), 0.7]], wideOpen = smooth(part(c, 84, 86.5)), veil = 1 - smooth(part(c, 84, 86)), newborn = { at: mid, rot, fresh: 1 - e, feel: smooth(part(c, 86, 91)) }; if (veil > 0) g.poly(region(0, 1), { fill: mix(look.bone, look.tawny, 0.25), alpha: veil }); for (const [shape, hinge, a] of L) { const f = () => g.with({ clip: shape }, () => shell(g, look, B, { solid: 0 })); if (hinge) g.with({ at: hinge, rot: a * wideOpen }, () => g.with({ at: [-hinge[0], -hinge[1]] }, f)); else f(); }
    if (flip > 0.4) for (const m of [-1, 1]) for (const [x, y] of [[2.6, 17.5], [3.4, 20.5]]) { const k = part(flip, 0.4, 1), a = add(mid, [1.8 * m, -1.6]), b = P(a, [x * m, y], k); g.line(through([a, add(P(a, b, 0.5), [1.7 * m, 0.4]), b], 6), { stroke: look.edge, thick: 0.42 }); }
    for (const i of [1, 0]) wing(g, look, sheetOf(i, -1), i, look2); if (veil > 0) { trunk(g, look, newborn); g.with({ alpha: veil }, () => limbs(g, look, B, 1)); }
    wing(g, look, nearHind, 1, look2); wing(g, look, near, 0, look2); trunk(g, look, { ...newborn, alpha: part(c, 84.1, 86.3) }); return { near, B };
  }
  // open: the inside, drawn only as far as the cut has come
  if (open > 0.001) {
    if (young && z < 0.12) hide(g, look, B, { z, t, under: true });
    const cut = region(0, Math.min(1, open * 1.02)); g.with({ clip: cut }, () => {
      const all = region(0, 1); g.poly(all, { fill: shade(look.bone, 0.15) }).poly(all, { stroke: mix(look.bone, look.tawny, 0.5), thick: 1.1 });
      deep(g, look, B, { t }); if (clear > 0) for (const i of [1, 0]) wing(g, look, sheetOf(i, -1), i, { ...look2, alpha: clear }); if (clear > 0) trunk(g, look, { at: mid, rot, fresh: 1, feel: 0, alpha: clear }); limbs(g, look, B, warm); wing(g, look, S[1], 1, { warm, black, tubes: 1 - warm, alpha: lerp(1, 0.93, grow) }); wing(g, look, S[0], 0, { warm, black, tubes: 1 - warm, alpha: lerp(1, 0.9, grow) }); crumbs(g, look, B, { t, feed: S[0], over: true });
    });
    g.poly(cut, { stroke: look.edge, width: 1.5 });
  }
  if (!young || z > 0) { // the case, with what shows through it once it clears
    const f = () => { if (clear > 0 && open < 1) { g.poly(region(0, 1), { fill: mix(look.bone, look.tawny, 0.25) }); for (const i of [1, 0]) wing(g, look, sheetOf(i, -1), i, look2); trunk(g, look, { at: mid, rot, fresh: 1, feel: 0 }); limbs(g, look, B, warm); wing(g, look, S[1], 1, { warm, black }); wing(g, look, S[0], 0, { warm, black }); } shell(g, look, B, { solid: 1 - clear, lit }); };
    if (open <= 0.001) f(); else if (open < 1) g.with({ clip: region(Math.min(0.999, open), 1, -1.6, 1.6) }, f); else if (clear > 0) shell(g, look, B, { solid: 0 });
  }
  if (young || gone < 1) { const fall = gone * gone; g.with({ at: [-4 * fall, 75 * fall], rot: 0.5 * fall }, () => hide(g, look, B, { from: z > 0 ? open * (1 - part(z, 0, 0.12)) : open, z, t })); }
  return { near, B };
}

// ================================================================ the twig it hangs from
export function twig(g, look, eaten = 0) {
  const knot = (x, at) => Math.exp(-(((x - at) / 1.5) ** 2)), bark = mix(look.tawny, look.coal, 0.45), top = (x) => -3.2 - 0.5 * Math.sin(x * 0.07 + 1) - 0.25 * Math.sin(x * 0.23) - 0.6 * (knot(x, -23) + knot(x, 40) + knot(x, 9)), low = (x) => -0.15 + 0.22 * Math.sin(x * 0.11) + 0.55 * knot(x, -44.4) - 0.1 * knot(x, 0), xs = range(521, (i) => -120 + i * 0.46), sage = mix(look.river, look.honey, 0.42);
  const leaf = (at, dir, l, bite) => { // the first one is eaten lobe by lobe, down to its rib
    const left = (i) => (bite ? 1 - smooth(part(eaten, i * 0.1, i * 0.1 + 0.32)) : 1); // a thistle leaf: deep lobes, each ending in a spine
    const mid = through([at, polar(l * 0.5, dir + 0.12, at), polar(l, dir - 0.1, at)], 14), S = skin(mid, (u) => l * 0.23 * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.92)) ** 0.7), lobes = (k) => range(7, (i) => { const u = 0.08 + i * 0.13; const w = k * left(i); return [S.at(u, w * 0.32), S.at(u + 0.05, w * 0.95), S.at(u + 0.085, w * 1.3), S.at(u + 0.1, w * 0.8)]; }).flat(), shape = [...lobes(1), S.at(1, 0), ...lobes(-1).reverse()];
    if (!bite || eaten < 0.98) g.poly(shape, { fill: sage, stroke: look.edge, width: 1.2 }); if (!bite || eaten < 0.98) g.with({ clip: shape }, () => g.poly([...range(20, (i) => S.at(i / 19, 0)), ...range(20, (i) => S.at(1 - i / 19, -1.6))], { fill: shade(sage, -0.2) }).line(range(7, (i) => [S.at(0.06 + i * 0.13, 0), S.at(0.165 + i * 0.13, 0.95)]).concat(range(7, (i) => [S.at(0.06 + i * 0.13, 0), S.at(0.165 + i * 0.13, -0.95)])), { stroke: mix(sage, look.bone, 0.5), width: 1 })); g.line(bite ? mid.slice(0, Math.max(3, Math.round(mid.length * (1 - 0.88 * part(eaten, 0.25, 1))))) : mid, { stroke: mix(sage, look.bone, 0.6), thick: 0.45 });
    if (bite) g.poly(range(26, (i) => { const [u, k, r] = bite; return add(S.at(u, k), polar(r * (1 + 0.16 * Math.sin(i * 1.9)), (i / 26) * TAU)); }), { fill: look.ground, alpha: 1 - part(eaten, 0.3, 0.6) });
  };
  leaf([-44.4, -1], 1.72, 15.5, [0.4, -1.25, 2.7]); leaf([40, -3.4], -0.86, 21); leaf([-23, -3.6], -1.92, 17.5);
  const shape = [...xs.map((x) => [x, top(x)]), ...xs.map((x) => [x, low(x)]).reverse()]; g.poly(shape, { fill: bark, stroke: look.edge, width: 1.5 });
  g.with({ clip: shape }, () => {
    const on = (x, v) => [x, lerp(top(x), low(x), v)], band = (a, b, fill, al) => g.poly([...xs.map((x) => on(x, a + 0.03 * Math.sin(x * 0.5))), ...xs.map((x) => on(x, b + 0.04 * Math.sin(x * 0.37 + 1))).reverse()], { fill, alpha: al });
    band(-0.2, 0.3, mix(look.tawny, look.honey, 0.35), 0.4); band(0.66, 1.3, look.edge, 0.38); band(0.86, 1.3, look.edge, 0.3);
    // grain that runs around the knots, short pale pores, and a little lichen on the side that gets the light
    g.line(range(96, (i) => { const x = -112 + i * 2.3 + spread(i, 81), v = 0.12 + 0.8 * hash(i, 82), l = 2 + 7 * hash(i, 83) ** 2; return range(9, (k) => on(x + (l * k) / 8, v + 0.02 * Math.sin(k * 1.3 + i))); }), { stroke: look.edge, width: 1, alpha: 0.5 });
    g.poly(range(90, (i) => { const c = on(-112 + i * 2.45 + spread(i, 84), 0.1 + 0.62 * hash(i, 85)), r = 0.16 + 0.2 * hash(i, 86); return range(10, (k) => [c[0] + r * Math.cos((k / 10) * TAU), c[1] + 0.09 * Math.sin((k / 10) * TAU)]); }), { fill: mix(look.tawny, look.bone, 0.5), alpha: 0.75 });
    for (const [j, at] of [-36, -9.5, 15.5, 27, 58, -62].entries()) for (let i = 0; i < 8; i++) { const c = on(at + 1.6 * spread(i + j * 9, 87), 0.3 + 0.13 * spread(i + j * 9, 88)), r = 0.14 + 0.26 * hash(i + j * 9, 89); g.circle(c, r, { fill: mix(sage, look.bone, 0.42) }).circle(add(c, [0.02, 0.03]), r * 0.5, { fill: mix(sage, look.bone, 0.2) }); }
    for (const at of [-23, 40, 9]) g.line([-1.9, 1.9].map((d) => range(9, (k) => on(at + d - Math.sign(d) * 0.7 * Math.sin((k / 8) * 1.57), 0.03 + k * 0.055))), { stroke: look.edge, width: 1.2, alpha: 0.7 });
  });
  g.poly(through([[-2.2, -0.1], [-1, 0.32], [0, 0.95], [1, 0.32], [2.2, -0.1], [0, -0.35]], 5, true), { fill: shade(look.bone, 0.3), stroke: look.edge, width: 0.9 }).line(range(7, (i) => [[-1.8 + i * 0.6, -0.05], [-0.3 + i * 0.1, 0.8]]), { stroke: mix(look.bone, look.tawny, 0.5), width: 0.7 });
}
