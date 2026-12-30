import { TAU, add, clamp, dist, lerp, mod, part, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { cast, note, pin, string } from "./parts.mjs";
import { clock, note as hertz, voices } from "./_sound.mjs";

// Two strings cross at right angles over a sheet of paper. A bead with a pen rides where they cross.
// q counts swings of the red string. The blue one swings R times as fast.
const A = 122, RAIL = 66, WEB = 12;
const size = (tall) => (tall ? [470, 860] : [920, 600]);
const EASY = [[1, 1], [6, 5], [5, 4], [4, 3], [7, 5], [3, 2], [8, 5], [5, 3], [7, 4], [2, 1]];
/** Holds the ratio on a simple one when it is very close, as a tuner would, and lets go of it little by little. fit: the pair it rests on. held: 1 on it, 0 away from it. */
const settle = (r) => { const e = EASY.reduce((m, q) => (Math.abs(r - q[0] / q[1]) < Math.abs(r - m[0] / m[1]) ? q : m)), c = e[0] / e[1], d = r - c, k = clamp((Math.abs(d) - 0.012) / 0.012); return { near: e, fit: k ? null : e, R: k < 1 ? c + Math.sign(d) * 0.024 * k ** 1.6 : r, held: 1 - smooth(clamp(k * 3)) }; };
/** Swings of the red string so far. A line that closes goes round for ever. One that does not is drawn there and back, so the bead stays on it. */
const swings = (u, { near: [, b], held }) => 0.25 + lerp(Math.min(u % (2 * WEB), 2 * WEB - (u % (2 * WEB))), u % (b * Math.floor(WEB / b)), held);
/** Where the two strings cross after q swings of red. Each string bends as half a wave, so it moves less away from its middle. */
const cross = (q, R, [W, H], ph = 0, a = A) => { const u = a * Math.sin(TAU * q), v = -a * Math.sin(TAU * R * q + ph); let x = u, y = v; for (let i = 0; i < 7; i++) [x, y] = [u * Math.cos((Math.PI * y) / H), v * Math.cos((Math.PI * x) / W)]; return [x, y]; };
const PAIRS = [[16, 15, "C♯"], [9, 8, "D"], [6, 5, "D♯"], [5, 4, "E"], [4, 3, "F"], [45, 32, "F♯"], [3, 2, "G"], [8, 5, "G♯"], [5, 3, "A"], [16, 9, "A♯"], [15, 8, "B"], [2, 1, "C"]];
/** The sheet of twelve cards lies to the right of the frame, and the ribbons of air run below it. */
const SHEET = (tall) => (tall ? 830 : 1470), AIR = (tall) => (tall ? 1260 : 860), card = (i, tall) => { const n = tall ? 3 : 4, w = 250, h = 292; return [SHEET(tall) + ((i % n) - (n - 1) / 2) * w, (Math.floor(i / n) - (12 / n - 1) / 2) * h]; };
/** The card whose pair is heard now, and for how long. Up close (duo) it is only B and C, the last two. on: 0 to 1, how far that card is lifted. */
const turnOf = (t, duo) => { const long = duo > 0.5 ? 3.4 : 2.4, ids = duo > 0.5 ? [10, 11] : range(12), c = (t + 15.9) / long, u = (c - Math.floor(c)) * long; return { id: ids[mod(Math.floor(c), ids.length)], q: (duo > 0.5 ? 1.1 : 1.8) * Math.max(0, u - 0.12), on: phase(u, 0, 0.25) * (1 - phase(u, long - 0.3, long)) * quiet(duo) }; };
/** 0 halfway between two scenes, 1 in either of them. */
const quiet = (k) => smooth(clamp(Math.abs(k - 0.5) * 4));
/** The two ribbons run in turns: how far ribbon i has come, and how loud it is heard. */
const tape = (t, i) => { const c = (t + 1.6) / 6.4, u = part(c - Math.floor(c), i / 2, i / 2 + 0.5); return { run: 120 * (Math.floor(c) + phase(u, 0.02, 0.98)), loud: phase(u, 0.02, 0.14) * (1 - phase(u, 0.86, 0.98)) }; };
const lever = (s, tall) => { const [W] = size(tall), p = [W / 2 + 36, 0], a = rad(lerp(62, -62, s.ratio - 1)); return { p, a, tip: polar(118, a, p) }; };

export default {
  ask: "Why do some pairs of notes sound settled together?",
  live: true, still: 0.02, thumb: 0, strip: [1, 2, 4, 5],
  opening: { ratio: 1.5, web: 0, tail: 0, ring: 0, cards: 0, duo: 0, air: 0, name: 0, high: 0 },
  frame: [-300, -190, 600, 380], tall: [-180, -230, 360, 460],
  title: { flood: "ivory", set: { tail: 2 }, room: [0.2, 0, 1, 0.92], frame: [-250, -160, 500, 320], tall: [-170, -190, 340, 380] },
  beats: [
    { say: "Two strings cross over a sheet of paper. The red one swings left and right. The blue one swings up and down. A bead sits where they cross, so it moves with both.", set: {}, frame: [-540, -378, 1080, 850], tall: [-308, -470, 722, 940] },
    { say: "The blue string is tighter. It swings three times while the red one swings twice. Give the bead a pen, and it draws both swings as one line.", at: "tl", flood: "ivory", room: [0.3, 0, 1, 1], set: { tail: 1.35, high: 1 }, frame: [-235, -160, 470, 320], tall: [-160, -190, 320, 400] },
    { say: "After two red swings and three blue ones, both strings are back in step. The bead is home in the brass ring, and it draws the same line again.", at: "bl", flood: "ivory", set: { tail: 2, ring: 1 }, room: [0.12, 0, 1, 1], frame: [-150, -140, 320, 225], tall: [-60, -230, 215, 370] },
    { say: "Tighten the blue string a little more, and the swings no longer fit. The bead keeps missing its old line, and the paper fills up.", at: "tl", flood: "ivory", room: [0.3, 0, 1, 1], set: { web: 1, ratio: 1.5422, high: 1 }, frame: [-235, -160, 470, 320], tall: [-160, -190, 320, 400] },
    { say: "Here is every note up to the next C, each paired with the same low C. Small numbers close the line soon. Large ones take far longer.", at: "r", set: { web: 1, ratio: 1.5422, cards: 1 }, frame: [SHEET(0) - 510, -445, 1020, 890], tall: [SHEET(1) - 368, -588, 736, 1176] },
    { say: "Pairs that close soon are the ones most people hear as settled.", size: "l", at: "r", set: { web: 1, ratio: 1.5422, cards: 1, duo: 1 }, frame: [SHEET(0) - 58, 130, 612, 330], tall: [SHEET(1) - 146, 4, 516, 580] },
    { say: "The air brings your ear both swings added together. C and G, on top, repeat one short shape about 130 times a second. C and F sharp need 16 times as long, so the push on your ear keeps changing, and sounds restless.", at: "bl", set: { web: 1, ratio: 1.5422, cards: 1, duo: 1, air: 1 }, frame: [SHEET(0) - 390, AIR(0) - 245, 780, 500], tall: [SHEET(1) - 160, AIR(1) - 285, 320, 560] },
  ],
  play: { say: "Turn the lever until the tangle snaps shut into a clean figure. Find all ten.", at: "bl", flood: "ivory", room: [0, 0, 1, 1], set: { web: 1, ratio: 1.45, air: 0, cards: 0, duo: 0, name: 1, high: 0 }, frame: [-272, -211, 924, 430], tall: [-193, -215, 600, 500] },
  handles: [{ key: "ratio", min: 1, max: 2, label: "Swings of the blue string for each swing of the red one", from: 8, value: (s) => { const { fit } = settle(s.ratio); return fit ? `${fit[0]} blue ${fit[0] === 1 ? "swing" : "swings"} to ${fit[1]} red. The line closes.` : `${settle(s.ratio).R.toFixed(2)} blue swings to 1 red. The line stays a tangle.`; }, at: (s, env) => lever(s, env.tall).tip }],
  audioLabel: "Hear both strings",
  audio(ac, out) {
    const v = voices(ac, out, 2, "string"), LOW = hertz(-9); // middle C, and the blue string above it. The drawing swings some 600 times slower.
    return {
      update(s, env) {
        const t = clock(ac, env); let R = settle(s.ratio).R, loud = 1;
        if (s.air > 0.5) { const a = tape(t, 0), b = tape(t, 1); R = a.loud > 0 ? 1.5 : 45 / 32; loud = a.loud + b.loud; } else if (s.cards > 0.5) { const { id, on } = turnOf(t, s.duo); R = PAIRS[id][0] / PAIRS[id][1]; loud = on; }
        loud *= quiet(s.air) * quiet(s.cards); if (loud > 0.02) v.set(1, LOW * R, 0.85 * loud); else v.set(1, LOW * 1.5, 0); v.set(0, LOW, 0.85 * loud);
      }, stop: v.stop,
    };
  },
  draw(g, s, env) {
    const { look, view, t, tall } = env, D = size(tall), [W, H] = D, hold = settle(s.ratio), { fit, R } = hold, q = swings(t * 0.42, hold);
    if (s.air > 0.001) ribbons(g, look, view, t, tall); // both lie away from the frame, and the camera goes there
    if (s.cards > 0.001) sheet(g, look, tall, view, turnOf(t, s.duo));
    if (view[0] > W / 2 + 200) return;
    table(g, look, D, lever(s, tall));
    // the line the pen has drawn: thick where the bead moves slowly, thin where it hurries
    const ink = shade(look.ink, 0.06), trace = (a, b, alpha, w) => { const n = Math.max(2, Math.ceil((b - a) * 110)), pts = range(n + 1, (i) => cross(lerp(a, b, i / n), R, D)); g.with({ alpha }, () => { for (let i = 1; i <= n; i++) { const v = dist(pts[i - 1], pts[i]); g.line([pts[i - 1], pts[i]], { stroke: ink, thick: w * lerp(1.45, 0.72, clamp(v / 14)) }); } }); };
    if (s.web > 0.001) trace(0.25, 2.25 + (WEB - 2) * s.web, 1, 3.6);
    if (s.tail > 0.01) trace(q - s.tail, q, 1, 3.8);
    // the two strings, and a brass ring where both were in step
    const B = cross(q, R, D), O = add(cross(0.25, 1.5, D), [420 * (1 - smooth(s.ring)), 0]), top = [0, -H / 2], bot = [0, H / 2], left = [-W / 2, 0], right = [W / 2, 0];
    if (s.ring > 0.001) g.with({}, () => { g.circle(add(O, [4, 6]), 19, { stroke: look.shadow, thick: 6, alpha: 0.3 }).circle(O, 19, { stroke: look.edge, thick: 6 + 2 * g.px }).circle(O, 19, { stroke: look.brass, thick: 6 }).arc(O, 19.6, 3.3, 4.9, { stroke: shade(look.brass, 0.7), thick: 1.8 }); });
    string(g, look, left, right, { modes: [[1, A]], t: 0, live: 0, ghosts: 0 });
    for (const [a, b, r, color] of [[left, right, R, look.cobalt], [top, bot, 1, look.string]]) string(g, look, a, b, { shape: (u, x) => A * Math.sin(Math.PI * u) * Math.sin(TAU * x), t: r * q, thick: 4.6, color, ghosts: 15, blur: 0.42, shadow: [7, 10] });
    g.circle(add(B, [4, 6]), 11, { fill: look.shadow, alpha: 0.34 }); pin(g, look, B, 10.5);
    // on a phone held sideways the words have to share the paper with the blue string, so the drawing melts away behind them
    const wide = view[2] - view[0], deep = view[3] - view[1]; if (s.high > 0.01 && !tall && deep / g.px < 520) g.with({ at: [view[0] + wide * 0.2, view[1] + deep * 0.3], scale: [wide * 0.36, deep * 0.27], alpha: s.high }, () => g.circle([0, 0], 1, { fill: g.radial([0, 0], 1, [[0, look.ivory], [0.62, look.ivory], [1, alpha(look.ivory, 0)]]) }));
    if (s.name > 0.01) g.with({ alpha: s.name }, () => ratioName(g, look, R, fit, tall ? [100, 262] : [212, -176], tall ? 1 : 1.35));
  },
  notes: {
    answer: "Two notes sound settled when their rates of swinging fit small numbers, such as three to two. Both are soon back in step, and the air repeats one short pattern many times a second. With larger numbers, their harmonics often come close without matching, and throb against each other, which sounds rough. The settled sound is called consonance, and the rough one dissonance.",
    meet: [
      ["Tuning a violin", "Its four strings are a three to two pair apart, one after the next. Players tune them two at a time until the sound stops wavering."],
      ["Bagpipes", "The long pipes hold one note the whole time. The melody sounds settled or restless depending on how it fits that note."],
      ["Barbershop quartets", "The singers bend each note until the numbers fit, and the chord seems to ring."],
      ["Twinkle, Twinkle, Little Star", "The jump up from the first word to the second is three to two."],
    ],
    number: ["3 : 2", "The rates of two notes a fifth apart, such as C and G. Of all twelve cards, only the octave has smaller numbers. A piano comes very close to a true fifth, at 2.997 to 2."],
    wrong: ["A pleasant pair is only a matter of taste.", "Partly. The fit between small numbers is in the air itself, and so is the fast throb when they miss. How much roughness people enjoy differs from place to place and century to century."],
    about: { name: "Consonance and dissonance", wiki: "https://en.wikipedia.org/wiki/Consonance_and_dissonance" }, see: ["music/beats", "music/harmonics", "mechanics/gear-ratio", "music/equal-temperament"],
  },
};
/** The sheet of paper in its rosewood frame, with the pins that hold the strings and the lever that tightens the blue one. */
function table(g, look, [W, H], L) {
  const x = W / 2, y = H / 2, X = x + RAIL, Y = y + RAIL, wood = (a, b, c, d, k) => g.linear(a, b, [[0, shade(look.rosewood, 0.22 + k)], [0.5, shade(look.rosewood, k)], [1, shade(look.rosewood, -0.26 + k)]]);
  cast(g, look, [[-X, -Y], [X, -Y], [X, Y], [-X, Y]], [14, 20], 0.4);
  g.rect(-x, -y, W, H, { fill: look.ivory });
  const rails = [[[[-X, -Y], [X, -Y], [x, -y], [-x, -y]], [0, -Y], [0, -y], 0.06], [[[-X, -Y], [-x, -y], [-x, y], [-X, Y]], [-X, 0], [-x, 0], 0.03], [[[-X, Y], [-x, y], [x, y], [X, Y]], [0, y], [0, Y], -0.02], [[[X, -Y], [X, Y], [x, y], [x, -y]], [x, 0], [X, 0], -0.05]];
  // the frame throws a shadow on the paper from the upper left
  g.poly([[-x, -y], [x, -y], [x, -y + 12], [-x + 9, -y + 12], [-x + 9, y], [-x, y]], { fill: look.shadow, alpha: 0.2 });
  rails.forEach(([pts, a, b, k], i) => { g.poly(pts, { fill: wood(a, b, 0, 0, k), stroke: look.edge, width: 1.3 }); g.with({ clip: pts }, () => g.line(range(11, (j) => { const u = (j + 0.5) / 11, f = RAIL * u; return range(25, (m) => { const v = lerp(-1, 1, m / 24), w = Math.sin(m * 0.7 + j * 1.9 + i) * 1.3; return i % 2 ? [(i === 1 ? -X : x) + f + w, v * Y] : [v * X, (i === 0 ? -Y : y) + f + w]; }); }), { stroke: shade(look.rosewood, -0.4), width: 0.8, alpha: 0.42 })); });
  // where each string leaves the wood, and the pins behind
  for (const [a, b, c] of [[[0, -y], [0, -y - 36], look.string], [[0, y], [0, y + 36], look.string], [[-x, 0], [-x - 36, 0], look.cobalt], [[x, 0], [x + 36, 0], look.cobalt]]) {
    const v = a[0] === 0; g.cord([a, b], 4.6, c, { light: 0.5 }); g.rect(a[0] - (v ? 20 : 4.5), a[1] - (v ? 4.5 : 20), v ? 40 : 9, v ? 9 : 40, { r: 2, fill: g.linear(add(a, v ? [0, -5] : [-5, 0]), add(a, v ? [0, 5] : [5, 0]), [[0, shade(look.brass, 0.5)], [0.45, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.1 }); g.cord([add(a, v ? [0, -7] : [-7, 0]), add(a, v ? [0, 7] : [7, 0])], 4.6, c, { light: 0.5 }); pin(g, look, b, 11);
  }
  // the lever on the blue string's pin
  g.with({ at: L.p, rot: L.a }, () => {
    const sh = { stroke: look.shadow, alpha: 0.3, cap: "round" }; g.line([[6, 14], [112, 14]], { ...sh, thick: 13 });
    g.rect(6, -4, 46, 8, { fill: g.linear([0, -4], [0, 4], [[0, shade(look.ebony, 0.5)], [1, look.ebony]]), stroke: look.edge, width: 1.1 }).rect(48, -9.5, 84, 19, { r: 9, fill: g.linear([0, -10], [0, 10], [[0, shade(look.spruce, 0.4)], [0.5, look.spruce], [1, shade(look.spruce, -0.32)]]), stroke: look.edge, width: 1.2 }).rect(46, -7, 8, 14, { r: 1.5, fill: look.brass, stroke: look.edge, width: 1 });
    g.circle([0, 0], 15, { fill: g.radial([0, 0], 15, [[0, shade(look.ebony, 0.45)], [0.6, shade(look.ebony, 0.15)], [1, shade(look.ebony, -0.3)]], [-5, -6]), stroke: look.edge, width: 1.2 }).rect(-5.5, -5.5, 11, 11, { fill: look.brass, stroke: look.edge, width: 1 });
  });
}
const ratioName = (g, look, raw, e, at, k) => { g.type(e ? `${e[0]} : ${e[1]}` : `${raw.toFixed(2)} : 1`, at, k * (e ? 44 : 34), { fill: e ? look.ink : look.soft, anchor: "start" }); };
/** Two ribbons of paper: the push of both notes added up, moment by moment. On the upper one each repeat is a tile of its own. */
function ribbons(g, look, [x0, , x1], t, tall) {
  const H = tall ? 230 : 186, one = tall ? 74 : 112, slide = tape(t, 0).run % (one * 2), late = tape(t, 1).run;
  [[-H / 2 - 17, 1.5], [H / 2 + 17, 45 / 32]].forEach(([dy, R], i) => {
    const y = AIR(tall) + dy, a = x0 - 20, b = x1 + 20, box = [[a, y - H / 2], [b, y - H / 2], [b, y + H / 2], [a, y + H / 2]], push = (x) => { const q = (x + (i ? late : slide)) / one; return -(Math.sin(TAU * q) + Math.sin(TAU * R * q)) * H * 0.205; };
    cast(g, look, box, [7, 11], 0.36); g.rect(a, y - H / 2, b - a, H, { fill: g.linear([0, y - H / 2], [0, y + H / 2], [[0, shade(look.ivory, 0.35)], [1, shade(look.ivory, -0.04)]]) });
    if (!i) for (let k = Math.floor((x0 + slide) / (2 * one)) - 1, x; (x = k * 2 * one - slide) < b; k++) { if (k % 2) g.rect(x, y - H / 2, one * 2, H, { fill: look.brass, alpha: 0.2 }); g.line([[x, y - H / 2], [x, y + H / 2]], { stroke: look.brass, thick: 2.4 }); }
    g.line([box[0], box[1]], { stroke: look.edge, width: 1 }).line([box[2], box[3]], { stroke: look.edge, width: 1 }).line([[a, y], [b, y]], { stroke: look.ink, width: 1, dash: [2, 5], alpha: 0.5 });
    const pts = range(Math.ceil((b - a) / 2.5) + 1, (j) => [a + j * 2.5, y + push(a + j * 2.5)]);
    g.poly([...pts, [b, y], [a, y]], { fill: i ? look.string : look.cobalt, alpha: i ? 0.3 : 0.44 }).line(pts, { stroke: look.ink, thick: 4.6 });
  });
}
/** Twelve cards, one for each note above C. The one that is heard lifts off the page, and a bead runs along its line in red: around and around a short line, a small part of a long one. */
function sheet(g, look, tall, view, now) {
  PAIRS.forEach(([a, b, name], i) => {
    const up = now.id === i ? now.on : 0, [x, y] = add(card(i, tall), [-6 * up, -9 * up]), w = 226, h = 268, box = [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]; if (box[2][1] < view[1] || box[0][1] > view[3]) return;
    cast(g, look, box, [6 + 9 * up, 9 + 14 * up], 0.36); g.rect(x - w / 2, y - h / 2, w, h, { r: 3, fill: g.linear(box[0], box[2], [[0, shade(look.ivory, 0.3)], [1, shade(look.ivory, -0.05)]]), stroke: look.edge, width: 1 });
    const n = Math.max(120, a * 44), c = [x, y - 22], ph = a % 2 && b % 2 ? Math.PI / 2 : 0, thick = a > 20 ? 1.2 : a > 10 ? 1.7 : 2.8, on = (q) => add(c, cross(q, a / b, [560, 560], ph, 84));
    g.line(range(n + 1, (j) => on((j / n) * b)), { stroke: look.ink, thick });
    if (up > 0.01) { const q = now.q, m = Math.max(2, Math.ceil(Math.min(q, b) * 70)); g.with({ alpha: up }, () => g.line(range(m + 1, (j) => on(q - Math.min(q, b) * (1 - j / m))), { stroke: look.string, thick: Math.max(2.6, thick * 1.25) })); pin(g, look, on(q), 7.5 * up); }
    note(g, name, [x - w / 2 + 24, y + h / 2 - 27], 30, { fill: look.cobalt }); g.type(`${a} : ${b}`, [x + w / 2 - 15, y + h / 2 - 25], 27, { fill: look.ink, anchor: "end" });
  });
}
