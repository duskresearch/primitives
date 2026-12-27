import { clamp, phase, rad, range, smooth } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import { FRAME, S, THICK, at, board, controls, flat, glide, moves, pieces, play, rim, table } from "./parts.mjs";

// A back-rank mate. The rook runs from e8 to e1, and the king is shut in by the row it controls and by his own three pawns.
const HOME = { g1: "K", f2: "P", g2: "P", h2: "P", b7: "Q", g8: "k", f7: "p", g7: "p", h7: "p", e8: "r*" }, FROM = "e8", TO = "e1", KING = "g1", QUEEN = "b7", WALL = ["f", "g", "h"];
/** The position by the rules: has the rook arrived, and which pawns have stepped up. */
const position = (s) => { let pos = s.rook > 0.5 ? play(HOME, FROM, TO) : HOME; for (const f of WALL) if (s[f] > 0.5) pos = play(pos, f + 2, f + 3); return pos; };
/** What the rook controls once the king steps off his square, so the square behind him counts too. */
const swept = (pos, from) => { const { [KING]: _, ...rest } = pos; return controls(rest, from); };
const dist = (a, b) => Math.hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1]) / 60;
/** Squares lighting up one after another, outward from a piece. */
const spill = (list, from, k) => Object.fromEntries(list.map((q) => [q, phase(k, 0.08 * dist(from, q), 0.36 + 0.08 * dist(from, q))]));
const view = (s, { tall }, g, look = { ink: "", edge: "" }) => table(g, look, { yaw: s.yaw + (tall ? s.turn : 0), pitch: s.pitch + (tall ? s.up : 0), focus: [s.fx, s.fy, 0] });
const pawnAt = (s, f) => glide(f + 2, f + 3, s[f], 0);

export default {
  ask: "How can a king be beaten if nobody ever captures him?",
  opening: { yaw: 160, pitch: 15, up: 0, turn: 0, fx: 120, fy: -190, lx: 0, ly: 0, lamp: 250, rook: 0, red: 0, reach: 0, out: 0, f: 0, g: 0, h: 0 },
  frame: [-130, -120, 260, 160], tall: [-90, -130, 180, 220],
  title: { set: { rook: 1, red: 1, turn: -16, up: 9 }, frame: [-120, -112, 240, 148], tallRoom: [0.05, 0.12, 0.95, 0.66], tall: [-106, -138, 216, 236] },
  beats: [
    { say: "The white king sits at home behind three of his own pawns. It looks like the safest corner of the board.", at: "bl", set: { yaw: 204, pitch: 18, fx: 150, fy: -180 }, frame: [-110, -112, 220, 150], tall: [-72, -178, 150, 246] },
    { say: "White has a queen against a rook. But she has gone to the far side to win a pawn, and it is Black's move.", at: "br", room: [0.03, 0.08, 0.8, 0.95], set: { yaw: 210, pitch: 44, up: 16, turn: -22, fx: 0, fy: 0, lamp: 900 }, frame: [-364, -276, 728, 530], tall: [-228, -385, 456, 640] },
    { say: "The red rook runs down the open column to the last row and attacks the king along it. This is check, and White has to answer it at once.", at: "l", set: { rook: 1, red: 1, yaw: 152, pitch: 30, up: 24, turn: 22, fx: 60, fy: -100, lamp: 480 }, frame: [-226, -168, 374, 326], tall: [-192, -190, 280, 440] },
    { say: "He could step away, but the red row runs under him and out the other side, so both squares beside him are controlled. His own pawns fill the other three.", at: "l", set: { rook: 1, red: 1, pitch: 60, yaw: 188, fx: 150, fy: -180, lamp: 300 }, frame: [-128, -102, 226, 200], tall: [-95, -150, 190, 260] },
    { say: "Only the queen is free to take the rook or block it, and the teal squares she controls miss both squares framed in gold. Whatever White does, the rook will take the king next.", at: "r", set: { rook: 1, red: 1, reach: 1, yaw: 194, pitch: 58, up: 12, turn: -14, fx: 0, fy: 0, lamp: 900 }, frame: [-306, -272, 584, 546], tall: [-226, -385, 452, 640] },
    { say: "So the game stops one move before anybody can take the king.", size: "l", at: "r", room: [0, 0.08, 0.62, 1], set: { rook: 1, red: 1, pitch: 12, yaw: 122, turn: -8, up: 3, fx: 150, fy: -210, lamp: 200 }, frame: [-63, -108, 164, 134], tall: [-46, -112, 108, 150] },
    { say: "If one pawn had moved up earlier, the king could step out behind it and the game would go on. It is checkmate only when he is attacked and no move can save him.", at: "bl", set: { rook: 1, red: 1, h: 1, out: 1, pitch: 36, yaw: 200, fx: 130, fy: -170 }, frame: [-146, -116, 292, 226], tall: [-112, -192, 208, 300] },
  ],
  thumb: 6,
  play: { say: "Save the king by moving a pawn up earlier. Open one square for him, then give him three ways out at once.", at: "bl", set: { h: 0, g: 0, f: 0 } },
  handles: WALL.map((f) => ({ key: f, min: 0, max: 1, label: `Pawn on the ${f} column, one step forward`, from: 8, value: (s) => { const n = moves(position(s), KING).length; return `${s[f] > 0.5 ? "One step up" : "On its first square"}. The king has ${n ? `${n} ${n > 1 ? "ways" : "way"} out` : "no way out, so it is checkmate"}`; }, at: (s, env) => { const p = pawnAt(s, f); return view(s, env).p([p[0], p[1], 42]); } })),
  draw(g, s, env) {
    const { look } = env, w = view(s, env, g, look), pos = position(s), rook = s.rook > 0.5 ? TO : FROM;
    board(w, look, { names: clamp(Math.cos(rad(w.yaw)) * 3), tiles: spill(swept(pos, rook), rook, phase(s.red, 0.55, 1)), more: [{ tiles: spill(controls(pos, QUEEN), QUEEN, s.reach), color: look.teal }], lamp: [s.fx + s.lx, s.fy + s.ly, s.lamp, 1] });
    // seen from Black's side, the shadow under the board and the line along its edge would stay lit beyond the lamp: put them in the dark too
    const dusk = (d) => d.radial([s.fx + s.lx, -s.fy - s.ly], s.lamp * 1.2, range(13, (i) => [i / 12, alpha(look.ground, smooth((i / 10 - 0.45) / 0.75))])), box = (e) => [[-e, -e], [e, -e], [e, e], [-e, e]];
    flat(w, (d) => d.rect(-272, -290, 600, 594, { fill: dusk(d) }), { z: -THICK, layer: -4.5 });
    flat(w, (d) => d.poly([box(4 * S + FRAME - 0.5), box(4 * S + FRAME + 6)], { fill: dusk(d), rule: "evenodd" }), { z: 0.1, layer: -0.89 });
    if (s.reach) for (const q of ["e1", "f1"]) rim(w, look, q, q, { alpha: phase(s.reach, 0.6, 1) });
    const list = Object.entries(HOME).map(([q, p]) => ({ p, at: q === FROM ? glide(FROM, TO, s.rook, 10) : WALL.includes(q[0]) && q[1] === "2" ? pawnAt(s, q[0]) : at(q) }));
    if (s.out) for (const q of moves(pos, KING)) { const k = s.out * phase(s[q[0]], 0.5, 0.95); rim(w, look, q, q, { alpha: k }); if (k > 0.01) list.push({ p: "K", at: at(q), ghost: 0.45 * k }); }
    pieces(w, look, list);
    w.done();
  },
  notes: {
    answer: "The game stops one move before the capture. When a king is attacked, the player has to step away, put a piece in between, or take the attacker. If none of the three can be done, that is checkmate, and the game is lost with the king still on his square.",
    meet: [["Early chess in India", "Around 1,400 years ago the king could be captured, and that ended the game. Players in Persia are said to have added a warning first, so nobody would lose their king by accident. That warning is check."], ["The square behind the pawn", "Players call it luft, the German word for air. Moving one pawn early, to give the king some, is a common way to guard against this trap."], ["Tournaments", "Checkmate is rarely played out between strong players. The one who sees it coming usually gives up the game first."]],
    number: ["2 moves", "The quickest checkmate there is, called fool's mate. White pushes the wrong two pawns, and Black's queen ends the game on the second move."],
    wrong: ["You win by capturing the king.", "The king is never captured. The game ends one move before that, as soon as nothing can prevent it."],
    about: { name: "Checkmate", wiki: "https://en.wikipedia.org/wiki/Checkmate" }, see: ["chess/stalemate", "chess/rook"],
  },
};
