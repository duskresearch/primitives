// A board that adds. Two numbers stand on top as rows of switches, and the answer stands below.
// In between, every column has the same few gates: "both" makes the carry and "one" makes the digit. A second pair adds the carry that comes in.
// Each column sits one step lower than the column on its right, because it has to wait for the carry from there.
import { clamp, lerp, part, phase, polar, range, smooth } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { CELL, R, bit, strip, valueOf } from "./parts.mjs";
import { card as turning, midway } from "./_bit.mjs";

// The board is drawn in its own flat coordinates: x to the right, y down from the middle of the top row. Column 0 is the one on the right.
const X = (k) => 392 - CELL * k, B = 124, TOP = 186, DEEP = 11, CARD = 548;
/** How much lower each column sits than the one on its right. A phone gets its own longer steps, so that the board fills the screen. */
const step = (s, tall) => (tall ? lerp(0, 176, smooth(s.long)) : lerp(0, 34, smooth(s.fall))), lift = (s, tall) => (tall ? 84 * s.apart : 0), bottom = (d) => TOP + 7 * d + 258; // lift: a phone needs more room between the two numbers, for fingers. bottom: the middle of the answer
const ka = range(8, (k) => "a" + k), kb = range(8, (k) => "b" + k);
const put = (a, b) => Object.fromEntries(range(8).flatMap((k) => [[ka[k], (a >> k) & 1], [kb[k], (b >> k) & 1]]));
const blank = { look: { ink: "#000", edge: "#000" } };
/** The part of the page that holds these corners of the board: [x0, y0, x1, y1] */
const around = ([x0, y0, x1, y1], yaw = 0, pitch = 18) => { const w = space(blank, { yaw, pitch }), q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => w.p([x, 0, -y])), x = q.map((p) => p[0]), y = q.map((p) => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)]; };
const paint = (w, n, c) => shade(c, lerp(-0.34, 0.24, clamp((n[0] * w.light[0] + n[1] * w.light[1] + n[2] * w.light[2] + 0.35) / 1.35)));

// ---- The sum, one column at a time. Every value runs from 0 to 1, so a change can be watched on its way. wave: how many columns have finished. first: every column does its first pair at once.
function work(a, b, wave, first) {
  const cols = []; let out = 0;
  for (let k = 0; k < 8; k++) {
    const go = Math.max(first, part(wave, k, k + 0.45)), next = Math.max(first, part(wave, k + 0.3, k + 0.6)), wa = a[k] * part(go, 0, 0.55), wb = b[k] * part(go, 0, 0.55), p = a[k] * part(go, 0.5, 0.8), q = b[k] * part(go, 0.5, 0.8);
    const carry = out * part(wave, k - 0.35, k), both = Math.min(p, q), one = Math.abs(p - q), both2 = Math.min(one, carry) * next, sum = k ? Math.abs(one - carry) * next : one * next, any = k ? Math.max(both, both2) * next : both * next;
    cols.push({ wa, wb, both, one, carry, both2, sum, any }); out = any;
  }
  return { cols, last: out * part(wave, 7.65, 8) };
}
// On the first screen the second number counts up, and the sum keeps up with it. In the seventh line the 1 is taken away and added again, so that the carry can be watched.
const again = (t) => { const T = t % 10; return { on: 1 - smooth(part(T, 2, 2.4)) + smooth(part(T, 3, 3.5)), wave: T < 3 ? lerp(9, 7.9, part(T, 2.4, 2.9)) : clamp((T - 3.6) * 2.2, 0, 9) }; };
const EVERY = 2.4, counting = (t, k) => { const n = Math.floor(t / EVERY), u = smooth(part(t - n * EVERY, 1.2, 2.2)); return lerp(((75 + n) >> k) & 1, ((76 + n) >> k) & 1, u); };

const SHAPE = { both: [[13, -13], [13, 13], [-13, 13], [-13, -13]].flatMap(([x, y], i, l) => { const c = [x * 0.62, y * 0.62], a = i * 90 - 90; return range(6, (j) => polar(5, ((a + j * 18) * Math.PI) / 180, c)); }), one: range(40, (i) => polar(14.5, (i / 40) * Math.PI * 2)), any: range(6, (i) => polar(16, (i / 6) * Math.PI * 2)) };
/** A wire on the board: dark while off, bright as far along as `on` */
function wire(g, look, way, on, hot, thick = 4.4) {
  const pts = way.filter((p, i) => !i || Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) > 0.5), off = mix(look.pine, look.ground, 0.17), L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), cut = [pts[0]]; let want = L.reduce((a, b) => a + b, 0) * clamp(on);
  g.cord(pts, thick, off, { light: 0.16, cap: "round" }); if (on < 0.01) return;
  for (let i = 0; i < L.length && want > 0; i++) { const u = clamp(want / (L[i] || 1)); cut.push([lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]); want -= L[i]; }
  g.cord(cut, thick, hot ? look.signal : look.amber, { light: 0.42, cap: "round" });
}
/** Columns wait behind the second row of switches and slide down from under it. Returns where height y of column k is when it has come out by `seen`. */
const slide = (k, d, seen) => { const back = (1 - smooth(seen)) * (TOP + k * d + 48); return (y) => Math.max(y - back, Math.min(y, B)); };
/** One column of wires and gates, seen as it is wired: down is toward the answer, left is toward the next column. big: 0 to 1, thicker wires and larger gates for the small board on a phone */
function column(w, look, k, d, v, seen, foot, loose, up0, big = 0) {
  const { g } = w, x0 = X(k), y0 = TOP + k * d, half = k === 0, down = slide(k, d, seen), at = (x, y) => [x0 + x, y === low ? lerp(B, foot - 50, smooth(seen)) : down(y0 + y)], low = foot - y0 - 50, S = 1 + 0.22 * big, gates = half ? [["both", -36, 66, v.both], ["one", 20, 66, v.one]] : [["both", -36, 66, v.both], ["one", 20, 66, v.one], ["both", -6, 112, v.both2], ["any", -40 - 4 * big, 112, v.any], ["one", 28, 152, v.sum]];
  w.decal([0, DEEP, 0], [1, 0, 0], [0, 0, -1], () => {
    const go = (on, hot, ...pts) => wire(g, look, pts.map((p) => at(...p)), on, hot, (hot ? 5.2 : 4.4) * (1 + 0.5 * big)), dot = (x, y, on, hot) => g.circle(at(x, y), 4.2 * S, { fill: mix(mix(look.pine, look.ground, 0.17), hot ? look.signal : look.amber, on), stroke: look.edge, width: 0.8 }), up = -k * d - 74;
    go(part(v.wa, 0, 0.5), false, [-27, -up0 - y0], [-27, 10.5]); go(part(v.wa, 0.5, 1), false, [-27, 25.5], [-27, 66]); go(v.wb, false, [29, up], [29, 66]); // where two wires cross, the lower one is broken
    go(v.wb, false, [29, 18], [-45, 18], [-45, 66]); go(v.wa, false, [-27, 38], [11, 38], [11, 66]); dot(29, 18, v.wb); dot(-27, 38, v.wa);
    if (half) { if (loose) go(v.both, true, [-36, 66], [-36, 119], [-56, 119]); go(v.sum, false, [20, 66], [20, 178], [0, 178], [0, low]); return; }
    go(v.both, true, [-36, 66], [-36, 112]); go(v.one, false, [20, 66], [20, 111]); go(v.one, false, [20, 126.5], [20, 152]); go(v.one, false, [20, 105], [-6, 105]); dot(20, 105, v.one);
    // the last bit of the carry wire reaches out once the column is in place
    go(v.carry, true, ...(seen < 1 ? [[lerp(38, 56, part(seen, 0.7, 1)), 119]] : [...(k > 1 ? [[72, 119 - d]] : [[76, 66 - d], [76, 119 - d]]), [56, 119 - d], [56, 119]]), [-6, 119]); go(part(v.carry, 0.5, 1), true, [38, 119], [38, 152]); dot(38, 119, part(v.carry, 0.5, 0.6), true);
    go(v.both2, true, [-6, 112], [-40, 112]); if (loose) go(v.any, true, [-40, 119], [-72, 119]); go(v.sum, false, [28, 152], [28, 178], [0, 178], [0, low]);
  }, { nudge: 900 - w.depth([0, DEEP, 0]) });
  for (const [name, x, y, on] of gates) {
    const c = mix(look.pine, look.amber, smooth(part(on, 0.4, 0.6))), q = [x0 + x, DEEP, -down(y0 + y)], face = paint(w, [0, -1, 0], c), size = 10.6 / g.px;
    w.extrude({ shape: big ? SHAPE[name].map(([a, b]) => [a * S, b * S]) : SHAPE[name], h: 11, at: q, turn: [["x", 90]], color: c, top: face, smooth: name === "one", depth: 800 - k * 0.1 - y * 0.001, width: size > 26 ? 1.4 : 0.9 });
    if (size > 5) w.decal([q[0], 0, q[2]], [1, 0, 0], [0, 0, -1], () => g.type(name, [0, 0.6], 10.6, { fill: mix(look.cream, shade(look.amber, -0.75), part(on, 0.4, 0.6)), alpha: part(size, 5, 9), weight: 600 }), { nudge: 700 - w.depth([q[0], 0, q[2]]) });
  }
}

const D = 34, F = bottom(0), LONG = 0.66, T0 = step({ long: 0 }, true), T1 = step({ long: LONG }, true), T = step({ long: 1 }, true), LAST = step({ long: 0.33 }, true), V = -24, P = 22;
const wide = (y, low = 146) => around([-598, -148, 640, y + low]), high = (y, ...v) => around([-578, -84, 476, y + 212], ...v), plum = { board: 0, cards: 0 }, done = { wired: 8, wave: 9, chip: 0 };
const whole = { frame: wide(F), tall: high(bottom(T1)), tallRoom: [0.01, 0.1, 0.99, 0.835] };
export default {
  ask: "How can switches add two numbers?",
  live: true, still: 0, thumb: 4,
  opening: { yaw: 0, pitch: 18, ...put(107, 75), wave: 0, first: 0, wired: 0, fall: 0, long: LONG, board: 1, cards: 1, chip: 0, run: 0, again: 0, apart: 0 },
  frame: whole.frame, tall: whole.tall,
  title: { set: { yaw: V, pitch: P, ...done, first: 1, fall: 1, long: 1, run: 1 }, frame: around([-586, -82, 634, bottom(D) + 82], V, P), room: [0.3, 0.1, 0.965, 0.945], tall: high(bottom(T), V, P), tallRoom: [0.03, 0.09, 0.97, 0.775] },
  beats: [
    { say: "The top two rows of switches stand for 107 and 75 in binary, where on is 1 and off is 0. The bottom row has to show what they make together.", at: "bl", ...whole },
    { say: "Start on the right, as you would on paper. Both switches are on, and one and one make two. But one switch can't show a 2.", at: "r", flood: "plum", set: { ...plum, long: 0 }, frame: around([X(0) - 80, -66, X(0) + 70, B + 66]), tall: around([X(0) - 74, -70, X(0) + 66, B + 90]) },
    { say: "The answer gets a 0, and a 1 is carried to the next column. You do the same when 5 and 5 make 10.", at: "r", flood: "plum", set: { ...plum, long: 0, wired: 1, wave: 1, chip: 1 }, frame: around([X(1) - 70, B - 66, X(0) + 70, F + 66]), tall: around([X(1) - 100, B - 80, X(0) + 74, bottom(T0) + 66]) },
    { say: "Two gates do it. The one marked “both” is on when both switches are on, and it sends the carry. The one marked “one” is on when only one of them is, and it gives the digit.", at: "l", flood: "plum", set: { ...plum, long: 0, wired: 1, wave: 1, chip: 1 }, room: [0.385, 0.12, 0.97, 0.98], frame: around([X(0) - 98, B + 22, X(0) + 46, TOP + 150]), tall: around([X(0) - 98, TOP - 20, X(0) + 40, TOP + 170]) },
    { say: "The next column gets that carry, so it has three to add. It uses the pair twice: first for its own two switches, then for the carry. “Any” passes on a carry from either pair.", at: "l", flood: "plum", set: { ...plum, long: 0, wired: 2, wave: 2 }, room: [0.385, 0.12, 0.99, 1], frame: around([X(1) - 66, B + 24, X(1) + 100, TOP + 193]), tall: around([X(1) - 64, TOP + T0 - 26, X(1) + 62, TOP + T0 + 200]) },
    { say: "The other columns are wired the same way, and each waits for the carry from its right. Together the eight of them make 182.", at: "bl", set: { ...done }, ...whole },
    { say: "Add 1 to 127, and a carry runs down the whole row.", size: "l", at: "l", set: { ...put(127, 1), ...done, first: 1, fall: 1, long: 1, yaw: V, pitch: P, again: 1 }, frame: around([-586, -82, 634, bottom(D) + 82], V, P), tall: high(bottom(T), V, P), room: [0.37, 0.115, 0.972, 0.955], tallRoom: [0.03, 0.1, 0.97, 0.83] },
    { say: "If both are on, carry a 1. If only one is on, write a 1. A gate can follow a rule that small, and eight columns in a row do the whole sum.", at: "l", flood: "plum", set: { ...plum, ...done, first: 1, fall: 1, long: 0.33, yaw: -14 }, frame: around([X(8) - 58, TOP + 7 * D + 10, X(6) + 56, bottom(D) + 58], -14), room: [0.4, 0.09, 1.02, 1.03], tall: around([X(8) - 56, bottom(LAST) - 262, X(6) + 40, bottom(LAST) + 60], -14), tallRoom: [0, 0.14, 1, 0.87] },
  ],
  play: { say: "Pull the notches. Make a sum that turns on the ninth switch, at the bottom left.", at: "bl", set: { ...put(107, 75), ...done, first: 1, fall: 0.45, long: LONG, apart: 1, board: 1, cards: 1, yaw: 0, pitch: 18 }, frame: wide(bottom(step({ fall: 0.45 }, false)), 110), tall: around([-578, -168, 476, bottom(T1) + 212]), tallRoom: [0.01, 0.09, 0.99, 0.795] },
  buttons: [{ name: "go", label: "127 + 1", from: 9, lasts: 6, says: "The carry ran through seven columns, from right to left. The answer is 128.", set: { ...put(127, 1) } }],
  handles: [ka, kb].flatMap((keys, row) => range(8, (i) => 7 - i).map((k) => {
    const mid = (s, env, dy = 0) => space(blank, { yaw: s.yaw, pitch: s.pitch }).p([X(k), -DEEP, (row ? -B : lift(s, env.tall)) - dy]);
    return { key: keys[k], min: 0, max: 1, step: 1, glide: true, from: 9, label: `${row ? "Second" : "First"} number, the switch that counts as ${2 ** k}`, at: (s, env) => mid(s, env, Math.cos(Math.PI * s[keys[k]]) * R * 0.8), drag: (p, s, env) => part(0.5 - (p[1] - mid(s, env)[1]) / (1.6 * R), 0.3, 0.7) };
  })),
  draw(g, s, env) {
    const { look, tall, t = 0 } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), d = step(s, tall), foot = bottom(d), up = lift(s, tall), run = part(s.run, 0.6, 1), go = env.since.go ?? Infinity;
    const a = range(8, (k) => s[ka[k]]), rerun = part(s.again, 0.6, 1), over = again(t), b = range(8, (k) => (k || !rerun ? lerp(s[kb[k]], counting(t, k), run) : lerp(s.b0, over.on, rerun))), wave = go < 6 ? (go < 0.6 ? 9 * (1 - go / 0.6) : clamp((go - 1.1) * 2, 0, 9)) : rerun ? Math.max(over.wave, 9 * (1 - rerun)) : s.wave, { cols, last } = work(a, b, wave, s.first);
    const x0 = X(8) - (tall ? 74 : 82), x1 = tall ? X(0) + 80 : CARD + 86, y0 = -82 - up, y1 = foot + (tall ? 206 : 82), m = (x0 + x1) / 2;
    if (s.board > 0.01) {
      const solid = part(s.board, 0, 0.3), alpha = solid < 1 ? solid : undefined, c = w.p([m, 40, -y1]);
      w.paint([m, 0, 0], () => g.shadow([c[0] + 24, c[1] + 6], (x1 - x0) * 0.55, 90, 0.5 * solid), { layer: -2 });
      w.box({ at: [m, DEEP + 24, -y1], size: [x1 - x0, 48, y1 - y0], color: look.plum, depth: 2000, alpha, width: 1.4 });
      w.decal([0, DEEP, 0], [1, 0, 0], [0, 0, -1], () => g.rect(x0, y0, x1 - x0, y1 - y0, { fill: look.plum, stroke: look.edge, width: 1.4, alpha }).rect(x0 + 10, y0 + 10, x1 - x0 - 20, y1 - y0 - 20, { stroke: shade(look.plum, 0.3), width: 1, r: 8, alpha }), { nudge: 1900 - w.depth([0, DEEP, 0]) });
    }
    const big = tall ? smooth(part(s.long, 0.35, LONG)) : 0; range(8, (k) => { const seen = clamp(s.wired - k); if (seen > 0) column(w, look, k, d, cols[k], seen, foot, k < 7 && s.wired - k < 2, up, big); });
    const end = clamp(s.wired - 7), fall = slide(7, d, end); if (end > 0) w.decal([0, DEEP, 0], [1, 0, 0], [0, 0, -1], () => wire(g, look, [[X(7) - 40, fall(TOP + 7 * d + 119)], [X(8), fall(TOP + 7 * d + 119)], [X(8), lerp(B, foot - 50, smooth(end))]], last, true, 5.2 * (1 + 0.5 * big)), { nudge: 901 - w.depth([0, DEEP, 0]) });
    const row = (y, bits, x, depth) => strip(w, look, { at: [x, 0, -y], bits, depth }), sums = [last, ...range(8, (i) => cols[7 - i].sum)].map((v) => smooth(part(v, 0.35, 1)));
    row(-up, [...a].reverse(), 0, 520); row(B, [...b].reverse(), 0, 510); strip(w, look, { at: [-CELL / 2, 0, -foot], bits: sums, depth: 500, mark: s.first > 0.99 ? 1 : 0 });
    if (s.first <= 0.99) sums.forEach((on, i) => { const mark = Math.max(s.first, i ? part(s.wave, 8.3 - i, 8.6 - i) : part(s.wave, 7.6, 8)); if (mark > 0.01) bit(w, look, { at: [X(8 - i), 0, -foot], on, mark, depth: 499.8 }); });
    // the carried 1 comes out with the first column. Then it runs on into the second, under the gate that adds it
    if (s.chip > 0 && s.wired < 2) { const u = smooth(part(s.wired, 1.25, 1.9)); bit(w, look, { at: [X(0) - 74 - 10 * u, DEEP - 10, -lerp(slide(0, d, clamp(s.wired))(TOP + 119), TOP + d + 152, u)], r: 21 - 12 * u, on: cols[0].any, hot: true, depth: 850 }); }
    // the number cards turn over when their row changes, and turn edge on and away for the close-ups. The sum shows its blank side until every switch has settled
    const open = phase(s.cards, 0.5, 1), rest = 2 * Math.max(...a.map((v) => Math.min(v, 1 - v)), ...b.map((v) => Math.min(v, 1 - v))), total = (go < 1 ? 1 - part(go, 0, 0.35) : part(wave, 8, 8.8)) * (1 - part(rest, 0, 0.3));
    const card = (x, y, W, text, type, u) => turning(w, look, { at: [x, 0, -y], size: [W, 108], text, type, h: 20, depth: 505, u, open });
    if (open > 0) {
      for (const [y, list, sign] of [[-up, a, ""], [B, b, "+"]]) card(tall ? X(8) + 1 : CARD, y, tall ? 104 : 136, sign + (tall ? "" : " ") + valueOf([...list].reverse()), tall ? 44 : 49, midway(list));
      card(tall ? X(4) : CARD, foot + (tall ? 128 : 0), tall ? 9 * CELL + 24 : 136, total > 0.5 ? "= " + valueOf(sums) : "", tall ? 92 : 49, total);
    }
    w.done();
  },
  notes: {
    answer: "Line up two numbers written with switches and work from the right. In each column one gate checks whether both switches are on, and that makes the carry. Another checks whether only one is on, and that makes the digit. A second pair adds the carry from the column before. Every column does the same. A circuit that does this is called an adder.",
    meet: [
      ["Adding on paper", "You already do this. In 38 + 47, the 8 and the 7 make 15, so you write 5 and carry 1. Only the size of the digits is different."],
      ["Taking away", "A computer has no need for a second machine. It flips every switch of the second number, adds 1, and sends it through the same gates."],
      ["Inside a chip", "A computer adds all the time, from the score in a game to finding the place of each letter on the screen."],
    ],
    number: ["64", "How many columns the adders in most phones and laptops have. Extra gates work out the carries ahead of time, so the last column doesn't have to wait for all the others."],
    wrong: ["A computer remembers that 1 + 1 = 2.", "Its adder works out every sum again from the start, even that one. The gates answer in less than a billionth of a second, so nobody notices."],
    about: { name: "Adder", wiki: "https://en.wikipedia.org/wiki/Adder_(electronics)" }, see: ["computing/logic-gate", "computing/bit", "electricity/transistor"],
  },
};
