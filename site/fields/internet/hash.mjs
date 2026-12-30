// One machine: five letter wheels at the back, 256 pins in front. The pins show the real SHA-256 fingerprint of the word on the wheels.
// l0 to l4 are the letters (a = 0). slow is 0 while the pins show the finished fingerprint, and 1 while they show the rounds one at a time. r is how many of those have been done.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, part, phase, polar, rad, range, smooth, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { MESSAGE, VIEW, floor } from "./parts.mjs";
import { BOOK, moved, plane, run, scroll, slab, threads } from "./_hash.mjs";

const W = 600, D = 996, H = 120, GAP = 30, BED = -216, WHEELS = 301, R = 165, SUNK = 20, STEP = 360 / 26, READ = 36, WIDE = 96, LIP = 83;
const BASE = [...MESSAGE].map((c) => c.charCodeAt(0) - 97), KEYS = BASE.map((_, i) => "l" + i), EYE = { wide: VIEW, tall: { yaw: -9, pitch: 58 } }, side = (env) => (env.tall ? "tall" : "wide"); // on a phone the machine is turned to face the reader, so that all of it fits
const none = { look: { ink: "#000", edge: "#000" } }, FLAT = { wide: space(none, EYE.wide), tall: space(none, EYE.tall) }, F = (x, y, eye = "wide") => floor(FLAT[eye], [x, y]);
const wheelX = (i) => (i - 2) * 108, onWheel = (at, i, deg, dx = 0, r = R) => [at[0] + wheelX(i) + dx, at[1] + WHEELS - r * Math.sin(rad(deg)), H - SUNK + r * Math.cos(rad(deg))];
const pinAt = (at, n, z = 0) => [at[0] + ((n & 15) - 7.5) * GAP, at[1] + BED + (7.5 - (n >> 4)) * GAP, H + z];
const HERE = F(0, 0), PAL = { wide: F(-980, -30), tall: F(0, -1090, "tall") }, SHEET = { wide: [1500, 40], tall: [1120, 40] };
const WAIT = range(4, (q) => range(256, (i) => 0.55 * hash(i, q + 11))); // when each pin starts
const word = (s, on) => String.fromCharCode(...KEYS.map((k) => 97 + (on ? Math.ceil(s[k] - 1e-6) : Math.floor(s[k] + 1e-6)))); // the word on the wheels, or the one they are turning to

export default {
  ask: "How can a short code show that one letter in a whole book has changed?",
  opening: { l0: BASE[0], l1: BASE[1], l2: BASE[2], l3: BASE[3], l4: BASE[4], r: 0, slow: 0, lit: 0, pal: 0, print: 0, book: 0 },
  frame: [-480, -540, 960, 1000], tall: [-388, -532, 776, 1000],
  title: { set: { l1: 0, lit: 1 }, at: "tl", frame: [-440, -470, 880, 860], tall: [-388, -524, 776, 980], room: [0.1, 0.05, 1, 1], tallRoom: [0, 0.29, 1, 1] },
  beats: [
    { say: "Set a word on the wheels and the machine raises some of its 256 pins. The pattern is the word's hash, a kind of fingerprint, and the front shows it as a short code. The same word always gives the same one.", at: "r" },
    { say: "Turn one letter, and about half of the pins move.", size: "l", at: "r", set: { l1: 0, lit: 1 }, frame: [-440, -260, 860, 600], tall: [-388, -532, 776, 1000] },
    { say: "Run it again slowly. The machine works in rounds. In the first round the new letter moves 2 pins.", at: "l", set: { l1: 0, lit: 1, slow: 1, r: 0.86 }, frame: [-250, -440, 560, 560], tall: [-222, -500, 530, 680] },
    { say: "Every round mixes the pins together, so a pin that has moved makes several others move. After the second round 16 have moved.", at: "l", set: { l1: 0, lit: 1, slow: 1, r: 1.86 }, frame: [-415, -160, 700, 510], tall: [-346, -345, 704, 830] },
    { say: "Those 16 do the same, and after the third round 48 have moved.", at: "r", set: { l1: 0, lit: 1, slow: 1, r: 2.86 }, frame: [-460, -260, 860, 640], tall: [-388, -532, 776, 1000] },
    { say: "Here are the first rounds on paper, with a dot for each pin that moved.", at: "l", set: { l1: 0, lit: 1, slow: 1, r: 3, print: 8 }, frame: [990, -535, 500, 340], tall: [600, -550, 330, 500] },
    { say: "After six rounds about half have moved, and it stays at about half through all 64 rounds. A pin that is pushed twice goes back where it was.", at: "l", set: { l1: 0, lit: 1, slow: 1, r: 3, print: 64 }, frame: [950, -560, 1100, 1200], tall: [580, -560, 1080, 1200] },
    { say: "Your friend sends you a file and reads you its fingerprint. Yours comes out different. Something in the file changed on its way.", at: "bl", set: { l1: 0, lit: 1, r: 3, pal: 1 }, frame: [-1450, -560, 1900, 1010], tall: [-400, -1610, 800, 2070] },
    { say: "A whole book works the same way. Every letter in it reaches every pin, so one wrong letter still moves about half of them.", at: "l", set: { l1: 0, lit: 1, r: 3, book: 1 }, frame: [-260, -760, 900, 960], tall: [-388, -700, 776, 1150] },
  ],
  play: { say: "Turn the wheels, and try to find a change so small that only a few pins move.", at: "r", set: { l1: BASE[1], lit: 1, book: 0 }, frame: [-480, -540, 960, 1000], tall: [-388, -532, 776, 1000] },
  handles: KEYS.map((key, i) => ({ key, min: BASE[i] - 3, max: BASE[i] + 5, step: 1, label: `Letter ${i + 1}, from ${String.fromCharCode(94 + BASE[i])} to ${String.fromCharCode(102 + BASE[i])}`, value: (s) => `The word is ${word(s)}, and ${moved(MESSAGE, word(s), 65).length} of the 256 pins have moved`, from: 10, at: (s, env) => FLAT[side(env)].p(onWheel(HERE, i, READ + (BASE[i] + 1.1 - s[key]) * STEP)) })),
  thumb: 2, strip: [2, 4, 5, 7],
  draw(g, s, env) {
    g.flood(env.look.ground);
    const { look, tall } = env, eye = side(env), w = space(g, EYE[eye]);
    if (s.pal > 0.01) machine(w, look, { at: (tall ? PAL.tall : PAL.wide).map((v, i) => v + (1 - smooth(s.pal)) * (tall ? F(0, -1200, "tall") : F(-1500, 0))[i]), s: { ...s, ...Object.fromEntries(KEYS.map((k, i) => [k, BASE[i]])), slow: 0, lit: 0 }, color: look.mint });
    machine(w, look, { at: HERE.map((v, i) => v + F(-2400 * smooth(part(s.print, 30, 64)), 0, eye)[i]), s, color: look.navy }); // it makes room for the whole sheet, which a very wide screen shows with everything beside it
    if (s.print > 0.01) w.paint([0, 0, 0], () => sheet(g, look, s.print, (tall ? SHEET.tall : SHEET.wide).map((v, i) => v + (i ? 0 : 900 * s.pal))), { layer: 5 });
    w.done();
  },
  notes: {
    answer: "The code comes from a hash function, a machine that mixes everything it is given, round after round. In each round every changed bit, a single 0 or 1, changes several more, so after a few rounds one new letter has reached all of them, and about half have flipped. Compare the code before and after, and the smallest change shows.",
    meet: [
      ["Downloads", "Many sites print a line of 64 letters and digits beside a file. It is this fingerprint, so you can check that what you got is what they put there."],
      ["Passwords", "A careful site never stores your password, only a fingerprint of it. That is why it can give you a new one but can't tell you the old one."],
      ["Git", "Programmers' tools name every saved version of a project by its fingerprint, mostly from an older machine with 160 pins. In daily work, the same name means the same version."],
      ["Bitcoin", "Every block of payments carries the fingerprint of the block before it. Change an old payment and every later block stops matching."],
    ],
    number: ["78 digits", "The length of the number of patterns that 256 pins can make. Nobody has ever found two files with the same one."],
    wrong: ["A hash is a way to lock up a message.", "Nothing can turn it back. A word and a whole library both end up as 256 pins, so the text is not in there. The only way to find the word is to try words until one matches."],
    about: { name: "Cryptographic hash function", wiki: "https://en.wikipedia.org/wiki/Cryptographic_hash_function" }, see: ["computing/hash-table", "computing/parity-bit", "internet/certificate", "computing/bit"],
  },
};

/** The machine, standing at a floor point. Case, wheels, a counter, and the bed of pins. */
function machine(w, look, { at, s, color, alpha }) {
  const g = w.g, navy = color === look.navy, a = word(s), b = word(s, true), f = Math.max(...KEYS.map((k) => { const q = s[k] + 1e-6; return q - Math.floor(q) < 2e-6 ? 0 : q - Math.floor(q); })), near = f < 0.5 ? a : b;
  const r = s.r > 2.999 ? 3 : s.r * part(s.slow, 0.5, 1), k = Math.floor(r + 1e-6), u = r - k > 1e-4 ? r - k : 0, book = navy ? phase(s.book, 0.5, 1) : 0; // the first round waits until the pins are back at the start
  // up: how far each pin stands out. off: whether it differs from the pin in the first word. Every pin moves in its own time, and the counter and the code are read off the pins
  const up = new Float32Array(256), off = new Float32Array(256), of = (name, n) => { const m = new Float32Array(256); for (const i of moved(MESSAGE, name, n)) m[i] = 1; return [run(name).pins[n], m]; }, own = (i, x, q) => (x <= 0 ? 0 : x >= 1 ? 1 : smooth(part(x, WAIT[q][i], WAIT[q][i] + 0.45)));
  const A = of(a, 65), B = f ? of(b, 65) : A, C = s.slow > 0 ? of(near, k) : A, E = s.slow > 0 && u ? of(near, k + 1) : C, X = [BOOK.pins, BOOK.off];
  for (let i = 0; i < 256; i++) { const t = own(i, f, 0), v = own(i, phase(u, 0.42, 0.86), 1), z = own(i, s.slow, 2), q = own(i, book, 3), at = (n) => lerp(lerp(lerp(A[n][i], B[n][i], t), lerp(C[n][i], E[n][i], v), z), X[n][i], q); up[i] = at(0); off[i] = at(1); }
  const lit = off.map((v) => v * s.lit), count = off.reduce((n, v) => n + (v > 0.5 ? 1 : 0), 0), digit = (j) => range(4, (n) => (up[4 * j + n] > 0.5 ? 8 >> n : 0)).reduce((p, q) => p + q).toString(16), changed = (j) => Math.max(...range(4, (n) => lit[4 * j + n]));
  w.shadow([at[0] + 40, at[1] - 40, 0], W * 0.92, D * 0.72, 0.62 * (alpha ?? 1));
  w.extrude({ at: [...at.slice(0, 2), 0], shape: slab(W, D, 40), h: H, smooth: true, color, gloss: 0.22, alpha, layer: 1, width: 1.2 });
  w.paint(at, () => g.with({ alpha }, () => {
    const top = (o, draw) => plane(w, [at[0] + o[0], at[1] + o[1], H], [1, 0, 0], [0, -1, 0], draw), brass = look.brass, dark = shade(look.navy, -0.42);
    top([0, 0], () => g.poly(slab(W - 22, D - 22, 31), { stroke: shade(color, navy ? 0.3 : 0.45), thick: 1.8 }));
    // ---- the wheels
    top([0, WHEELS], () => g.poly(slab(558, 2 * R * Math.sin(rad(LIP)) + 14, 12), { fill: dark, stroke: look.edge, width: 1.1 }));
    KEYS.forEach((key, i) => wheel(w, look, at, i, s[key], s.lit));
    if (navy) scroll(w, look, { at, y: WHEELS, z: H - SUNK, r: R, lip: LIP, read: READ, fed: s.book });
    frame(w, look, at);
    // ---- the bed
    top([0, BED], () => { g.poly(slab(516, 516, 20), { fill: brass, stroke: look.edge, width: 1.1 }).poly(slab(496, 496, 13), { fill: dark, stroke: look.edge, width: 1 }); g.line([[-228, -248], [228, -248]], { stroke: look.edge, thick: 5, alpha: 0.5 }); });
    pins(w, look, at, up, lit);
    // ---- the counter. Its lettering is printed on the case, and the threads hang in the air above it
    if (s.lit > 0.01) top([0, 86], () => g.type("pins moved", [-250, 14], 46, { fill: navy ? look.sky : look.edge, italic: true, anchor: "left", base: "alphabetic", alpha: s.lit }));
    if (u > 0.01 && s.lit > 0.01) arcs(w, look, at, near, k, u, s.lit);
    if (s.lit > 0.01) top([0, 86], () => { g.poly(slab(118, 64, 9).map(([x, y]) => [x + 196, y]), { fill: look.paper, stroke: look.edge, width: 1, alpha: s.lit }).type(String(count), [196, 19], 60, { fill: shade(look.coral, -0.12), base: "alphabetic", alpha: s.lit }); });
    // ---- the same fingerprint written down
    plane(w, [at[0], at[1] - D / 2, H / 2], [1, 0, 0], [0, 0, -1], () => { g.poly(slab(552, 82, 9), { fill: look.paper, stroke: look.edge, width: 1.1 }); for (let i = 0; i < 64; i++) g.type(digit(i), [-258 + (i & 31) * 16.65, i < 32 ? -17 : 20], 27, { fill: mix(look.edge, shade(look.coral, -0.12), changed(i)), font: '"Libre Franklin", sans-serif', weight: 600 }); });
  }), { layer: 1, nudge: -2000 });
}
/** One wheel with all 26 letters around it, sunk into the case. */
function wheel(w, look, at, i, li, lit) {
  const g = w.g, x = WIDE / 2, coral = look.coral, q = (deg, dx, r) => w.p(onWheel(at, i, deg, dx, r)), side = [...range(25, (n) => q(lerp(-LIP, LIP, n / 24), x))];
  g.poly(side, { fill: w.tone([1, 0, 0], coral), stroke: look.edge, width: 1 });
  for (let n = -8; n <= 5; n++) {
    const j = Math.round(li) + n, deg = READ + (j - li) * STEP, a = Math.max(-LIP, deg - STEP / 2), b = Math.min(LIP, deg + STEP / 2); if (b - a < 0.2 || deg < -50) continue;
    const m = rad((a + b) / 2), here = clamp(1 - Math.abs(deg - READ) / STEP), other = j === BASE[i] ? 0 : here * lit, c = w.tone([0, -Math.sin(m), Math.cos(m)], coral, 0.15);
    g.poly([q(a, -x), q(a, x), q(b, x), q(b, -x)], { fill: mix(shade(c, 0.16 * here), look.paper, other), stroke: shade(coral, -0.36), width: 0.9 });
    if (b - a > STEP * 0.8) plane(w, onWheel(at, i, deg), [1, 0, 0], [0, -Math.cos(rad(deg)), -Math.sin(rad(deg))], () => g.type(String.fromCharCode(97 + ((j % 26) + 26) % 26), [0, 11], 45, { fill: mix(mix(shade(coral, -0.34), look.paper, here), shade(coral, -0.12), other), base: "alphabetic", weight: 600 }));
  }
  g.line([range(13, (n) => q(lerp(-46, LIP, n / 12), -x)), range(13, (n) => q(lerp(-46, LIP, n / 12), x))], { stroke: look.edge, width: 1 });
}
/** The brass frame around the row that is read. */
function frame(w, look, at) {
  const g = w.g;   const e = STEP / 2 + 0.6, r = R + 5, bar = (deg) => [w.p(onWheel(at, 0, deg, -62, r)), w.p(onWheel(at, 4, deg, 62, r))], [p, o] = [bar(READ - e), bar(READ + e)], loop = [p[0], p[1], o[1], o[0], p[0]];
  g.line(loop, { stroke: look.edge, thick: 6.5, join: "round" }).line(loop, { stroke: look.brass, thick: 4.6 }).line([[p[0], p[1]], [o[0], o[1]]], { stroke: shade(look.brass, 0.6), thick: 1.2 });
}
/** 256 pins, row by row from the back. Each is a short brass rod that stands up or sits level with the bed. */
function pins(w, look, at, up, lit) {
  const g = w.g, r = 10.6, ry = r * w.eye[2], ring = (c, k = 1) => range(18, (i) => [c[0] + r * k * Math.cos((i / 18) * TAU), c[1] + ry * k * Math.sin((i / 18) * TAU)]), high = (i) => 2 + 28 * up[i];
  g.poly(range(256, (i) => ring(w.p(pinAt(at, i)), 1.22)), { fill: look.edge });
  g.with({ clip: [[-249, 249], [249, 249], [249, -249], [-249, -249]].map(([x, y]) => w.p([at[0] + x, at[1] + BED + y, H])) }, () => g.poly(range(256, (i) => { const a = w.p(pinAt(at, i)), L = high(i) * 0.75; return ring([a[0] + 3, a[1] + 2]).map(([x, y], k) => (k < 5 || k > 13 ? [x + L, y + L * 0.5] : [x, y])); }), { fill: look.shadow, alpha: 0.6 }));
  // rods of one color are drawn together, row by row. The color and the light on the top change in small steps, so nothing flips
  const pile = (m, key, i) => (m.get(key) ?? m.set(key, []).get(key)).push(i), step = (v, n) => Math.round(clamp(v) * n), tint = (n) => mix(look.brass, look.coral, n / 6);
  for (let row = 0; row < 16; row++) {
    const rods = new Map(), tops = new Map(), foot = (i) => w.p(pinAt(at, i)), head = (i) => w.p(pinAt(at, i, high(i)));
    for (let c = 0; c < 16; c++) { const i = row * 16 + c, n = step(lit[i], 6); pile(rods, n, i); pile(tops, n * 10 + step(up[i], 5), i); }
    for (const [n, list] of rods) {
      const c = tint(n), a = list.map(foot), b = list.map(head);
      g.poly(a.map((p, j) => [...ring(p).slice(0, 10), ...ring(b[j]).slice(9), ring(b[j])[0]]), { fill: shade(c, -0.2), stroke: look.edge, width: 1 });
      g.poly(a.map((p, j) => [[p[0] - r * 0.82, p[1] + ry * 0.5], [p[0] - r * 0.3, p[1] + ry * 0.9], [b[j][0] - r * 0.3, b[j][1] + ry * 0.9], [b[j][0] - r * 0.82, b[j][1] + ry * 0.5]]), { fill: shade(c, 0.26) });
    }
    for (const [key, list] of tops) g.poly(list.map((i) => ring(head(i))), { fill: shade(tint(Math.floor(key / 10)), lerp(-0.24, 0.14, (key % 10) / 5)), stroke: look.edge, width: 1 });
  }
}
/** The change on its way: from the turned wheel in round 1, then from every moved pin to the pins it moves. */
function arcs(w, look, at, name, k, u, on) {
  const g = w.g, first = k === 0, i = [...name].findIndex((c, n) => c !== MESSAGE[n]); if (i < 0 || k > 3) return;
  const from = first ? moved(MESSAGE, name, 1).map((j) => [onWheel(at, i, READ + STEP * 0.4), pinAt(at, j, 30)]) : threads(MESSAGE, name, k).map(([a, b]) => [pinAt(at, a, 26), pinAt(at, b, 26)]), grow = smooth(part(u, 0, 0.7)), fade = on * (1 - part(u, 0.93, 1));
  const lines = from.map(([a, b]) => { const L = Math.hypot(a[0] - b[0], a[1] - b[1]), h = first ? 26 + L * 0.3 : k === 1 ? 24 + L * 0.24 : 14 + L * 0.12; return upto(range(25, (n) => { const v = n / 24; return w.p([lerp(a[0], b[0], v), lerp(a[1], b[1], v), lerp(a[2], b[2], v) + 4 * h * v * (1 - v)]); }), grow); }), thick = first ? 5 : k === 1 ? 3.4 : 2.2;
  g.line(lines, { stroke: look.coral, thick: thick * 3.6, alpha: 0.16 * fade, blend: "screen" }).line(lines, { stroke: look.edge, thick: thick + 2 * g.px, alpha: 0.55 * fade }).line(lines, { stroke: mix(look.coral, look.flash, 0.3), thick, alpha: fade });
}
/** All the rounds on one sheet of paper: eight across, eight down, a dot for each pin that moved. */
function sheet(g, look, print, at0) {
  const C = 116, N = 8, row = C + 14, w = N * C + 96, h = N * row + 100;
  g.with({ at: at0, rot: -0.02 }, () => {
    const shape = slab(w, h, 5); g.poly(shape.map(([x, y]) => [x + 16, y + 20]), { fill: look.shadow, alpha: 0.38 }).poly(shape, { fill: look.paper, stroke: look.edge, width: 1.1 }).poly(slab(w - 30, h - 30, 2), { stroke: shade(look.paper, -0.28), thick: 1.4 });
    const dots = [[], []], at = (n) => [(n % N) * C - (N * C) / 2 + C / 2, Math.floor(n / N) * row - (N * row) / 2 + row / 2 - 4];
    for (let n = 0; n < 64; n++) {
      const [cx, cy] = at(n), a = clamp(print - n); g.rect(cx - 50, cy - 50, 100, 100, { fill: shade(look.paper, -0.08) }); if (a <= 0) continue;
      const list = moved("hello", "hallo", n + 1); for (const i of list) { const p = [cx - 45 + (i & 15) * 6, cy - 45 + (i >> 4) * 6]; dots[a < 1 ? 1 : 0].push([p, [p[0] + 0.01, p[1]]]); }
      g.type(String(n + 1), [cx - 49, cy + 65], 15, { fill: look.edge, anchor: "left", base: "alphabetic", italic: true, alpha: a }).type(String(list.length), [cx + 49, cy + 65], 15, { fill: shade(look.coral, -0.2), anchor: "right", base: "alphabetic", weight: 600, alpha: a });
    }
    dots.forEach((d, i) => d.length && g.line(d, { stroke: shade(look.coral, -0.08), thick: 5, alpha: i ? part(print % 1, 0, 1) : 1 }));
  });
}
