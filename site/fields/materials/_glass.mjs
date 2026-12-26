// The garden, the wall and the two panes. x runs along the wall, y is down, z goes out into the garden.
import { TAU, add, clamp, dist, dot, hash, hit, lerp, polar, range, rad, smooth, spread, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { crumbs } from "./parts.mjs";

export const XC = -118, A = 246, B = 240, WALL = 60, T = 40, PZ = 6, SOIL = 340; // cut line, half opening, half height, half wall, pane thickness, where the pane sits, ground
export const PANES = [[-222, -215, 208, 430], [14, -215, 208, 430]];
export const colors = (look) => ({ sun: mix(look.chain, look.spark, 0.42), poppy: mix(look.squeeze, look.fire, 0.28), leaf: mix(look.bottle, look.chain, 0.3), hill: mix(look.bottle, look.chain, 0.48), far: mix(look.ground, look.bottle, 0.34), sky: mix(look.glass, look.spark, 0.62) });

// ---- Poppies: where each stands, how high and how wide it is open
export const FLOWERS = [[-196, 330, -96, 37, 0], [-150, 200, 28, 46, 0], [-84, 270, -52, 41, 1], [-44, 160, 118, 40, 0], [-212, 150, 150, 38, 1], [-118, 390, -156, 27, 1], [-22, 400, -128, 31, 0], [52, 300, -84, 42, 0], [104, 190, 42, 47, 1], [178, 240, -28, 45, 0], [204, 160, 128, 41, 0], [36, 170, 84, 37, 1], [146, 380, -150, 30, 0], [122, 140, 168, 35, 0], [-100, 140, 186, 33, 1], [222, 410, -120, 27, 1], [-172, 420, -178, 0, 2], [82, 420, -174, 0, 2], [-64, 350, 40, 0, 2], [160, 350, 74, 0, 2], [-226, 300, 60, 0, 2], [2, 330, 20, 0, 2]]
  .map(([x, , y, r, pose], i) => ({ x, z: i === 1 ? 196 : 236 + ((i * 9) % 22) * 14.5 - (y > 100 ? 130 : 0), y, r, pose, i })).sort((a, b) => b.z - a.z); // the second one sends the light
const ring = (r, seed, n = 30, squash = 1) => range(n, (k) => { const a = (k / n) * TAU, q = r * (0.93 + 0.05 * Math.sin(a * 5 + seed) + 0.05 * hash(k + seed * 31, 4)); return [q * Math.cos(a), q * Math.sin(a) * squash]; });
const PET = FLOWERS.map((f) => (f.pose === 2 ? null : f.pose === 0
  ? range(4, (k) => { const a = [0.3, 0.3 + Math.PI, 0.3 + Math.PI / 2, 0.3 - Math.PI / 2][k] + 0.25 * spread(f.i, 9); return { c: polar(f.r * 0.44, a), s: ring(f.r * 0.62, f.i * 4 + k) }; })
  : [[-0.42, -0.2, 0.55], [0.42, -0.24, 0.55], [0, -0.12, 0.72]].map(([x, y, q], k) => ({ c: [x * f.r, y * f.r], s: ring(q * f.r, f.i * 4 + k, 30, 0.86) }))));

export function poppy(g, look, f, at) {
  const C = colors(look), k = FLOWERS.indexOf(f), r = f.r || 15, pen = { stroke: shade(C.poppy, -0.66), width: 1.1 };
  g.line([[at[0] + 14 * spread(f.i, 2), SOIL + 4], [at[0] + 10 * spread(f.i, 3), (at[1] + SOIL) / 2], at], { stroke: look.edge, thick: 5.4 }).line([[at[0] + 14 * spread(f.i, 2), SOIL + 4], [at[0] + 10 * spread(f.i, 3), (at[1] + SOIL) / 2], at], { stroke: shade(C.leaf, 0.12), thick: 3.4 });
  g.with({ at }, () => {
    if (f.pose === 2) { // a seed head, with its little crown
      g.ellipse([0, 0], 12, 15, { fill: g.radial([-4, -5], 20, [[0, mix(C.leaf, look.cream, 0.5)], [1, C.leaf]]), stroke: look.edge, width: 1.1 }).ellipse([0, -14.5], 12.5, 3.8, { fill: mix(C.leaf, look.cream, 0.32), stroke: look.edge, width: 1.1 });
      return g.line([-5, 0, 5].map((x) => [[x, -9], [x * 1.25, 10]]), { stroke: shade(C.leaf, -0.4), width: 0.8 });
    }
    PET[k].forEach(({ c, s }, n) => { const p = s.map((v) => add(v, c)); g.poly(p, { fill: g.radial(f.pose ? [0, r * 0.5] : [0, 0], r * 1.12, [[0, shade(C.poppy, -0.55)], [0.3, shade(C.poppy, -0.14)], [0.72, C.poppy], [1, mix(C.poppy, look.fire, 0.55)]]), ...pen });
      g.line(range(5, (j) => { const a = (f.pose ? -Math.PI / 2 : Math.atan2(c[1], c[0])) + (j - 2) * 0.24; return [polar(r * 0.42, a, f.pose ? [c[0] * 0.7, r * 0.36] : [0, 0]), polar(r * (0.78 + 0.08 * hash(j + n * 7, f.i)), a, f.pose ? [c[0] * 0.7, r * 0.36] : [0, 0])]; }), { stroke: shade(C.poppy, -0.5), width: 0.7, alpha: 0.5 }); });
    if (f.pose === 0) { for (const { c } of PET[k]) g.ellipse([c[0] * 0.5, c[1] * 0.5], r * 0.15, r * 0.1, { fill: look.carbon }, Math.atan2(c[1], c[0])); range(18, (j) => { const p = polar(r * (0.28 + 0.07 * hash(j, f.i)), (j / 18) * TAU); g.circle(p, r * 0.032, { fill: look.carbon }); }); g.circle([0, 0], r * 0.17, { fill: C.leaf, stroke: look.edge, width: 1 }).line(range(7, (j) => [[0, 0], polar(r * 0.14, (j / 7) * TAU)]), { stroke: mix(C.leaf, look.cream, 0.7), width: 1.1 }); }
    else g.ellipse([0, r * 0.47], r * 0.16, r * 0.1, { fill: C.leaf, stroke: look.edge, width: 1 });
  });
}
const crest = (x) => 26 + 26 * Math.sin(x / 150 + 0.6) + 8 * Math.sin(x / 47), far = (x) => -72 + 34 * Math.sin(x / 210 + 2.2);
/** The garden, seen from a wall turned by cos c, sin q. box limits it to what a piece of glass shows. */
export function garden(g, look, X, { sky = 1, box = null, away = 0 } = {}) {
  const C = colors(look), slab = (f, z, col) => { const a = X(-700, z), b = X(700, z); if (b - a > 2 && b > -900) g.poly([...range(57, (i) => [X(-700 + i * 25, z), f(-700 + i * 25)]), [b, SOIL], [a, SOIL]], { fill: col, stroke: shade(look.bottle, -0.3), width: 0.9 }); };
  if (sky > 0) g.rect(-A - 30, -B - 40, 2 * A + 60, 2 * B + 80, { fill: g.linear([0, -B], [0, 60], [[0, mix(C.sky, look.ground, 0.3)], [1, C.sky]]), alpha: sky });
  if (away < 1) { slab(far, 1500, C.far); slab(crest, 800, g.linear([0, -20], [0, B], [[0, C.hill], [1, shade(C.leaf, -0.32)]])); }
  for (const f of FLOWERS) { const x = X(f.x, f.z); if (!box || (x > box[0] - f.r - 18 && x < box[2] + f.r + 18 && f.y - f.r < box[3])) poppy(g, look, f, [x, f.y]); }
}
/** The color of the garden at one point of the opening, for pieces too small to hold a picture. */
export function tint(look, [x, y]) {
  const C = colors(look); for (let i = FLOWERS.length - 1; i >= 0; i--) { const f = FLOWERS[i], d = Math.hypot(x - f.x, y - f.y); if (f.r && d < f.r) return d < f.r * 0.24 ? look.carbon : shade(C.poppy, d > f.r * 0.7 ? 0.08 : -0.12); if (Math.abs(x - f.x) < 4 && y > f.y) return C.leaf; }
  return y > crest(x) ? mix(C.hill, shade(C.leaf, -0.32), clamp((y - 20) / 220)) : y > far(x) ? C.far : C.sky;
}

// ---- The broken pane. Light meets a crack at every angle. Past the critical angle all of it bounces, otherwise a few percent does.
const part = (n) => { const r = ((1.5 - n) / (1.5 + n)) ** 2; return (n / 1.5) ** 2 * (1 - r) ** 2; }; // what one crack lets straight through, for light from every side
export const through = (cracks, wet) => lerp(part(1), part(1.333), wet) ** cracks;
export const LEVELS = [0, 92, 50, 30, 20, 13.2].map((size, k) => size && { size, cracks: T / size, hitAt: [PANES[0][0] + 26, -190 + 76 * k], cells: () => crumbs({ box: PANES[0], size, seed: 11 + k }) });

// ---- Seen from the side: real rays through real crumbs, bouncing at every crack that is steep enough
export const SIDE = crumbs({ box: [-T / 2, -215, T, 430], size: 10, seed: 5 });
const bend = (d, n) => { const s = Math.sign(dot(d, n)), k = (d[1] - n[1] * dot(d, n)) * 1.5, c = 1 - k * k; return c < 0 ? null : [n[0] * s * Math.sqrt(c), k]; };
export const RAYS = range(6, (i) => -21 + i * 8.3).map((y) => {
  let p = [-T / 2, y], d = [1, 0], w = 1; const pts = [[-190, y], p]; let cell = SIDE.reduce((a, c) => (dist(c.p, [-T / 2 + 5, y]) < dist(a.p, [-T / 2 + 5, y]) ? c : a));
  const inside = (q, s) => s.every((v, e) => { const u = s[(e + 1) % s.length]; return (u[0] - v[0]) * (q[1] - v[1]) - (u[1] - v[1]) * (q[0] - v[0]) >= -1e-6; });
  cell = SIDE.find((c) => inside(add(p, d, 0.01), c.shape)) ?? cell;
  for (let n = 0; n < 26; n++) {
    let best = null; cell.shape.forEach((v, e) => { const h = hit(p, d, v, cell.shape[(e + 1) % cell.shape.length]); if (h && h.t > 1e-4 && (!best || h.t < best.t)) { const u = sub(cell.shape[(e + 1) % cell.shape.length], v); best = { t: h.t, p: h.p, n: unit([u[1], -u[0]]) }; } });
    if (!best) break; pts.push(best.p); p = best.p; const cos = Math.abs(dot(d, best.n)), out = Math.abs(p[0]) > T / 2 - 1e-3;
    if (Math.sqrt(1 - cos * cos) * 1.5 > 1) { d = sub(d, best.n.map((v) => 2 * v * dot(d, best.n))); p = add(p, d, 1e-3); continue; }
    if (out) { const o = Math.abs(best.n[0]) > 0.99 ? bend(d, [1, 0]) : d; if (o) pts.push(add(p, o, 170)); break; }
    p = add(p, d, 1e-3); const next = SIDE.find((c) => c !== cell && inside(p, c.shape)); if (!next) break; cell = next;
  }
  return pts;
});
export const cell = (c, k) => ({ off: [26 * spread(c.i, 21 + k), 26 * spread(c.i, 22 + k)], lum: hash(c.i, 23 + k), dull: 0.6 + 0.8 * hash(c.i, 24 + k) });
