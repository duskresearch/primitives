// A small navy boat under a lugsail of plain-woven canvas. One unit here is K units of the cloth, and [0, 0] is a point on its blue thread.
import { hash, lerp, range, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { dusk } from "./parts.mjs";

export const K = 14, CLOTHS = 11;                          // the sail is sewn from strips of canvas, called cloths
const PI = Math.PI, THROAT = [-205, -196], PEAK = [195, -338], TACK = [-222, 246], CLEW = [212, 232];
const raw = (u, v) => [
  lerp(lerp(THROAT[0], PEAK[0], u), lerp(TACK[0], CLEW[0], u), v) - Math.sin(PI * v) * (8 + 34 * Math.sin(PI * u)),
  lerp(lerp(THROAT[1], PEAK[1], u), lerp(TACK[1], CLEW[1], u), v) - 40 * Math.sin(PI * u) * v ** 7 + 7 * Math.sin(PI * u) * (1 - v) ** 5,
];
const O = raw(0.5, 0.5), S = (u, v) => { const p = raw(u, v); return [p[0] - O[0], p[1] - O[1]]; };
/** The blue thread down the middle of the sail, by its length s from [0, 0], in units of the cloth: [sideways, down]. */
const LINE = [], TURNS = 240; for (let k = 0; k <= TURNS; k++) { const p = S(0.5, k / TURNS).map((v) => v * K), q = LINE.at(-1); LINE.push([q ? q[0] + Math.hypot(p[0] - q[1], p[1] - q[2]) : 0, ...p]); }
const MIDDLE = LINE[TURNS / 2][0]; for (const p of LINE) p[0] -= MIDDLE;
export function bend(s) { let a = 0, b = TURNS; while (b - a > 1) { const m = (a + b) >> 1; if (LINE[m][0] <= s) a = m; else b = m; } const [p, q] = [LINE[a], LINE[b]], k = (s - p[0]) / (q[0] - p[0]); return [lerp(p[1], q[1], k), lerp(p[2], q[2], k)]; }
const down = (u, n = 18) => range(n + 1, (k) => S(u, k / n)), across = (v, n = 33) => range(n + 1, (k) => S(k / n, v));

const WATER = 372 - O[1], sheer = (t) => 292 - O[1] - 44 * (1 - t) ** 2.6 - 20 * t ** 4;
const hull = (t, d) => [lerp(-322 + 70 * Math.max(0, d) ** 1.5, 296 - 14 * d, t) - O[0], lerp(sheer(t), 402 - O[1] - 10 * (1 - t) ** 3, d)];
const wave = (x, k, a) => a * (Math.sin(x / 46 + k * 2.1) + 0.6 * Math.sin(x / 23 + k * 4.7));

export function boat(g, look) {
  const [x0, , x1, y1] = g.env.view.map((v) => v / K), px = g.px, canvas = dusk(look, mix(look.wool, mix(look.linen, look.wood, 0.2), 0.42), 0.13), out = { stroke: look.edge, width: 1.5 }, pole = (a, b, r0, r1) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l, d[0] / l], side = (k) => [[a[0] + n[0] * r0 * k, a[1] + n[1] * r0 * k], [b[0] + n[0] * r1 * k, b[1] + n[1] * r1 * k]]; g.poly([...side(1), ...side(-1).reverse()], { fill: look.wood, ...out }); g.poly([...side(1), ...side(0.25).reverse()], { fill: dusk(look, look.wood, 0.3) }); g.line([[lerp(side(-0.5)[0][0], side(-0.5)[1][0], 0.02), lerp(side(-0.5)[0][1], side(-0.5)[1][1], 0.02)], side(-0.5)[1]], { stroke: shade(look.wood, 0.35), thick: r0 * 0.4 }); };
  const far = mix(look.ground, look.yarn, 0.2), near = mix(look.ground, look.yarn, 0.3), sea = (y, k, a, fill) => g.poly([...range(81, (i) => { const x = lerp(x0 - 60, x1 + 60, i / 80); return [x, y + wave(x, k, a)]; }), [x1 + 60, y1 + 900], [x0 - 60, y1 + 900]], { fill });
  sea(WATER - 44, 0, 0, far);
  const foot = S(0.36, 0), top = [foot[0] + 4, foot[1] - 74], step = [foot[0] - 6, sheer(0.4) + 10], rope = (l, w = 1.5) => g.line(l, { stroke: dusk(look, look.linen, 0.62), thick: w });
  rope([[top, hull(0.16, 0)], [top, hull(0.6, 0)], [top, hull(0.68, 0)], [top, hull(0, -0.05)]]);
  pole(step, top, 6.5, 4);
  // the hull: planks that overlap like roof tiles
  const planks = 5; for (let k = planks - 1; k >= 0; k--) { const edge = (d) => range(33, (i) => hull(i / 32, d)); g.poly([...edge(k / planks), ...edge((k + 1) / planks + 0.012).reverse()], { fill: g.linear([0, sheer(0.5)], [0, sheer(0.5) + 100], [[0, shade(look.wood, 0.12 - k * 0.06)], [1, dusk(look, look.wood, 0.5)]]), stroke: look.edge, width: 1.1 }); }
  g.line(range(33, (i) => hull(i / 32, 0)), { stroke: look.edge, thick: 9 }).line(range(33, (i) => hull(i / 32, 0)), { stroke: shade(look.wood, 0.22), thick: 6 });
  const tr = hull(1, 0), rud = [[tr[0] + 2, tr[1] - 10], [tr[0] + 16, tr[1] - 8], [tr[0] + 24, WATER + 40], [tr[0] - 12, WATER + 40]]; g.poly(rud, { fill: dusk(look, look.wood, 0.25), ...out }); pole([tr[0] + 8, tr[1] - 8], [tr[0] - 66, tr[1] - 22], 3, 2);
  // the sail, strip by strip, lit from the upper left
  const lit = (u, v) => 0.17 * Math.cos(PI * u) + 0.13 * Math.cos(PI * v), tone = (k) => (k > 0 ? shade(canvas, k * 1.9) : dusk(look, canvas, -k * 0.95));
  for (let c = 0; c < CLOTHS; c++) { const a = c / CLOTHS, b = (c + 1) / CLOTHS, m = (a + b) / 2, p = S(m, 0), q = S(m, 1), fill = g.linear(p, q, range(6, (i) => [i / 5, tone(lit(m, i / 5) + (c === 5 ? 0 : 0.03 * spread(c, 3)))])); g.poly([...down(a), ...down(b).reverse()], { fill, stroke: fill, width: 0.8 }); }
  const seam = range(CLOTHS - 1, (c) => down((c + 1) / CLOTHS)), W = 2.4, by = (l, d) => l.map(([x, y]) => [x + d, y]), thread = dusk(look, canvas, 0.62);
  g.line(seam, { stroke: alpha(thread, 0.22), thick: W, cap: "butt" }).line(seam.map((l) => by(l, W / 2)), { stroke: thread, width: 1.1, cap: "butt" });
  if (px < 0.6) g.line(seam.flatMap((l) => [by(l, -W * 0.3), by(l, W * 0.28)]), { stroke: thread, thick: 0.22, dash: [1.1, 0.8], cap: "butt" });
  for (const v of [0.7, 0.85]) { const l = across(v); g.line(l, { stroke: alpha(thread, 0.2), thick: 7, cap: "butt" }).line([l.map(([x, y]) => [x, y - 3.5]), l.map(([x, y]) => [x, y + 3.5])], { stroke: thread, width: 0.9 });
    for (let c = 0; c < CLOTHS; c++) { const p = S((c + 0.5) / CLOTHS, v); if (c === 5) p[0] += 5; const l = through([p, [p[0] - 2 - 2 * hash(c, 5), p[1] + 12], [p[0] - 5 + 3 * spread(c, 6), p[1] + 27]], 6); g.line(l, { stroke: look.edge, thick: 2.7 }).line(l, { stroke: look.linen, thick: 1.7 }); } } // reef points, for tying up part of the sail in a storm
  g.line(down(0.5, 40), { stroke: look.yarn, thick: Math.max(12 / K, 2.3 * px), cap: "butt" });
  const hem = [...across(0), ...down(1), ...across(1).reverse(), ...down(0).reverse()]; g.line([...hem, hem[0]], { stroke: look.edge, thick: 5 }).line([...hem, hem[0]], { stroke: dusk(look, look.linen, 0.2), thick: 3 });
  // the spar it hangs from
  const a = S(0, 0), b = S(1, 0), d = [(b[0] - a[0]) / 424, (b[1] - a[1]) / 424]; pole([a[0] - d[0] * 22, a[1] - d[1] * 22 - 5], [b[0] + d[0] * 30, b[1] + d[1] * 30 - 5], 6, 4);
  for (let c = 0; c <= CLOTHS; c++) { const p = S(c / CLOTHS, 0), q = [lerp(a[0], b[0], c / CLOTHS), lerp(a[1], b[1], c / CLOTHS) - 5]; g.line([[q[0] - 3, q[1] - 7], [p[0] + 2, p[1] + 5]], { stroke: look.edge, thick: 3.4 }).line([[q[0] - 3, q[1] - 7], [p[0] + 2, p[1] + 5]], { stroke: look.linen, thick: 2.2 }); }
  rope([[top, [foot[0], foot[1] - 8]], [S(1, 1), [tr[0] - 34, tr[1] + 2]], [S(0, 1), [hull(0.13, 0)[0], hull(0.13, 0)[1]]]], 2);
  // the sea in front, and the foam where the hull cuts it
  sea(WATER, 1, 3, near);
  const foam = (a, b) => { const side = (d) => range(25, (i) => { const x = lerp(a, b, i / 24); return [x, WATER + 1 + wave(x, 1, 3) + d * Math.sin((PI * i) / 24) ** 0.7]; }); return [...side(-2.2), ...side(3.4).reverse()]; }; // thin at both ends
  g.poly([foam(hull(0, 0.7)[0] - 52, hull(0.44, 0.7)[0]), foam(hull(0.86, 0.7)[0], hull(1, 0.7)[0] + 150)], { fill: look.wool });
  g.line(range(26, (i) => { const y = WATER + 16 + (i % 9) * 15 + 5 * spread(i, 1), x = lerp(-900, 900, hash(i, 2)), w = 30 + 46 * hash(i, 3); return range(9, (k) => [x + (w * k) / 8, y - 5 * Math.sin((PI * k) / 8)]); }), { stroke: mix(look.ground, look.yarn, 0.46), width: 1.3 });
}
