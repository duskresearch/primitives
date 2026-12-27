import { lerp, phase, rad, smooth } from "../../engine/math.mjs";
import { S, THICK, at, beside, board, fileRank, flat, glide, inCheck, moves, pieces, reach, rim, square, squares, stud, table } from "./parts.mjs";

// Two draws. First an army: eight Black pieces control 63 squares, and the white king stands on the last one.
// Then the board clears to a king and queen against a king, where one step of the queen turns the draw into checkmate.
const ARMY = { h8: "r", g1: "r", c4: "b", e5: "b", c6: "n", e7: "n" }, KING = ["f3", "h1"], HELPER = ["d3", "f2"], far = (a, b) => Math.max(...fileRank(a).map((v, i) => Math.abs(v - fileRank(b)[i])));
const view = (s, { tall }, g, look = { ink: "", edge: "" }) => table(g, look, { yaw: s.yaw + (tall ? s.turn : 0), pitch: s.pitch + (tall ? s.up : 0), focus: [s.fx, s.fy, 0] });
/** Column and row of the queen. While the board clears she hurries ahead, so that she never passes behind the white king. */
const path = (s) => { const u = s.clear > 0 && s.clear < 1 ? smooth(Math.min(1, 1.5 * s.clear)) / s.clear : 1; return [s.qf * u, 6 + (s.qr - 6) * u]; };
/** The queen's square. If a king is already there she stops next to him. */
function queenAt(s) {
  const q = path(s).map(Math.round), i = s.clear > 0.5 ? 1 : 0, sq = square(...q);
  return sq === KING[i] ? [q[0], q[1] + 1] : sq === HELPER[i] ? [q[0], q[1] + 1] : null;
}
/** The position by the rules. */
const position = (s) => { const i = s.clear > 0.5 ? 1 : 0; return { ...(i ? {} : ARMY), [KING[i]]: "K", [HELPER[i]]: "k", [square(...(queenAt(s) ?? path(s).map(Math.round)))]: "q*" }; };
const queenSpot = (s) => { const [f, r] = queenAt(s) ?? path(s); return [(f - 3.5) * S, (r - 3.5) * S, 0]; };
/** What the rules say about White, who is to move. */
function verdict(pos) {
  const king = Object.keys(pos).find((q) => pos[q] === "K"), queen = Object.keys(pos).find((q) => pos[q] === "q*"), way = moves(pos, king), hit = inCheck(pos, "white");
  return { king, way, word: way.length ? (way.includes(queen) ? "He takes the queen" : hit ? "Check, but he steps away" : "He can still step away") : hit ? "Checkmate" : "Stalemate, a draw" };
}

export default {
  ask: "How can a side that controls almost the whole board fail to win?",
  opening: { yaw: -34, pitch: 40, up: 0, turn: 0, fx: 90, fy: -30, lamp: 300, red: 1, clear: 0, mark: 0, word: 0, qf: 0, qr: 6 },
  frame: [-280, -240, 560, 460], tall: [-215, -260, 430, 520],
  title: { set: { yaw: -22, pitch: 44 }, frame: [-232, -174, 388, 284], tallRoom: [0.05, 0.08, 0.95, 0.63], tall: [-138, -210, 260, 360] },
  beats: [
    { say: "Black has eight pieces, led by the red queen. White has nothing left but a king, and it is White's move.", at: "l", room: [0.32, 0.07, 0.98, 0.98], set: { yaw: -22, pitch: 44, up: 14, turn: 12, fx: 0, fy: 0, lamp: 900, red: 0 }, frame: [-350, -262, 700, 520], tall: [-250, -461, 500, 740] },
    { say: "Black controls every square except the one White's king is standing on.", size: "l", at: "r", room: [0.01, 0.08, 0.6, 0.97], set: { yaw: 0, pitch: 72, fx: 0, fy: 0, lamp: 900, mark: 1 }, frame: [-268, -268, 536, 540], tall: [-226, -413, 452, 660] },
    { say: "White has to move, and a king may never step onto a square that is controlled. All eight squares around him are red.", at: "l", set: { yaw: -10, pitch: 50, fx: 112, fy: -30, lamp: 176, mark: 1 }, frame: [-172, -130, 290, 246], tall: [-112, -190, 224, 330] },
    { say: "But his own square is bare, so nobody is attacking him and this cannot be checkmate. With no legal move, the game stops as a draw, and that is stalemate.", at: "br", set: { yaw: -50, pitch: 15, fx: 90, fy: -30, lamp: 230, mark: 1 }, frame: [-100, -115, 220, 160], tall: [-72, -125, 124, 180] },
    { say: "With far fewer pieces, Black was winning easily until this queen shut off the white king's last free square without attacking him. It is his move, he has none, and the game is a draw.", at: "bl", set: { clear: 1, qf: 6, qr: 2, yaw: -38, pitch: 36, up: 8, fx: 150, fy: -150, lamp: 330, mark: 1 }, frame: [-190, -150, 320, 260], tall: [-120, -210, 240, 350] },
    { say: "One square to the side, she shuts off the same square and also attacks him, so this is checkmate and Black wins. Taking away every move is only a win if the king is under attack.", at: "br", set: { clear: 1, qf: 7, qr: 2, yaw: -58, pitch: 26, up: 8, fx: 170, fy: -160, lamp: 280, mark: 1 }, frame: [-130, -120, 260, 190], tall: [-80, -200, 192, 280] },
  ],
  play: { say: "Drag the queen. Find a square that wins, and keep off the ones that only draw.", at: "r", room: [0.01, 0.08, 0.65, 0.97], set: { clear: 1, qf: 4, qr: 5, yaw: -20, pitch: 66, up: 4, turn: 12, fx: 0, fy: 0, lamp: 900, mark: 1, word: 1 }, frame: [-345, -305, 690, 650], tall: [-250, -430, 500, 775] },
  handles: [{ key: "qf", keys: ["qf", "qr"], ranges: [[0, 7], [0, 7]], step: 1, value: (s) => { const pos = position(s); return `Queen on ${Object.keys(pos).find((q) => pos[q] === "q*")}. ${verdict(pos).word.replace(/\b[Hh]e\b/, "White's king")}`; }, label: ["The queen's column", "The queen's row"], from: 7, at: (s, env) => { const q = queenSpot(s); return view(s, env).p([q[0], q[1], 48]); }, drag: (p, s, env) => { const q = ground(view(s, env), p, 48); return { qf: q[0], qr: q[1] }; } }],
  draw(g, s, env) {
    const { look } = env, w = view(s, env, g, look), pos = position(s), { king, way, word } = verdict(pos), hold = s.red * (1 - phase(s.clear, 0, 0.35) + phase(s.clear, 0.65, 1)), move = s.clear;
    const others = Object.fromEntries(Object.entries(pos).filter(([, p]) => p !== "q*")), reds = reach(others, "q*", queenAt(s) ?? path(s), "black"), tiles = Object.fromEntries(squares.filter((q) => reds[q]).map((q) => [q, reds[q] * phase(hold, 0.075 * (7 - far(q, king)), 0.45 + 0.075 * (7 - far(q, king)))]));
    board(w, look, { names: 1, tiles, lamp: [s.fx, s.fy, s.lamp, 1] });
    if (s.mark) rim(w, look, king, king, { alpha: s.mark * (1 - Math.sin(Math.PI * move)) });
    if (move > 0.99) for (const q of way) stud(w, look, q, { alpha: s.mark * phase(1 - (reds[q] ?? 0), 0.5, 1) });
    if (s.word) flat(w, (d) => d.type(word, [0, 4 * S + 78], 42, { fill: look.ink, alpha: phase(s.word, 0.7, 1) }), { z: -THICK, layer: -4 });
    const list = [{ p: "K", at: glide(...KING, phase(move, 0.25, 0.85), 14) }, { p: "k", at: glide(...HELPER, phase(move, 0.25, 0.85), 14) }, { p: "q*", at: queenSpot(s) }];
    Object.entries(ARMY).forEach(([q, p], i) => { const u = smooth(phase(move, 0.05 * i, 0.5 + 0.05 * i)), a = at(q), b = beside(i, "black"); if (u < 0.999) list.push({ p, at: [0, 1, 2].map((k) => lerp(a[k], b[k], u) + (k === 2 ? 70 * Math.sin(Math.PI * u) : 0)) }); });
    pieces(w, look, list);
    w.done();
  },
  notes: {
    answer: "If it is your turn, nothing attacks your king, and none of your pieces has a legal move, the game ends at once as a draw. That is stalemate. The side that was winning has taken away every move without attacking the king.",
    meet: [["The Swindle of the Century", "Larry Evans was losing to Samuel Reshevsky in the 1963 US Championship. He gave away his queen, then offered his rook. Taking it would have been stalemate, so the game was drawn."], ["A world championship", "In 1978 Viktor Korchnoi and Anatoly Karpov were not on speaking terms, so neither would offer a draw. Korchnoi ended their fifth game by stalemating Karpov on move 124."], ["Chinese chess", "Xiangqi has no such escape. There, a player who is left without a legal move loses the game."], ["Old England", "In the 1600s and 1700s the rule there was the other way around: the player who was stalemated won. The draw became the standard rule in the 1800s."]],
    number: ["63 of 64", "How many squares Black's eight pieces control in the first drawing. The one they miss is the one that saves White."],
    wrong: ["If your king has no safe square, you have lost.", "Only if he is also under attack and nothing can stop it. If he is safe where he stands and another of your pieces can move, the game goes on. If nothing can move, it is a draw."],
    about: { name: "Stalemate", wiki: "https://en.wikipedia.org/wiki/Stalemate" }, see: ["chess/checkmate", "chess/queen"],
  },
};
/** The square under a page point, for something held `z` above the board. */
function ground(w, q, z) {
  const o = w.p([0, 0, z]), ca = Math.cos(rad(w.yaw)), sa = Math.sin(rad(w.yaw)), u = q[0] - o[0], v = -(q[1] - o[1]) / Math.sin(rad(w.pitch));
  return [(u * ca + v * sa) / S + 3.5, (-u * sa + v * ca) / S + 3.5];
}
