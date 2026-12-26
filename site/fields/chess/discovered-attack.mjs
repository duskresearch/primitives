// The red rook never moves until the end. Black's knight steps off its line and checks the king, so one move makes two attacks. Every answer White has is tried by the rules in parts.mjs before the page will load.
import { part, phase, range, smooth, sub } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import look from "./look.mjs";
import { at, board, controls, fileRank, flat, glide, inCheck, moves, pieces, play, rim, sideOf, stud, table, trail } from "./parts.mjs";

const POS = { e8: "r*", e6: "n", c8: "k", e2: "Q", b3: "K" }, HOME = "e6", QUIET = "g5", CHECK = "c5", RUN = "c3";
const all = (pos, side) => Object.keys(pos).filter((q) => sideOf(pos[q]) === side).flatMap((q) => moves(pos, q).map((t) => [q, t]));
const file = (pos) => controls(pos, "e8").filter((q) => q[0] === "e"), SHUT = file(POS), OPEN = file(play(POS, HOME, CHECK)); // the rook's line down the board, blocked and open
/** For each knight jump: does it check the king, and what does White do next? */
const JUMPS = Object.fromEntries(moves(POS, HOME).map((q) => {
  const pos = play(POS, HOME, q), check = inCheck(pos, "white");
  if (check) { for (const [a, b] of all(pos, "white")) { const next = play(pos, a, b); if (!moves(next, "e8").includes("e2") || all(play(next, "e8", "e2"), "white").some((m) => m[1] === "e2")) throw new Error(`${q}: ${a} ${b} saves the queen`); } return [q, { check, white: ["b3", RUN] }]; }
  const taken = moves(pos, "e2").includes("e8") && !all(play(pos, "e2", "e8"), "black").some((m) => m[1] === "e8");
  return [q, { check, white: ["e2", taken ? "e8" : "c4"] }];
}));
if (!JUMPS[CHECK].check || JUMPS[QUIET].check || JUMPS[QUIET].white[1] !== "e8") throw new Error("The jumps are not what the words say");
const STEPS = moves(play(POS, HOME, CHECK), "b3"), RING = ["c7", "d8", "f8", "g7", QUIET, "f4", "d4", CHECK]; // the king's ways out, and the knight's eight squares in a ring
if (RING.length !== moves(POS, HOME).length || !RING.every((q) => JUMPS[q])) throw new Error("The ring is not where the knight can go");
/** Where the knight is when the grip stands at v: on a square of the ring, or in the air between two. */
const around = (v) => { const i = Math.min(Math.floor(v), RING.length - 2); return glide(RING[i], RING[i + 1], v - i, 34); };

const view = (g, s, env) => table(g, look, { yaw: env?.tall ? s.yawT : s.yaw, pitch: env?.tall ? s.pitchT : s.pitch, focus: [s.fx, s.fy, 0] });
/** The page box that holds these points, seen through this camera: [square, height]. pad: top, right, bottom, left. */
const box = (cam, tall, list, pad = [0, 0, 0, 0]) => { const w = view(null, cam, { tall }), q = list.map(([sq, z = 0]) => w.p(at(sq, z))), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const cam = (sq, yaw, pitch, yawT = yaw, pitchT = pitch, x = 0, y = 0) => ({ yaw, pitch, yawT, pitchT, fx: at(sq)[0] + x, fy: at(sq)[1] + y });

const DOOR = cam("e5", 196, 22, 188, 30), AISLE = cam("e5", 216, 18, 204, 26), LANE = cam("e5", 202, 27, 194, 36), HIT = cam("e8", 210, 20, 204, 26), MAP = cam("e5", 196, 43, 190, 50), RUNS = cam("c3", 340, 32, 352, 50), FALL = cam("e2", 320, 20, 322, 30), HAND = cam("e5", 310, 36, 376, 54);
const LINE = [["e8"], ["e8", 60], ["e2"], ["e2", 95]];
const same = (cam, list, pad, padT = pad) => ({ frame: box(cam, 0, list, pad), tall: box(cam, 1, list, padT) });
export default {
  ask: "How can a piece attack without moving at all?",
  opening: { ...DOOR, lx: -70, ly: -20, lamp: 290, camp: 1, hop: 0.5, way: 4, eat: 0, king: 0, steps: 0, win: 0, ell: 0, ring: 0 },
  ...same(AISLE, [...LINE, ["b3", 100]], [10, 40, 24, 24]),
  title: { set: {}, ...same(DOOR, [...LINE, ["b3", 60], ["c8"]], [10, 40, 20, 30], [10, 34, 20, 30]), room: [0.38, 0.08, 1, 0.94] },
  beats: [
    { say: "The red rook and White's queen face each other down one column. Black's own knight stands between them, so nothing can happen yet.", at: "l", set: { ...AISLE, hop: 0, camp: 0, lamp: 238, lx: -50, ly: 10 }, room: [0.37, 0.1, 1, 0.97] },
    { say: "The knight jumps aside. The red rook has not moved, and now it attacks the queen.", at: "bl", set: { ...LANE, hop: -1, lamp: 290, lx: 0, ly: -30 }, ...same(LANE, [...LINE, ["g5"], ["b3", 100], ["c8"]], [10, 10, 10, 20], [10, 22, 24, 20]), room: [0.02, 0.1, 0.98, 0.83] },
    { say: "But it is White's turn, and an open line works both ways. The queen runs up it and takes the red rook.", at: "bl", set: { ...HIT, hop: -1, eat: 1, lamp: 240, lx: 0, ly: -30 }, frame: box(HIT, 0, [["g5"], ["e8", 100], ["c8", 96], ["e8"]], [6, 34, 56, 30]), tall: box(HIT, 1, [["e8"], ["c8", 98], ["e6"]], [20, 24, 60, 34]), room: [0.02, 0.12, 0.98, 0.86] },
    { say: "So the knight needs a better square. From this one it attacks White's king. One move has made two attacks, by two different pieces.", at: "tl", set: { ...MAP, hop: 1, ell: 1, ring: 1, lamp: 285, lx: -50, ly: 10 }, ...same(MAP, [["e8"], ["e2", 95], ["b3", 90], ["a4"], ["c8"]], [10, 26, 20, 24]), room: [0.53, 0.13, 1, 0.98] },
    { say: "White gets one move, and the king has to be saved first.", size: "l", at: "tl", set: { ...RUNS, hop: 1, ring: 1, steps: 1, camp: 0, lamp: 300, lx: 90, ly: 40 }, ...same(RUNS, [["a2"], ["e2"], ["e8", 60], ["c5", 70]], [6, 26, 26, 26], [6, 26, 20, 16]), room: [0.02, 0.14, 0.98, 0.99], tallRoom: [0.02, 0.18, 0.98, 0.93] },
    { say: "The king steps away and the rook takes the queen. This is a discovered attack: one piece moves, and the piece behind it does the damage.", at: "br", set: { ...FALL, hop: 1, king: 1, win: 1, camp: 0, lamp: 290, lx: -20, ly: 40 }, frame: box(FALL, 0, [["e2"], ["c3", 100], ["e5"], ["d1"]], [6, 20, 30, 110]), tall: box(FALL, 1, [["e2"], ["c3", 100], ["e3"], ["c5", 70]], [10, 24, 50, 152]), room: [0.02, 0.11, 0.98, 0.85] },
  ],
  play: { say: "Put the knight on one of its eight squares, then let White answer. Two of the eight win the queen. Find both.", at: "bl", set: { ...HAND, hop: -1, king: 0, win: 0, steps: 0, camp: 1, lamp: 460, lx: -40, ly: 30 }, frame: box(HAND, 0, [["e2"], ["a2"], ["c8", 100], ["g5"], ["f8"]], [6, 40, 30, 60]), tall: box(HAND, 1, [["e2"], ["b3"], ["c8", 98], ["e8", 60], ["g5"], ["g7"]], [6, 46, 26, 30]), tallRoom: [0, 0.16, 1, 0.74], room: [0.02, 0.11, 0.98, 0.84] },
  buttons: [{ name: "answer", label: "Let White answer", from: 7, lasts: 3.4 }],
  handles: [{ key: "way", min: 0, max: 7, step: 1, glide: true, label: "The knight's square", from: 7,
    value: (s) => { const q = RING[Math.round(s.way)], j = JUMPS[q]; return `Knight on ${q}. ${j.check ? "It attacks White's king, and the rook will win the queen" : j.white[1] === "e8" ? "White's queen can take the rook" : "White's queen can get away"}`; },
    at: (s, env) => { const [x, y, z] = around(s.way); return view(null, s, env).p([x, y, z + 40]); },
    drag: (p, s, env) => { const w = view(null, s, env), far = RING.map((q) => Math.hypot(...sub(w.p(at(q, 40)), p))); return far.indexOf(Math.min(...far)); } }],
  draw(g, s, env) {
    const w = view(g, s, env), hands = env.hands, t = hands ? env.since.answer : 1e9, tiles = {}, more = {};
    // whose jump, and how far each move has gone. Only the last stage, once the knight has landed there, belongs to the reader's hand
    const mine = hands && s.hop < -0.999, way = mine ? RING[Math.round(s.way)] : s.hop < 0 ? QUIET : CHECK, jump = JUMPS[way], pressed = mine && t < 1e6, first = pressed ? part(t, 0, 1.1) : 0, goal = mine ? jump.white[1] : "e8", taking = goal === "e8";
    const eat = pressed ? (jump.check ? 0 : first) : mine ? 0 : 0.86 * phase(s.eat, 0.5, 1), king = pressed ? (jump.check ? first : 0) : phase(s.king, 0, 0.5), win = pressed ? (jump.check ? part(t, 1.3, 2.7) : 0) : 0.86 * phase(s.win, 0.5, 1);
    const off = Math.abs(s.hop), hop = glide(HOME, way === CHECK && !mine ? CHECK : QUIET, off, 78), held = around(s.way), start = at(QUIET), knight = [hop[0] + held[0] - start[0], hop[1] + held[1] - start[1], hop[2] + held[2]];
    // a capture is a push: the piece that arrives shoves the other off its square, and that one topples
    const queen = glide("e2", goal, smooth(part(eat, 0, 0.6))), red = glide("e8", "e2", smooth(part(win, 0, 0.6))), slain = taking ? part(eat, 0.42, 1) : 0, lost = part(win, 0.42, 1);
    const shoved = eat > 0 && taking ? Math.max(0, 40 - (red[1] - queen[1])) : 0, pushed = win > 0 ? Math.max(0, 40 - (red[1] - queen[1])) : 0;
    // the column: red as far as the rook can see. It turns teal, square by square, ahead of the queen when she uses it
    const open = phase(off, 0.12, 0.5);
    for (const q of OPEN) { const i = OPEN.indexOf(q), turn = taking ? part(eat, 0.045 * (5 - i), 0.045 * (5 - i) + 0.12) : 0; tiles[q] = (SHUT.includes(q) ? 1 : phase(open, i / 7, (i + 1.6) / 7.4)) * (1 - phase(turn, 0, 0.5)); more[q] = phase(turn, 0.5, 1); }
    if (!taking) tiles.e1 = phase(eat, 0.4, 0.8);
    const hot = mine ? (jump.check ? 1 - king : 0) : phase(s.ring, 0.7, 1); if (hot > 0) tiles.b3 = hot;
    const [lx, ly] = [s.fx + s.lx, s.fy + s.ly];
    board(w, look, { tiles, more: [{ tiles: more, color: look.teal }], lamp: [lx, ly, s.lamp, 1], names: 0 });
    // the table goes dark with the board, so its shadow does not show beyond the light
    flat(w, (g) => g.rect(-900, -900, 1800, 1800, { fill: g.radial([lx, -ly], s.lamp * 1.2, range(13, (i) => [i / 12, alpha(look.ground, smooth(((i / 12) * 1.2 - 0.45) / 0.75))])) }), { z: -18, layer: -4.5 });
    if (hot > 0.01) rim(w, look, "b3", "b3", { alpha: hot });
    if (hands && !pressed && s.hop < -0.5) for (const q of RING) if (q !== way) stud(w, look, q, { r: 8 * phase(-s.hop, 0.5, 1) });
    if (s.steps > 0.4) for (const q of STEPS) stud(w, look, q, { r: 9 * phase(s.steps, 0.1, 1) });
    const ell = phase(s.ell, 0.7, 1); if (ell > 0) trail(w, look, ["c5", "c3", "b3"], { t: ell, wide: 9 * Math.min(1, 4 * smooth(ell)), start: 26, end: 24 });
    const lit = (p) => Math.min(0.08, w.night(p[0], p[1]));
    pieces(w, look, [
      { p: "r*", at: [red[0] - 40 * slain, red[1] + shoved + 56 * slain, -18 * phase(slain, 0.6, 0.9)], tip: 96 * slain ** 1.4, toward: 100, night: lit(red) },
      { p: "Q", at: [queen[0] - 40 * lost, queen[1] - pushed - 70 * lost, queen[2]], tip: 94 * lost ** 1.4, toward: 240, night: lit(queen) },
      { p: "n", at: knight, tip: 20 * Math.sin(Math.PI * off), toward: s.hop < 0 ? 20 : 200, night: lit(knight) }, { p: "K", at: glide("b3", RUN, king) },
      ...(s.camp > 0.02 ? [{ p: "k", at: "c8", night: 1 - s.camp * (1 - w.night(...at("c8"))) }] : []), // Black's king leaves the light when it has no part in the picture
    ]);
    w.done();
  },
  notes: {
    answer: "It has to be standing behind another piece of its own color, with a target farther along the same line. When the front piece moves, the line opens and the back piece is attacking. If the front piece makes a threat of its own as it goes, that is two attacks in one move, and the other side can usually answer only one.",
    meet: [
      ["Discovered check", "If the target at the end of the line is the king, the piece that moves is free to go nearly anywhere, because the other side must deal with the check."],
      ["Double check", "Sometimes the piece that moves gives check too. No single move can block or take two attackers, so the king has to move."],
      ["A trap in the French Defense", "White lets Black's queen take a knight in the center. Then a bishop gives check as it leaves the queens' column, and White's queen takes Black's."],
    ],
    number: ["2 of 8", "Jumps on this page that win the queen. After either one, White has seven legal moves. All seven move the king, and none of them saves her."],
    wrong: ["The piece that moves does the attacking.", "The main attack comes from the piece that stayed still. The one that moves opens the line and, if it can, makes a second threat."],
    about: { name: "Discovered attack", wiki: "https://en.wikipedia.org/wiki/Discovered_attack" }, see: ["chess/absolute-pin", "chess/skewer", "chess/fork"],
  },
};
