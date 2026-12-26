// The picture on the registration page: the field's two cherries cut as four flat stencils, one for each ink.
// Flat shapes show a slip far better than dots do: an edge that should be single turns double.
import { TAU, add, dist, perp, polar, range, sub, through, unit } from "../../engine/math.mjs";
import { INKS, STEMS } from "./parts.mjs";

const FRUIT = [[-92, 92, 96], [94, 108, 88]], JOIN = [34, -186], PANEL = [-196, -240, 392, 454];
const fruit = ([cx, cy, R], k = 1, n = 300) => range(n, (i) => { const a = (i / n) * TAU, x = Math.cos(a), y = Math.sin(a); return [cx + R * k * x, cy + R * k * y * (y < 0 ? 1 - 0.1 * Math.exp(-((x / 0.3) ** 2)) : 1)]; });
/** A bent stroke with round ends: around c at radius r, w wide, from angle a to b. */
const bean = (c, r, w, a, b) => { const h = w / 2, cap = (t) => range(25, (i) => polar(h, t + (i / 24) * Math.PI, polar(r, t % TAU, c))), q = range(41, (i) => a + ((b - a) * i) / 40); return [...q.map((t) => polar(r + h, t, c)), ...cap(b), ...q.reverse().map((t) => polar(r - h, t, c)), ...range(25, (i) => polar(h, a + Math.PI + (i / 24) * Math.PI, polar(r, a, c)))]; };
const A = [40, -188], B = [190, -92], L = dist(A, B), ax = unit(sub(B, A)), nn = perp(ax), wide = (t) => 52 * Math.sin(Math.PI * t ** 0.75) ** 0.9;
/** A point of the leaf: t along it, q across it, -1 the upper edge and 1 the lower. */
const leaf = (t, q) => add(add(A, ax, t * L), nn, q * wide(t) - 16 * Math.sin(Math.PI * t));
const LEAF = [...range(61, (i) => leaf(i / 60, -1)), ...range(61, (i) => leaf(1 - i / 60, 1))];
const LEAN = 0.2, SLOTS = range(5, (i) => { const a = 0.1 + i * 0.138, b = a + 0.1, p = (t, q) => leaf(Math.min(0.99, t + LEAN * q), -q); return [...range(9, (j) => p(a, 0.13 + 0.09 * j)), ...range(7, (j) => p(a + ((b - a) * j) / 6, 0.85)), ...range(9, (j) => p(b, 0.85 - 0.09 * j))]; });
const SHINE = FRUIT.map(([x, y, R]) => [bean([x, y], R * 0.68, R * 0.17, -2.86, -2.16), bean([x, y], R * 0.68, R * 0.17, -1.92, -1.85)]);
const BODY = FRUIT.flatMap((f, i) => [fruit(f), ...SHINE[i]]);
const DARK = FRUIT.flatMap(([x, y, R]) => [[0.84, 0.09, 1.02], [0.69, 0.07, 0.8], [0.56, 0.05, 0.52]].map(([r, w, a]) => bean([x, y], R * r, R * w, 0.8 - a, 0.8 + a)));
const LINES = FRUIT.map(([x, y, R]) => [fruit([x, y, R], 1.015), fruit([x - 1.8, y - 2.2, R], 0.97).reverse()]);
const DENTS = FRUIT.map(([x, y, R], i) => range(33, (j) => { const a = 0.2 + (j / 32) * (Math.PI - 0.4); return [x + (i ? 4 : -4) + R * 0.3 * Math.cos(a), y - R * 0.86 + R * 0.13 * Math.sin(a)]; }));
const VEINS = range(5, (i) => range(9, (j) => leaf(0.13 + i * 0.138 + LEAN * (j / 8), 0.08 + 0.74 * (j / 8))));
const STALKS = STEMS.map((l, i) => through([...l.filter((_, j) => j % 4 === 0 && j < 24), i ? [100, 33] : [-95, 14]], 16));
const box = ([x, y, w, h]) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** One ink's share of the picture, printed around 0,0. k: 0 yellow, 1 magenta, 2 cyan, 3 black. */
export function stencil(g, look, k) {
  const blend = "multiply", rule = "evenodd";
  if (k === 0) return g.poly([...BODY, LEAF], { fill: look.yellow, blend, rule });
  if (k === 1) return g.poly(BODY, { fill: look.magenta, blend, rule });
  if (k === 2) return g.poly([box(PANEL), ...FRUIT.map((f) => fruit(f)), ...SLOTS, ...DARK], { fill: look.cyan, blend, rule });
  for (const l of LINES) g.poly(l, { fill: look.black, rule });
  g.line(DENTS, { stroke: look.black, thick: 4 }).line(STALKS, { stroke: look.black, thick: 7.5 });
  return g.line([range(33, (i) => leaf(i / 32, 0)), ...VEINS], { stroke: look.black, thick: 2.8 }).line([...LEAF, LEAF[0]], { stroke: look.black, thick: 3.4 }).circle(JOIN, 8.5, { fill: look.black });
}

/** The cross every ink prints in the margin, as one shape so that no part of it is inked twice. r: the length of an arm. */
export function cross(g, look, k, [x, y], r = 14) {
  const R = r * 0.665, h = r * 0.045, put = (l) => l.map(([a, b]) => [x + a, y + b]), circle = (q, s) => put(range(72, (i) => polar(q, s * (i / 72) * TAU))), bar = (a, b) => put([[-a, -b], [a, -b], [a, b], [-a, b]]), quarter = (a) => put([[0, 0], ...range(25, (i) => polar(R - h, a + (i / 48) * Math.PI))]);
  g.poly([circle(R, 1), circle(R - 2 * h, -1), bar(r, h), bar(h, r), quarter(0), quarter(Math.PI)], { fill: look[INKS[k].key], rule: "nonzero", blend: k === 3 ? "source-over" : "multiply" });
}
