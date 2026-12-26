// The gate as a machine whose parts really fit. Two discs hold up a bar. A rod hangs from the middle of the bar, and its teeth roll a third disc.
// A notch is 20 deep. With the clamp on, the bar stays level and needs both notches. Without it the bar can tip, and one notch lets its middle fall by half.
// So the teeth end after that first half. They roll the axle, which is cut into a small gear, exactly half a turn, and what is left of the fall turns nothing.
import { clamp, lerp, part, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, bit, fork } from "./parts.mjs";

export const NOTCH = 20, THICK = 40, FLOOR = -R * 1.36 - 26, SIDE = 95, AHEAD = 11; // the depth of a notch and the thickness of a beam. From the middle of two discs: the top of the beam below them, how far left of the rod the third disc stands, and how far in front of it
const GEAR = NOTCH / 2 / Math.PI, LEAVES = 8; // the gear on the axle turns half way round in half a fall
// Painted in this order: posts -5, rods below a beam -4, beams -3, names -2, discs and forks 0, bars 2, clamps 3

const paint = (w, n, c) => shade(c, lerp(-0.34, 0.24, clamp((n[0] * w.light[0] + n[1] * w.light[1] + n[2] * w.light[2] + 0.35) / 1.35)));
/** A weight that drops: it speeds up, lands, and gives a little. */
export const drop = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.7 ? (u / 0.7) ** 2 : 1 - 0.07 * Math.sin(Math.PI * part(u, 0.7, 1)));
/** Where the notch of a disc is. The discs of this machine turn forward, so that it comes round the front. */
export const notchAt = ([x, y, z], on, k = 0.8) => [x, y - Math.sin(Math.PI * on) * R * k - 9, z - Math.cos(Math.PI * on) * R * k];
/** The small gear on the axle of a disc, for the teeth of a rod. [x, y, z] is its left end, turn: how far it has rolled, in degrees */
export function pinion(w, look, [x, y, z], turn, depth = w.depth([x + 20, y, z]) - 4) {
  const o = { at: [x, y, z], axis: "x", color: look.cream, h: 26, depth };
  if (1 / w.g.px > 1.6) w.gear({ ...o, teeth: LEAVES, module: (2 * GEAR) / LEAVES, bore: 0, turn: [["x", turn]], width: 0.8 }); else w.cylinder({ ...o, r: GEAR + 0.6, n: 16 });
}
/** One disc in its fork. third: it has a small gear on its axle. */
export function disc(w, look, { at, on, color, hot = false, third = false }) {
  fork(w, look, { at, stem: 26 }); bit(w, look, { at, on: 1, turn: [["x", (1 - on) * 180]], color, hot });
  if (third) pinion(w, look, [at[0] + SIDE - 20, at[1], at[2]], (1 - on) * 180);
}
/** How far each foot of the bar has fallen, 0 to 1, how far its middle has, and how far the third disc has turned */
export function fall([a, b], or) { const level = Math.min(a, b), tip = phase(or, 0.5, 1), feet = [lerp(level, a, tip), lerp(level, b, tip)], mid = (feet[0] + feet[1]) / 2; return { feet, mid, out: clamp(2 * mid) }; }

export const beam = (w, look, x0, x1, z) => w.box({ at: [(x0 + x1) / 2, 0, z + FLOOR - THICK], size: [x1 - x0, 70, THICK], color: look.plum, width: 1.2, layer: -3 });
export function posts(w, look, x, z, rod, low = 0) { for (const u of [-114, 114]) for (const [r, a, b, c] of [[8, -rod, -4, look.copper], [12, -rod, 9 - rod, look.cream]]) w.cylinder({ at: [x + u, 44, z + FLOOR + a + low], r, h: b - a, n: 28, color: c, layer: -5 }); }
/** A name in a copper holder on the front of a beam. Its cards can slide through it: i is the one that shows. z: the middle of the discs that stand on the beam */
export function holder(w, look, x, z, cards, i = 0) {
  const a = 43, b = 13.5; w.decal([x, -35.2, z + FLOOR - THICK / 2], [1, 0, 0], [0, 0, -1], (g) => {
    g.rect(-a - 13, -b - 3.5, 2 * a + 26, 2 * b + 7, { fill: look.copper, stroke: look.edge, width: 1, r: 4 });
    g.with({ clip: [[-a, -b], [a, -b], [a, b], [-a, b]] }, () => { g.rect(-a, -b, 2 * a, 2 * b, { fill: look.cream }); cards.forEach((t, k) => { const x = (k - i) * 2 * a; if (Math.abs(x) >= 2 * a) return; g.line([[x - a, -b], [x - a, b]], { stroke: shade(look.cream, -0.4), width: 1 }); if (t) g.type(t, [x, 1.4], 22, { fill: look.ink, weight: 650 }); }); });
    g.rect(-a, -b, 2 * a, 2 * b, { stroke: shade(look.copper, -0.55), width: 0.9 }); if (1 / g.px > 1.2) for (const q of [-a - 6.5, a + 6.5]) g.circle([q, 0], 2.6, { fill: shade(look.copper, 0.35), stroke: look.edge, width: 0.7 });
  }, { layer: -2 });
}
/** The bar over two discs, with the rod that hangs from it. at: the middle of the two discs. free: how far each notch lets its foot down. off: how far the clamp is on its way up and away.
 *  slide: how far the bar still has to come, [x, z]. low: how far the rod still has to come up from below
 *  front: a paint depth. The teeth then face away from us, onto a gear that stands AHEAD behind the rod, and roll it the other way */
export function bar(w, look, { at: [x, y, z], gap = 176, free, or = 0, off = or, rod, slide = [0, 0], low = 0, front }) {
  const G = fall(free, or), h = gap / 2, [z0, z1] = G.feet.map((f) => R - NOTCH * f), mid = (z0 + z1) / 2, down = NOTCH * G.mid - low, near = 1 / w.g.px > 1.6;
  // the rod, and the flat piece at its foot with teeth on the side toward the gear
  const foot = z - rod - down, top = z + R + 34 - down, under = z + FLOOR - THICK + 6, round = (a, b, o) => b > a && w.cylinder({ at: [x, y, a], r: 5, h: b - a, n: 24, color: look.copper, ...o });
  round(foot + 60, Math.min(under, top), { layer: -4 }); round(z + FLOOR, top, { depth: w.depth([x, y, z]) });
  const tooth = (2 * Math.PI * GEAR) / LEAVES, n = Math.round(NOTCH / 2 / tooth), face = AHEAD - GEAR; // the teeth reach from the foot to half a fall above the gear
  const side = front == null ? 1 : -1; w.extrude({ shape: [[-4, -26], [face - 1.2, -26], ...(near ? range(n + 9, (i) => [[face - 1, (i - 9) * tooth], [face + 0.9, (i - 8.65) * tooth], [face + 0.9, (i - 8.35) * tooth]]).flat() : []), [face - 1.2, NOTCH / 2], [face - 1.2, 62], [-4, 62]].map(([a, b]) => [side * a, b]), h: 12, at: [x + 6, y, foot], turn: [["x", 90], ["z", -90]], color: shade(look.copper, 0.08), depth: front ?? w.depth([x, y + 8, z - rod]) });
  // the bar and its two feet
  const [bx, bz] = [x + slide[0], z + slide[1]], up = (u) => lerp(z0, z1, (u + h) / gap), leg = (u) => [[u - 6.5, up(u) + 3], [u - 3.5, up(u)], [u + 3.5, up(u)], [u + 6.5, up(u) + 3], [u + 6.5, up(u) + 32]];
  w.extrude({ shape: [...leg(-h), [h - 6.5, z1 + 32], ...leg(h), [h + 24, z1 + 32], [h + 24, z1 + 50], [-h - 24, z0 + 50], [-h - 24, z0 + 32], [-h - 6.5, z0 + 32]], h: 12, at: [bx, y + 6, bz], turn: [["x", 90]], color: look.copper, gloss: 0.15, layer: 2 });
  w.cylinder({ at: [bx, y - 6, bz + mid + 41], axis: "y", turn: [["z", 180]], r: 7, h: 5, n: 24, color: look.cream, layer: 2.1 });
  if (off < 0.99) { // the clamp holds the bar square to the rod
    const m = mid + bz + 620 * off * off, s = [[-9, -18], [9, -18], [9, 6], [34, 26], [34, 56], [-34, 56], [-34, 26], [-9, 6]];
    w.extrude({ shape: s, h: 9, at: [bx, y - 6, m], turn: [["x", 90]], color: look.cream, top: paint(w, [0, -1, 0], look.cream), layer: 3 });
    for (const [u, v] of [[-24, 41], [24, 41], [0, -6]]) w.cylinder({ at: [bx + u, y - 15, m + v], axis: "y", turn: [["z", 180]], r: 4.2, h: 2.5, n: 18, color: look.copper, layer: 3.1 });
  }
  return G;
}
