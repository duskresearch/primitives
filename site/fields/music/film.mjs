// The Music page: one red string, led from a guitar to a violin.
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, lerp, length, mod, part, range, smooth, upto } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import LOOK from "./look.mjs";
import { clock, note, plucks, steps, taps, voices, when } from "./_sound.mjs";
import { SADDLE, air, bead, beadsAt, bow, bowed, cast, dial, drum, guitar, guitarString, lace, pin, pinOf, plucked, ripples, stick, string, strokes, violinStrings, violinTop } from "./parts.mjs";

// ---- Where things stand. The string runs down x = 0, then down x = X.
const K = 1.6, X = 500, T = 5, TOP = 760, BOT = 1410, LANES = [0, 118, 236, 354, X], LIP = 26;
const BR0 = 1810, BR1 = 2910, UNIT = 440, WAVE = 92; // the two notes
const DC = [X, 3360], DP = 66, dialSpace = (g) => space(g, { yaw: 0, pitch: DP, at: DC }), flat = dialSpace({ look: LOOK });
const DRUM = [X, 4450], drumSpace = (g) => space(g, { yaw: 0, pitch: 24, at: DRUM }), DR = { r: 190, h: 205 };
const LACE = DRUM[1] + 73, CUP = 5090, BOARD = 5550, VY = 7620, KV = 2.2, G0 = [-guitarString(3, SADDLE) * K, 0];
const FIFTHS = range(13, (i) => (i * 7) % 12), WEB = [0, 4, 7, 0, ...FIFTHS.slice(1), 6];

// ---- The path, as pieces with a cost each. s.d is how much of it the string has covered.
const pinAt = (n) => flat.p(pinOf(n)), PATH = {}; let END = 0;
const piece = (name, pts, w = 1) => { const a = END; END += length(pts) * w; PATH[name] = { a, b: END, pts }; };
piece("off", [[0, SADDLE * K + 18], [0, TOP]]);
LANES.forEach((x, i) => { const up = i === 1 || i === 3, a = [x, up ? BOT : TOP], b = [x, up ? TOP : BOT]; piece("lane" + i, [a, b], 0.6); if (i < 4) piece("turn" + i, [b, [LANES[i + 1], b[1]]], 0.6); });
piece("out", [[X, BOT], [X, BR0]]); piece("two", [[X, BR0], [X, BR1]]); piece("toDial", [[X, BR1], pinAt(0)]);
piece("triad", WEB.slice(0, 4).map(pinAt), 0.7); piece("star", WEB.slice(3).map(pinAt), 0.42);
piece("toDrum", [pinAt(6), [X, DRUM[1] - 268]]); piece("lacing", [[0, 0], [0, 620]]); piece("beads", [[X, LACE], [X, CUP]]); piece("sing", [[X, CUP], [X, BOARD]]); piece("toPeg", [[X, BOARD + 4], [X, VY - 384 * KV]]); piece("home", [[X, VY - 384 * KV], [X, VY + 60 * KV]]);
const at = (name, u = 1) => lerp(PATH[name].a, PATH[name].b, u);

// ---- The five lengths: whole, halves, thirds, quarters, and all four at once
const MODES = [[[1, 44]], [[2, 30]], [[3, 22]], [[4, 17]]], ALL = MODES.flat(), PLUCK = plucked(0.3, 11, 7);
// ---- The board hangs at a slant, as in a harp, so a string that swings sideways also pulls it to and fro.
const TILT = 0.4, NORMAL = [Math.sin(TILT), -Math.cos(TILT)], bend = (q, a) => 11 * a * Math.cos(TAU * q);
// ---- The drum: eight half-beats a bar. The right hand keeps the beat, the left falls between.
const HALF = 0.36, LOOP = HALF * 8, RIGHT = [0, 2, 4, 6].map((k) => k * HALF), LEFT = [3, 7].map((k) => k * HALF), PACE = 80;

export default {
  flow: true, live: true, still: 2.13, cover: 0, thumb: 0,
  ask: "Pluck a string and it swings back and forth, often hundreds of times a second. Your ear calls that a note.",
  opening: { d: at("off", 0.7), ring: 1, bow: 277, sway: 38 },
  frame: [-349, -200, 650, 406], tall: [-240, -330, 480, 632],
  title: { frame: [-448, -221, 720, 476], tall: [-235, -330, 470, 620] },
  stops: [
    { stop: "The vibrating string", say: "A string swings as a whole, and in halves, thirds and quarters. A real string does all of it at once, like the last one here.", go: 0, set: { d: at("out", 0.6) }, frame: [-95, 700, 700, 770], tall: [-72, 640, 640, 890], at: "l" },
    { stop: "Two notes", say: "The red note swings twice while the blue one swings three times, so they keep meeting. Your ear hears that as smooth.", go: 1, set: { d: at("toDial", 0.5) }, frame: [300, BR0 + 270, 400, 540], tall: [385, BR0 + 250, 230, 480], at: "r" },
    { stop: "Chords", say: "Twelve notes stand around a ring. Count up four, then three, and you have a chord.", go: 2, set: { d: at("triad") }, frame: [240, DC[1] - 280, 520, 520], tall: [258, DC[1] - 372, 484, 640], at: "r" },
    { say: "Count in sevens and you visit all twelve notes before you are home. Musicians call that step a fifth.", set: { d: at("star") }, frame: [408, DC[1] - 196, 366, 352], tall: [252, DC[1] - 492, 496, 700], at: "r", room: [0, 0, 0.62, 1] },
    { stop: "Time", say: "One hand keeps an even beat. The other, in blue, lands in the gaps. Each stroke sends a bead down the string.", go: 3, set: { d: at("sing", 0.2) }, frame: [115, DRUM[1] - 385, 770, 730], tall: [262, DRUM[1] - 390, 476, 780], at: "l" },
    { stop: "Sound in the air", say: "A thin string slips through the air and moves very little of it. Tie it to a board, and the board pushes all the air around it. In a real room these waves are a meter or two apart.", go: 4, set: { d: at("toPeg", 0.6) }, frame: [-30, BOARD - 235, 840, 500], tall: [290, BOARD - 340, 420, 640], at: "bl" },
    { stop: "Instruments", say: "A plucked string soon goes quiet. A bow grabs it and lets go, hundreds of times a second, so the note lasts.", go: 5, set: { d: at("home") }, frame: [262, VY - 285, 460, 450], tall: [370, VY - 170, 260, 430], at: "l", room: [0.36, 0, 1, 1] },
    { say: "The rest of the violin holds that one string tight and moves more air than the string could alone.", set: { d: at("home"), bow: -30, sway: 45 }, frame: [-760, VY - 985, 2160, 1385], tall: [262, VY - 905, 476, 1275], at: "tl", room: [0, 0.015, 1, 1] },
  ],
  audioLabel: "Hear the string",
  // The one string can be heard all the way, and always the part of it that stands in the middle of the page: plucked at each of its lengths and at each peg, as two notes
  // that keep meeting, sending beads from the drum, first alone and then through the board, and at the end under the bow.
  audio(ac, out) {
    const C = note(-21), up = (k) => 2 * C * 2 ** (k / 12), pick = plucks(ac, out), tap = taps(ac, out), pair = voices(ac, out, 2, "soft"), bowed = voices(ac, out, 1, "string"), on = steps(ac), pegs = [...WEB.keys()].map((i) => when(() => pick(up(WEB[i]), { loud: 0.7 })));
    return {
      update({ d: D }, env) {
        const now = clock(ac, env), mid = (env.view[1] + env.view[3]) / 2, near = (y, far) => smooth(clamp(1.6 - Math.abs(mid - y) / far)), u = (name) => clamp((D - PATH[name].a) / (PATH[name].b - PATH[name].a)), each = (id, every, loud, make) => loud > 0.03 && on(id, now / every, 1 / every, make);
        const guitar = near(0, 420), lanes = near((TOP + BOT) / 2, 330), notes = near((BR0 + BR1) / 2, 520), ring = near(DC[1], 300), drum = near(DRUM[1], 380), board = near(BOARD, 360), violin = near(VY, 700), web = u("triad") * 3 + u("star") * 13;
        each("guitar", 3.2, guitar, (at) => pick(C, { when: at, loud: 0.8 * guitar }));
        each("lanes", 0.8, lanes, (at, k) => { const i = mod(k, 6); if (i < 5 && u("lane" + i) >= 1) pick(C * (i < 4 ? i + 1 : 1), { when: at, loud: 0.7 * lanes, long: 3.5 }); }); // whole, halves, thirds, quarters, all, a rest
        const both = 0.6 * notes * smooth(u("two") * 3); pair.set(0, 2 * C, both); pair.set(1, 3 * C, both);
        if (ring > 0.2) pegs.forEach((peg, i) => peg(web + (D > PATH.triad.a ? 0.05 : 0), i || 0.03)); // the string reaches one peg after another
        if (web > 2.95 && web < 3.2) each("chord", 2.6, ring, (at) => [0, 4, 7].forEach((k, i) => pick(up(k), { when: at + 0.07 * i, loud: 0.6 * ring })));
        if (web > 15.9) each("fifths", 0.5, ring, (at, k) => pick(up(FIFTHS[mod(k, 12)]), { when: at, loud: 0.55 * ring, long: 3 }));
        each("beat", HALF, drum, (at, k) => { const h = mod(k, 8); if (h % 2 === 0) tap({ hz: 150, when: at, loud: drum, soft: 0.8 }); else if (h % 4 === 3) tap({ hz: 235, when: at, loud: 0.85 * drum, soft: 0.7 }); });
        const tied = smooth(part(D, PATH.sing.b, PATH.sing.b + 300)); each("board", 2.8, board, (at) => pick(C, { when: at, loud: board * lerp(0.12, 1, tied) }));
        bowed.set(0, note(0), 0.6 * violin * u("home") * smooth(Math.abs(Math.cos(now * 0.8)) * 2.4));
      },
      stop() { pair.stop(); bowed.stop(); },
    };
  },
  draw(g, s, env) {
    const { look, view, t } = env, D = s.d, near = (y0, y1) => view[3] > y0 && view[1] < y1, on = (name) => clamp((D - PATH[name].a) / (PATH[name].b - PATH[name].a)), q = t * 0.55;
    const run = (name) => { const u = on(name); if (u > 0) g.cord(upto(PATH[name].pts, u), T, look.string, { light: 0.5 }); return u; };
    const end = (p) => { g.circle(add(p, [3, 4]), 8.5, { fill: look.shadow, alpha: 0.3 }); pin(g, look, p, 8); };

    // ---- the guitar
    if (near(-900, 640)) {
      run("off"); guitar(g, look, { at: G0, k: K, t: q, amp: s.ring, modes: PLUCK, thick: 2.2, ghosts: 23 });
      const a = [0, SADDLE * K + 17], b = [0, 560]; g.line([add(a, [5, 6]), add([0, 540], [5, 6])], { stroke: look.shadow, thick: T, alpha: 0.25 }); g.cord([a, upto(PATH.off.pts, on("off")).at(-1) ?? b], T * 0.8, look.string, { light: 0.5 });
    }
    // ---- five lengths of the same string
    if (near(TOP - 120, BOT + 120)) {
      beam(g, look, -70, X + 70, TOP - 12); beam(g, look, -70, X + 70, BOT + 12);
      for (const y of [TOP + LIP, BOT - LIP]) g.rect(-58, y - 4, X + 116, 8, { fill: g.linear([0, y - 4], [0, y + 4], [[0, shade(look.ivory, 0.4)], [1, shade(look.ivory, -0.25)]]), stroke: look.edge, width: 1.1 });
      LANES.forEach((x, i) => {
        const u = on("lane" + i), up = i === 1 || i === 3, a = [x, TOP + LIP], b = [x, BOT - LIP]; if (u <= 0) return;
        if (!i) g.cord([[x, TOP - 62], [x, TOP + LIP]], T, look.string, { light: 0.5 }); if (u < 1) run("lane" + i); else { const amp = smooth((D - PATH["lane" + i].b) / 260); g.cord([[x, TOP], a], T, look.string).cord([b, [x, BOT]], T, look.string); string(g, look, a, b, { modes: MODES[i] ?? ALL, t: q, amp, thick: T, ghosts: 19, shadow: [7, 9] }); }
        if (i < 4) run("turn" + i);
      });
      run("out");
      LANES.forEach((x, i) => { if (i) end([x, i === 1 || i === 3 ? BOT : TOP]); if (i < 4) end([x, i % 2 ? TOP : BOT]); });
      const ink = shade(look.ivory, 0.1); LANES.forEach((x, i) => { const y = BOT + 30; if (i === 0) g.type("1", [x, y], 25, { fill: ink }); else if (i < 4) g.type("1", [x - 7, y - 6], 18, { fill: ink }).type(String(i + 1), [x + 7, y + 6], 18, { fill: ink }).line([[x - 7, y + 9], [x + 7, y - 9]], { stroke: ink, thick: 1.4 }); });
    }
    if (near(BOT + 100, BR0)) run("out");
    // ---- two notes, 2 swings against 3
    if (near(BR0 - 80, BR1 + 80)) two(g, look, t, view, on("two"));
    if (near(BR1, DC[1])) run("toDial");
    // ---- the ring of twelve notes
    if (near(DC[1], DRUM[1])) run("toDrum");
    if (near(DC[1] - 260, DC[1] + 270)) {
      const w = dialSpace(g), tri = on("triad") * 3, star = on("star") * 13;
      dial(w, look, { caps: { 0: look.string, ...(tri > 0.98 ? { 4: look.amber } : {}), ...(tri > 1.98 ? { 7: look.cobalt } : {}) } });
      if (D > PATH.triad.a) lace(w, look, WEB, { upto: tri + star, thick: T }); w.done();
    }
    // ---- the drum and the beads it sends down
    if (near(DRUM[1] - 420, CUP + 200)) {
      const u = on("beads"), R = strokes(t, RIGHT, LOOP), L = strokes(t, LEFT, LOOP), go = u > 0 ? 1 : 0;
      if (u > 0) { run("beads"); }
      const w = drumSpace(g), hit = (h, p) => [...p, go * clamp(1 - h.since / 0.34)];
      drum(w, look, { ...DR, laced: on("lacing"), hits: [hit(R, [58, 6]), hit(L, [-58, 6])] });
      stick(w, look, { tip: [58, 6, DR.h], turn: 24, lift: R.lift, long: 400 }); stick(w, look, { tip: [-58, 6, DR.h], turn: 156, lift: L.lift, long: 400, layer: 3.1 }); w.done();
    }
    // ---- the board and the air
    if (near(BOARD - 400, BOARD + 600)) {
      const a = smooth(part(D, PATH.sing.b, PATH.sing.b + 300));
      air(g, look, ripples([X, BOARD], { A: 15 * a, wave: 120, t: q + 0.25, lean: TILT - Math.PI / 2, near: 60 }), { step: 9.5, area: [-2000, BOARD - 420, 3000, BOARD + 480], fade: (p) => smooth(part(p[1], BOARD - 400, BOARD - 250)) * (1 - smooth(part(p[1], BOARD + 300, BOARD + 470))) });
    }
    if (near(CUP, BOARD)) { const u = on("sing"); if (u < 1) run("sing"); else string(g, look, [X, CUP + 40], add([X, BOARD], NORMAL, bend(q, smooth(part(D, PATH.sing.b, PATH.sing.b + 300)))), { modes: [[1, 1]], amp: 20 * smooth((D - PATH.sing.b) / 300), t: q, thick: T, ghosts: 17 }); }
    // ---- the violin
    if (near(VY - 460 * KV, VY + 200 * KV)) {
      run("toPeg"); const o = { at: [X, VY], k: KV }, v = Math.cos(t * 0.8), u = on("home"), dir = Math.sign(v);
      violinTop(g, look, o); violinStrings(g, look, { ...o, red: u > 0 ? 2 : -1, amp: 7 * u * smooth(Math.abs(v) * 2.4), shape: (a, b) => -dir * bowed(a, b), t: q });
      bow(g, look, { at: [X + KV * (s.bow + s.sway * Math.sin(t * 0.8)), VY - 34 * KV], k: KV });
    } else if (near(BOARD, VY)) run("toPeg");
    if (near(BOARD - 400, BOARD + 400)) board(g, look, bend(q, smooth(part(D, PATH.sing.b, PATH.sing.b + 300))));
    // beads and cup sit over the string
    if (near(DRUM[1], CUP + 160)) {
      const u = on("beads"), y0 = LACE + 4, long = (CUP - y0) * clamp(u * 1.02); if (u > 0) { for (const { s: a, k } of beadsAt(t, RIGHT, LOOP, PACE, long)) bead(g, look, [X, y0 + a], (k ? 14 : 20) * smooth(0.2 + a / 24), k ? look.ivory : look.string); for (const { s: a } of beadsAt(t, LEFT, LOOP, PACE, long)) bead(g, look, [X, y0 + a], 14 * smooth(0.2 + a / 24), look.cobalt); }
      cup(g, look);
    }
  },
};
function beam(g, look, x0, x1, y) {
  const h = 74, b = [[x0, y - h / 2], [x1, y - h / 2], [x1, y + h / 2], [x0, y + h / 2]]; cast(g, look, b, [9, 13], 0.4);
  g.rect(x0, y - h / 2, x1 - x0, h, { r: 7, fill: g.linear([0, y - h / 2], [0, y + h / 2], [[0, shade(look.rosewood, 0.26)], [0.2, look.rosewood], [1, shade(look.rosewood, -0.24)]]), stroke: look.edge, width: 1.3 });
  g.line(range(12, (i) => { const v = y - h / 2 + 5 + i * 5.8; return range(24, (j) => [lerp(x0 + 5, x1 - 5, j / 23), v + Math.sin(j * 0.6 + i) * 1.1]); }), { stroke: shade(look.rosewood, -0.4), width: 0.8, alpha: 0.4 });
}
/** The two notes as cords over time. Every UNIT the red one has swung twice and the blue one three times. */
function two(g, look, t, view, u) {
  const y0 = BR0 + 37, y1 = BR1 - 37, full = (y) => smooth(part(y, y0, y0 + 130)) * (1 - smooth(part(y, y1 - 130, y1))), th = (y) => TAU * ((y - y0) / UNIT - t * 0.09), f = (n) => (y) => [X + WAVE * full(y) * Math.sin(n * th(y)), y];
  for (const y of [BR0, BR1]) { beam(g, look, X - 95, X + 95, y); if (u > (y - BR0) / (BR1 - BR0) - 0.01 && u > 0) { g.cord([[X, y - 40], [X, y + 40]], T, look.string, { light: 0.5 }); g.cord([[X + 34, y], [X + 34, y], ...(y === BR0 ? [[X + 8, y + 37]] : [[X + 8, y - 37]])], T, look.cobalt); } pin(g, look, [X + 34, y], 8); }
  const top = lerp(y0, y1, u), a = Math.max(y0, view[1] - 20), b = Math.min(top, view[3] + 20); if (b <= a) return;
  const cord = (n, c, p, q) => { const m = Math.max(3, Math.ceil((q - p) / 2.6)), pts = range(m + 1, (i) => f(n)(lerp(p, q, i / m))); g.cord(pts, 9, c, { light: 0 }).line(pts.map((v) => add(v, [-0.9, -2.3])), { stroke: shade(c, 0.6), thick: 1.5, alpha: 0.85, cap: "butt" }); };
  for (const n of [3, 2]) g.line(range(260, (i) => add(f(n)(lerp(a, b, i / 259)), [9, 11])), { stroke: look.shadow, thick: 9, alpha: 0.24 });
  cord(2, look.string, a, b); cord(3, look.cobalt, a, b);
  // over and under: the cords cross at these turns, and red is on top at every other one
  const from = Math.floor(th(a) / TAU) - 1, to = Math.ceil(th(b) / TAU) + 1, yOf = (q) => y0 + (q / TAU + t * 0.09) * UNIT;
  for (let k = from; k <= to; k++) for (const c of [108, 252]) { const y = yOf(k * TAU + (c * Math.PI) / 180); if (y - 9 > a && y + 9 < b) cord(2, look.string, y - 9, y + 9); }
  for (let k = from; k <= to; k++) { const y = yOf(k * TAU); if (y < a + 10 || y > b - 10 || full(y) < 0.5) continue; g.circle([X + 3, y + 4], 19, { stroke: look.shadow, thick: 6, alpha: 0.28 }).circle([X, y], 18, { stroke: look.edge, thick: 6 + 2 * g.px }).circle([X, y], 18, { stroke: look.brass, thick: 6 }).arc([X, y], 18.6, 3.3, 4.9, { stroke: shade(look.brass, 0.7), thick: 1.8 }); }
}
/** The thin board the string is tied to. b: how far its middle has bent. */
function board(g, look, b) {
  const W = 250, wood = (x0, x1, c) => g.linear([x0, 0], [x1, 0], [[0, shade(c, 0.24)], [1, shade(c, -0.26)]]), edge = (o) => range(61, (i) => { const x = lerp(-W, W, i / 60); return [x, o - b * Math.cos((Math.PI * x) / (2 * W)) ** 2]; });
  g.with({ at: [X, BOARD], rot: TILT }, () => {
    g.poly([...edge(-8), ...edge(8).reverse()], { fill: g.linear([0, -10], [0, 10], [[0, shade(look.spruce, 0.4)], [0.5, look.spruce], [1, shade(look.spruce, -0.3)]]), stroke: look.edge, width: 1.3 }).line([-3.5, 0.5, 4].map(edge), { stroke: shade(look.spruce, -0.4), width: 0.9, alpha: 0.5 });
    for (const e of [-1, 1]) g.rect(e * W - 22, -34, 44, 68, { r: 5, fill: wood(e * W - 22, e * W + 22, look.rosewood), stroke: look.edge, width: 1.3 });
    g.rect(-17, 8 - b, 34, 11, { r: 3, fill: wood(-17, 17, look.brass), stroke: look.edge, width: 1.1 }).rect(-13, -14 - b, 26, 6, { r: 2, fill: wood(-13, 13, look.brass), stroke: look.edge, width: 1.1 });
  });
}
function cup(g, look) { const w = space(g, { yaw: 0, pitch: 24, at: [X, CUP + 62] }); w.lathe({ profile: [[7, -6], [15, 0], [20, 12], [14, 26], [22, 44], [30, 58], [31, 70], [27, 74]], color: look.rosewood, inside: shade(look.rosewood, -0.5), open: true, n: 56, creases: [2, 5] }).done(); }
