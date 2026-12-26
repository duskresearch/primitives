// Objects shared by the Computing drawings.
//
// THE SCALE: one bit stands in a cell 112 units wide and is a disc of radius 48. Eight cells make a strip, 920 units long.
// Solids live in a space() from engine/solid.mjs. x is right, z is up, and the front of everything faces you (toward -y).
// Pitch 18 is the habit of the field. `on` always runs from 0 (off) to 1 (on), and any value between is a disc part way through its flip.
import { clamp, lerp, part, phase, polar, rad, range, hash } from "../../engine/math.mjs";
import { add3, turned } from "../../engine/solid.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";

export const CELL = 112, R = 48, PAD = 12, THICK = 22;
const NOTCH = 20, SLIT = 9; // depth and half width of the notch in the rim of a bit, for R = 48

// ---- Logic. Every page computes with these, so the numbers always agree.
/** bitsOf(65) is [0,1,0,0,0,0,0,1]. The first is worth most. */
export const bitsOf = (n, len = 8) => range(len, (i) => (n >> (len - 1 - i)) & 1);
export const valueOf = (bits) => bits.reduce((a, b) => a * 2 + (b > 0.5 ? 1 : 0), 0);
/** The letter a pattern stands for (ASCII), and back. */
export const charOf = (bits) => String.fromCharCode(valueOf(bits));
export const codeOf = (char) => char.charCodeAt(0);
export const ones = (bits) => bits.reduce((a, b) => a + (b > 0.5 ? 1 : 0), 0);
/** The check bit that makes the count of ones even. */
export const parity = (bits) => ones(bits) % 2;
export const and = (a, b) => (a > 0.5 && b > 0.5 ? 1 : 0), or = (a, b) => (a > 0.5 || b > 0.5 ? 1 : 0), xor = (a, b) => (a > 0.5 !== b > 0.5 ? 1 : 0), not = (a) => (a > 0.5 ? 0 : 1);

/** Letters as pictures: 8 rows of 8 bits. Rows 3, 4, 6 and 7 of the A are 65, which is also the code for A. */
export const LETTERS = Object.fromEntries(Object.entries({
  A: "08142241417F4141", B: "7E41417E4141417E", C: "3E4140404040413E", D: "7C4241414141427C", E: "7F40407C4040407F", F: "7F40407C40404040", H: "4141417F41414141", J: "010101010141413E", K: "4142447848444241", L: "404040404040407F",
  M: "4163554941414141", N: "4161615149454341", O: "3E4141414141413E", P: "7E41417E40404040", R: "7E41417E48444241", S: "3E41403E0101413E", T: "7F08080808080808", U: "414141414141413E", V: "4141414141221408", X: "4122140808142241", Z: "7F0204081020407F",
}).map(([k, h]) => [k, range(8, (i) => bitsOf(parseInt(h.slice(i * 2, i * 2 + 2), 16)))]));
/** Teach one neuron to say 1 for `target` and 0 for every other letter, by nudging its 64 weights a little after every round. A small rate learns slowly enough to watch: at 0.006 the A turns to yes at round 7.
 *  Returns the weights as they were after each round: [{ w: [64 numbers], bias }, ...]. Slow-ish, so call it once at the top of a module. */
export function learn(target = "A", rounds = 40, rate = 0.006, seed = 5) {
  const set = Object.entries(LETTERS).map(([k, p]) => [p.flat(), k === target ? 1 : 0]);
  let w = range(64, (i) => (hash(i, seed) - 0.5) * 0.5), bias = 0; const steps = [{ w, bias }];
  for (let r = 0; r < rounds; r++) {
    const dw = w.map(() => 0); let db = 0;
    for (const [x, want] of set) { const e = want - 1 / (1 + Math.exp(-total(x, w, bias))), k = want ? 5 : 1; x.forEach((v, i) => (dw[i] += e * v * k)); db += e * k; }
    w = w.map((v, i) => v + rate * dw[i]); bias += rate * db; steps.push({ w, bias });
  }
  return steps;
}
/** What a neuron adds up: every input times its weight, plus the bias. It fires when this is above 0. */
export const total = (x, w, bias = 0) => x.reduce((a, v, i) => a + v * w[i], bias);

// ---- Shapes
const round = (x0, y0, x1, y1, r = 14, n = 5) => [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].flatMap(([x, y, a]) => range(n + 1, (i) => polar(r, rad(a + (90 * i) / n), [x, y])));
const disc = (r, n, notch) => {
  if (!notch) return range(n, (i) => polar(r, (i / n) * Math.PI * 2));
  const k = r / R, a = Math.asin(SLIT / R), s = SLIT * k, y = r - NOTCH * k;
  return [...range(n + 1, (i) => polar(r, lerp(Math.PI / 2 + a, Math.PI * 2.5 - a, i / n))), [s, y + s * 0.6], [s * 0.6, y], [-s * 0.6, y], [-s, y + s * 0.6]];
};
const paint = (w, n, c) => shade(c, lerp(-0.34, 0.24, clamp((n[0] * w.light[0] + n[1] * w.light[1] + n[2] * w.light[2] + 0.35) / 1.35))); // the light on a painted face
const STAND = ["x", 90]; // turns a flat outline up to face the reader
const front = (w, D, at, turn, draw) => w.decal(at, turned([1, 0, 0], turn), turned([0, 0, -1], turn), draw, { nudge: D + 0.01 - w.depth(at) });

// ---- The bit: a thick disc, bright on one side and dark on the other. It flips about the line from its left side to its right.
// A notch in the rim points up when the bit is on and down when it is off, so a machine can feel which way it stands.
/** bit(w, look, { at: center, on, hot: true for the one we follow, r, mark: show 1 or 0 (0 to 1), notch, roll (degrees, about its own center), turn: more turns, color, alpha, depth }) */
export function bit(w, look, s = {}) {
  const { at = [0, 0, 0], on = 1, hot = false, r = R, mark = 1, notch = true, roll = 0, turn = [], alpha } = s, { g } = w, size = r / g.px;
  if (alpha != null && alpha < 0.01) return w;
  const h = r * 0.32, T = [["z", roll], ["x", 90 - (1 - on) * 180], ...turn], up = turned([0, 0, 1], T), lit = w.faces(up), k = lit ? 1 : -1, n = up.map((v) => v * k), D = s.depth ?? w.depth(at);
  const bright = s.color ?? (hot ? look.signal : look.amber), face = lit ? bright : look.pine, top = paint(w, n, face), open = Math.abs(up[0] * w.eye[0] + up[1] * w.eye[1] + up[2] * w.eye[2]);
  w.extrude({ shape: disc(r, clamp(Math.round(Math.sqrt(size) * 7), 20, 96), notch && size > 5), h, at: add3(at, turned([0, 0, -h / 2], T)), turn: T, color: bright, top, smooth: true, depth: D, alpha, width: s.width ?? (size > 60 ? 1.4 : 1) });
  if (open < 0.06 || size < 4) return w;
  const o = add3(at, n, h / 2), gap = notch ? 0.36 : 0, y = lit ? -1 : 1; // the notch is toward y in the drawing below
  return w.decal(o, turned([1, 0, 0], T), turned([0, -k, 0], T), () => g.with({ alpha }, () => {
    const mid = Math.PI / 2 * y, ring = (q, o) => g.line(range(49, (i) => polar(q, mid + gap * (r / q) ** 2 + ((Math.PI * 2 - 2 * gap * (r / q) ** 2) * i) / 48)), o);
    if (!lit && hot) ring(r * 0.905, { stroke: w.tone(n, bright), thick: r * 0.17, cap: "butt" });
    g.circle([0, 0], r * 0.77, { fill: g.linear([-r * 0.5, -r * 0.6], [r * 0.4, r * 0.6], [[0, shade(top, -0.13)], [0.55, shade(top, -0.02)], [1, shade(top, 0.07)]]) });
    if (size > 9) g.circle([0, 0], r * 0.77, { stroke: shade(top, -0.42), width: size > 60 ? 1.3 : 0.9 }).arc([0, 0], r * 0.795, 0.15, 1.5, { stroke: shade(top, 0.55), width: size > 60 ? 1.6 : 0.8, alpha: 0.8 });
    if (size > 40) ring(r * 0.965, { stroke: shade(top, 0.5), width: 1.2, alpha: 0.5 });
    const m = mark * part(size, 9, 13); if (m > 0) { const t = lit ? "1" : "0", d = r * 0.03; g.type(t, [d, r * 0.06 + d], r * 1.22, { fill: shade(top, 0.5), alpha: m * 0.75 }).type(t, [0, r * 0.06], r * 1.22, { fill: lit ? shade(bright, -0.62) : mix(look.pine, look.cream, 0.8), alpha: m }); }
  }), { nudge: D - 0.02 + 0.01 - w.depth(o) });
}

/** The copper fork that holds a bit by its sides so it can flip. fork(w, look, { at: center of the bit, r, stem: length below the fork, turn: [["z", degrees]], knobs }) */
export function fork(w, look, s = {}) {
  const { at = [0, 0, 0], r = R, stem = 34, turn = [], color = look.copper, alpha } = s, D = s.depth ?? w.depth(at), ro = r * 1.36, ri = r * 1.17, T = [STAND, ...turn], put = (q) => add3(at, turned(q, turn));
  if (alpha === 0) return w;
  const half = (q, a, b) => range(37, (i) => polar(q, lerp(rad(a), rad(b), i / 36)));
  w.lathe({ at: put([0, 0, -ro - stem]), profile: [[r * 0.2, 0], [r * 0.2, 5], [r * 0.12, 9], [r * 0.1, stem - 6], [r * 0.2, stem - 1], [r * 0.2, stem + 4]], creases: [1, 4], n: 28, color, depth: D + 0.6, alpha });
  w.extrude({ shape: [...half(ro, 174, 366), ...half(ri, 366, 174)], h: 14, at: put([0, 7, 0]), turn: T, color, gloss: 0.2, smooth: true, depth: D + 0.5, alpha });
  if (s.knobs !== false) for (const k of [-1, 1]) w.cylinder({ at: put([k > 0 ? r - 2 : -ri - 1, 0, 0]), axis: "x", turn, r: r * 0.07, h: ri - r + 3, n: 14, color: look.cream, depth: D + 0.3, alpha }).cylinder({ at: put([k > 0 ? ro - 1 : -ro - 11, 0, 0]), axis: "x", turn, r: r * 0.2, h: 12, n: 30, lines: 2, color, depth: D + 0.4, alpha });
  return w;
}

// ---- The strip: a cream board with a row of bits in round windows. Eight of them make a byte.
/** Where the middle of cell i sits, measured from the middle of the strip. `checks` cells at the end stand a little apart. */
export const cellX = (i, n = 8, cell = CELL) => (i - (n - 1) / 2) * cell + (i >= n ? 16 : 0);
/** strip(w, look, { at: center of the eight cells, bits: [0 to 1, ...], hot: index of the bit we follow, checks: how many of the last bits are check bits (blue board),
 *  tab: a letter or word on the left end, tabW, extra: visibility of the tab and the check end, values: true prints 128 64 32 ... below the windows,
 *  turn: tilt the whole strip, mark, alpha, cast: strength of its shadow on the page, depth, color }) */
export function strip(w, look, s) {
  const { at = [0, 0, 0], bits, hot = -1, checks = 0, tab, tabW = 104, extra = 1, values = false, turn = [], mark = 1, alpha, cast = 1, color = look.cream } = s, { g } = w, D = s.depth ?? w.depth(at);
  const n = bits.length - checks, W = (n * CELL) / 2 + PAD, H = CELL / 2 - 1, low = -H - (values ? 34 : 0), T = [STAND, ...turn], put = (q) => add3(at, turned(q, turn)), tiny = CELL / g.px < 14;
  if (alpha != null && alpha < 0.01) return w;
  const window = (i) => range(tiny ? 18 : 44, (k) => polar(CELL * 0.462, (k / (tiny ? 18 : 44)) * Math.PI * 2, [cellX(i, n), 0]));
  const board = (x0, x1, list, c, a) => {
    if (a < 0.01) return; const shape = round(x0, low, x1, H, 13);
    if (cast > 0) w.paint(at, () => g.poly(shape.map(([x, z]) => { const q = w.p(put([x, 0, z])); return [q[0] + 9, q[1] + 17]; }), { fill: look.shadow, alpha: 0.2 * cast * a * (alpha ?? 1) }), { nudge: D + 1.5 - w.depth(at) });
    w.extrude({ shape, holes: list.map(window), h: THICK, at: put([0, THICK / 2, 0]), turn: T, color: c, top: paint(w, turned([0, -1, 0], turn), c), smooth: true, depth: D + 0.5, alpha: a * (alpha ?? 1) });
  };
  const fresh = extra < 1 || !tab ? 0 : tabW; // the tab joins the board when it is fully there
  board(-W - fresh, W, range(n), color, 1);
  if (tab && !fresh) board(-W - tabW - 2 - (1 - extra) * 60, -W - 2 - (1 - extra) * 60, [], color, extra);
  if (checks) board(W + 2, W + 2 + checks * CELL + PAD * 0.7, range(checks, (i) => n + i), look.blue, extra);
  front(w, D + 0.4, put([0, -THICK / 2, 0]), turn, () => g.with({ alpha }, () => {
    if (CELL / g.px > 20) { for (let i = 0; i < n; i++) g.arc([cellX(i, n), 0], CELL * 0.476, 0.3, 2.6, { stroke: shade(color, 0.7), width: 1.1 }); for (const x of [-W + 9, W - 9]) for (const y of [-H + 9, H - 9]) g.circle([x, y], 3.2, { fill: look.copper, stroke: look.edge, width: 0.8 }); }
    if (tab && extra > 0.01) g.with({ alpha: extra, at: [-(1 - extra) * 60, 0] }, () => { g.line([[-W - 2, -H + 12], [-W - 2, H - 12]], { stroke: shade(color, -0.32), width: 1 }); g.type(tab, [-W - tabW / 2 - 1, 5], tab.length > 1 ? Math.min(44, (tabW * 1.7) / tab.length) : 86, { fill: look.ink }); });
    if (values) for (let i = 0; i < n; i++) g.type(String(2 ** (n - 1 - i)), [cellX(i, n), H + 14], 25, { fill: mix(look.ink, color, 0.15), weight: 550 });
  }));
  bits.forEach((b, i) => bit(w, look, { at: put([cellX(i, n), 0, 0]), on: b, hot: i === hot || (Array.isArray(hot) && hot.includes(i)), turn, mark, depth: D - 0.1, alpha: i >= n ? extra * (alpha ?? 1) : alpha }));
  return w;
}

// ---- The gate: two bits decide a third. A bar rests on both rims by two feet. When it falls into the notches, a toothed rod turns the bit below.
/** How far the middle of the bar has fallen, 0 to 1, and how far each foot has. and: the bar is held level, so one rim holds it up. or: the bar can tip, so either notch lets it down. */
export function gateBar(kind, a, b) { const f = [a, b].map((v) => phase(v, 0.95, 1)); return kind === "or" ? { feet: f, mid: (f[0] + f[1]) / 2, out: clamp(f[0] + f[1]) } : { feet: [Math.min(...f), Math.min(...f)], mid: Math.min(...f), out: Math.min(...f) }; }
/** gate(w, look, { at: midpoint between the two input bits, gap: distance between them, a, b: 0 to 1, kind: "and" or "or", hot: [is a ours, is b ours], lift: raises the bar out of the way (units), rod: how far below `at` the toothed rod reaches, alpha })
 *  Returns { out } from 0 to 1: draw the output bit yourself with on: out, centered 66 to the left of `at` and `rod` below it, so that its axle meets the teeth. */
export function gate(w, look, s = {}) {
  const { at = [0, 0, 0], gap = 176, a = 1, b = 0, kind = "and", hot = [true, false], lift = 0, rod = 250, alpha, beam = true } = s, G = gateBar(kind, a, b), D = w.depth(at), h = gap / 2, foot = (k) => R - NOTCH * G.feet[k] + lift, put = (x, y, z) => add3(at, [x, y, z]);
  const fork1 = (x, on, k) => { fork(w, look, { at: put(x, 0, 0), stem: 26, alpha }); bit(w, look, { at: put(x, 0, 0), on, hot: hot[k], alpha }); };
  fork1(-h, a, 0); fork1(h, b, 1);
  if (beam) w.box({ at: put(0, 0, -R * 1.36 - 26 - 30), size: [gap + 84, 70, 30], color: look.plum, depth: D + 2, alpha });
  // the rod, with teeth at its foot, passes through the beam
  const mid = (foot(0) + foot(1)) / 2, top = mid + 34, end = -rod - 26 + (mid - R);
  w.cylinder({ at: put(0, 0, -R * 1.36 - 28), r: 5, h: top + R * 1.36 + 28, n: 24, color: look.copper, depth: D + 1.2, alpha });
  if (rod > 0) { w.cylinder({ at: put(0, 0, end + 80), r: 5, h: -R * 1.36 - 56 - end - 80, n: 24, color: look.copper, depth: D + 2.5, alpha }).cylinder({ at: put(-19, -4, -rod), axis: "x", r: 7, h: 12, n: 22, lines: 2, color: look.cream, depth: D + 2.3, alpha }); w.extrude({ shape: [...range(26, (i) => [i % 2 ? -9.5 : -5, end + 4 + i * 3.35]), [4, end + 88], [4, end + 4]], h: 9, at: put(0, 4.5, 0), turn: [STAND], color: shade(look.copper, 0.15), depth: D + 2.4, alpha }); }
  // the bar and its two feet
  const z = (x) => lerp(foot(0), foot(1), (x + h) / gap), blade = (x) => [[x - 6.5, z(x) + 3], [x - 3.5, z(x)], [x + 3.5, z(x)], [x + 6.5, z(x) + 3], [x + 6.5, z(x) + 32]];
  w.extrude({ shape: [...blade(-h), [h - 6.5, z(h) + 32], ...blade(h), [h + 24, z(h) + 32], [h + 24, z(h) + 50], [-h - 24, z(-h) + 50], [-h - 24, z(-h) + 32], [-h - 6.5, z(-h) + 32]], h: 12, at: put(0, 6, 0), turn: [STAND], color: look.copper, gloss: 0.15, depth: D - 1, alpha });
  w.cylinder({ at: put(0, -6, mid + 41), axis: "y", turn: [["z", 180]], r: 7, h: 5, n: 24, color: look.cream, depth: D - 1.2, alpha });
  return G;
}

// ---- The cabinet: numbered drawers.
const box = { w: 205, h: 126 };
/** Middle of the front of drawer i, before it opens. */
export const drawerAt = (i, { at = [0, 0, 0], cols = 4 } = {}) => add3(at, [((i % cols) - (cols - 1) / 2) * box.w, 0, -20 - (Math.floor(i / cols) + 0.5) * box.h]);
/** cabinet(w, look, { at: middle of its top front edge, cols, rows, first: number on the first drawer, name: (i) => what its label says, open: { 9: 0.8 } by position, deep,
 *  inside: (i, place, depth) => draw what the drawer holds, standing on `place` with that depth, cast }) */
export function cabinet(w, look, s = {}) {
  const { at = [0, 0, 0], cols = 4, rows = 4, first = 0, open = {}, deep = 270, color = look.plum, cast = 1 } = s, { g } = w, name = s.name ?? ((i) => String(first + i)), W = cols * box.w + 36, H = rows * box.h + 40, D = w.depth(at) + 5;
  if (cast) w.paint(at, () => { const q = w.p(add3(at, [0, deep / 2, -H])); g.shadow([q[0] + 20, q[1] + 6], W * 0.62, W * 0.13, 0.42 * cast); }, { layer: -1 });
  w.box({ at: add3(at, [0, deep / 2, -H]), size: [W, deep, H], color, depth: D, width: 1.2 });
  range(cols * rows, (i) => {
    const o = clamp(open[i] ?? 0), out = o * deep * 0.82, c = drawerAt(i, { at, cols }), d = D - 1 - (o > 0 ? 1 + i * 0.05 : 0), x = c[0], z = c[2], hw = box.w / 2 - 5, hh = box.h / 2 - 5, y0 = at[1], tone = shade(color, 0.13);
    if (o > 0) {
      const lay = (pts, normal, col, k) => w.face(pts.map((q) => [q[0], y0 + q[1], q[2]]), { normal, color: col, depth: d - k * 0.01 });
      lay([[x - hw, 0, z - hh], [x + hw, 0, z - hh], [x + hw, 0, z + hh], [x - hw, 0, z + hh]], [0, -1, 0], shade(color, -0.6), 0);
      lay([[x - hw, 0, z - hh], [x + hw, 0, z - hh], [x + hw, -out, z - hh], [x - hw, -out, z - hh]], [0, 0, 1], shade(look.copper, -0.25), 1);
      for (const k of [-1, 1]) w.box({ at: [x + k * (hw - 4), y0 - out / 2, z - hh], size: [7, out, hh * 1.75], color: shade(look.copper, 0.1), depth: d - 0.02 - (k > 0 ? 0.01 : 0) });
      w.paint(c, () => { const f = (a, b, y) => w.p([a, y0 - 1, b - y]), q = 26 + out * 0.16; g.poly([f(x - hw + 8, z - hh, 0), f(x + hw + 14, z - hh, 0), f(x + hw + 14, z - hh, q + out * 0.31), f(x - hw + 8, z - hh, q + out * 0.31)], { fill: shade(color, -0.75), alpha: 0.5 }); }, { nudge: d + 0.01 - w.depth(c) });
      s.inside?.(i, [x, y0 - out * 0.55, z - hh], d - 0.05);
    }
    w.box({ at: [x, y0 - out - 6, z - hh], size: [hw * 2, 12, hh * 2], color: tone, depth: d - 0.1 });
    front(w, d - 0.12, [x, y0 - out - 12, z], [], () => {
      if (box.w / g.px < 30) return void g.rect(-34, -34, 68, 32, { fill: look.cream });
      g.rect(-hw + 7, -hh + 7, hw * 2 - 14, hh * 2 - 14, { stroke: shade(tone, 0.28), width: 0.9, r: 4 }).rect(-hw + 8.5, -hh + 8.5, hw * 2 - 14, hh * 2 - 14, { stroke: shade(tone, -0.5), width: 0.9, r: 4 });
      g.rect(-46, -42, 92, 46, { fill: look.copper, stroke: look.edge, width: 1, r: 4 }).rect(-40, -36, 80, 34, { fill: look.cream, stroke: shade(look.copper, -0.5), width: 0.8 });
      const t = name(i); g.type(t, [0, -17.5], Math.min(33, 150 / t.length), { fill: look.ink, weight: 550 });
      g.ellipse([4, 31], 17, 13, { fill: look.shadow, alpha: 0.35 }).circle([0, 26], 12, { fill: g.radial([0, 26], 12.5, [[0, shade(look.copper, 0.55)], [0.5, look.copper], [1, shade(look.copper, -0.35)]], [-4, 21]), stroke: look.edge, width: 1 });
    });
  });
  return w;
}

// ---- Tiles, rails and cords
/** A thick cream tile with a letter, word or number on it: a card to sort, a node, a thing on a stack. tile(w, look, { at: center, text, size: [w, h], h: thickness, type: lettering size, color, ink, turn, cast (0 inside a drawer or a stack), alpha, depth }) */
export function tile(w, look, s = {}) {
  const { at = [0, 0, 0], text = "", size = [CELL, CELL], h = 16, color = look.cream, turn = [], alpha, cast = 1 } = s, { g } = w, D = s.depth ?? w.depth(at), T = [STAND, ...turn], shape = round(-size[0] / 2, -size[1] / 2, size[0] / 2, size[1] / 2, Math.min(12, size[1] * 0.12)), t = String(text);
  if (alpha != null && alpha < 0.01) return w;
  if (cast > 0) w.paint(at, () => g.poly(shape.map(([x, z]) => { const q = w.p(add3(at, turned([x, 0, z], turn))); return [q[0] + 8, q[1] + 14]; }), { fill: look.shadow, alpha: 0.2 * cast * (alpha ?? 1) }), { nudge: D + 0.3 - w.depth(at) });
  w.extrude({ shape, h, at: add3(at, turned([0, h / 2, 0], turn)), turn: T, color, top: paint(w, turned([0, -1, 0], turn), color), smooth: true, depth: D, alpha });
  if (w.faces(turned([0, -1, 0], turn))) front(w, D - 0.02, add3(at, turned([0, -h / 2, 0], turn)), turn, () => g.type(t, [0, size[1] * 0.045], s.type ?? Math.min(size[1] * 0.78, (size[0] * 1.25) / Math.max(1, t.length)), { fill: s.ink ?? look.ink, alpha }));
  return w;
}
/** A copper rail, rod or wire through points in space. rail(w, look, [[x,y,z],...], { r, color, depth, alpha }) */
export function rail(w, look, pts, o = {}) {
  const { r = 7, color = look.copper, alpha = 1 } = o, { g } = w, q = pts.map(w.p);
  return w.paint(pts[0], () => { g.with({ alpha }, () => { g.line(q, { stroke: look.edge, thick: 2 * r + 2 * g.px, cap: "butt" }).line(q, { stroke: shade(color, -0.12), thick: 2 * r, cap: "butt" }).line(q.map(([x, y]) => [x - r * 0.35, y - r * 0.2]), { stroke: shade(color, 0.4), thick: r * 0.5, cap: "butt", alpha: 0.85 }); }); }, { nudge: o.depth != null ? o.depth - w.depth(pts[0]) : 0 });
}
/** A wire that shows its state on the page (2D points): dark while off, bright as far along as `on` (0 to 1). wire(g, look, pts, { on, hot, thick }) */
export function wire(g, look, pts, o = {}) {
  const { on = 0, hot = false, thick = 9 } = o; let len = 0; const cut = [pts[0]], L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), want = L.reduce((a, b) => a + b, 0) * clamp(on);
  for (let i = 0; i < L.length && len < want; i++) { const u = clamp((want - len) / (L[i] || 1)); cut.push([lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]); len += L[i]; }
  g.cord(pts, thick, look.pine, { light: 0.18, cap: "round" }); if (want > 0) g.cord(cut, thick, hot ? look.signal : look.amber, { light: 0.4, cap: "round" });
  return g;
}
/** Cords from many inputs to one place in space. A cord is as thick as its weight. Bright ones pull toward yes and blue ones toward no. An input that is off leaves its cord slack.
 *  pulls(w, look, from: [[x,y,z],...], to, weights, inputs, { grow: 0 to 1, hot: index, scale, depth }) */
export function pulls(w, look, from, to, weights, inputs, o = {}) {
  const { grow = 1, hot = -1, scale = 7, alpha = 1 } = o, { g } = w, order = range(from.length).sort((a, b) => (a === hot) - (b === hot) || inputs[a] - inputs[b]);
  if (grow <= 0) return w;
  return w.paint(to, () => { for (const i of order) {
    const a = w.p(from[i]), b = w.p(to), L = Math.hypot(a[0] - b[0], a[1] - b[1]), sag = (1 - inputs[i]) * L * 0.05, thick = Math.max(1.1 * g.px, Math.abs(weights[i]) * scale), c = i === hot ? look.signal : weights[i] > 0 ? look.amber : look.blue;
    const line = range(17, (k) => { const u = (k / 16) * grow; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sag * 4 * u * (1 - u)]; });
    if (inputs[i] > 0.5) g.line(line, { stroke: look.edge, thick: thick + 1.6 * g.px, alpha }); g.line(line, { stroke: c, thick, alpha: alpha * (inputs[i] > 0.5 ? 1 : 0.55) });
  } }, { nudge: o.depth != null ? o.depth - w.depth(to) : 0 });
}
export { see };
