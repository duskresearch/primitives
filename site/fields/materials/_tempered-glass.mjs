// A car from the side, facing left, with two windows in its doors. y = 0 is the lower edge of the glass, y = 330 the road.
import { TAU, add, clamp, cubic, gauss, hash, lerp, range, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { crumb, crumbs } from "./parts.mjs";

export const ROAD = 330, FRONT = [[-286, -4], [-214, -170], [-196, -181], [-14, -187], [-8, -181], [-8, -4]], REAR = [[24, -4], [24, -182], [30, -188], [212, -184], [236, -172], [326, -14], [320, -4]];
const roof = [...cubic([-352, 8], [-318, -60], [-268, -190], [-206, -212], 16), ...cubic([-206, -212], [-80, -238], [120, -236], [226, -212], 16), ...cubic([226, -212], [300, -180], [352, -60], [440, 8], 16)];
const body = [...cubic([-900, 60], [-760, 26], [-560, 14], [-352, 8], 14), ...cubic([-352, 8], [-100, 0], [200, 0], [440, 8], 14), ...cubic([440, 8], [600, 16], [720, 22], [900, 50], 14), [900, 262], ...cubic([690, 262], [686, 112], [464, 112], [460, 262], 22), ...cubic([-460, 262], [-464, 112], [-686, 112], [-690, 262], 22), [-900, 262]];

/** What lies behind the doors: the far side of the car, two seats and the wheel. */
export function inside(g, look) {
  g.poly([...roof, [440, 20], [-352, 20]], { fill: mix(look.ground, look.glass, 0.3) });
  g.poly([[-300, 10], [-226, -160], [-28, -166], [-28, 10]], { stroke: shade(look.resin, -0.5), width: 5 }).poly([[40, 10], [40, -166], [206, -164], [300, 10]], { stroke: shade(look.resin, -0.5), width: 5 });
  for (const [x, w] of [[-92, 1], [196, 1]]) { const p = [...cubic([x - 34, 30], [x - 30, -60], [x + 2, -118], [x + 26, -112], 14), ...cubic([x + 26, -112], [x + 62, -100], [x + 66, -20], [x + 70, 30], 12)]; g.poly(p, { fill: g.linear([x - 30, 0], [x + 66, 0], [[0, shade(look.rubber, 0.22)], [0.4, look.rubber], [1, shade(look.rubber, -0.4)]]), stroke: look.edge, width: 1.6 }).line([12, 28, 44].map((q) => cubic([x - 26 + q, 20], [x - 22 + q, -50], [x - 6 + q, -92], [x + 4 + q * 0.7, -108], 10)), { stroke: shade(look.rubber, -0.45), width: 1.2 }); }
  g.line(cubic([-226, 24], [-214, -34], [-184, -66], [-170, -70], 14), { stroke: look.edge, thick: 11, cap: "round" }).line(cubic([-226, 24], [-214, -34], [-184, -66], [-170, -70], 14), { stroke: look.carbon, thick: 8, cap: "round" });
}
export function car(g, look) {
  const c = look.resin, chrome = (a, b) => g.linear(a, b, [[0, shade(look.steel, 0.7)], [0.35, shade(look.steel, 0.35)], [0.55, shade(look.steel, -0.5)], [0.75, shade(look.steel, 0.1)], [1, shade(look.steel, 0.55)]]);
  g.ellipse([0, ROAD + 6], 860, 20, { fill: look.shadow, alpha: 0.55 });
  g.poly([[-860, 150], [900, 150], [900, 268], [-860, 268]], { fill: look.edge });
  for (const x of [-575, 575]) { g.circle([x, 238], 98, { fill: look.carbon, stroke: look.edge, width: 1.6 }).circle([x, 238], 63, { fill: chrome([x - 60, 180], [x + 60, 300]), stroke: look.edge, width: 1.5 }).circle([x, 238], 44, { fill: g.radial([x - 14, 222], 64, [[0, shade(look.steel, 0.75)], [0.5, shade(look.steel, 0.1)], [1, shade(look.steel, -0.5)]]), stroke: look.edge, width: 1.2 }).circle([x, 238], 15, { fill: c, stroke: look.edge, width: 1.2 }); }
  g.poly(body, { fill: g.linear([0, 0], [0, 262], [[0, shade(c, 0.36)], [0.1, shade(c, 0.12)], [0.36, c], [0.43, shade(c, -0.2)], [0.52, shade(c, 0.05)], [0.84, shade(c, -0.03)], [1, shade(c, -0.36)]]), stroke: look.edge, width: 1.9 });
  g.poly([roof, FRONT, REAR], { rule: "evenodd", fill: g.linear([0, -236], [0, 10], [[0, shade(c, 0.42)], [0.16, shade(c, 0.12)], [0.6, c], [1, shade(c, -0.12)]]), stroke: look.edge, width: 1.9 });
  // the doors, their handles, and a strip of chrome
  g.line([[...cubic([-300, 6], [-306, 90], [-300, 180], [-262, 232], 14), [290, 232], ...cubic([290, 232], [330, 180], [352, 110], [346, 6], 12)], [[6, -190], [8, 232]]], { stroke: shade(c, -0.62), width: 1.8 });
  for (const w of [FRONT, REAR]) g.poly(w, { stroke: look.edge, thick: 9.5, join: "round" }).poly(w, { stroke: shade(look.steel, 0.42), thick: 6.5, join: "round" }).poly(w, { stroke: shade(look.steel, 0.85), thick: 1.8, join: "round" });
  g.line([[-352, 12], [440, 12]], { stroke: look.edge, thick: 8.5 }).line([[-352, 12], [440, 12]], { stroke: shade(look.steel, 0.5), thick: 5.5 });
  g.poly([[-900, 112], [-692, 112], ...[], [-692, 122], [-900, 122]], { fill: shade(look.steel, 0.4), stroke: look.edge, width: 1.2 }).poly([[-452, 104], [452, 104], [462, 109], [452, 114], [-452, 114], [-462, 109]], { fill: chrome([0, 104], [0, 114]), stroke: look.edge, width: 1.2 });
  for (const x of [-64, 236]) g.poly(range(24, (i) => { const a = (i / 24) * TAU, q = Math.cos(a); return [x + 32 * Math.sign(q) * Math.abs(q) ** 0.5, 50 + 7 * Math.sin(a)]; }), { fill: chrome([0, 43], [0, 57]), stroke: look.edge, width: 1.4 }).circle([x + 46, 50], 4.6, { fill: shade(look.steel, 0.4), stroke: look.edge, width: 1.1 });
}
// ---- Gravel: the pieces of a window, and where each comes to rest on the road
export const inShape = (w, [x, y]) => w.reduce((n, a, i) => { const b = w[(i + 1) % w.length]; return n ^ (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }, 0) === 1;
const bits = (w, box, seed) => crumbs({ box, size: 22, seed }).filter((c) => inShape(w, c.p));
export const PIECES = bits(FRONT, [-290, -190, 286, 190], 7), LEFT = bits(REAR, [20, -192, 312, 190], 8);
export const heap = (list, x0, wide, seed) => { const high = new Map(), rest = new Map(); for (const c of [...list].sort((a, b) => b.p[1] - a.p[1])) { const x = clamp(wide * 0.52 * gauss(c.i, seed), -1.25 * wide, 1.25 * wide), k0 = Math.round(x / 15), top = (k) => high.get(k) ?? 0, k = [0, 1, -1, 2, -2, 3, -3].map((q) => k0 + q).reduce((a, b) => (top(b) < top(a) - 3 ? b : a)), h = top(k); high.set(k, h + 11 + 3 * hash(c.i, seed + 1)); rest.set(c, { at: [x0 + k * 15 + 6 * spread(c.i, seed + 4), ROAD - 8 - h], rot: 3 * spread(c.i, seed + 2) }); } return rest; };
export const LAID = heap(PIECES, -150, 118, 31), LAIN = heap(LEFT, 172, 150, 41);

/** The rear window, gone: a few pieces left in the corners, some on the sill, some still in the air, the rest on the road. */
export function gone(g, look) {
  for (const c of LEFT) { const [x, y] = c.p, edge = Math.min(...REAR.map((a, i) => { const b = REAR[(i + 1) % REAR.length], u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...u) || 1, t = clamp(((x - a[0]) * u[0] + (y - a[1]) * u[1]) / (l * l)); return Math.hypot(x - a[0] - u[0] * t, y - a[1] - u[1] * t); })), h = hash(c.i, 91);
    if (edge < 17 && (y > -40 || h < 0.62)) { crumb(g, look, c, { free: 0.7 }); continue; }
    if (h > 0.66) { const k = (h - 0.66) / 0.34; crumb(g, look, c, { at: [lerp(x, 172 + 1.05 * (x - 172), 1) + 26 * spread(c.i, 5), lerp(-10, ROAD - 40, k ** 0.72)], rot: 4 * spread(c.i, 6) }); continue; }
    const r = LAIN.get(c); crumb(g, look, c, r); }
}

// ---- One crack becomes two, then four: the way it runs across the pane from the point where it got through
export const FORKS = (() => { const out = []; const grow = (p, a, n, from) => { if (n > 6) return; const l = 21 + 9 * hash(out.length, 61), pts = [p]; for (let i = 1; i <= 4; i++) pts.push([p[0] + (l * i * Math.cos(a)) / 4 + 1.6 * spread(out.length * 5 + i, 62), p[1] + (l * i * Math.sin(a)) / 4 + 1.6 * spread(out.length * 5 + i, 63)]); out.push({ pts, from, to: from + l }); for (const k of [-1, 1]) grow(pts[4], a + k * (0.36 + 0.16 * hash(out.length, 64)), n + 1, from + l); }; for (const a of [0.2, 1.5, 2.9, 4.4]) grow([0, 0], a, 1, 0); return out; })();
