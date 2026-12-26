// The doll's house: a Dutch town house cut open at the front. Page units. The ground is y = 0 and up is negative.
import { TAU, add, clamp, hash, lerp, part, range, rad, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { R, dot } from "./parts.mjs";

export const SIDE = 189, DEEP = 36; // half the width of the house, and how much floor shows behind the front edge
// Each room: left, right, floor line, height, dots it starts with, how often keys falling on its floor would clink
export const ROOMS = [
  { key: "hall", x0: -177, x1: -5, y: -16, h: 120, n: 8, fits: 1 / 2, pile: -66 },
  { key: "kitchen", x0: 5, x1: 177, y: -16, h: 120, n: 6, fits: 1, pile: 70, red: true },
  { key: "sitting", x0: -177, x1: -5, y: -148, h: 116, n: 4, fits: 1 / 4, pile: -88 },
  { key: "bath", x0: 5, x1: 177, y: -148, h: 116, n: 2, fits: 1, pile: 74 },
  { key: "bed", x0: -177, x1: 177, y: -276, h: 112, n: 4, fits: 1 / 4, pile: -4 },
];
export const LOFT = { x: 0, y: -420, w: 62, h: 78, dot: [14, -434] };
export const TRAY = { half: 184, y: 47 };
export const cordEnd = (r, pull) => [cordX(r), r.y - r.h + 30 + 30 * pull];
/** Turns a pull on a cord into a search, with a notch at every whole dot, so a cord let go partway seldom leaves a dot in the air. */
export const notch = (r, pull) => { const q = clamp(pull) * r.n, k = Math.floor(q); return (k + part(q - k, 0.3, 0.7)) / r.n; };
const cordX = (r) => r.pile + 34, lampX = (r) => r.pile + 4;
/** Dots pile up as a triangle, widest row first: 8 is 4 + 3 + 1, 6 is 3 + 2 + 1. */
const ROWS = { 8: [4, 3, 1], 6: [3, 2, 1], 4: [3, 1], 2: [2], 1: [1] };
export function inRoom(r, k) {
  let row = 0, i = k; while (i >= ROWS[r.n][row]) i -= ROWS[r.n][row++];
  const wide = ROWS[r.n][row], lean = r.n === 8 && row === 2 ? -10.5 : 0;
  return [r.pile + (i - (wide - 1) / 2) * 21 + lean, r.y - 7 - R - row * 17.8];
}
/** In the story 13 dots land in the tray, in one row. */
export const inRow = (slot) => [(slot - 6) * 27, TRAY.y - 5];
/** When the reader does the searching, any dot can land first. So each room has its own place in the tray, and its last dots rest on its first ones. */
const HEAP = { sitting: 0, hall: 3, bed: 8, kitchen: 11, bath: 15 }, BASE = { 8: 5, 6: 4, 4: 3, 2: 2 };
export function inHeap(r, k) {
  const j = r.n - 1 - k, up = j >= BASE[r.n]; // the order in which it leaves its room
  return [(HEAP[r.key] + (up ? j - BASE[r.n] + 0.5 : j) - 8) * 21, TRAY.y - 5 - (up ? 18.2 : 0)];
}

const box = (g, look, x, y, w, h, fill, o = {}) => g.rect(x, y, w, h, { fill, stroke: look.edge, width: 1, ...o });
/** An enamel plate, like a house number: the chance in percent. */
export function plaque(g, look, [x, y], text, color) {
  g.rect(x - 21 + 1.5, y - 11 + 3, 42, 22, { r: 5, fill: look.shadow, alpha: 0.28 }).rect(x - 21, y - 11, 42, 22, { r: 5, fill: color, stroke: look.edge, width: 1.1 }).rect(x - 18.4, y - 8.4, 36.8, 16.8, { r: 3.4, stroke: shade(color, 0.75), width: 1 });
  g.type(text, [x, y + 0.8], 14.5, { fill: shade(color, 0.92), weight: 600 });
}
function lamp(g, look, r, pull) {
  const top = r.y - r.h, x = lampX(r), on = clamp(pull * 6), y = top + 15, e = cordEnd(r, pull);
  if (on > 0) g.poly([[x - 13, y + 9], [x + 13, y + 9], [x + 62, r.y], [x - 62, r.y]], { fill: g.linear([0, y], [0, r.y], [[0, alpha(shade(look.ochre, 0.7), 0.62 * on)], [1, alpha(shade(look.ochre, 0.8), 0.12 * on)]]) });
  g.line([[x, top], [x, y - 6]], { stroke: look.edge, thick: 1.6 });
  g.poly([[x - 5, y - 6], [x + 5, y - 6], [x + 15, y + 8], [x - 15, y + 8]], { fill: g.linear([x - 15, 0], [x + 15, 0], [[0, shade(look.brass, 0.4)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1 });
  g.ellipse([x, y + 8], 15, 3.4, { fill: mix(shade(look.brass, -0.5), shade(look.ochre, 0.8), on), stroke: look.edge, width: 1 });
  g.line([[e[0], top], [e[0], e[1] - 5]], { stroke: look.edge, thick: 1.3 }).circle(e, 5, { fill: look.brass, stroke: look.edge, width: 1.1 }).circle(add(e, [-1.4, -1.6]), 1.5, { fill: shade(look.brass, 0.8) });
}

// ---- What is in the rooms. b is the line where the floor meets the back wall.
const seam = (g, look, r, b) => g.line([[r.x0, b], [r.x1, b]], { stroke: look.edge, width: 0.9, alpha: 0.6 });
const wood = (g, look, r, b) => { g.rect(r.x0, b, r.x1 - r.x0, DEEP, { fill: shade(look.wood, 0.16) }); seam(g, look, r, b); g.line([7, 16, 26].map((d) => [[r.x0, b + d], [r.x1, b + d]]), { stroke: shade(look.wood, -0.35), width: 0.8, alpha: 0.7 }).line(range(16, (i) => { const x = lerp(r.x0, r.x1, hash(i, 3)), k = i % 4, d = [0, 7, 16, 26, 36]; return [[x, b + d[k]], [x, b + d[k + 1]]]; }), { stroke: shade(look.wood, -0.35), width: 0.8, alpha: 0.7 }); };
const tiles = (g, look, r, b, c1, c2, n) => { const w = (r.x1 - r.x0) / n, d = [0, 8, 17, 26.5, 36]; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) g.rect(r.x0 + i * w, b + d[j], w, d[j + 1] - d[j], { fill: (i + j) % 2 ? c1 : c2 }); g.line([...range(n - 1, (i) => [[r.x0 + (i + 1) * w, b], [r.x0 + (i + 1) * w, b + DEEP]]), ...d.slice(1, 4).map((q) => [[r.x0, b + q], [r.x1, b + q]])], { stroke: look.edge, width: 0.6, alpha: 0.35 }); seam(g, look, r, b); };
const rug = (g, look, x0, x1, b, c) => { const o = (k) => [[x0 + 9 + k, b + 7 + k * 0.5], [x1 - 9 - k, b + 7 + k * 0.5], [x1 - k * 1.2, b + 32 - k * 0.5], [x0 + k * 1.2, b + 32 - k * 0.5]]; g.line([0, 1].flatMap((s) => range(9, (i) => { const u = i / 8, x = s ? lerp(x1 - 9, x1, u) : lerp(x0 + 9, x0, u), y = b + 7 + 25 * u; return [[x, y], [x + (s ? 5 : -5), y]]; })), { stroke: shade(look.cream, -0.3), width: 1.2 }); g.poly(o(0), { fill: c, stroke: look.edge, width: 1 }).poly(o(5), { stroke: shade(c, 0.6), width: 1.4 }).poly(o(9), { stroke: shade(c, 0.45), width: 0.8 }); };
const inside = {
  hall(g, look, r, b) {
    const wall = mix(look.ochre, look.cream, 0.62), x = r.x0;
    g.rect(x, b - 100, 172, 100, { fill: wall }).rect(x, b - 34, 172, 34, { fill: shade(look.cream, -0.06) }).line([[x, b - 34], [x + 172, b - 34]], { stroke: look.edge, width: 1 }).line(range(12, (i) => [[x + 7 + i * 15, b - 30], [x + 7 + i * 15, b - 3]]), { stroke: look.edge, width: 0.7, alpha: 0.35 });
    wood(g, look, r, b);
    // stairs that climb to the right, against the back wall
    const s = range(8, (i) => i), at = (i) => [r.x1 - 74 + i * 9.6, b - i * 11.6];
    g.poly([[r.x1 - 74, b], ...s.flatMap((i) => { const [p, q] = at(i); return [[p, q - 11.6], [p + 9.6, q - 11.6]]; }), [r.x1 + 3, b]], { fill: shade(look.wood, -0.12), stroke: look.edge, width: 1 });
    for (const i of s) { const [p, q] = at(i); g.rect(p - 1.5, q - 13.4, 11.6, 2.8, { fill: shade(look.wood, 0.4), stroke: look.edge, width: 0.7 }); }
    g.line([0, 2, 4, 6].map((i) => { const [p, q] = at(i); return [[p + 4, q - 13], [p + 4, q - 41]]; }), { stroke: look.edge, thick: 1.4 }).line([add(at(0), [0, -36.5]), add(at(7), [0, -41])], { stroke: look.edge, thick: 4.2 }).line([add(at(0), [0, -36.5]), add(at(7), [0, -41])], { stroke: look.wood, thick: 2.6 });
    // coat hooks, with a coat
    box(g, look, x + 10, b - 74, 58, 5, look.wood); g.line([17, 33, 49, 62].map((d) => [[x + d, b - 71], [x + d, b - 66], [x + d + 3, b - 67]]), { stroke: look.edge, width: 1.3 });
    g.poly([[x + 29, b - 67], [x + 37, b - 67], [x + 45, b - 59], [x + 48, b - 40], [x + 43, b - 39], [x + 44, b - 22], [x + 22, b - 22], [x + 23, b - 39], [x + 18, b - 40], [x + 21, b - 59]], { fill: shade(look.iron, 0.15), stroke: look.edge, width: 1 }).line([[[x + 33, b - 64], [x + 33, b - 23]], [[x + 24, b - 55], [x + 23, b - 40]], [[x + 42, b - 55], [x + 43, b - 40]]], { stroke: look.edge, width: 0.8, alpha: 0.7 });
  },
  kitchen(g, look, r, b) {
    const x = r.x0, tile = shade(look.cream, 0.1);
    g.rect(x, b - 100, 172, 100, { fill: tile }).line([...range(12, (i) => [[x + i * 15.6, b - 100], [x + i * 15.6, b]]), ...range(6, (i) => [[x, b - i * 15.6], [x + 172, b - i * 15.6]])], { stroke: shade(look.cream, -0.32), width: 0.7 });
    for (let i = 0; i < 55; i++) if (hash(i, 8) < 0.4) { const p = [x + 7.8 + (i % 11) * 15.6, b - 7.8 - Math.floor(i / 11) * 15.6], c = mix(look.blue, look.cream, 0.3); g.line([[add(p, [-3, 0]), add(p, [3, 0])], [add(p, [0, -3]), add(p, [0, 3])]], { stroke: c, thick: 1 }).circle(p, 1.7, { stroke: c, thick: 0.8 }); }
    tiles(g, look, r, b, shade(look.cream, 0.1), mix(look.iron, look.blue, 0.4), 12);
    // the range, with a kettle on it
    box(g, look, x + 112, b - 46, 54, 50, look.iron); box(g, look, x + 108, b - 50, 62, 6, shade(look.iron, 0.25)); box(g, look, x + 118, b - 37, 28, 24, shade(look.iron, -0.25), { r: 2 }); g.line([[x + 121, b - 33], [x + 143, b - 33]], { stroke: look.brass, thick: 2 }); for (const d of [-36, -27, -18]) g.circle([x + 156, b + d], 2.2, { fill: look.brass, stroke: look.edge, width: 0.7 });
    g.arc([x + 139, b - 62], 8, Math.PI, TAU, { stroke: look.edge, thick: 1.8 }).poly([[x + 127, b - 50], [x + 151, b - 50], [x + 148, b - 63], [x + 130, b - 63]], { fill: shade(look.brass, 0.1), stroke: look.edge, width: 1 }).poly([[x + 128, b - 53], [x + 119, b - 62], [x + 122, b - 63], [x + 130, b - 58]], { fill: look.brass, stroke: look.edge, width: 0.9 });
    // pans on a rail
    g.line([[x + 8, b - 73], [x + 46, b - 73]], { stroke: look.edge, thick: 2 }); [[14, 6], [28, 7.5], [41, 5]].forEach(([d, q]) => { g.line([[x + d, b - 73], [x + d, b - 58]], { stroke: look.edge, thick: 2.2 }).circle([x + d, b - 58 + q], q, { fill: shade(look.wood, -0.1), stroke: look.edge, width: 1 }).circle([x + d, b - 58 + q], q * 0.66, { stroke: shade(look.wood, 0.5), width: 0.8 }); });
  },
  sitting(g, look, r, b) {
    const x = r.x0, wall = mix(look.glass, look.cream, 0.15);
    g.rect(x, b - 100, 172, 100, { fill: wall }); for (let i = 0; i < 12; i++) g.rect(x + i * 15, b - 100, 7, 100, { fill: shade(look.glass, -0.12), alpha: 0.5 }); box(g, look, x - 1, b - 7, 174, 7, look.cream);
    wood(g, look, r, b); rug(g, look, x + 16, x + 152, b, mix(look.blue, look.cream, 0.25));
    box(g, look, x + 22, b - 68, 36, 28, look.wood); box(g, look, x + 26, b - 64, 28, 20, mix(look.glass, look.cream, 0.6), { width: 0.8 }); g.poly([[x + 26, b - 44], [x + 26, b - 52], [x + 34, b - 58], [x + 41, b - 51], [x + 47, b - 55], [x + 54, b - 49], [x + 54, b - 44]], { fill: shade(look.glass, -0.45) }).circle([x + 47, b - 60], 2.2, { fill: look.ochre });
    // an armchair
    const c = look.ochre, X = x + 116, Y = b + 8; g.shadow([X + 21, Y], 30, 5, 0.4); box(g, look, X + 4, Y - 48, 34, 34, shade(c, -0.05), { r: 9 }); box(g, look, X + 5, Y - 21, 32, 13, shade(c, 0.22), { r: 4 }); box(g, look, X - 3, Y - 27, 12, 24, c, { r: 5 }); box(g, look, X + 33, Y - 27, 12, 24, shade(c, -0.15), { r: 5 }); box(g, look, X + 8, Y - 10, 26, 7, shade(c, -0.12)); g.line([[[X + 2, Y - 3], [X + 2, Y + 1]], [[X + 40, Y - 3], [X + 40, Y + 1]]], { stroke: look.edge, thick: 2.6 });
  },
  bath(g, look, r, b) {
    const x = r.x0, c = mix(look.glass, look.blue, 0.22);
    g.rect(x, b - 100, 172, 100, { fill: shade(look.cream, 0.05) }).rect(x, b - 42, 172, 42, { fill: c }).line([...range(17, (i) => [[x + i * 10.6, b - 42], [x + i * 10.6, b]]), ...range(4, (i) => [[x, b - i * 10.6], [x + 172, b - i * 10.6]])], { stroke: shade(look.cream, 0.2), width: 0.8, alpha: 0.75 }); box(g, look, x - 1, b - 45, 174, 4, shade(c, -0.35), { width: 0.8 });
    tiles(g, look, r, b, look.cream, c, 14);
    // a tub on feet, and a round mirror
    const X = x + 104, Y = b + 11; g.shadow([X + 30, Y + 2], 42, 5, 0.42); g.poly([[X - 6, Y - 32], [X + 64, Y - 32], ...range(9, (i) => { const a = (i / 8) * 1.57; return [X + 46 + 16 * Math.cos(a), Y - 30 + 25 * Math.sin(a)]; }), ...range(9, (i) => { const a = (i / 8) * 1.57; return [X + 14 - 18 * Math.sin(a), Y - 5 - 25 * (1 - Math.cos(a))]; })], { fill: g.linear([X, 0], [X + 62, 0], [[0, shade(look.cream, 0.5)], [0.6, look.cream], [1, shade(look.cream, -0.22)]]), stroke: look.edge, width: 1.1 }); box(g, look, X - 9, Y - 35, 77, 5, shade(look.cream, 0.4), { r: 2.5 }); for (const d of [10, 48]) g.poly([[X + d - 4, Y - 6], [X + d + 4, Y - 6], [X + d + 2, Y + 1], [X + d - 2, Y + 1]], { fill: look.brass, stroke: look.edge, width: 0.8 });
    g.line([[X + 62, Y - 35], [X + 62, Y - 49], [X + 53, Y - 49], [X + 53, Y - 45]], { stroke: look.edge, thick: 3.6 }).line([[X + 62, Y - 35], [X + 62, Y - 49], [X + 53, Y - 49], [X + 53, Y - 45]], { stroke: look.brass, thick: 2 });
    g.circle([x + 28, b - 62], 14, { fill: look.brass, stroke: look.edge, width: 1 }).circle([x + 28, b - 62], 11, { fill: shade(look.glass, 0.45), stroke: look.edge, width: 0.8 }).line([[x + 22, b - 60], [x + 30, b - 69]], { stroke: shade(look.cream, 0.6), thick: 1.8 });
  },
  bed(g, look, r, b) {
    const x = r.x0, wall = mix(look.blue, look.cream, 0.66);
    g.rect(x, b - 100, 354, 100, { fill: wall }); for (let i = 0; i < 115; i++) { const c = i % 23, q = Math.floor(i / 23), p = [x + 9 + c * 16 + (q % 2) * 8, b - 14 - q * 16]; g.line([[add(p, [-2, 0]), add(p, [2, 0])], [add(p, [0, -2]), add(p, [0, 2])]], { stroke: shade(look.cream, 0.4), thick: 1.1, alpha: 0.85 }); } box(g, look, x - 1, b - 7, 356, 7, look.cream);
    wood(g, look, r, b); rug(g, look, -92, 84, b, mix(look.ochre, look.wood, 0.45));
    // window and curtains
    box(g, look, x + 224, b - 66, 46, 52, look.cream); box(g, look, x + 228, b - 62, 38, 44, mix(look.glass, look.cream, 0.45), { width: 0.8 }); g.line([[[x + 247, b - 62], [x + 247, b - 18]], [[x + 228, b - 42], [x + 266, b - 42]]], { stroke: look.edge, thick: 2.4 }).line([[[x + 247, b - 62], [x + 247, b - 18]], [[x + 228, b - 42], [x + 266, b - 42]]], { stroke: look.cream, thick: 1.4 });
    for (const s of [-1, 1]) { const X = x + 247 + s * 30; g.poly([[X - 8, b - 71], [X + 8, b - 71], [X + 8 + s * 2, b - 10], [X - 8 + s * 2, b - 10]], { fill: look.ochre, stroke: look.edge, width: 1 }).line([-3, 2].map((d) => [[X + d, b - 70], [X + d + s * 1.5, b - 11]]), { stroke: shade(look.ochre, -0.35), width: 0.9 }); } g.line([[x + 205, b - 72], [x + 289, b - 72]], { stroke: look.edge, thick: 3 }).line([[x + 206, b - 72], [x + 288, b - 72]], { stroke: look.brass, thick: 1.7 });
    // the bed, side on
    const X = x + 8, Y = b + 10; g.shadow([X + 50, Y], 62, 5, 0.42); box(g, look, X, Y - 56, 7, 56, look.wood, { r: 2 }); box(g, look, X + 92, Y - 34, 7, 34, look.wood, { r: 2 }); box(g, look, X + 6, Y - 14, 87, 7, shade(look.wood, -0.15)); box(g, look, X + 6, Y - 25, 87, 12, look.cream, { r: 3 }); box(g, look, X + 8, Y - 35, 24, 12, shade(look.cream, 0.5), { r: 5 }); g.poly([[X + 30, Y - 27], [X + 90, Y - 28], [X + 94, Y - 24], [X + 94, Y - 10], [X + 30, Y - 10]], { fill: mix(look.glass, look.blue, 0.4), stroke: look.edge, width: 1 }).line(range(4, (i) => [[X + 42 + i * 13, Y - 27], [X + 42 + i * 13, Y - 10]]), { stroke: shade(look.cream, 0.2), width: 1.1, alpha: 0.7 });
    // a wardrobe
    const Z = x + 302; box(g, look, Z, b - 74, 46, 80, shade(look.wood, -0.05)); box(g, look, Z - 3, b - 78, 52, 6, shade(look.wood, 0.2)); for (const d of [4, 25]) box(g, look, Z + d, b - 66, 17, 64, shade(look.wood, 0.1), { width: 0.8 }); g.circle([Z + 19, b - 34], 1.6, { fill: look.brass }).circle([Z + 27, b - 34], 1.6, { fill: look.brass });
  },
};
const PLATES = [];
export const plates = (g, look) => { for (const q of PLATES.splice(0)) plaque(g, look, ...q); };
export function room(g, look, r, pull, text) {
  const w = r.x1 - r.x0, top = r.y - r.h, b = r.y - DEEP;
  g.with({ clip: [[r.x0, top], [r.x1, top], [r.x1, r.y], [r.x0, r.y]] }, () => {
    inside[r.key](g, look, r, b);
    const dim = 0.2 * (1 - clamp(pull * 6)); g.rect(r.x0, top, w, r.h, { fill: look.shadow, alpha: dim });
    g.rect(r.x0, top, w, 16, { fill: g.linear([0, top], [0, top + 16], [[0, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0)]]) }).rect(r.x0, top, 11, r.h, { fill: g.linear([r.x0, 0], [r.x0 + 11, 0], [[0, alpha(look.shadow, 0.4)], [1, alpha(look.shadow, 0)]]) });
  });
  lamp(g, look, r, pull);
  if (text) PLATES.push([[r.x0 + 25, top - 5], text, r.red ? look.red : look.blue]);
}

/** Outer walls, floors, plinth and the stepped gable. open: 0 shutters closed, 1 open. */
export function shell(g, look, open, keys, text) {
  const green = mix(look.glass, look.iron, 0.36), lit = shade(green, 0.28), dark = shade(green, -0.25), trim = look.cream;
  // the gable, with its thickness showing along the top of every step
  const step = [[SIDE, -404], [SIDE, -427], [152, -427], [152, -456], [115, -456], [115, -485], [78, -485], [78, -514], [41, -514], [41, -540]], half = (s) => step.map(([x, y]) => [x * s, y]), face = [...half(-1), ...half(1).reverse()];
  for (const s of [-1, 1]) for (const [x, y, w] of [[152, -427, 37], [115, -456, 37], [78, -485, 37], [41, -514, 37]]) box(g, look, s < 0 ? -x - w - 2 : x - 2, y - 7, w + 4, 8, shade(trim, 0.2));
  box(g, look, -43, -547, 86, 8, shade(trim, 0.2));
  g.poly(face, { fill: g.linear([-SIDE, 0], [SIDE, 0], [[0, lit], [0.5, green], [1, dark]]), stroke: look.edge, width: 1.2 });
  g.with({ clip: face }, () => g.line(range(17, (i) => { const y = -408 - i * 8.4; return [[-SIDE, y], [SIDE, y]]; }), { stroke: look.edge, width: 0.7, alpha: 0.22 }).line(range(210, (i) => { const j = Math.floor(i / 13), y = -408 - j * 8.4, x = -186 + (i % 13) * 30 + (j % 2) * 15; return [[x, y], [x, y - 8.4]]; }), { stroke: look.edge, width: 0.7, alpha: 0.22 }));
  loft(g, look, open, keys);
  if (text) PLATES.push([[-86, -442], text, look.blue]);
  // floors and walls, cut through
  const cut = (x, y, w, h, c) => box(g, look, x, y, w, h, c, { width: 1.1 });
  cut(-SIDE - 5, -405, 2 * SIDE + 10, 17, trim);
  cut(-177, -276, 354, 12, trim); cut(-177, -148, 354, 12, trim); cut(-5, -264, 10, 116, trim); cut(-5, -136, 10, 120, trim);
  for (const [x, c] of [[-SIDE, lit], [177, dark]]) cut(x, -388, 12, 373, c);
  cut(-SIDE - 7, -16, 2 * SIDE + 14, 16, shade(look.iron, 0.18)); g.line([[-SIDE - 5, -13], [SIDE + 5, -13]], { stroke: shade(look.iron, 0.5), width: 1 });
}
function loft(g, look, open, keys) {
  const { x, y, w, h } = LOFT, x0 = x - w / 2, top = y - h, o = smooth(open);
  // the hoist beam that Dutch houses use to lift furniture in from the street
  box(g, look, -5, -533, 10, 13, look.wood); box(g, look, -7, -520, 14, 5, look.iron); g.arc([0, -508], 4, -Math.PI / 2, Math.PI * 0.8, { stroke: look.edge, thick: 2.2 }).line([[0, -515], [0, -512]], { stroke: look.edge, thick: 2 });
  box(g, look, x0 - 6, top - 5, w + 12, h + 11, look.cream); box(g, look, x0 - 10, y + 4, w + 20, 6, shade(look.cream, 0.25));
  g.with({ clip: [[x0, top], [x0 + w, top], [x0 + w, y], [x0, y]] }, () => {
    g.rect(x0, top, w, h, { fill: shade(look.wood, -0.62) }).rect(x0, y - 16, w, 16, { fill: shade(look.wood, -0.2) }).line([5, 11].map((d) => [[x0, y - 16 + d], [x0 + w, y - 16 + d]]), { stroke: look.edge, width: 0.8, alpha: 0.6 });
    g.line([[[x0 - 4, y - 14], [x + 4, top - 6]], [[x0 + w + 4, y - 14], [x - 4, top - 6]]], { stroke: look.edge, thick: 7 }).line([[[x0 - 4, y - 14], [x + 4, top - 6]], [[x0 + w + 4, y - 14], [x - 4, top - 6]]], { stroke: shade(look.wood, -0.25), thick: 5 });
    if (keys) hung(g, look, [x - 9, top + 20]);
  });
  g.rect(x0, top, w, h, { stroke: look.edge, width: 1.1 });
  // shutters painted with an hourglass, turning on their outer edges
  for (const s of [-1, 1]) {
    const hinge = x + (s * w) / 2, a = o * 2.75, reach = (w / 2) * Math.cos(a), dip = 7 * Math.sin(a), q = (u, v) => [hinge - s * reach * u, lerp(top, y, v) + dip * u]; if (Math.abs(reach) < 0.8) continue;
    const back = Math.cos(a) < 0; g.poly([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], { fill: back ? shade(look.ochre, -0.1) : look.ochre, stroke: look.edge, width: 1.1 });
    g.poly([q(0.12, 0.06), q(0.88, 0.06), q(0.5, 0.5)], { fill: look.cream, stroke: look.edge, width: 0.8 }).poly([q(0.12, 0.94), q(0.88, 0.94), q(0.5, 0.5)], { fill: look.cream, stroke: look.edge, width: 0.8 });
  }
}
/** Two old keys on a ring, hung from a nail. p is the nail. */
function hung(g, look, [x, y]) {
  g.circle([x, y - 1], 1.8, { fill: shade(look.iron, 0.6) }).circle([x, y + 6], 6.4, { stroke: look.edge, thick: 2.8 }).circle([x, y + 6], 6.4, { stroke: shade(look.brass, 0.5), thick: 1.5 });
  for (const [t, k] of [[0.26, 1], [-0.2, 0.86]]) g.with({ at: [x, y + 12], rot: t, scale: k }, () => {
      for (const [c, e] of [[look.edge, 1.3], [shade(look.brass, k > 0.9 ? 0.45 : 0.2), 0]]) g.circle([0, 6], 5, { stroke: c, thick: 3 + e }).line([[0, 11], [0, 31]], { stroke: c, thick: 3 + e, cap: "butt" }).line([[[0, 25], [6.5, 25]], [[0, 29.6], [7.6, 29.6]]], { stroke: c, thick: 2.6 + e, cap: "butt" }).line([[-2.6, 13.4], [2.6, 13.4]], { stroke: c, thick: 1.8 + e, cap: "butt" });
  });
}
/** The tray on the ground in front, where ruled-out dots land. mid() draws the dots in it. */
export function tray(g, look, mid) {
  const x0 = -TRAY.half, x1 = TRAY.half, y = TRAY.y;
  g.shadow([(x0 + x1) / 2 + 8, y + 20], (x1 - x0) * 0.56, 17, 0.5);
  g.poly([[x0, y - 26], [x1, y - 26], [x1, y + 12], [x0, y + 12]], { fill: shade(look.wood, -0.2), stroke: look.edge, width: 1.1 }).rect(x0, y - 26, x1 - x0, 11, { fill: shade(look.wood, 0.05), stroke: look.edge, width: 0.9 }).rect(x0, y - 15, x1 - x0, 7, { fill: look.shadow, alpha: 0.25 });
  mid();
  box(g, look, x0 - 5, y - 28, 7, 47, shade(look.wood, 0.2)); box(g, look, x1 - 2, y - 28, 7, 47, shade(look.wood, -0.1));
  box(g, look, x0 - 5, y + 8, x1 - x0 + 10, 14, look.wood); g.rect(x0 - 5, y + 5, x1 - x0 + 10, 4, { fill: shade(look.wood, 0.45), stroke: look.edge, width: 0.8 });
  g.line([0, 1].map((j) => range(30, (i) => [lerp(x0, x1, i / 29), y + 13 + j * 4 + Math.sin(i * 0.8 + j * 2) * 0.6])), { stroke: shade(look.wood, -0.3), width: 0.8, alpha: 0.5 });
}
