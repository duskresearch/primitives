// Newton's mountain and its cannon, for the cannonball page. 300 units are Earth's radius, 6,371 km. The mountain is
// 7 percent of that, about 450 km. Everything is drawn flat, in [along the ground, up], then bent around the Earth.
import { add, clamp, hash, lerp, range, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";

export const R = 300, H = 0.07, TOP = R * (1 + H);
/** The page point at distance r from Earth's middle, a radians on from the mountain (counterclockwise, as Earth turns). */
export const spot = (r, a) => [-r * Math.sin(a), -r * Math.cos(a)];
const drop = ([x, y]) => spot(R + y, -x / (R + y));

// Lines from the summit (first point) to the foot (last). Ridges and gullies take turns from left to right.
const N = 12, fall = (sx, sy, bx, by, seed, px, py, rough) => range(N + 1, (j) => { const t = j / N, q = j && j < N ? rough : 0; return [lerp(sx, bx, t ** px) + spread(j, seed) * q, by + (sy - by) * (1 - t) ** py + spread(j, seed + 40) * q * 0.55]; });
const RIDGE = [[-2, 18.6, -61, 0, 5, 1.45, 1.25, 0.85], [-1, 18.1, -39, -2.6, 11, 1.4, 1.22, 1.1], [1.7, 17.7, -17, -5, 13, 1.35, 1.18, 1.2], [4.4, 17.55, 5, -6.2, 23, 1.3, 1.15, 1.3], [6.9, 17.7, 25, -5.2, 29, 1.35, 1.18, 1.2], [8.6, 18.1, 43, -2.7, 31, 1.4, 1.22, 1.1], [9.2, 18.6, 60, 0, 9, 1.45, 1.25, 0.85]].map((a) => fall(...a));
const GULLY = range(6, (i) => RIDGE[i].map((p, j) => { const q = RIDGE[i + 1][j], t = j / N, f = 0.5 + spread(j, 61 + i) * 0.1; return [lerp(p[0], q[0], f), lerp(p[1], q[1], f) + (j ? 1.5 * t * t - 0.9 * Math.sin(Math.PI * t) : 0)]; }));
// a facet lies between a ridge and a gully: [ridge, gully, faces the sun, tone]
const FACETS = range(6, (i) => [[RIDGE[i], GULLY[i], 0, [-0.2, -0.26, -0.3, -0.5, -0.54, -0.5][i], i], [RIDGE[i + 1], GULLY[i], 1, [0.1, 0.08, 0.02, -0.3, -0.33, -0.36][i], i + 10]]).flat();
const at = (l, t) => { const u = clamp(t) * N, i = Math.min(N - 1, Math.floor(u)); return [lerp(l[i][0], l[i + 1][0], u - i), lerp(l[i][1], l[i + 1][1], u - i)]; };
const between = (a, b, t, k) => { const p = at(a, t), q = at(b, t); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; };
const cut = (l, t) => [...l.slice(0, Math.floor(t * N) + 1), at(l, t)];
const FOOT = [...range(6, (i) => [RIDGE[i][N], GULLY[i][N]]).flat(), RIDGE[6][N]];

/** The mountain, cut as an engraver would cut it: lines follow the slope, and the air lies around its feet. */
export function mountain(g, look) {
  if (15 / g.px < 3) return; const rock = mix(look.moon, look.brass, 0.34), fine = clamp((1 / g.px - 1.7) / 3), air = mix(look.sea, look.cream, 0.4), edge = shade(rock, -0.86), snowy = [look.cream, mix(look.sea, look.cream, 0.44)];
  const all = [...RIDGE[0], ...FOOT.slice(1, -1), ...[...RIDGE[6]].reverse()].map(drop);
  for (const c of CLOUDS.filter((c) => c[4] < 0)) cloud(g, look, c, fine);
  g.poly(all, { fill: rock });
  g.with({ clip: all }, () => { for (const [r, v, lit, tone, n] of FACETS) {
    const shape = [...r, ...[...v].reverse()].map(drop), c = (k) => shade(rock, k);
    g.poly(shape, { fill: g.linear(drop([4, 18]), drop([4, -6]), [[0, c(tone + 0.05)], [1, c(tone - 0.1)]]), stroke: c(tone - 0.02), width: 0.8 });
    // ribs: smaller ridges that leave the main one and die out on the slope
    for (const k of range(4)) { const t = 0.2 + k * 0.17 + hash(k, n) * 0.07, w = 0.09 + 0.05 * hash(k, n + 1), deep = 0.55 + 0.35 * hash(k, n + 2); g.poly([at(r, t), between(r, v, t + w * 1.5, deep), between(r, v, t + w * 2.1, deep * 0.72), between(r, v, t + w * 1.25, deep * 0.3), at(r, t + w)].map(drop), { fill: c(lit ? tone - 0.2 : tone + 0.13), alpha: 0.75 }); }
    // snow lies low in the gullies and blows off the ridges
    const a = 0.3 + 0.07 * hash(n, 71), b = 0.47 + 0.09 * hash(n, 72), snow = [...cut(r, a), between(r, v, a + 0.1, 0.24), between(r, v, a + 0.03, 0.42), between(r, v, (a + b) / 2 + 0.1, 0.7), between(r, v, b - 0.05, 0.84), ...cut(v, b).reverse()].map(drop);
    g.poly(snow, { fill: lit && n < 13 ? snowy[0] : lit ? mix(...snowy, 0.72) : n < 3 ? mix(...snowy, 0.78) : shade(snowy[1], -0.16) });
    if (fine > 0) {
      const cutBy = (from, to, m, gap, tones) => g.line(range(m, (j) => { const t = lerp(from, to, (j + 0.5 * hash(j, n + 5)) / m), k = gap * hash(j, n + 6), L = 0.07 + 0.07 * hash(j, n + 7); return [between(r, v, t, k), between(r, v, t + L, k + 0.34 * (0.4 + hash(j, n + 8)))].map(drop); }), { stroke: tones, width: 0.9, alpha: 0.7 * fine });
      cutBy(0.34, 0.93, lit ? 26 : 58, lit ? 0.3 : 0.7, c(lit ? tone - 0.42 : tone - 0.3)); if (!lit || n > 12) cutBy(0.03, 0.32, 16, 0.6, mix(look.sea, look.ground, 0.42));
    }
  } });
  g.poly([[-2, 18.6], [9.2, 18.6], [8.6, 18.1], [6.9, 17.7], [4.4, 17.55], [1.7, 17.7], [-1, 18.1]].map(drop), { fill: look.cream });
  g.line(RIDGE.slice(1, 6).map((r) => r.map(drop)), { stroke: edge, width: 1, alpha: 0.75 });
  g.with({ clip: all }, () => g.circle([0, 0], R + 11, { fill: g.radial([0, 0], R + 11, [[0, alpha(air, 0.62)], [0.45, alpha(air, 0.3)], [1, alpha(air, 0)]], [0, 0], R - 6) }));
  g.line([RIDGE[0], RIDGE[6]].map((r) => r.map(drop)), { stroke: look.edge, width: 1.5 });
  for (const c of CLOUDS.filter((c) => c[4] > 0)) cloud(g, look, c, fine);
}
// [along, up, half length, height, in front (1) or behind (-1)]
const CLOUDS = [[-46, 5.4, 21, 1.5, -1], [47, 5.2, 24, 1.6, -1], [-35, 1.5, 25, 1.9, 1], [33, 1.1, 27, 2, 1], [-11, -1.9, 22, 1.8, 1], [14, -3.4, 25, 1.9, 1], [-56, 0.2, 16, 1.4, 1], [60, 0.4, 17, 1.4, 1]];
function cloud(g, look, [x, y, L, h], fine) {
  const n = 84, env = (u) => Math.sin(Math.PI * u) ** 0.7, lobes = Math.round(L / 3.1), top = range(n + 1, (k) => { const u = k / n; return [x + (u * 2 - 1) * L, y + h * env(u) * (0.5 + 0.5 * Math.abs(Math.sin(Math.PI * lobes * u + x)) * (0.55 + 0.45 * hash(Math.floor(lobes * u + x / Math.PI), Math.round(L))))]; }), low = range(n + 1, (k) => { const u = 1 - k / n; return [x + (u * 2 - 1) * L, y - h * 0.24 * env(u)]; });
  g.poly([...top, ...low].map(drop), { fill: shade(look.cream, -0.02) });
  g.poly([...range(n + 1, (k) => { const u = k / n, p = top[k]; return [p[0], lerp(y - h * 0.24 * env(u), p[1], 0.34 + 0.12 * Math.sin(u * 19 + x))]; }), ...low].map(drop), { fill: mix(look.sea, look.cream, 0.66), alpha: 0.9 });
  if (fine > 0) g.line(top.map(drop), { stroke: look.edge, width: 0.8, alpha: 0.35 * fine });
}

/** The cannon, muzzle to the left. The middle of its mouth is where every shot starts. `big` draws it larger from afar. */
export function cannon(g, look, flash, big = 1) {
  if ((6 * big) / g.px < 5) return; const M = [0, -TOP];
  if (flash > 0) g.glow(add(M, [-1.6, 0]), 9 * big, look.light, 0.9 * flash).glow(add(M, [-1, 0]), 3.4 * big, look.cream, flash);
  g.with({ at: M, scale: big }, () => {
    const w = space(g, { yaw: 0, pitch: 12, at: [0.6, 0] }), wood = shade(look.brass, -0.34), turn = [["y", 90]];
    w.extrude({ shape: [[0.9, -1.9], [7.4, -1.9], [7.2, -1.1], [5.2, -0.6], [4.4, 0.1], [2, 0.1], [1.3, -0.7]].map(([x, y]) => [x, -y]), h: 1.1, axis: "y", at: [0, -0.55, 0], color: wood, layer: 0 });
    w.lathe({ profile: [[0.01, 7], [0.24, 6.8], [0.24, 6.45], [0.75, 6.2], [0.8, 5.7], [0.72, 5.5], [0.7, 4], [0.74, 3.9], [0.74, 3.6], [0.62, 3.5], [0.5, 1], [0.52, 0.8], [0.66, 0.2], [0.6, 0], [0.34, 0]].reverse(), turn, at: [-0.6, 0, 0], n: 36, color: look.brass, gloss: 0.6, creases: [2, 3, 5, 6, 7, 10, 11], layer: 1 });
    for (const x of [1.9, 5.4]) w.cylinder({ at: [x, -1.2, -1.45], r: x < 3 ? 0.95 : 0.72, h: 0.36, axis: "y", n: 40, color: shade(wood, 0.12), layer: 2 }).cylinder({ at: [x, -1.36, -1.45], r: 0.24, h: 0.2, axis: "y", n: 20, color: look.brass, layer: 3 });
    w.done();
  });
}
