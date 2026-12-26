// An italic ampersand, cut from the outline of the site's own Garamond, as 34 cubic curves: four pins each, neighbors share one.
import { cubic, lerp, range } from "../../engine/math.mjs";

export const K = 0.46; // world units per font unit
const RAW = [[757, 300, 757, -115, 90, -108], [90, 249, 90, 366, 157, 501], [290, 499, 341, 498, 399, 476], [399, 416, 399, 360, 350, 328], [299, 328, 190, 328, 147, 441], [147, 534, 147, 638, 237, 720], [340, 718, 391, 717, 436, 693], [436, 636, 436, 609, 419, 591], [392, 591, 343, 591, 379, 658], [322, 658, 248, 658, 199, 595], [199, 525, 199, 459, 211, 368], [297, 368, 329, 368, 356, 385], [356, 419, 356, 454, 315, 464], [287, 464, 189, 464, 146, 377], [146, 289, 146, -15, 719, -19], [719, 322, 719, 407, 684, 458], [595, 458, 554, 458, 524, 434], [524, 391, 524, 366, 535, 343], [563, 343, 594, 343, 586, 385], [619, 385, 646, 385, 664, 371], [662, 343, 661, 311, 633, 285], [601, 285, 536, 285, 486, 323], [486, 391, 486, 473, 566, 526], [641, 526, 670, 526, 699, 527], [728, 527, 916, 530, 888, 689], [817, 689, 807, 689, 798, 681], [798, 671, 798, 641, 828, 659], [828, 627, 828, 606, 807, 593], [787, 593, 755, 593, 733, 615], [733, 647, 733, 694, 781, 716], [822, 716, 884, 716, 910, 662], [910, 607, 910, 503, 824, 459], [732, 459, 723, 459, 716, 455], [722, 446, 750, 398, 757, 355]];
const at = (x, y) => [(x - 500) * K, (y - 350) * K];
/** Four pins for each of the 34 curves. The first is the long sweep at the bottom, which the page is about. */
export const CURVES = RAW.map((c, i) => { const n = RAW[(i + 1) % RAW.length]; return [at(c[0], c[1]), at(c[2], c[3]), at(c[4], c[5]), at(n[0], n[1])]; });
/** The sweep from left to right: the order the story tells it in. */
export const SWEEP = [...CURVES[0]].reverse();
export const PINS = 3 * CURVES.length;

const lines = CURVES.map((c) => cubic(...c, Math.round(8 + Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]) / 7)));
const cross = (A, B) => { for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) { const p = A[i - 1], r = [A[i][0] - p[0], A[i][1] - p[1]], q = B[j - 1], s = [B[j][0] - q[0], B[j][1] - q[1]], d = r[0] * s[1] - r[1] * s[0], t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / d, u = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / d; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { i, j, p: [p[0] + r[0] * t, p[1] + r[1] * t] }; } };
// the stroke passes over itself on the left, so the outline changes from one curve to another at four crossings
const x1 = cross(lines[1], lines[4]), x2 = cross(lines[10], lines[1]), x3 = cross(lines[4], lines[13]), x4 = cross(lines[10], lines[13]);
const whole = (a, b) => range(b - a + 1, (k) => lines[a + k].slice(0, -1)).flat();
const REST = [...lines[1].slice(0, x1.i), x1.p, ...lines[4].slice(x1.j, -1), ...whole(5, 9), ...lines[10].slice(0, x2.i), x2.p, ...lines[1].slice(x2.j, -1), ...whole(2, 3), ...lines[4].slice(0, x3.i), x3.p, ...lines[13].slice(x3.j, -1), ...whole(14, 33)];
export const HOLE = [x4.p, ...lines[10].slice(x4.i, -1), ...whole(11, 12), ...lines[13].slice(0, x4.j)];
/** The outline of the whole ampersand, with the sweep drawn from these four pins. */
export const outline = (pins) => [...cubic(...[...pins].reverse(), 72).slice(0, -1), ...REST];

/** The same shape stored as a picture: square cells, on or off. */
export const CELL = 17;
export const SQUARES = (() => {
  const O = [outline(SWEEP), HOLE], inside = (x, y) => O.reduce((n, ring) => { for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) n = !n; } return n; }, false), out = [];
  for (let i = -13; i < 13; i++) for (let j = -12; j < 12; j++) { const c = [(i + 0.5) * CELL, (j + 0.5) * CELL]; let n = 0; for (let k = 0; k < 9; k++) if (inside(c[0] + ((k % 3) - 1) * CELL * 0.33, c[1] + (Math.floor(k / 3) - 1) * CELL * 0.33)) n++; if (n > 4) out.push(c); }
  return out;
})();
/** Where the rings are when each has gone a share t along its rod: three on the pins' rods, two on the next, one on the last. The last two can still be on their way. */
export function rings(pins, t, t2 = t, t3 = t) { const next = (p, t) => p.slice(1).map((b, i) => [lerp(p[i][0], b[0], t), lerp(p[i][1], b[1], t)]), one = next(pins, t), two = next(one, t2); return { one, two, point: next(two, t3)[0] }; }
