// A bishop, a knight and a king on one diagonal. The knight's legal squares are worked out by the rules in parts.mjs for every arrangement, never typed in.
import { clamp, lerp, part, phase, smoother } from "../../engine/math.mjs";
import look from "./look.mjs";
import { at, board, controls, fileRank, glide, moves, pieces, play, rim, stud, table, trail } from "./parts.mjs";

const HOME = "c6", JUMP = "e5", PATH = ["c2", "b3", "a4"], KINGS = ["d8", "e8", "f8"], REST = { h1: "K", h2: "P", g7: "p", h7: "p" };
/** The position with the bishop on step b of its path and the king on step k. */
const stand = (b, k, o = {}) => ({ ...REST, [HOME]: "n*", [PATH[b]]: "B", [o.queen ? "g8" : KINGS[k]]: "k", [o.pawn ? "b5" : "b7"]: "p", ...(o.queen ? { e8: "q" } : {}) });
/** Squares the bishop controls toward the far side of the board, the way the knight stands. */
const ray = (pos, from) => controls(pos, from).filter((q) => { const [a, b] = fileRank(from), [c, d] = fileRank(q); return c - a === d - b && c > a; });
const LINES = PATH.map((from, b) => ray(stand(b, 1), from)), FREE = PATH.map((_, b) => KINGS.map((_, k) => moves(stand(b, k), HOME)));
const QUEEN = moves(stand(2, 1, { queen: 1 }), HOME), PAWN = stand(2, 1, { pawn: 1 }), BLOCKED = moves(PAWN, HOME), SHORT = ray(PAWN, "a4");
const { [HOME]: _, ...GONE } = stand(2, 1), LONG = ray(GONE, "a4"), PINNED = LINES[2]; // LONG is the line with the knight out of the way
if (FREE.some((row, b) => row.some((list, k) => list.length !== (b === 2 && k === 1 ? 0 : k === 0 ? 7 : 8))) || LONG.join() !== "b5,c6,d7,e8") throw new Error("the pin does not hold");

/** Rest on a square, glide between: 1.3 stays near 1, 1.5 is halfway to 2. */
const settle = (v) => { const i = Math.floor(v), f = v - i; return i + smoother(part(f, 0.22, 0.78)); };
const bishopAt = (s) => { const u = settle(clamp(s.b) * 2), i = Math.min(1, Math.floor(u)); return glide(PATH[i], PATH[i + 1], part(u, i, i + 1)); };
const kingAt = (s) => { const u = settle(clamp(s.k, 0, 2)); return [lerp(at("d8")[0], at("f8")[0], u / 2) + 120 * s.aside, at("e8")[1], 0]; };
/** Where both stand and what is left for the knight, for somebody who can't see the board. */
const spoken = (s) => { const b = Math.round(clamp(s.b) * 2), k = Math.round(clamp(s.k, 0, 2)), n = FREE[b][k].length; return `Bishop on ${PATH[b]}, king on ${KINGS[k]}. ${n ? `The knight can reach ${n} squares` : "The knight can't move"}`; };
/** Phones hold the board at their own angle, so a diagonal can run up a tall screen. */
const view = (g, s, env) => table(g, look, { yaw: env?.tall ? s.yawT : s.yaw, pitch: env?.tall ? s.pitchT : s.pitch, focus: [s.fx, s.fy, 0] });
/** The page box that holds these points, seen through this camera: [square, height]. pad: top, right, bottom, left. */
const box = (cam, tall, list, pad = [0, 0, 0, 0]) => { const w = view(null, cam, { tall }), q = list.map(([sq, z = 0]) => w.p(at(sq, z))), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const cam = (yaw, pitch, yawT = yaw, pitchT = pitch, x = 0, y = 0) => ({ yaw, pitch, yawT, pitchT, fx: at(HOME)[0] + x, fy: at(HOME)[1] + y });

const DOWN = cam(5, 15, 27, 20), HIGH = cam(-16, 47, -10, 50), SIDE = cam(-32, 21, 20, 22), OVER = cam(8, 54, 6, 56), BACK = cam(-26, 36, -8, 56), HAND = cam(45, 40, 45, 50), NEAR = cam(18, 17, 30, 20);
const LINE = [["a4"], ["a4", 78], ["e8"], ["e8", 100]];
export default {
  ask: "How can a piece be stuck when nothing is in its way?",
  opening: { ...DOWN, lamp: 290, lx: 0, ly: 0, names: 1, b: 1, k: 1, lift: 0, hop: 0, run: 0, aim: 0, aside: 0, queen: 0, pawn: 0, studs: 1, lit: 1 },
  frame: box(HIGH, 0, [["a4"], ["a8"], ["e8", 100], ["c2"], ["f4"]], [4, 20, 24, 24]), tall: box(HIGH, 1, [["a4"], ["a8"], ["e8", 100], ["e4"], ["c2"]], [6, 30, 26, 16]),
  title: { at: "tl", set: { lx: 40, ly: 45, names: 0, lamp: 285 }, frame: box(DOWN, 0, LINE, [0, 20, 26, 30]), tall: box(DOWN, 1, LINE, [6, 26, 24, 26]), room: [0.12, 0.16, 0.98, 0.98], tallRoom: [0, 0.25, 1, 0.98] },
  beats: [
    { say: "A knight jumps in an L, two squares and then one to the side. The red knight can reach eight squares. Each has a brass stud.", at: "l", set: { ...HIGH, b: 0, lamp: 400, lit: 0 }, room: [0.36, 0.13, 1, 0.98] },
    { say: "White's bishop slides over, and the red knight can't move at all.", size: "l", at: "l", set: { ...HIGH, lamp: 340 }, room: [0.39, 0.13, 1.03, 0.98] },
    { say: "Nothing touched the knight. Lift it off its square, and the bishop's line runs on underneath, all the way to the black king.", at: "bl", set: { ...SIDE, lift: 1, run: 1, lamp: 270 }, frame: box(SIDE, 0, [...LINE, ["c6", 178]], [0, 30, 26, 30]), tall: box(SIDE, 1, [...LINE, ["c6", 178]], [0, 34, 24, 30]), room: [0.03, 0.08, 0.97, 0.82] },
    { say: "If the knight jumped away, the bishop could take the king. A move that leaves your own king open to capture is against the rules. So the knight has to stay.", at: "l", set: { ...OVER, hop: 1, run: 1, aim: 1, studs: 0, lamp: 270 }, frame: box(OVER, 0, [["a4"], ["e8", 100], ["f4"], ["a8"]], [4, 6, 30, 60]), tall: box(OVER, 1, [["a4"], ["e8", 100], ["f4"]], [0, 0, 16, 26]), room: [0.36, 0.13, 1, 0.98] },
    { say: "Stand a queen behind the knight in place of the king, and the knight may move again. It would cost the queen, but the rules allow it. Only a king makes the pin absolute.", at: "bl", set: { ...BACK, aside: 1, queen: 1, lamp: 300 }, frame: box(BACK, 0, [["a4"], ["a8"], ["e8", 90], ["d4"], ["g8", 100]], [0, 30, 0, 60]), tall: box(BACK, 1, [["a4"], ["a8"], ["e8", 90], ["d4"]], [10, 40, 10, 20]) },
    { say: "The king is back. The knight was stuck because it alone stood between the king and the bishop. Now a black pawn steps in, and all eight squares open again.", at: "br", set: { ...NEAR, pawn: 1, lamp: 240 }, frame: box(NEAR, 0, [["a4"], ["a4", 80], ["b5"], ["c6", 70], ["d6"]], [0, 0, 10, 0]), tall: box(NEAR, 1, [["a4"], ["a4", 80], ["b5"], ["c6", 78]], [6, 26, 24, 26]) },
  ],
  play: { say: "Slide the bishop and the king. Of the nine ways to place them, only one leaves the knight stuck. Find it.", at: "tl", set: { ...HAND, b: 0, k: 2, pawn: 0, lamp: 400, lx: 0, ly: -30 }, frame: box(HAND, 0, [["c2"], ["a4"], ["a8"], ["f8", 100]], [4, 284, 26, 135]), tall: box(HAND, 1, [["a7"], ["b8"], ["c2"], ["h7"], ["f8", 100]], [10, 36, 40, 26]), room: [0, 0.28, 1, 1] },
  handles: [
    { key: "b", min: 0, max: 1, step: 0.5, glide: true, label: "Bishop, from c2 to a4", from: 7, value: spoken, at: (s, env) => { const p = bishopAt(s); return view(null, s, env).p([p[0], p[1], 40]); } },
    { key: "k", min: 0, max: 2, step: 1, glide: true, label: "King, from d8 to f8", from: 7, value: spoken, at: (s, env) => { const p = kingAt(s); return view(null, s, env).p([p[0], p[1], 50]); } },
  ],
  draw(g, s, env) {
    const w = view(g, s, env), free = {}, tiles = {}, put = (o, list, k) => { if (k > 0) for (const q of list) o[q] = (o[q] ?? 0) + k; };
    // studs blend between the nearest squares of bishop and king, and a line lights once the bishop is nearly on its square
    const bu = settle(clamp(s.b) * 2), ku = settle(clamp(s.k, 0, 2)), bi = Math.min(1, Math.floor(bu)), ki = Math.min(1, Math.floor(ku)), other = clamp(s.queen + s.pawn), step = phase(s.pawn, 0.5, 1);
    for (const i of [0, 1]) for (const j of [0, 1]) put(free, FREE[bi + i][ki + j], (i ? bu - bi : 1 - bu + bi) * (j ? ku - ki : 1 - ku + ki) * (1 - other));
    LINES.forEach((line, i) => put(tiles, line, phase(1 - Math.abs(bu - i), 0.5, 1) * phase(s.lit, 0.5, 1) * (1 - clamp(s.queen + step))));
    put(free, QUEEN, s.queen); put(tiles, PINNED, s.queen); put(free, BLOCKED, s.pawn); put(tiles, SHORT, step);
    put(tiles, ["d7"], phase(s.run, 0.1, 0.45)); put(tiles, ["e8"], phase(s.run, 0.55, 0.9)); // with the knight gone, the line runs on to the king
    board(w, look, { more: [{ tiles, color: look.teal }], lamp: [s.fx + s.lx, s.fy + s.ly, s.lamp, 1], names: s.names });
    if (s.run) rim(w, look, "e8", "e8", { alpha: phase(s.run, 0.8, 1) });
    const aim = phase(s.aim, 0.5, 1); if (aim) trail(w, look, ["a4", "e8"], { t: aim, start: 24, end: 24, wide: 7 * Math.min(1, 4 * aim) });
    for (const q in free) { const k = phase(free[q] * s.studs, 0.3, 0.9) * (1 - phase(s.lift, 0, 0.2)); if (k > 0.05) stud(w, look, q, { r: 9 * k }); }
    const hop = glide(HOME, JUMP, s.hop, 80), knight = [hop[0], hop[1], hop[2] + 105 * smoother(s.lift)], bishop = bishopAt(s);
    pieces(w, look, [
      ...Object.entries(REST).map(([q, p]) => ({ p, at: q })),
      { p: "p", at: glide("b7", "b5", s.pawn, 10) }, { p: "n*", at: knight }, { p: "B", at: bishop, night: Math.min(0.06, w.night(bishop[0], bishop[1])) }, { p: "k", at: kingAt(s) },
      ...(s.queen > 0.02 ? [{ p: "q", at: at("e8", 420 * (1 - phase(s.queen, 0.35, 1))) }] : []),
    ]);
    w.done();
  },
  notes: {
    answer: "An absolute pin is a piece caught between an enemy bishop, rook or queen and its own king. If it left the line, the king could be captured, and the rules forbid any move that allows that. A pinned knight cannot move at all, because every one of its jumps leaves the line.",
    meet: [
      ["The Ruy Lopez", "In one of the oldest openings, White's third move sends a bishop after a knight. If Black then moves the pawn in front of the queen, the line opens and that knight is pinned to its king."],
      ["Castling", "The king starts on a column that often loses its pawns. Castling moves it off that column before a rook can pin something to it."],
      ["Rooks, bishops and queens", "Pinned along the kind of line they use themselves, they can still slide along it. They can even take the piece that pins them."],
    ],
    number: ["8 to 0", "The number of moves open to the red knight before and after the bishop slides to a4. Nothing touched it."],
    wrong: ["A pinned piece no longer does anything.", "It still guards its squares. The other king may not step onto one of them, even though the pinned piece is not allowed to go there."],
    about: { name: "Pin (chess)", wiki: "https://en.wikipedia.org/wiki/Pin_(chess)" }, see: ["chess/skewer", "chess/knight", "chess/bishop"],
  },
};
