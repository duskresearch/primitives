import { TAU, clamp, hash, lerp, part, rad, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { handOf, ship } from "./parts.mjs";

// One small room, x from -46 to 44 and y from -83 to 83, in the middle of a ship that stands on its tail. Up is -y.
export const FLOOR = 74, TAIL = 206, BALL = 6.4, WHO = { at: [-17, FLOOR], h: 92, pose: "hold" };
const PANE = [-46, -83, 44, 83], hand = handOf(WHO), HELD = [hand[0] + 9, hand[1] + 5];
/** How far the ball can drop, and where it starts. */
export const DROP = FLOOR - BALL - HELD[1], START = HELD;
/** How far things fall in t, when a is the push of the floor (1 is what we feel on Earth) and the whole drop takes one unit of time at 1. */
export const fallen = (a, t) => Math.min(DROP, DROP * a * t * t);
/** The way a flash of light crosses the room, bent by a. Drawn far too large: a real beam drops less than the width of an atom. */
export const LAMP = [-41, -58], bentLight = (a, to = 1, n = 30) => range(n + 1, (i) => { const u = (i / n) * to; return [lerp(LAMP[0] + 12, 44, u), LAMP[1] + 40 * a * u * u]; });

/** What is inside the room. o: { a, t (time since the ball was let go), dark 0-1, beam 0-1, rise (the floor has come up this far and the ball has not moved), wide 0-1 (the walls run on past the edges) } */
export function room(g, K, { a = 1, t = 0, dark = 0, beam = 0, rise, wide = 0, ghosts = 1 }) {
  const night = mix(K.ground, K.web, 0.2), wall = mix(K.bone, night, dark), [x0, y0, x1, y1] = PANE, X = 760 * wide, Y = 560 * wide, L = x0 - X, R = x1 + X, T = y0 - Y, B = y1 + Y, seam = shade(wall, lerp(-0.2, -0.11, wide)), line = { stroke: seam, thick: 0.9, cap: "butt" };
  g.rect(L, T, R - L, B - T, { fill: g.linear([0, y0 - 20], [0, FLOOR], [[0, shade(wall, 0.1)], [0.55, wall], [1, shade(wall, -0.12)]]) });
  // panels with a row of rivets on every seam
  const cols = range(Math.ceil(X / 45) * 2 + 3, (i) => -46 + 45 * (i - Math.ceil(X / 45))).filter((x) => x > L + 1 && x < R - 1), rows = [-38, 26, ...(wide ? [-102, -166, -230] : [])].filter((y) => y > T);
  g.line([...cols.map((x) => [[x, T], [x, FLOOR]]), ...rows.map((y) => [[L, y], [R, y]])], line).line([...cols.map((x) => [[x + 0.9, T], [x + 0.9, FLOOR]])], { stroke: shade(wall, 0.3), thick: 0.5, cap: "butt" });
  g.line(rows.flatMap((y) => [[[L, y - 3.4], [R, y - 3.4]], [[L, y + 3.4], [R, y + 3.4]]]), { stroke: shade(wall, -0.32), thick: 1.3, dash: [0.01, 7.5] });
  // a strip of lamps along the top
  const lamp = 1 - dark; g.rect(-24, y0 + 1.5, 46, 5, { fill: mix(K.steel, K.light, lamp), stroke: K.edge, width: 0.9, r: 2 }); if (lamp > 0.01) g.poly([[-24, y0 + 6], [22, y0 + 6], [44 + 24 * wide, FLOOR], [-46 - 24 * wide, FLOOR]], { fill: g.linear([0, y0], [0, FLOOR], [[0, alpha("#fffaf0", 0.42 * lamp)], [1, alpha("#fffaf0", 0)]]) });
  // the floor
  g.rect(L, FLOOR, R - L, B - FLOOR, { fill: g.linear([0, FLOOR], [0, FLOOR + 40], [[0, mix(K.steel, night, 0.15 + 0.45 * dark)], [0.3, shade(K.steel, -0.45)], [1, shade(K.steel, -0.72)]]) }).line([[L, FLOOR], [R, FLOOR]], { stroke: K.edge, width: 1.3 });
  g.line(range(Math.floor((R - L) / 9), (i) => [[L + 4 + i * 9, FLOOR + 5], [L + 8 + i * 9, FLOOR + 2.4]]), { stroke: K.edge, thick: 0.9, alpha: 0.6 });
  // the lamp for the beam, and the beam
  if (beam > 0.01) {
    const pts = bentLight(a, beam), last = pts[pts.length - 1];
    g.line([[LAMP[0] + 12, LAMP[1]], [44, LAMP[1]]], { stroke: K.ink, width: 1.1, dash: [2, 5], alpha: 0.6 * smooth(beam * 2) });
    for (const [m, s] of [[8, 0.07], [4, 0.13], [2, 0.3], [1, 1]]) g.line(pts, { stroke: K.light, thick: 1.7 * m, alpha: s, blend: m > 1 ? "screen" : undefined, cap: "butt" });
    if (beam > 0.97) g.glow(last, 34, K.light, 0.7).ellipse(last, 1.6, 4.6, { fill: "#fffaf0" }); else g.glow(last, 20, K.light, 0.7);
  }
  if (beam > 0.005 || dark > 0.005) g.with({ at: [LAMP[0] - 22 * (1 - smooth(part(dark, 0.05, 0.6))), LAMP[1]] }, () => g.rect(-5, -6.4, 5, 12.8, { fill: shade(K.steel, -0.3), stroke: K.edge, width: 0.8, r: 1 }).rect(-6, -2.4, 5, 4.8, { fill: K.steel, stroke: K.edge, width: 0.9 }).poly([[-2, -3.4], [6, -3.4], [11, -5.4], [11, 5.4], [6, 3.4], [-2, 3.4]], { fill: g.linear([0, -5], [0, 5], [[0, shade(K.brass, 0.35)], [1, shade(K.brass, -0.4)]]), stroke: K.edge, width: 0.9 }).ellipse([11, 0], 1.6, 5.4, { fill: K.light, stroke: K.edge, width: 0.7 }));
  // you, standing or afloat
  const loose = 1 - smooth(part(a, 0.01, 0.2)); g.shadow([-15, FLOOR + 1.2], 18, 2.6, 0.5 * (1 - loose)); you(g, K, { at: [lerp(WHO.at[0], -12, loose), FLOOR - 21 * loose], h: WHO.h, loose, rest: smooth(part(dark, 0.1, 0.8)), dim: 0.3 * dark, night });
  // the ball, with a faint print for every fifth of the drop
  const s = rise ?? fallen(a, t), y = START[1] + s, x = START[0], one = (yy, al) => g.with({ alpha: al }, () => g.circle([x, yy], BALL, { fill: g.radial([x, yy], BALL * 1.1, [[0, shade(K.ember, 0.45)], [0.55, K.ember], [1, shade(K.ember, -0.45)]], [x - 2.4, yy - 2.6]), stroke: K.edge, width: 1 }));
  if (rise == null && ghosts) { const seen = range(26, (i) => i * 0.2).filter((q) => q < t - 0.02 && DROP * a * q * q < DROP && a > 0.02); for (const q of seen) one(START[1] + fallen(a, q), 0.36); }
  g.shadow([x, FLOOR + 1], BALL * lerp(0.5, 1.4, clamp((y - START[1]) / DROP)), 2, 0.5 * (1 - dark) * (rise != null ? 1 : smooth(part(a, 0, 0.06)))); if (dark < 0.99) one(y, 1 - dark);
}
// The same figure as `person` in parts.mjs, with joints that move from one pose to the next and the detail a close-up needs.
const POSE = { hold: [0, [7, 2], [-9, -4], [78, 96], [4, 12]], rest: [0, [7, 2], [-9, -4], [-5, 12], [8, 20]], float: [-4, [26, -34], [-8, -52], [62, 100], [-48, -20]] }, mid = (a, b, u) => a.map((v, i) => (i ? v.map((q, k) => lerp(q, b[i][k], u)) : lerp(v, b[0], u)));
const limb = (p, [a, b], l1, l2) => { const q = [p[0] + Math.sin(rad(a)) * l1, p[1] + Math.cos(rad(a)) * l1]; return [p, q, [q[0] + Math.sin(rad(b)) * l2, q[1] + Math.cos(rad(b)) * l2]]; };
/** You. loose: 0 standing, 1 afloat. rest: 1 lowers the arm. dim: how far the colors sink into the dark. */
function you(g, K, { at, h, loose = 0, rest = 0, dim = 0, night }) {
  const [lift, l1, l2, a1, a2] = mid(mid(POSE.hold, POSE.rest, rest), POSE.float, loose), hip = [0, -47 + lift], sh = [0, -79 + lift], c = [0.8, sh[1] - 13.5], tone = (q) => mix(q, night, dim), coat = tone(K.sea), pants = tone(mix(K.ground, K.web, 0.5)), skin = tone(mix(K.brass, K.bone, 0.35)), leather = tone(shade(K.brass, -0.5)), hair = tone(mix(K.edge, K.brass, 0.34)), pen = 1.7 * g.px * (100 / h), put = (o, pts) => pts.map(([x, y]) => [o[0] + x, o[1] + y]);
  g.with({ at, rot: -0.16 * loose, scale: h / 100 }, () => {
    const leg = ([p, q, r], [, b], color) => { // a trouser leg, its hem, and a shoe that stands flat under it
      const d = [Math.sin(rad(b)), Math.cos(rad(b))], e = [r[0] - d[0] * 2.6, r[1] - d[1] * 2.6];
      g.with({ at: r, rot: -rad(b) * loose }, () => g.poly([...through([[-4, -4.4], [3.2, -4.8], [5.6, -2.6], [9.6, -1.4], [11.2, 0.4]], 5), [11.2, 1.2], [-4.2, 1.2]], { fill: leather, stroke: K.edge, width: 0.9 }).line([[-4, 0.3], [11, 0.3]], { stroke: K.edge, width: 0.8, alpha: 0.7 }));
      g.line([p, q, e], { stroke: K.edge, thick: 7.8 + pen, cap: "butt", join: "round" }).line([p, q, e], { stroke: color, thick: 7.8, cap: "butt", join: "round" }).line([p, q, e].map(([x, y]) => [x - 2.1, y]), { stroke: shade(color, 0.22), thick: 1.5, cap: "butt", join: "round", alpha: 0.75 }).line([[e[0] - 3.9 * d[1], e[1] + 3.9 * d[0]], [e[0] + 3.9 * d[1], e[1] - 3.9 * d[0]]], { stroke: K.edge, width: 1 });
    };
    const arm = ([p, q, r], [, b], color, flesh) => { // a sleeve with a cuff, and an open hand
      const d = [Math.sin(rad(b)), Math.cos(rad(b))], n = [d[1], -d[0]], e = [r[0] - d[0] * 2.6, r[1] - d[1] * 2.6], f = (u, v) => [r[0] + d[0] * u + n[0] * v, r[1] + d[1] * u + n[1] * v];
      g.poly(through([f(-3, -1.9), f(0, -2.7), f(3.6, -2.2), f(5.6, -0.6), f(4.6, 1), f(1.8, 1.9), f(-3, 1.9)], 4, true), { fill: flesh, stroke: K.edge, width: 0.8 }).poly(through([f(-0.8, 1), f(1.4, 2.7), f(3, 3), f(3.2, 2.1), f(1.8, 0.6)], 4, true), { fill: flesh, stroke: K.edge, width: 0.7 });
      g.line([p, q, e], { stroke: K.edge, thick: 6 + pen, join: "round" }).line([p, q, e], { stroke: color, thick: 6, join: "round" }).line([p, q, e].map(([x, y]) => [x - 0.5, y - 1.5]), { stroke: shade(color, 0.25), thick: 1.2, join: "round", alpha: 0.7 });
      g.line([[e[0] - d[0] * 0.4 + n[0] * 3, e[1] - d[1] * 0.4 + n[1] * 3], [e[0] - d[0] * 0.4 - n[0] * 3, e[1] - d[1] * 0.4 - n[1] * 3]], { stroke: shade(color, -0.45), width: 0.9 });
    };
    arm(limb([sh[0] - 0.6, sh[1] + 3], a2, 15.5, 15), a2, shade(coat, -0.42), shade(skin, -0.3));
    leg(limb([-1.6, hip[1]], l2, 23.5, 22.5), l2, shade(pants, -0.28)); leg(limb([1.6, hip[1]], l1, 23.5, 22.5), l1, pants);
    const [hx, hy] = hip, [sx, sy] = sh, C = through([[sx - 7.8, sy + 3], [sx - 5.6, sy - 1.8], [sx, sy - 3.8], [sx + 5.6, sy - 1.8], [sx + 7.6, sy + 4], [hx + 6.4, hy - 13], [hx + 9.6, hy + 5], [hx + 9, hy + 8.4], [hx - 8.8, hy + 8.4], [hx - 9.4, hy + 5], [hx - 6.4, hy - 13]], 5, true);
    g.line([[sx + 0.2, sy], [c[0] - 0.4, c[1] + 3]], { stroke: shade(skin, -0.22), thick: 5.2 });
    g.poly(C, { fill: g.linear([sx - 9, 0], [sx + 9, 0], [[0, shade(coat, 0.24)], [0.45, coat], [1, shade(coat, -0.38)]]), stroke: K.edge, width: 1.2 }).line([[sx + 2.6, sy - 1.4], [hx + 3.2, hy + 7.6]], { stroke: shade(coat, -0.5), width: 0.9 });
    for (const y of [9, 17, 25]) g.dot([lerp(sx + 1, hx + 1.4, y / 34), sy + y], 1.5, shade(coat, -0.6)); g.line([[hx - 6.6, hy - 5.4], [hx - 1.2, hy - 4.6]], { stroke: shade(coat, -0.45), width: 0.9 });
    g.poly(put(sh, [[-4.4, -2.4], [-2.6, -5.6], [2.4, -5.4], [4.8, -1.6], [1.8, -0.4], [-1.4, -1.6]]), { fill: shade(coat, 0.12), stroke: K.edge, width: 0.8, join: "round" });
    arm(limb([sh[0] + 0.6, sh[1] + 3], a1, 15.5, 15), a1, shade(coat, 0.06), skin);
    // the head, turned to the ball
    g.poly(through(put(c, [[0, -7.4], [4, -5.8], [5.5, -2.2], [6.1, 0.2], [6.9, 1.6], [5.8, 2.4], [5.6, 4.4], [4, 6.8], [0.4, 7.2], [-3.8, 5], [-5.8, 1], [-5.4, -4]]), 5, true), { fill: g.linear([c[0] - 6, 0], [c[0] + 7, 0], [[0, shade(skin, -0.2)], [0.5, skin], [1, shade(skin, 0.14)]]), stroke: K.edge, width: 1 });
    g.poly(through(put(c, [[5.4, -4.6], [4, -7.8], [-0.4, -9.4], [-5, -8], [-7.4, -3.4], [-7, 2.4], [-4.8, 5.4], [-3.4, 3.4], [-3.4, -0.4], [-1.8, -2.8], [2, -3.9]]), 5, true), { fill: hair, stroke: K.edge, width: 0.8 }).ellipse([c[0] - 1.9, c[1] + 0.9], 1.4, 2.1, { fill: shade(skin, -0.06), stroke: K.edge, width: 0.7 });
  });
}
/** The ship standing on its tail with the room showing. at is the middle of the room. o: { push (the flame), t, room } */
export function rocket(g, K, at, { push = 0, t = 0, inside: o = {}, bay = 1, alpha: a = 1 }) {
  const pane = [[-41, -83], [38.5, -83], [44, -75.5], [44, 75.5], [38.5, 83], [-41, 83], [-46, 75.5], [-46, -75.5]];
  ship(g, K, { at, rot: -TAU / 4, flame: push, t, bay, alpha: a });
  g.with({ at, alpha: a * bay }, () => { g.with({ clip: pane }, () => room(g, K, o)); g.poly(pane, { stroke: K.edge, width: 1.2 }); });
}
/** The Earth end of the page: the last light behind the hills, and a road with lamps that runs up to the launch pad. It fills x from x0 to x1. tower: 0 leaves the tower out, 1 has its arms reach the ship. */
export function land(g, K, x0, x1, top, low, tower = 0, y = TAIL) {
  const box = [[x0, top], [x1, top], [x1, low], [x0, low]], warm = mix(K.ember, K.brass, 0.55), dusk = (k, w = 0) => mix(mix(K.ground, K.sea, k), warm, w), hills = (seed, h, up) => [...through([[-1000, 0], ...range(15, (i) => [-860 + i * 130, -h * (0.3 + 0.7 * hash(i, seed))]), [1100, 0]], 8).map(([a, b]) => [a, b + y + up]), [1100, y + 40], [-1000, y + 40]];
  g.with({ clip: box }, () => {
    g.rect(x0, top, x1 - x0, y - top + 2, { fill: g.linear([0, y - 620], [0, y], [[0, alpha(dusk(0.2), 0)], [0.35, alpha(dusk(0.24), 0.7)], [0.68, dusk(0.4)], [0.86, dusk(0.44, 0.16)], [0.96, dusk(0.36, 0.4)], [1, dusk(0.3, 0.52)]]) });
    g.circle([-150, y], 460, { fill: g.radial([-150, y], 460, [[0, alpha(mix(warm, K.light, 0.3), 0.34)], [0.35, alpha(warm, 0.16)], [1, alpha(warm, 0)]]) });
    for (const [seed, h, up, k, w] of [[21, 70, 3, 0.4, 0.2], [22, 38, 4, 0.24, 0.1], [23, 14, 4, 0.12, 0.04]]) g.poly(hills(seed, h, up), { fill: g.linear([0, y - h], [0, y + 4], [[0, dusk(k * 0.8, w)], [1, dusk(k, w + 0.08)]]) });
    const earth = mix(K.ground, mix(K.brass, K.sea, 0.35), 0.3), deep = y + 420, wide = (v) => lerp(40, 330, (v - y) / 420);
    g.rect(x0, y, x1 - x0, low - y, { fill: g.linear([0, y], [0, y + 260], [[0, mix(earth, warm, 0.16)], [0.16, earth], [1, mix(earth, K.ground, 0.72)]]) }).line([[x0, y], [x1, y]], { stroke: K.edge, width: 1.1, alpha: 0.7 });
    // blades of grass, smaller toward the hills
    const near = range(170, (i) => { const u = hash(i, 41) ** 1.7, v = y + 6 + 300 * u, x = -900 + 1300 * hash(i, 42), q = 2.4 + 11 * u; return Math.abs(x) < wide(v) + 6 || (Math.abs(x) < 126 && v < y + 22) ? null : [[-0.5, 0.86], [0.05, 1.1], [0.6, 0.8]].map(([a, b]) => [[x, v], [x + a * q * 0.5, v - q * b * 0.62], [x + a * q, v - q * b]]); }).filter(Boolean).flat();
    g.line(near, { stroke: mix(earth, mix(K.brass, K.sea, 0.35), 0.42), width: 1.2, alpha: 0.85 });
    // the road
    g.poly([[-wide(y + 8), y + 8], [wide(y + 8), y + 8], [wide(deep), deep], [-wide(deep), deep]], { fill: g.linear([0, y], [0, y + 260], [[0, mix(K.steel, K.ground, 0.62)], [1, mix(K.steel, K.ground, 0.88)]]) }).line([-1, 1].map((s) => [[s * wide(y + 8), y + 8], [s * wide(deep), deep]]), { stroke: K.edge, width: 1.1, alpha: 0.7 });
    for (const i of range(6, (k) => k)) { const v = y + 24 + 13 * i + 9.5 * i * i, q = 1.3 + i * 0.75; for (const s of [-1, 1]) { const p = [s * (wide(v) + 3 + i * 1.6), v]; g.glow([p[0], p[1] - q * 3], q * 11, K.brass, 0.5).line([p, [p[0], p[1] - q * 3]], { stroke: K.edge, thick: q * 0.8, cap: "butt" }).circle([p[0], p[1] - q * 3], q, { fill: K.light, stroke: K.edge, width: 0.7 }); } }
    // the tower beside it, with a light for airplanes
    if (tower > 0.001) {
    const T = [132, 160], up = y - 262, iron = mix(K.steel, K.ground, 0.42), rows = range(11, (i) => y - i * 25);
    g.line(rows.slice(0, -1).flatMap((v) => [[[T[0], v], [T[1], v - 25]], [[T[1], v], [T[0], v - 25]]]), { stroke: iron, thick: 1.5, cap: "butt" }).line(rows.map((v) => [[T[0], v], [T[1], v]]), { stroke: iron, thick: 2.2, cap: "butt" });
    for (const [x, k] of [[T[0], 0.25], [T[1], -0.25]]) g.line([[x, y], [x, up]], { stroke: K.edge, thick: 4.6, cap: "butt" }).line([[x, y], [x, up]], { stroke: shade(iron, k), thick: 3.2, cap: "butt" });
    for (const v of [y - 100, y - 225]) g.rect(160 - 86 * tower, v - 3, 2 + 86 * tower, 6, { fill: g.linear([0, v - 3], [0, v + 3], [[0, shade(iron, 0.3)], [1, shade(iron, -0.3)]]), stroke: K.edge, width: 1 });
    g.line([[146, up], [146, up - 16]], { stroke: iron, thick: 2 }).glow([146, up - 18], 34, K.ember, 0.7).circle([146, up - 18], 3, { fill: mix(K.ember, "#fffaf0", 0.35), stroke: K.edge, width: 0.8 });
    }
    // the pad it stands on
    g.shadow([0, y + 9], 150, 13, 0.75).poly([[-104, y], [104, y], [118, y + 13], [-118, y + 13]], { fill: g.linear([0, y], [0, y + 13], [[0, shade(K.steel, 0.08)], [1, shade(K.steel, -0.5)]]), stroke: K.edge, width: 1.2 }).line(range(11, (i) => [[-95 + i * 19, y + 3.5], [-98 + i * 19.6, y + 11]]), { stroke: K.edge, width: 0.9, alpha: 0.55 });
  });
}
