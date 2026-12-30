// A chest of eight blocks behind eight bits. A bit that is on pushes its block up. Every block is twice the size of the one before,
// so the small ones together always come to one cube less than the next. That is why on and off can write every number once.
import { clamp, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { CELL, R, bitsOf, strip, tile, valueOf } from "./parts.mjs";
import { card, midway } from "./_bit.mjs";

const U = 25, FRONT = 20, DEEP = 140, TALL = 214; // side of a cube, where the blocks start behind the front of the chest, and the size of the chest
const SIZE = [[1, 1, 1], [2, 1, 1], [2, 2, 1], [2, 2, 2], [4, 2, 2], [4, 4, 2], [4, 4, 4], [4, 4, 8], [8, 4, 8]]; // width, depth and height of each block in cubes
const AXIS = SIZE.slice(1).map((s, i) => s.findIndex((v, k) => v !== SIZE[i][k])); // the way each block doubles into the next
const LEFT = -7 * CELL, MID = LEFT / 2, ROW = -84, TAPE = ROW - 73, CARD = [182, ROW - 17]; // TAPE: the height of the strip of cream that says what each bit counts as
// On a phone the chest has two steps of four bits, so that it fills the screen. UP is the height of the upper lid.
const UP = 224, MID4 = -1.5 * CELL, TALL4 = 400, CARD4 = [MID4, -284];
const spot = (j, tall) => (tall ? [-(j % 4) * CELL, j > 3 ? DEEP : 0, j > 3 ? UP : 0] : [-j * CELL, 0, 0]);
/** Where block j sits, in cubes, when blocks 0 to n-1 are packed into the shape of block n. The empty corner is at the top, front and right. */
const packed = (j, n) => { const o = [0, 0, 0]; for (let m = j + 1; m < n; m++) o[AXIS[m]] += SIZE[m][AXIS[m]]; return o; };
const SEVEN = [-2.5 * CELL, 0, 0]; // the 1, the 2 and the 4 are stacked here, beside the hole of the 8
/** The lower left front corner of block j when it is packed on a lid. x is the middle of the stack */
const placeIn = (j, n, [x, y, z]) => { const [a, b, c] = packed(j, n), S = SIZE[n], s = SIZE[j]; return [x - (S[0] * U) / 2 + a * U, y + FRONT + (S[1] - b - s[1]) * U, z + c * U]; };

const blank = { look: { ink: "#000", edge: "#000" } }, keys = range(8, (j) => "b" + j);
const on = (n) => Object.fromEntries(keys.map((k, j) => [k, (n >> j) & 1]));
/** The part of the page that holds these points in space, with room around them */
const around = (yaw, pitch, pts, [l = 0, t = l, r = l, b = t] = []) => { const w = space(blank, { yaw, pitch }), q = pts.map(w.p), x = q.map((p) => p[0]), y = q.map((p) => p[1]), x0 = Math.min(...x) - l, y0 = Math.min(...y) - t; return [x0, y0, Math.max(...x) + r - x0, Math.max(...y) + b - y0]; };

/** On the first screen the chest counts by itself. */
const COUNT = 235, STEP = 1.9;
const counting = (t, j) => { const k = Math.floor(t / STEP), u = smooth(part(t - k * STEP, 1.1, 1.8)); return lerp(((COUNT + k) >> j) & 1, ((COUNT + k + 1) >> j) & 1, u); };

const paint = (w, n, c) => shade(c, lerp(-0.36, 0.22, clamp((n[0] * w.light[0] + n[1] * w.light[1] + n[2] * w.light[2] + 0.35) / 1.35)));
/** A block of painted cubes from corner a, size s in cubes. Whatever is below the lid stays hidden. */
function cubes(w, look, [x, y, z], s, lid, color, depth, seed) {
  const { g } = w, bot = Math.max(lid, z), top = z + s[2] * U, big = U / g.px; if (top < bot + 0.05) return;
  const X = x + s[0] * U, Y = y + s[1] * U, zs = [bot, ...range(s[2] + 1, (k) => z + k * U).filter((v) => v > bot + 0.01)], L = (...p) => p.map(w.p);
  w.paint([x, y, bot], () => {
    const side = (n, na, nb, f) => { const c = paint(w, n, color); for (let a = 0; a < na; a++) for (let b = 0; b < nb; b++) {
      const q = f(a, b).map(w.p), t = shade(c, (hash(a * 13 + b * 7 + (n[0] ? 91 : n[2] ? 47 : 0), seed) - 0.5) * 0.13); g.poly(q, { fill: t, stroke: shade(c, -0.36), width: big > 30 ? 1.1 : 0.7 });
      if (big > 26) { const m = q.reduce((o, p) => [o[0] + p[0] / 4, o[1] + p[1] / 4], [0, 0]), i = q.map((p) => [lerp(p[0], m[0], 0.09), lerp(p[1], m[1], 0.09)]); g.line([i[0], i[3], i[2]], { stroke: shade(t, 0.5), width: 1.1, alpha: 0.75 }); }
    } }, rows = zs.length - 1;
    side([1, 0, 0], s[1], rows, (a, b) => [[X, y + a * U, zs[b]], [X, y + (a + 1) * U, zs[b]], [X, y + (a + 1) * U, zs[b + 1]], [X, y + a * U, zs[b + 1]]]);
    side([0, -1, 0], s[0], rows, (a, b) => [[x + a * U, y, zs[b]], [x + (a + 1) * U, y, zs[b]], [x + (a + 1) * U, y, zs[b + 1]], [x + a * U, y, zs[b + 1]]]);
    side([0, 0, 1], s[0], s[1], (a, b) => [[x + a * U, y + b * U, top], [x + (a + 1) * U, y + b * U, top], [x + (a + 1) * U, y + (b + 1) * U, top], [x + a * U, y + (b + 1) * U, top]]);
    g.line([L([x, y, bot], [X, y, bot], [X, Y, bot], [X, Y, top], [x, Y, top], [x, y, top], [x, y, bot]), L([x, y, top], [X, y, top], [X, Y, top]), L([X, y, bot], [X, y, top])], { stroke: look.edge, width: big > 30 ? 1.5 : 1.1 });
  }, { nudge: depth - w.depth([x, y, bot]) });
}
/** What a block blocks: the outline of its shadow on the lid, leaning away from the light */
function dark([x, y, z], s, lid) {
  const X = x + s[0] * U, Y = y + s[1] * U, h0 = Math.max(0, z - lid), h1 = z + s[2] * U - lid, k = [0.62, 0.3]; if (h1 < 1) return [];
  return [[[x + h0 * k[0], y + h0 * k[1]], [X + h0 * k[0], y + h0 * k[1]], [X + h1 * k[0], y + h1 * k[1]], [X + h1 * k[0], Y + h1 * k[1]], [x + h1 * k[0], Y + h1 * k[1]], [x + h0 * k[0], Y + h0 * k[1]]].map(([a, b]) => [a, b, lid])];
}
/** The one cube that is missing, as a frame of copper wire. [x, y, z] is its lower left front corner */
function wires(w, look, [x, y, z], depth) {
  const X = x + U, Y = y + U, Z = z + U; w.paint([x, y, z], () => {
    const L = [[[x, y, z], [X, y, z], [X, y, Z], [x, y, Z], [x, y, z]], [[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], [[x, y, Z], [x, Y, Z], [X, Y, Z]]].map((l) => l.map(w.p)), t = Math.max(1.5, 2.6 * w.g.px);
    w.g.line(L, { stroke: look.edge, thick: t + 2 * w.g.px }).line(L, { stroke: look.copper, thick: t });
  }, { nudge: depth - w.depth([x, y, z]) });
}
/** A strip of cream under the bits that says what each one counts as. js: the bits above it, from the left */
function tape(w, look, js, y, z, depth, slip) {
  const xs = js.map((j) => spot(j, js.length < 8)[0]), m = (xs[0] + xs.at(-1)) / 2 + slip; if (slip < -1300) return;
  tile(w, look, { at: [m, y - 8, z], size: [js.length * CELL + 24, 31], h: 15, depth });
  w.decal([m, y - 15.6, z], [1, 0, 0], [0, 0, -1], () => js.forEach((j, i) => w.g.type(String(2 ** j), [xs[i] + slip - m, 1.5], 25, { fill: look.ink, weight: 560 })), { nudge: depth - 0.05 - w.depth([m, y - 15.6, z]) });
}
/** One step of the chest: a painted box with a line of trim */
function step(w, look, x0, x1, y, lid, h, depth) {
  const m = (x0 + x1) / 2, W = x1 - x0, c = look.plum; w.box({ at: [m, y + DEEP / 2, lid - h], size: [W, DEEP, h], color: c, depth, width: 1.4 });
  w.decal([m, y, lid], [1, 0, 0], [0, 0, -1], () => w.g.rect(-W / 2 + 7, 7, W - 14, h - 14, { stroke: shade(c, 0.26), width: 0.9, r: 5 }).rect(-W / 2 + 8.4, 8.4, W - 14, h - 14, { stroke: shade(c, -0.5), width: 0.9, r: 5 }), { nudge: depth - 1 - w.depth([m, y, lid]) });
}

const TURN = -34, HIGH = 25, Y0 = -20, P0 = 20, near = (...a) => around(-13, 18, ...a), view = (...a) => around(Y0, P0, ...a);
const wide = { frame: view([[LEFT - 96, 0, 205], [LEFT, 0, -200], [296, 0, -240], [296, DEEP, 0]], [6]), room: [0.04, 0.125, 0.965, 0.785] }, four = { frame: view([[-420, 0, 80], [296, DEEP, 0], [296, 0, -240]]), room: [0.036, 0.11, 0.964, 0.795] };
const L4 = MID4 - 236, R4 = MID4 + 236, whole = { tall: view([[L4, DEEP, UP + 205], [R4, 0, -TALL4 - 26], [R4, DEEP, 0]], [2]), tallRoom: [0, 0.115, 1, 0.885] }, close = { tall: view([[L4, 0, UP + 30], [R4 - 8, DEEP, UP], [R4, 0, -TALL4 - 26]], [2]), tallRoom: [0, 0.13, 1, 0.885] };
export default {
  ask: "How can switches that are only on or off make any number?",
  live: true, still: 0,
  opening: { yaw: Y0, pitch: P0, ...on(0), three: 0, all: 0, run: 0, card: 1, count: 1 },
  ...wide, ...whole,
  title: { set: { yaw: TURN, pitch: HIGH, run: 1, ...on(COUNT) }, at: "tr", frame: around(TURN, HIGH, [[LEFT - 60, 60, 200], [300, 0, -200]]), room: [0.035, 0.19, 0.862, 1.01], tallRoom: [0, 0.435, 1, 1.06], tall: around(-24, 22, [[L4, DEEP, UP + 200], [R4, 0, -TALL4 - 26], [R4, DEEP, 0]], [0]) },
  beats: [
    { say: "This switch shows its dark side. It is off, and people write that as 0. One switch like this is called a bit.", at: "r", flood: "plum", set: { card: 0, count: 0, yaw: -13, pitch: 18 }, frame: near([[-62, 0, ROW + 62], [60, 0, ROW - 74]], [6]), tall: near([[-58, 0, 20], [58, 0, ROW - 90]]), tallRoom: [0, 0.2, 1, 0.9] },
    { say: "Turn it on, and one cube comes up.", at: "r", flood: "plum", set: { ...on(1), card: 0, count: 0, yaw: -13, pitch: 18 }, frame: near([[-78, 0, 44], [72, 0, -150]]), room: [0.02, 0.13, 0.62, 1.02], tall: near([[-66, 0, 52], [68, 0, -142]]), tallRoom: [0, 0.14, 1, 0.86] },
    { say: "That bit counts as one. The bit next to it counts as two. With both on, that makes three.", at: "r", set: { ...on(3) }, frame: view([[-170, 0, 80], [296, DEEP, 0], [296, 0, -240]]), tall: view([[-262, 0, 60], [68, 0, -TALL4 - 26]]), tallRoom: [0, 0.13, 1, 0.885] },
    { say: "Each bit to the left counts as double the last. After 2 comes 4, and after 4 comes 8.", at: "bl", set: { ...on(15) }, ...four, ...close },
    { say: "Turn on the ones you need and add them up. 8 and 4 and 1 make 13.", at: "bl", set: { ...on(13), yaw: -36, pitch: 27 }, frame: around(-36, 27, [[-400, 0, 90], [296, DEEP, 0], [296, 0, -240]]), room: [0.02, 0.12, 0.95, 0.8], tall: around(-36, 27, [[L4, 0, UP - 20], [R4, 0, -TALL4 - 26]], [2]), tallRoom: [0, 0.15, 1, 0.89] },
    { say: "The 1, the 2 and the 4 make 7, one cube short of 8.", size: "l", at: "r", set: { ...on(7), three: 1, yaw: -38, pitch: 27 }, frame: around(-38, 27, [[-352, 0, 62], [-196, 0, -46]]), room: [-0.04, 0.5, 0.61, 1.34], tall: around(-38, 27, [[-320, 0, 70], [-172, 0, -110]]), tallRoom: [0, 0.12, 1, 0.84] },
    { say: "For 8, the next block comes up and the small ones go back down. No number is missed.", at: "bl", set: { ...on(8) }, ...four, ...close },
    { say: "Eight bits in a row are called a byte. With all of them on, it holds up 255 cubes.", at: "bl", set: { ...on(255) }, ...wide, ...whole },
    { say: "Stack all eight and one cube is missing again. Smaller blocks always add up to one less than the next, so no number falls in a gap. To count higher, add another switch.", at: "r", set: { ...on(255), all: 1, yaw: -30, pitch: 28 }, frame: around(-30, 28, [[MID - 170, 0, 210], [MID + 190, 0, -40]]), room: [0, 0.18, 0.65, 1.06], tall: around(-30, 28, [[MID4 - 116, DEEP + 20, UP + 205], [MID4 + 120, DEEP, UP - 150]]), tallRoom: [0, 0.13, 1, 0.8] },
  ],
  play: { say: "Pull the notches over to flip the bits. Make 100. There is only one way to do it.", at: "bl", set: { ...on(41), all: 0, yaw: Y0, pitch: P0 }, ...wide, ...close },
  handles: keys.map((key, j) => {
    const mid = (s, env) => { const [x, y, z] = spot(j, env.tall), w = space(blank, { yaw: s.yaw, pitch: s.pitch }); return (dz) => w.p([x, y - 26, z + ROW + dz]); };
    return { key, min: 0, max: 1, step: 1, glide: true, from: 10, label: `The bit that counts as ${2 ** j}`, at: (s, env) => mid(s, env)(-Math.cos(Math.PI * s[key]) * R * 0.8), drag: (p, s, env) => part(0.5 - (p[1] - mid(s, env)(0)[1]) / (1.6 * R), 0.3, 0.7) };
  }),
  draw(g, s, env) {
    const { look, t, tall } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), run = phase(s.run, 0.5, 1), up = range(8, (j) => lerp(s[keys[j]], counting(t ?? 0, j), run)), bits = [...up].reverse(), sum = String(valueOf(bits));
    // the chest, its foot, and the holes its blocks rise from
    const x0 = tall ? L4 : LEFT - 92, x1 = tall ? R4 : 296, m = (x0 + x1) / 2, W = x1 - x0, H = tall ? TALL4 : TALL, D = tall ? 2 * DEEP : DEEP;
    w.paint([m, 0, 0], () => { const a = w.p([m, D / 2, -H - 26]); g.with({ at: a, rot: Math.atan2(w.p([1, 0, 0])[1] - w.p([0, 0, 0])[1], 1) }, () => g.shadow([18, 26], W * 0.56, 96, 0.55)); }, { layer: -1 });
    w.box({ at: [m, D / 2, -H - 26], size: [W + 24, D + 24, 26], color: shade(look.plum, -0.12), depth: 2101, width: 1.2 });
    if (tall) step(w, look, x0, x1, DEEP, UP, H + UP, 2100);
    step(w, look, x0, x1, 0, 0, H, 2000);
    const three = phase(s.three, 0.4, 0.7), all = phase(s.all, 0.25, 1), piece = (j) => (tall && j > 3 ? 1100 : 1000) + j * 10, shadows = [[], []];
    range(8, (j) => {
      const S = SIZE[j], c = j ? look.amber : look.signal, [px, py, lid] = spot(j, tall), from = j < 3 ? 0.14 : 0.42, rise = phase(up[j], from, j < 3 ? 0.46 : 1), below = rise > 0 ? 0 : part(up[j], from - 0.14, from); // below: how near the lid the block is while it is still down in its hole
      const a = [px - (S[0] * U) / 2, py + FRONT, lid - S[2] * U * (1 - rise)], X = a[0] + S[0] * U, Y = a[1] + S[1] * U, e = 3.5, under = tall && j > 3 ? 2090 : 1990;
      w.face([[a[0] - e, a[1] - e, lid], [X + e, a[1] - e, lid], [X + e, Y + e, lid], [a[0] - e, Y + e, lid]], { color: look.copper, flat: true, depth: under }).face([[a[0], a[1], lid], [X, a[1], lid], [X, Y, lid], [a[0], Y, lid]], { fill: mix(shade(look.plum, -0.62), paint(w, [0, 0, 1], shade(c, -0.5)), below), depth: under - 1 });
      // each block travels up, over and down into its place in the stack
      let q = a, k = 0, to = a, home = lid; if (all > 0) { k = smooth(clamp(all * 1.55 - (7 - j) * 0.075)); home = tall ? UP : 0; to = placeIn(j, 8, tall ? [MID4, DEEP, UP] : [MID, 0, 0]); } else if (j < 3 && three > 0) { k = three; to = placeIn(j, 3, SEVEN); }
      if (k > 0) { const hop = Math.sin(Math.PI * k) * (all > 0 ? 130 + 14 * (7 - j) : 40 + 14 * (3 - j)); q = [lerp(a[0], to[0], k), lerp(a[1], to[1], k), lerp(a[2], to[2], smooth(k * 1.6)) + hop]; }
      const floor = k > 0.5 ? home : lid, sunk = 1 - part(q[2] + S[2] * U - lid, 0, U * 0.8);
      shadows[floor === UP && tall ? 1 : 0].push(...dark(q, S, floor));
      cubes(w, look, q, S, k > 0 ? Math.min(lid, home) : lid, shade(c, -0.5 * sunk), k > 0.5 && tall ? 1100 + j * 10 : piece(j), j * 31);
    });
    shadows.forEach((list, i) => { if (!list.length) return; const y = i ? DEEP : 0, z = i ? UP : 0; w.paint([m, y, z], () => g.with({ clip: [[x0, y], [x1, y], [x1, y + DEEP], [x0, y + DEEP]].map(([a, b]) => w.p([a, b, z])) }, () => g.poly(list.map((q) => q.map(w.p)), { fill: shade(look.plum, -0.75), alpha: 0.55 })), { nudge: (i ? 2080 : 1980) - w.depth([m, y, z]) }); });
    // the last cube is missing from both stacks
    const [n, base, u] = all > 0 ? [8, tall ? [MID4, DEEP, UP] : [MID, 0, 0], phase(s.all, 0.9, 1)] : [3, SEVEN, phase(s.three, 0.9, 1)], [A, , C] = SIZE[n];
    if (u > 0) wires(w, look, [base[0] + (A / 2 - 1) * U, base[1] + FRONT, base[2] + (C - 1) * U + 420 * (1 - u)], tall && all > 0 ? 1090 : 990);
    const slip = -1400 * (1 - phase(s.count, 0.1, 0.9)), high = [7, 6, 5, 4], low = [3, 2, 1, 0];
    if (tall) {
      strip(w, look, { at: [MID4, DEEP - 12, UP + ROW], bits: bits.slice(0, 4), depth: 1200 }); tape(w, look, high, DEEP, UP + TAPE, 1204, slip);
      strip(w, look, { at: [MID4, -12, ROW], bits: bits.slice(4), hot: 3, depth: 600 }); tape(w, look, low, 0, TAPE, 604, slip);
    } else { strip(w, look, { at: [MID, -12, ROW], bits, hot: 7, depth: 600 }); tape(w, look, [...high, ...low], 0, TAPE, 604, slip); }
    // the number card turns over with the bits. In the close-ups it is turned edge on and gone
    const place = tall ? CARD4 : CARD; card(w, look, { at: [place[0], -9, place[1]], u: midway(bits), open: phase(s.card, 0.5, 1), text: sum, size: tall ? [448, 196] : [196, 144], type: tall ? 160 : 104, depth: 600 });
    w.done();
  },
  notes: {
    answer: "Each switch, or bit, stands for an amount: 1, 2, 4, 8 and so on, doubling every time. On means the amount counts and off means it doesn't. All the smaller amounts together come to one less than the next, so no number falls in a gap. Eight bits can make every number from 0 to 255. Numbers written with only 0 and 1 are called binary.",
    meet: [
      ["Inside a chip", "A bit is often a tiny store of electric charge, either full or empty. The maker of the chip decides which of them counts as 1. They are so far apart that a little noise can't turn one into the other."],
      ["Colors on a screen", "Most screens give each dot one byte of red, one of green and one of blue. That makes 256 × 256 × 256, about 16.8 million colors."],
      ["Counting on your fingers", "Let each finger be a bit, up or down. Ten fingers then count to 1,023 instead of 10."],
      ["File sizes", "A kilobyte is a thousand bytes, or 8,000 switches. A single phone photo is often a few million bytes."],
    ],
    number: ["256", "How many different patterns eight bits can make. A ninth bit makes it 512, and each one after that doubles it again."],
    wrong: ["Computers use 0 and 1 because that is all they can count to.", "One switch only counts to 1, but a row of them counts as high as you like. Two states are used because they are easy to tell apart."],
    about: { name: "Bit", wiki: "https://en.wikipedia.org/wiki/Bit" }, see: ["computing/adder", "electricity/transistor", "color/additive-color"],
  },
};
