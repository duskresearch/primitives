// The Computing page: one bit, from a single switch to an answer.
// The path, in the coordinates of parts.mjs (x right, z up, the camera looks down by 18 degrees):
//   the gate at 0, whose output is the last bit of a strip at z -215, on top of a cabinet (-325 to -870),
//   two rails down to sixteen strips in order (-1180 to -2950), five roads to a tray (-5250), a picture (-6690), and one last switch.
import { along, clamp, lerp, part, phase, range, rad, smooth, through } from "../../engine/math.mjs";
import { space, turned, add3 } from "../../engine/solid.mjs";
import { shade } from "../../engine/color.mjs";
import { CELL, LETTERS, R, bit, bitsOf, cabinet, cellX, charOf, fork, learn, ones, parity, pulls, rail, strip, tile, total } from "./parts.mjs";
import { AHEAD, bar, beam, disc, drop, pinion } from "./_logic-gate.mjs";

const PITCH = 18, CE = Math.cos(rad(PITCH)), Y = (z) => -z * CE; // where a height lands on the page
const X = -370, TOP = -215, GAP = 206, A = bitsOf(65), OURS = 7;
// ---- Sixteen strips in order, 64 to 79. Ours is the second.
const STEP = 118, slot = (k) => -1180 - STEP * k, HOME = slot(1);
const GONE = range(16, (k) => (k > 7 ? 0 : k > 3 ? 1 : k > 1 ? 2 : k === 0 ? 3 : 9)); // the look that throws each one away
// ---- Five strips on five roads, and the tray they meet in
const WORD = [..."DATA"].map((c) => bitsOf(c.charCodeAt(0))), SENT = WORD.map((b) => [...b, parity(b)]);
SENT.push(range(9, (i) => parity(SENT.map((r) => r[i]))));
const FOOT = -3000, row = (i) => -5250 - STEP * i, TRAY = row(2), IN = [X, -5090];
// Each road leaves the foot of the rails, passes a point where the strip is halfway, and ends at its row in the tray. They fan out like the tracks of a rail yard and never cross.
const ROADS = [
  { x: 262, via: [280, -3330], more: [[600, -4000], [580, -4560]] },
  { x: -140, via: [-250, -4060], more: [[-150, -4720]] },
  { x: 128, via: [260, -3690], more: [[430, -4400]] },
  { x: 0, via: [270, -4440], more: [], before: [[30, -3700]] },
  { x: -290, via: [-300, -4810], before: [[-560, -3720], [-540, -4300]], more: [] },
].map((r, i) => {
  const at = ([x, z]) => [X + x, z], mid = at(r.via), pts = [[X + r.x, FOOT], ...(r.before ?? []).map(at), mid, ...r.more.map(at), IN], q = [...through(pts, 24), [X, row(i)]];
  return { q, mid, half: solveAt(q, mid[1]) };
});
/** The share of a road covered when it reaches height z. */
function solveAt(q, z) { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (along(q, m).p[1] > z) lo = m; else hi = m; } return lo; }
const ride = (i, send) => along(ROADS[i].q, send < 0.5 ? lerp(i === 1 ? 0 : ROADS[i].half * 0.55, ROADS[i].half, send * 2) : lerp(ROADS[i].half, 1, smooth(clamp((send - 0.5) / [0.36, 0.3, 0.34, 0.27, 0.24][i])))).p;
// ---- The picture: eight strips, ours is the row at 3
const PIC = LETTERS.A, OUR_ROW = 3, prow = (j) => -6690 - CELL * j, PZ = (prow(0) + prow(7)) / 2, PAGE = [X, Y(PZ)];
const FACE = -66, YAW = 38, OUTS = [[420, -980, -250], [-330, -980, -560]], drum = (o) => add3(o, turned([-98, 0, 0], [["z", FACE]])); // the last switch stands beside the picture, or below it on a phone
const LESSONS = learn("A"), INPUT = PIC.flat(), FROM = PIC.flatMap((_, j) => range(8, (i) => [cellX(i), -9, prow(j) - PZ]));
const lesson = (t) => { const u = clamp(t) * (LESSONS.length - 1), i = Math.min(LESSONS.length - 2, Math.floor(u)), a = LESSONS[i], b = LESSONS[i + 1]; return { w: a.w.map((v, k) => lerp(v, b.w[k], u - i)), bias: lerp(a.bias, b.bias, u - i) }; };
const blank = { look: { ink: "#000", edge: "#000" } }, [last, lastTall] = OUTS.map((o) => space(blank, { yaw: YAW, pitch: PITCH, at: PAGE }).p(o));

/** On the first screen the bit turns over by itself now and then, and comes back. */
const idle = (t) => { const c = t % 7, f = (a) => { const u = part(c, a, a + 0.75); return u >= 1 ? 1 : 1 - Math.cos(u * Math.PI * 1.5) * (1 - u) ** 1.3; }; return c < 3.6 ? 0 : c < 5 ? f(3.6) : 1 - f(5); };

export default {
  flow: true, live: true, still: 0,
  ask: "Billions of switches fit on a fingernail. Each one is turned on or off by others.",
  opening: { cover: 0, yaw: 0, b: 1, open: 0, run: 0, cut: 0, send: 0, find: 0, fix: 0, pic: 0, turn: 0, cords: 0, train: 0 },
  frame: [-100, -130, 400, 420], tall: [-100, -130, 330, 430],
  title: { set: { cover: 1, yaw: -28, b: 0 }, frame: [-70, -60, 140, 120], tall: [-76, -84, 152, 200], room: [0.395, 0.052, 0.959, 0.826] },
  cover: 0, thumb: 0,
  stops: [
    { say: "Two switches hold up a bar. When both notches point up it falls, and that turns on a third. Each switch is called a bit. Follow the red one.", set: { yaw: -16 }, frame: [-190, -120, 480, 400], tall: [-86, -95, 362, 575], at: "l", room: [0.27, 0.07, 1, 0.98], tallRoom: [0, 0.125, 1, 0.86] },
    { stop: "Storing", say: "Eight switches in a row can make 256 patterns, and a pattern can stand for anything. Here 64 and 1 are on, which makes 65.", go: 0, set: {}, frame: [-950, 90, 1070, 300], tall: [-946, -100, 1050, 1456], at: "tl", room: [0.03, 0.56, 0.97, 0.98], tallRoom: [0, 0.36, 1, 1] },
    { stop: "Organizing", say: "A number can also say where to look. Go to drawer 65, and there is the letter A. Nobody had to search.", go: 1, set: { open: 1 }, frame: [-950, -32, 1060, 760], tall: [-946, -95, 1050, 1400], at: "l", tallRoom: [0, 0.125, 1, 0.74] },
    { stop: "Searching and sorting", say: "Without numbered drawers, you have to search. Keep things in order, look in the middle, and half of them can go.", go: 2, set: { run: 1, cut: 0.52 }, frame: [-950, 1062, 1100, 1330], tall: [-938, 1062, 1080, 1420], at: "r", room: [0.034, 0.125, 0.606, 1], tallRoom: [0, 0.12, 1, 0.74] },
    { say: "Four looks leave one strip out of sixteen. The last look is between 64 and 65, and only our bit tells them apart.", set: { run: 1, cut: 3 }, frame: [-330, 1062, 430, 232], tall: [-76, 1062, 164, 232], at: "bl", room: [0.034, 0.125, 0.966, 0.79], tallRoom: [0, 0.125, 1, 0.86] },
    { stop: "Sending", say: "A message leaves in pieces, and they need not all take the same road. A stray peg catches our bit and flips it, and the A turns into @.", go: 3, set: { run: 2, cut: 4, send: 0.5 }, frame: [-1200, 3105, 1710, 1540], tall: [-1225, 3105, 1155, 1530], at: "l", room: [0.36, 0.13, 0.966, 0.985], tallRoom: [0, 0.115, 1, 0.727] },
    { say: "Blue check bits make the ones in every row and column come out even. Now one row and one column are odd. They cross at the bit to flip back.", set: { run: 2, cut: 4, send: 1, find: 1 }, frame: [-990, 4830, 1340, 800], tall: [-322, 4862, 640, 735], at: "r", tallRoom: [0, 0.115, 1, 0.79] },
    { say: "The same eight switches can be dots in a picture. The pattern for 65 fits right into a drawing of an A.", set: { run: 3, cut: 4, send: 1, fix: 1, pic: 1 }, frame: [-870, PAGE[1] - 470, 1000, 940], tall: [-715, PAGE[1] - 480, 825, 960], at: "l", room: [0.36, 0.13, 0.965, 0.975], tallRoom: [0, 0.12, 1, 0.84] },
    { stop: "Learning", say: "Every dot that is on pulls a cord. Gold cords pull toward yes and blue ones toward no. Learning adjusts the cords a little at a time, until the answers come out right.", go: 4, set: { run: 3, cut: 4, send: 1, fix: 1, pic: 1, turn: 1, cords: 1 }, frame: [-800, PAGE[1] - 640, 1450, 1250], tall: [-800, PAGE[1] - 572, 890, 1560], at: "l", tallRoom: [0, 0.118, 1, 0.69] },
    { say: "Now the cords pull the last switch over. It says yes, this is an A. The answer is one more bit.", set: { run: 3, cut: 4, send: 1, fix: 1, pic: 1, turn: 1, cords: 1, train: 1 }, frame: [last[0] - 152, last[1] - 92, 262, 236], tall: [lastTall[0] - 100, lastTall[1] - 130, 200, 260], at: "r" },
  ],
  draw(g, s, env) {
    const { look, view, t } = env, near = (y0, y1) => view[3] > y0 && view[1] < y1, w = space(g, { yaw: s.yaw, pitch: PITCH });
    // ---- the gate, and the last bit it sets. On the first screen the partner, the bar and everything below wait off the page
    const flip = idle(t ?? 0) * phase(s.cover, 0.8, 1), both = phase(s.b, 0.46, 0.72), down = drop(part(s.b, 0.76, 1)), wait = -900 * phase(s.cover, 0.35, 0.96);
    const gap = GAP + 230 * phase(s.cover, 0.3, 1), F = -AHEAD; let out = 1; // the gate stands a little in front of the strip, so that its teeth meet the gear on our axle
    if (near(-300, 330)) {
      for (const x of [-24, 40]) w.cylinder({ at: [x, 60, -325 + wait], r: 8, h: 196, n: 28, color: look.copper, layer: -5 });
      beam(w, look, -56, gap + 56, 0); disc(w, look, { at: [0, F, 0], on: 1 - flip, hot: true }); disc(w, look, { at: [gap, F, 0], on: both });
      const G = bar(w, look, { at: [gap / 2, F, 0], gap, free: [down, down], rod: -TOP, slide: [0, 420 * phase(s.cover, 0.46, 1)], front: 8 }); if (s.b < 1) out = G.out;
      pinion(w, look, [91, 0, TOP + wait], (out - 1) * 180, 9);
    }
    // ---- the rails that carry the strip down
    if (near(Y(TOP), Y(FOOT))) for (const k of [-1, 1]) rail(w, look, [[X + k * 440, 14, TOP + wait], [X + k * 440, 14, FOOT]], { depth: 900 });
    // ---- the cabinet
    const open = phase(s.open, 0.45, 0.95) * (1 - phase(s.run, 0, 0.2));
    if (near(60, 1300)) cabinet(w, look, { at: [X, 6, -325 + wait], first: 56, open: { 9: open }, inside: (_, p, d) => tile(w, look, { at: [p[0], p[1], p[2] + 60 + 76 * open], text: "A", size: [104, 128], type: 104, cast: 0, depth: d }) });
    // what each bit counts as is written on the cabinet, so it stays behind when the strip goes down the rails
    if (near(120, 1300)) {
      const z = TOP - 72 + wait; tile(w, look, { at: [X, -8, z], size: [8 * CELL + 24, 32], h: 15, depth: 30 });
      w.decal([X, -15.6, z], [1, 0, 0], [0, 0, -1], () => range(8, (i) => g.type(String(2 ** (7 - i)), [cellX(i), 1.5], 25, { fill: look.ink, weight: 560 })), { nudge: 29.9 - w.depth([X, -15.6, z]) });
    }
    // ---- strips in order, and the halves that go
    const cut = s.cut;
    if (near(Y(slot(0)) - 200, Y(slot(15)) + 1500)) for (let k = 0; k < 16; k++) {
      if (k === 1) continue;
      const j = GONE[k], from = j === 0 ? 8 : j === 1 ? 4 : j === 2 ? 2 : 0, size = [8, 4, 2, 1][j], late = ((from + size - 1 - k) / size) * 0.45, u = clamp((cut - j - late) / 0.55), side = k % 2 ? 1 : -1;
      if (u >= 1) continue;
      strip(w, look, { at: [X + side * (260 * u ** 1.4 + 3200 * part(u, 0.45, 1) ** 2), -60 * u, slot(k) + wait - 1500 * u * u], bits: bitsOf(64 + k), tab: String(64 + k), turn: [["y", side * 34 * u ** 1.2]], depth: Y(slot(k)) * 0.3 });
    }
    if (cut < 4 && near(Y(slot(0)) - 200, Y(slot(15)) + 200)) { // a marker rides the rail to the middle of what is left
      const j = Math.min(3, Math.floor(cut)), mid = [7.5, 3.5, 1.5, 0.5, 0.5], z = slot(lerp(mid[j], mid[j + 1], phase(cut - j, 0.72, 1)));
      w.extrude({ shape: [[X + 474, z], [X + 522, z + 30], [X + 590, z + 30], [X + 590, z - 30], [X + 522, z - 30]], h: 16, at: [0, 8, 0], turn: [["x", 90]], color: look.copper, depth: 380 });
    }
    // ---- the roads and the tray
    const bad = phase(s.send, 0.44, 0.52) * (1 - phase(s.fix, 0.04, 0.24));
    if (near(Y(FOOT) - 60, Y(row(4)) + 200)) {
      ROADS.forEach((r, i) => rail(w, look, r.q.map(([x, z]) => [x, 16, z]), { r: 9, depth: 1500 - i }));
      w.box({ at: [X, 10, FOOT - 24], size: [960, 60, 48], color: look.plum, depth: 1400 });
      w.box({ at: [X + 52, 22, TRAY - 390], size: [1330, 16, 760], color: look.plum, depth: 1450, width: 1.2 });
      ROADS.forEach((r, i) => {
        if (i === 1) return;
        const p = ride(i, s.send), b = SENT[i];
        strip(w, look, { at: [p[0], 0, p[1]], bits: b, checks: 1, tab: i < 4 ? charOf(b.slice(0, 8)) : undefined, color: i < 4 ? look.cream : look.blue, depth: 700 - i });
      });
    }
    // ---- a stray peg comes in from the side. Our bit comes down on it and is pushed over
    const poke = 1 - phase(s.send, 0.28, 0.43) + phase(s.send, 0.55, 0.68);
    if (poke < 1 && near(Y(FOOT) - 60, Y(row(4)))) {
      const m = ROADS[1].mid, c = Math.cos(rad(8)), n = Math.sin(rad(8)), tip = [m[0] + cellX(OURS) * c + 6 + 1700 * poke, m[1] + cellX(OURS) * n - R * c - 13];
      rail(w, look, [[tip[0], -34, tip[1]], [tip[0] + 2600, -34, tip[1]]], { r: 8, depth: 4 });
      w.cylinder({ at: [tip[0] + 24, -34, tip[1]], axis: "x", r: 15, h: 12, n: 32, color: look.copper, depth: 3 }).sphere({ at: [tip[0], -34, tip[1]], r: 21, color: look.plum, depth: 2 });
    }
    // ---- the counts beside the tray, and the two frames that find the odd ones
    const got = SENT.map((b, i) => (i === 1 ? b.map((v, k) => (k === OURS ? (bad > 0.5 ? 0 : 1) : v)) : b)), ready = phase(s.send, 0.86, 0.92);
    if (ready > 0 && near(4800, Y(row(4)) + 200)) {
      const count = (n, x, z) => w.paint([x, 0, z], () => g.type(String(n), w.p([x, 14, z]), n % 2 ? 58 : 40, { fill: n % 2 ? look.amber : shade(look.plum, 0.5), weight: n % 2 ? 650 : 500, alpha: ready }), { layer: 2 });
      got.forEach((b, i) => count(ones(b), X + 636, row(i))); range(9, (k) => count(ones(got.map((b) => b[k])), X + cellX(k, 8), row(5) - 6));
    }
    const seek = phase(s.find * (1 - phase(s.fix, 0.2, 0.4)), 0.74, 1);
    if (seek > 0 && near(4800, Y(row(4)) + 200)) { // one frame comes up from below and the other in from the left
      const i = lerp(13, 1, seek), k = lerp(-16, OURS, seek), ring = (x0, z0, x1, z1, o) => w.extrude({ shape: [[x0 - 13, z0 - 13], [x1 + 13, z0 - 13], [x1 + 13, z1 + 13], [x0 - 13, z1 + 13]], holes: [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]], h: 12, at: [0, o, 0], turn: [["x", 90]], color: look.copper, layer: 3 });
      ring(X - 452, row(i) - 53, X + 590, row(i) + 53, -26); ring(X + cellX(k) - 53, row(4) - 52, X + cellX(k) + 53, row(0) + 56, -40);
    }
    // ---- our strip. It keeps pace with the camera
    const pace = (u) => { u = clamp(u); return smooth(u) * 0.5 + u * 0.5; }, tilt = -8 * Math.exp(-(((s.send - 0.5) / 0.05) ** 2));
    let at = [X, 0, lerp(TOP + wait, HOME, phase(s.run, 0.12, 0.95))];
    if (s.run > 1) { const q = ride(1, s.send), tall = view[3] - view[1], z = -clamp(Y(lerp(HOME, ride(1, 0.5)[1], pace(s.run - 1))), view[1] + tall * 0.24, view[3] - tall * 0.3) / CE; at = s.run < 2 ? [z > FOOT ? X : lerp(X, along(ROADS[1].q, solveAt(ROADS[1].q, z)).p[0], smooth(clamp((FOOT - z) / 700))), 0, z] : [q[0], 0, q[1]]; } // it eases from the middle of the rails onto its own road
    const land = pace(s.run - 2), home = s.run >= 2.995, extra = s.run > 2 ? 1 - phase(s.run, 2.12, 2.34) : s.run > 1.35 ? phase(s.run, 1.35, 1.58) : 1 - phase(s.run, 1.15, 1.35); // its number and its check bit come and go at the two ends
    if (s.run > 2) at = [X, 0, lerp(row(1), prow(OUR_ROW), land)];
    const bits = [...A.slice(0, 7), Math.min(out, 1 - bad)], word = s.run > 1.35 ? charOf(bits) : "65", checks = s.run > 1.35 ? 1 : 0;
    if (!home) strip(w, look, { at, bits: checks ? [...bits, SENT[1][8]] : bits, checks, hot: OURS, tab: word, extra, turn: [["y", tilt]], depth: 10 });
    w.done();
    // ---- the picture, the cords and the last switch
    if (near(PAGE[1] - 900, PAGE[1] + 1100)) {
      const v = space(g, { yaw: YAW * s.turn, pitch: PITCH, at: PAGE }), rect = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]], { w: W, bias } = lesson(s.train), sum = total(INPUT, W, bias), yes = phase(sum, -0.1, 0.1);
      v.extrude({ shape: rect(496, 484), holes: [rect(462, 450)], h: 46, at: [0, 24, -700 * (1 - phase(s.run, 2, 2.4))], turn: [["x", 90]], color: look.plum, depth: 200 });
      PIC.forEach((b, j) => { if (j === OUR_ROW && !home) return; const side = j % 2 ? 1 : -1, off = side * 1900 * (1 - phase(s.pic, 0.3 + 0.05 * j, 0.6 + 0.05 * j)); strip(v, look, { at: [j === OUR_ROW ? 0 : off, 0, prow(j) - PZ], bits: b, hot: j === OUR_ROW ? OURS : -1, cast: s.turn > 0.02 ? 0 : 1, depth: 100 - j }); });
      if (s.cords > 0) {
        const END = OUTS[env.tall ? 1 : 0], DRUM = drum(END), far = 1 - phase(s.cords, 0, 0.5), OUT = add3(END, env.tall ? [0, 0, -1100 * far] : [1500 * far, 0, 0]), T = [["z", FACE]], by = (x) => add3(OUT, turned([x, 0, 0], T));
        v.paint(OUT, () => { const q = v.p(add3(OUT, [0, 0, -122])); g.shadow([q[0] + 14, q[1] + 10], 120, 40, 0.5); }, { layer: -1 });
        fork(v, look, { at: OUT, turn: T }); bit(v, look, { at: OUT, on: yes, hot: true, turn: T });
        v.cylinder({ at: add3(OUT, [0, 0, -123]), r: 74, h: 24, color: look.plum, depth: v.depth(OUT) + 4 });
        for (const [x, r, h] of [[-112, 18, 5], [-107, 12, 26], [-81, 18, 5]]) v.cylinder({ at: by(x), axis: "x", turn: T, r, h, n: 40, color: look.copper });
        pulls(v, look, FROM, DRUM, W, INPUT, { grow: phase(s.cords, 0.5, 0.98), hot: OUR_ROW * 8 + OURS, scale: 14, depth: v.depth(DRUM) + 30 });
      }
      v.done();
    }
  },
};
