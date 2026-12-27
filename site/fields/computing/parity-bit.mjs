// Nine bits stand in a ring, and a thread runs around it. At a one the thread crosses between the outside and the inside, at a zero it keeps its side.
// An even number of ones brings it back to the side where it began, so its two ends meet. Flip any one bit and they miss.
// Angles run clockwise from the top, where the thread starts and ends. The ring faces the reader, in the x-z plane.
import { clamp, lerp, part, phase, rad, range, smooth, upto } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { CELL, THICK, bit, bitsOf, charOf, parity } from "./parts.mjs";

const C = bitsOf(67), SENT = [...C, parity(C)], U = bitsOf(85), KEYS = range(9, (i) => "b" + i);
const RING = 166, HALF = 61, SIDE = 39, STEP = 40, mid = (i) => STEP * (i + 0.5); // radius of the ring of bits, half the width of the board, how far the thread lies to either side
const set = (bits, more = {}) => ({ ...Object.fromEntries(KEYS.map((k, i) => [k, bits[i] ?? 0])), ...more });
const flip = (...list) => SENT.map((b, i) => (list.includes(i) ? 1 - b : b));
const on = (deg, r, y = 0) => [r * Math.sin(rad(deg)), y, r * Math.cos(rad(deg))];
const settle = (b) => phase(b, 0.3, 0.7); // a bit left near the middle of its turn falls to one side
const view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: env?.tall ? s.ty : s.yaw, pitch: 18 }); // a phone turns the ring a little, so that it can be drawn larger
const RINGS = { frame: [-236, -248, 472, 484], tall: [-214, -240, 428, 480], tallRoom: [0, 0.08, 1, 0.82] };

export default {
  ask: "How can one extra bit catch a mistake?",
  opening: set(SENT, { yaw: 0, ty: -28, chk: 0, thread: 0, tally: 0, harm: 0 }),
  frame: RINGS.frame, tall: RINGS.tall,
  title: { set: set([...U, parity(U)], { yaw: -31, ty: -31, chk: 1, thread: 1 }), frame: [-196, -246, 430, 508], tall: [-190, -250, 400, 500], room: [0.31, 0.07, 1.02, 1.01], tallRoom: [0.05, 0.09, 1.06, 0.68] },
  beats: [
    { say: "Here a letter travels as eight bits, bright for one and dark for zero. Read clockwise from the top, this pattern stands for C.", at: "l", ...RINGS, set: {} },
    { say: "A crackle on the line turns one bit over. Now the pattern stands for G, and nothing about it looks wrong.", at: "l", set: set(flip(5), { harm: 1, ty: 0 }), frame: [-232, -78, 330, 322], tall: [-240, -100, 330, 370] },
    { say: "The sender counts the ones first. Three is odd, so one more bit goes in, turned on, to make four. This parity bit keeps the count even in every letter.", at: "l", set: { chk: 1, tally: 1 }, frame: [-285, -270, 570, 540], tall: [-252, -270, 474, 540], tallRoom: [0, 0.07, 1, 0.8] },
    { say: "A thread can do the counting. It starts on the outside. At a one it crosses to the other side, and at a zero it goes straight on.", at: "r", set: { chk: 1, thread: 0.36, ty: 0 }, frame: [-92, -236, 322, 330], tall: [-20, -245, 262, 330] },
    { say: "Four ones make four crossings. An even number brings the thread back to the outside, where it began, and the loop closes.", at: "r", ...RINGS, set: { chk: 1, thread: 1, yaw: -26 } },
    { say: "On the way, one bit is turned over. From there on, the thread runs on the other side.", at: "r", ...RINGS, set: set(flip(5), { chk: 1, thread: 1, harm: 1 }) },
    { say: "The two ends miss, so the receiver knows something changed.", size: "l", at: "l", set: set(flip(5), { chk: 1, thread: 1, harm: 1, ty: 0 }), frame: [-250, -240, 356, 262], tall: [-122, -245, 244, 270] },
    { say: "Any bit does it, turned either way, because one crossing more or one fewer always moves the end. The thread can't say which bit it was, so the receiver asks for the letter again.", at: "l", ...RINGS, set: set(flip(6), { chk: 1, thread: 1, harm: 1 }) },
    { say: "Two mistakes cancel out, so a Q gets through as if nothing had happened. A single mistake never can, because it always turns an even count odd.", at: "l", ...RINGS, set: set(flip(3, 6), { chk: 1, thread: 1, harm: 1, yaw: -26 }) },
  ],
  play: { ...RINGS, say: "Turn the bits over by their notches. Try to change C into another letter and still close the loop.", at: "l", set: set(SENT, { chk: 1, thread: 1, harm: 1 }) },
  handles: KEYS.map((key, i) => ({ key, min: 0, max: 1, step: 1, glide: true, label: i > 7 ? "The parity bit" : `Bit ${i + 1} of the letter`, value: (s) => told(s, i), from: 10, at: (s, env) => notch(s, env, i, s[key]), drag: (p, s, env) => { const a = notch(s, env, i, 0), b = notch(s, env, i, 1); return (p[1] - a[1]) / (b[1] - a[1]); } })),
  thumb: 5, strip: [2, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, w = view(s, env, g), got = KEYS.map((k) => settle(s[k])), D = 10;
    const hot = got.map((b, i) => s.harm > 0.5 && Math.abs(b - SENT[i]) > 0.5), slide = 1 - phase(s.chk, 0, 0.72), off = [-150 * slide, 0, 190 * slide], seen = part(s.chk, 0, 0.3);
    board(w, look, 0, 8, look.cream, D); if (seen > 0) board(w, look, 8, 9, look.blue, D, off, seen);
    range(9, (i) => { const a = on(mid(i), RING), at = i > 7 ? a.map((v, k) => v + off[k]) : a; bit(w, look, { at, on: i > 7 ? got[i] * phase(s.chk, 0.76, 1) : got[i], hot: hot[i], depth: D - 0.1, alpha: i > 7 ? seen : undefined }); });
    // the letter this pattern stands for, printed in the middle
    // It turns over together with the bit that changes it, and is seen edge on when the old letter gives way to the new one.
    const face = Math.min(...got.slice(0, 8).map((b) => Math.abs(Math.cos(Math.PI * b))));
    if (face > 0.01) w.decal([0, 0, 0], [1, 0, 0], [0, 0, -1], () => g.with({ scale: [1, face] }, () => { const l = letterOf(got); g.type(l, l === "Q" ? [-9, 0] : [0, 9], l === "Q" ? 150 : 164, { fill: look.ink }); }), { nudge: 40 }); // the tail of a Q needs room
    // the thread, with a copper end at each side of the top
    if (s.thread > 0) w.paint([0, 0, 0], () => {
      const T = thread(got), line = upto(T.pts.map(w.p), s.thread), thick = 14, color = mix(look.blue, look.cream, 0.1); if (line.length < 2) return;
      g.line(line.map(([x, y]) => [x + 4, y + 8]), { stroke: look.shadow, thick, alpha: 0.32 }).cord(line, thick, color, { twist: 14, light: 0, cap: "round" });
      g.line(line.map((p, i) => { const a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, line.length - 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(a[1] - b[1]) / L, (b[0] - a[0]) / L], k = -(n[0] * 0.5 + n[1] * 0.87) * thick * 0.27; return [p[0] + n[0] * k, p[1] + n[1] * k]; }), { stroke: look.cream, thick: 2.1, alpha: 0.42 });
      const whole = s.thread >= 0.999, meet = whole ? phase(T.side, 0.9, 1) : 0, a = line[0], b = line.at(-1);
      const bead = (q) => g.circle([q[0] + 3, q[1] + 6], 12.5, { fill: look.shadow, alpha: 0.3 }).circle(q, 12.5, { fill: g.radial(q, 13.5, [[0, shade(look.copper, 0.5)], [0.6, look.copper], [1, shade(look.copper, -0.3)]], [q[0] - 4, q[1] - 5]), stroke: look.edge, width: 1.1 });
      bead(a); bead(b);
      if (meet > 0) g.with({ alpha: meet }, () => g.line([a, b], { stroke: look.edge, thick: 13 + 2 * g.px }).line([a, b], { stroke: look.copper, thick: 13 }).line([[a[0] - 1, a[1] - 3], [b[0] + 1, b[1] - 3]], { stroke: shade(look.copper, 0.55), thick: 2.4 }));
    }, { nudge: -9000 });
    // the count of ones, outside the ring
    if (s.tally > 0) { let k = 0; for (let i = 0; i < 9; i++) { if (SENT[i] < 0.5) continue; k++; const a = phase(s.tally, 0.36 + k * 0.12, 0.48 + k * 0.12) * (i > 7 ? phase(s.chk, 0.85, 1) : 1), q = w.p(on(mid(i), RING + HALF + 30)); g.type(String(k), [q[0], q[1] + 3], 46, { fill: look.ink, alpha: a }); } }
    w.done();
  },
  notes: {
    answer: "The sender counts the ones in the message and adds one extra bit, the parity bit, so that the total is always even. If any single bit flips on the way, the count goes up or down by one and becomes odd. The receiver counts again, sees an odd number and asks for the message again.",
    meet: [["Barcodes", "The last digit is worked out from all the others, so a scanner can tell when it has misread one."], ["Stairs with two light switches", "The lamp shows whether the number of switches turned over is odd or even. Flip either one and the lamp changes."], ["Memory in servers", "Large computers store check bits beside every number. With several of them, the memory can find the flipped bit and turn it back."], ["Early computers", "Seven bits are enough for a letter, a digit or a comma, so the eighth was often used for parity."]],
    number: ["1 in 2", "The chance that a badly scrambled message still passes one parity bit by luck. With 32 check bits, that falls to about 1 in 4 billion."],
    wrong: ["The parity bit repairs the message.", "One bit can only say that something changed. To find the mistake you need more check bits, such as one for every row and every column of a grid."],
    about: { name: "Parity bit", wiki: "https://en.wikipedia.org/wiki/Parity_bit" }, see: ["computing/bit", "computing/packet", "internet/packets"],
  },
};
/** A piece of the ring from cell a to cell b, with a round window for every bit. */
function board(w, look, a, b, color, D, off = [0, 0, 0], alpha = 1) {
  const { g } = w, gap = 0.5, n = (b - a) * 14, a0 = a * STEP + gap, a1 = b * STEP - gap, flat = (deg, r) => { const [x, , z] = on(deg, r); return [x, z]; }, along = range(n + 1, (i) => lerp(a0, a1, i / n));
  const shape = [...along.map((d) => flat(d, RING + HALF)), ...along.map((d) => flat(d, RING - HALF)).reverse()], holes = range(b - a, (i) => { const c = flat(mid(a + i), RING); return range(44, (k) => [c[0] + CELL * 0.452 * Math.cos((k / 44) * Math.PI * 2), c[1] + CELL * 0.452 * Math.sin((k / 44) * Math.PI * 2)]); });
  const under = (d) => lerp(a * STEP, b * STEP, (d - a0) / (a1 - a0)), lit = shade(color, lerp(-0.34, 0.24, clamp((-w.light[1] + 0.35) / 1.35))), put = (x, y, z) => [x + off[0], y, z + off[2]];
  w.paint([0, 0, 0], () => g.poly([...along.map((d) => flat(under(d), RING + HALF)), ...along.map((d) => flat(under(d), RING - HALF)).reverse()].map(([x, z]) => { const q = w.p(put(x, 0, z)); return [q[0] + 9, q[1] + 17]; }), { fill: look.shadow, alpha: 0.2 * alpha }), { nudge: D + 1.5 });
  w.extrude({ shape, holes, h: THICK, at: put(0, THICK / 2, 0), turn: [["x", 90]], color, top: lit, smooth: true, depth: D + 0.5, alpha });
  w.decal(put(0, -THICK / 2 - 0.1, 0), [1, 0, 0], [0, 0, -1], () => g.with({ alpha }, () => {
    for (let i = a; i < b; i++) { const c = flat(mid(i), RING); g.arc([c[0], -c[1]], CELL * 0.466, 0.3, 2.6, { stroke: shade(color, 0.7), width: 1.1 }); }
    for (let i = a; i <= b; i++) for (const r of [RING - HALF + 10, RING + HALF - 10]) { if (i % 9 === 0) continue; const d = clamp(i * STEP, a0 + 3.2, a1 - 3.2), c = flat(d, r); g.circle([c[0], -c[1]], 3.4, { fill: look.copper, stroke: look.edge, width: 0.8 }); }
  }), { nudge: D + 0.4 });
}
/** Where the thread lies: its path in space, and the side it ends on (1 outside, -1 inside). A bit part way through its turn leads it part way across.
 *  It crosses over the near half of a disc, before the numeral, so that every 1 can still be read. */
function thread(bits) {
  const ease = 4.1, moves = []; let side = 1; bits.forEach((b, i) => { const to = side * (1 - 2 * b); moves.push([i ? i - 0.22 : 0.1, i + 0.54, to - side]); side = to; });
  const at = range(289, (k) => lerp(ease, 360 - ease, k / 288)), relax = (list) => list.map((_, k) => { let sum = 0; for (let j = -6; j <= 6; j++) sum += list[clamp(k + j, 0, 288)]; return sum / 13; }); // a stiff cord takes its corners wide
  const lie = relax(relax(at.map((d) => moves.reduce((v, [a, b, by]) => v + by * smooth(part(d / STEP, a, b)), 1)))); return { pts: at.map((d, k) => on(d, RING + SIDE * lie[k], -17)), side };
}
/** The letter these bits stand for, or a question mark if they stand for none. */
function letterOf(bits) { const c = charOf(bits.slice(0, 8)), n = c.charCodeAt(0); return n > 32 && n < 127 ? c : "?"; }
/** What bit i does, for somebody who can't see the ring. */
function told(s, i) { const bits = KEYS.map((k) => Math.round(s[k])), n = bits.reduce((a, b) => a + b, 0), c = letterOf(bits); return `${bits[i]}. ${c === "?" ? "No letter" : "The letter is " + c}, with ${n} ones, so the loop is ${n % 2 ? "open" : "closed"}`; }
/** The notch of bit i on the page: up when the bit is on, down when it is off. */
function notch(s, env, i, b) { const [x, , z] = on(mid(i), RING); return view(s, env).p([x, -16, z + lerp(-40, 40, b)]); }
