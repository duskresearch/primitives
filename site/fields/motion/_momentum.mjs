// Parts and physics for momentum.mjs: an air table, pucks, and every crash worked out hit by hit.
import { part, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";

const H = 3, V = 4, T = 0.42; // cm from hole to hole, holes per flash for the first puck, thickness of a puck in holes
/** The table seen at an angle. c(x, y, z) in holes gives a point on the page, c.back turns a page point into a place on the table. */
const cam = (yaw, pitch) => {
  const ca = Math.cos(rad(yaw)), sa = Math.sin(rad(yaw)), se = Math.sin(rad(pitch)), ce = Math.cos(rad(pitch));
  return Object.assign((x, y = 0, z = 0) => [H * (x * ca - y * sa), -H * ((x * sa + y * ca) * se + z * ce)], { yaw, pitch, se, ce, back: ([u, v]) => { const a = u / H, b = -v / H / se; return [a * ca + b * sa, b * ca - a * sa]; } });
};
export const WIDE = cam(28, 50), TALL = cam(112, 50); // on a phone the same shot runs up the page

/** Every hit in turn. others: [x, y, how many in the stack]. Between hits each puck runs straight at a steady speed.
 *  A hit pushes along the line between the two centers, equally on both. The first puck reaches x = 0 at flash 0. */
function run(others, { aim = 0, stick = 0, end = 30 } = {}) {
  const all = [{ x: -48, y: aim, u: V, v: 0, m: 1, color: "marble" }, ...others.map(([x, y, m = 1, color = "sea"]) => ({ x, y, u: 0, v: 0, m, color }))], log = all.map((b) => [{ t: -12, ...b }]);
  let t = -12;
  for (let n = 0; n < 400; n++) {
    let wait = end - t, pair = null;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, du = b.u - a.u, dv = b.v - a.v, near = dx * du + dy * dv; if (near > -1e-9) continue;
      const q = du * du + dv * dv, D = near * near - q * (dx * dx + dy * dy - 4); if (D < 0) continue;
      const w = Math.max(0, (-near - Math.sqrt(D)) / q); if (w < wait) { wait = w; pair = [i, j]; }
    }
    for (const b of all) { b.x += b.u * wait; b.y += b.v * wait; } t += wait; if (!pair) break;
    const [a, b] = pair.map((i) => all[i]), nx = (b.x - a.x) / 2, ny = (b.y - a.y) / 2, J = (((stick ? 1 : 2) * a.m * b.m) / (a.m + b.m)) * ((a.u - b.u) * nx + (a.v - b.v) * ny);
    a.u -= (J * nx) / a.m; a.v -= (J * ny) / a.m; b.u += (J * nx) / b.m; b.v += (J * ny) / b.m; pair.forEach((i) => log[i].push({ t, ...all[i] }));
  }
  return log;
}
/** One puck's place and speed at flash t. */
export const where = (log, t) => { let k = 0; while (k + 1 < log.length && log[k + 1].t <= t + 1e-9) k++; const b = log[k]; return { ...b, x: b.x + b.u * (t - b.t), y: b.y + b.v * (t - b.t) }; };

let last = {};
/** The first puck into ten others that stand like the dark squares of a checkerboard, each on its own hole. */
export function crash(aim) {
  if (last.aim !== aim) last = { aim, runs: run(range(4, (j) => range(j + 1, (i) => [2 + j * 2, (i - j / 2) * 4])).flat(), { aim }) };
  return last.runs;
}
const S = Math.SQRT2;
/** Five crashes on one table, a long way apart. at: where on the table. lane: where the arrows are laid out. other: the same on a phone. gaps: [from, to, flash] to measure. */
export const ROWS = [
  { key: "a", at: [10, -4], runs: run([[2, 0]]), lane: [], gaps: [[-8, -4, 0], [2, 6, 1]] },
  { key: "b", at: [0, -19], runs: run([[2, 0, 3]], { stick: 1 }), lane: [0, -5.4], gaps: [[-8, -4, 0], [1, 2, 2]] },
  { key: "c", at: [0, -38], runs: run([[2, 0, 3]]), lane: [-1, -5.4], gaps: [] },
  { key: "d", at: [0, -62], runs: run([[S, -S]]), lane: [-4.5, -6], gaps: [] },
  { key: "e", at: [40, -36], lane: [-11, -9.6], other: [-13.8, 4.8], gaps: [[-12, -8, -2], [-8, -4, -1]] },
];
/** An arrow for every puck, and where it goes when they are laid tip to tail. ring: sorted by direction, so they make a loop. */
export function chain(now, ring) {
  const list = now.flatMap((b) => range(b.m, (k) => ({ x: b.x, y: b.y, z: (k + 1) * T, d: [b.u, b.v], way: Math.atan2(b.v, b.u) }))).filter((a) => Math.hypot(...a.d) > 0.02);
  if (ring) list.sort((a, b) => b.way - a.way); else list.sort((a, b) => b.d[0] - a.d[0] || b.d[1] - a.d[1]);
  let x = 0, y = 0; const straight = list.every((a) => Math.abs(a.d[1]) < 1e-6);
  return list.map((a) => { const side = straight && a.d[0] < 0 ? -1 : 0, to = [x, y + side]; x += a.d[0]; y += a.d[1]; return { ...a, to }; });
}

/** The rows of air holes, only where they are in view. */
export function holes(g, look, c) {
  const [x0, y0, x1, y1] = g.env.view, box = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(c.back), lo = [0, 1].map((k) => Math.floor(Math.min(...box.map((q) => q[k])))), hi = [0, 1].map((k) => Math.ceil(Math.max(...box.map((q) => q[k])))), spots = [];
  for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) { const q = c(x, y); if (q[0] > x0 - 1 && q[0] < x1 + 1 && q[1] > y0 - 1 && q[1] < y1 + 1) spots.push(q); }
  const seg = (dx, dy) => spots.map((q) => [[q[0] - 0.05 + dx, q[1] + dy], [q[0] + 0.05 + dx, q[1] + dy]]); if (!spots.length) return;
  g.line(seg(0.05, 0.1), { stroke: shade(look.ground, 0.45), thick: 0.34, cap: "round" }).line(seg(0, 0), { stroke: look.edge, thick: 0.3, cap: "round", alpha: 0.72 });
}

/** A puck: a flat turned disc with a rim and a dished middle. at: the center of its underside on the page. */
export function puck(g, look, c, at, color, { floor = true, tall = 1 } = {}) {
  const R = H, ry = R * c.se, h = T * H * c.ce, top = [at[0], at[1] - h], half = (y, a, b) => range(29, (i) => { const k = a + ((b - a) * i) / 28; return [at[0] + R * Math.cos(k), y + ry * Math.sin(k)]; });
  if (floor) g.shadow([at[0] + 0.5 + tall * 0.3, at[1] + 0.35 + tall * 0.2], R * 1.12, ry * 1.12, 0.4);
  g.poly([...half(at[1], 0, Math.PI), ...half(top[1], Math.PI, 0)], { fill: g.linear([at[0] - R, 0], [at[0] + R, 0], [[0, shade(color, -0.2)], [0.24, shade(color, 0.12)], [0.6, shade(color, -0.24)], [1, shade(color, -0.46)]]), stroke: look.edge, width: 1.1 });
  g.ellipse(top, R, ry, { fill: g.linear([at[0] - R * 0.7, top[1] - ry], [at[0] + R * 0.6, top[1] + ry], [[0, shade(color, 0.3)], [0.5, color], [1, shade(color, -0.14)]]), stroke: look.edge, width: 1.1 });
  const ring = (k, a, b, dy = 0) => range(33, (i) => { const u = a + ((b - a) * i) / 32; return [top[0] + R * k * Math.cos(u), top[1] + dy + ry * k * Math.sin(u)]; });
  g.line(ring(0.9, 2.6, 5.2), { stroke: shade(color, 0.6), width: 1.3, alpha: 0.9 });
  g.ellipse(top, R * 0.62, ry * 0.62, { fill: g.linear([top[0] - R * 0.5, top[1] - ry * 0.5], [top[0] + R * 0.5, top[1] + ry * 0.5], [[0, shade(color, -0.2)], [1, shade(color, 0.12)]]), stroke: shade(color, -0.42), width: 0.9 });
  g.line(ring(0.62, -0.5, 2.1, 0.06), { stroke: shade(color, 0.55), width: 1.2, alpha: 0.8 });
}
puck.T = T;
/** The pale print a flash leaves. */
export function still(g, look, c, at, color, a) {
  g.ellipse(at, H, H * c.se, { fill: mix(color, look.cream, 0.36), alpha: 0.7 * a }).ellipse(at, H, H * c.se, { stroke: shade(color, -0.45), width: 1, alpha: 0.85 * a }).ellipse(at, 0.24, 0.24 * c.se, { fill: shade(color, -0.45), alpha: 0.85 * a });
}
/** A flat arrow lying on the table, or z above it. d is its length and direction, in holes. */
export function arrow(g, look, at, [x, y, z], [u, v], { alpha = 1, ghost = false, color = look.marble, fat = 1 } = {}) {
  const L = Math.hypot(u, v); if (L < 0.03 || alpha < 0.01) return;
  const e = [u / L, v / L], w = (ghost ? 0.26 : 0.1) * fat, hw = (ghost ? 0.62 : 0.3) * fat, hl = Math.min(L * 0.62, (ghost ? 0.95 : 0.56) * fat), p = (l, s) => at(x + e[0] * l - e[1] * s, y + e[1] * l + e[0] * s, z);
  g.poly([p(0, w), p(L - hl, w), p(L - hl, hw), p(L, 0), p(L - hl, -hw), p(L - hl, -w), p(0, -w)], { fill: ghost ? mix(look.marble, look.cream, 0.62) : color, stroke: shade(color, -0.5), width: ghost ? 0.9 : 1, alpha });
}
/** A brass pin standing in a hole. */
export function peg(g, look, at) {
  const r = 0.34, h = 2.1; g.line([[at[0] + 0.1, at[1]], [at[0] + 1.5, at[1] + 0.55]], { stroke: look.shadow, thick: 0.6, cap: "round", alpha: 0.3 });
  g.line([at, [at[0], at[1] - h]], { stroke: look.edge, thick: r * 2 + 2.2 * g.px, cap: "round" }).line([at, [at[0], at[1] - h]], { stroke: look.brass, thick: r * 2, cap: "round" }).line([[at[0] - 0.12, at[1]], [at[0] - 0.12, at[1] - h]], { stroke: shade(look.brass, 0.55), thick: 0.16, cap: "round" });
  g.circle([at[0], at[1] - h], 0.72, { fill: g.radial([at[0], at[1] - h], 0.75, [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.3)]], [at[0] - 0.25, at[1] - h - 0.3]), stroke: look.edge, width: 1.1 });
}
/** The mallet: a turned wooden disc with a knob to hold. */
export function mallet(g, look, c, at) {
  g.shadow([at[0] + 1.4, at[1] + 0.9], 5.6, 4.6, 0.42);
  const w = space(g, { yaw: c.yaw, pitch: c.pitch, at });
  w.lathe({ profile: [[4.7, 0], [4.9, 0.5], [4.9, 1.3], [4.5, 1.75], [3.9, 1.4], [2.2, 1.2], [0.02, 1.2]], n: 44, color: look.wood, gloss: 0.4, creases: [3, 4] });
  w.lathe({ at: [0, 0, 1.2], profile: [[2, 0], [1.6, 0.6], [1.4, 2.4], [1.75, 4], [1.65, 5], [1.05, 5.7], [0.02, 5.9]], n: 36, color: look.wood, gloss: 0.4, layer: 1 }); // the knob stands in front of the rim behind it
  w.done();
}
