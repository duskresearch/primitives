// The pawn walks from one side of the board to the other, and the camera walks around with it.
// A band of light lies along its file: all a pawn can reach. When it becomes a queen, the light opens to the whole board.
// Where it may go is worked out by the rules in parts.mjs. `f` and `r` are its file and rank, 0 to 7, with fractions on the way.
import { clamp, dist, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import { FRAME, S, at, board, controls, fileRank, flat, moves, pieces, play, square, stud, table, trail } from "./parts.mjs";

const POS = { b8: "k", a7: "p", b7: "p", c7: "p", f7: "p", g7: "p", h7: "p", e7: "p*", e4: "P", d4: "N", f4: "B", a2: "P", b2: "P", f2: "P", h2: "P", h1: "K" };
const LAST = 9; // the pose where the reader takes over
// Every square the pawn can reach from e7, one row at a time, and the position when it stands there.
const WALK = {};
(function visit(sq, pos) { const to = moves(pos, sq).filter((q) => +q[1] === +sq[1] - 1); WALK[sq] = { pos, to }; for (const q of to) if (!WALK[q]) visit(q, play(pos, sq, q)); })("e7", POS);
const EDGES = Object.entries(WALK).flatMap(([a, n]) => n.to.map((b) => ({ a: fileRank(a), b: fileRank(b), to: b })));
const on = (e, t) => [lerp(e.a[0], e.b[0], t), lerp(e.a[1], e.b[1], t)];
/** The nearest point of the walk: on which step, and how far along it. Of two equally near, the one in the same column. */
const nearest = (q) => { let best = { d: 9 }; for (const e of EDGES) { const v = [e.b[0] - e.a[0], e.b[1] - e.a[1]], t = clamp(((q[0] - e.a[0]) * v[0] + (q[1] - e.a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2)), o = on(e, t), d = dist(o, q) + 1e-3 * Math.abs(o[0] - q[0]); if (d < best.d - 1e-9) best = { d, e, t }; } return best; };
/** In the reader's hands a step snaps from square to square. */
const step = (t) => smooth(part(t, 0.3, 0.75));
/** Where it stands and what it can do next, for somebody who can't see the board. */
function spoken(s) {
  const n = nearest([s.f, s.r]), p = on(n.e, step(n.t)), sq = square(Math.round(p[0]), Math.round(p[1])), { pos, to } = WALK[sq];
  if (sq[1] === "1") return `On ${sq} it is a queen, and she attacks ${controls({ ...pos, [sq]: "q" }, sq).length} squares`;
  return `The pawn is on ${sq}. ${to.length ? `It can ${to.map((q) => (pos[q] ? `take on ${q}` : `step to ${q}`)).join(" or ")}` : "It is blocked and can't move again"}`;
}
/** Where the red piece stands now. */
function hero(s, env) {
  const raw = [s.f, s.r], n = nearest(raw), held = env.hands && env.pos > LAST - 0.01 && !(env.since.again < 1.4);
  const p = held ? on(n.e, step(n.t)) : raw, lift = held ? 0 : 70 * smooth(n.d * 1.6) + (n.d < 0.02 ? 5 * Math.sin(Math.PI * n.t) : 0);
  const sq = square(Math.round(p[0]), Math.round(p[1])), away = Math.max(Math.abs(p[0] - Math.round(p[0])), Math.abs(p[1] - Math.round(p[1])));
  return { p, lift, sq, set: lift > 6 ? 0 : 1 - phase(away, 0.05, 0.4), queen: Math.max(s.queen, env.hands ? phase(1 - p[1], 0.55, 0.98) * (held ? 1 : 1 - smooth(n.d * 3)) : 0) }; // carried off the walk, it is a pawn again
}
const view = (g, look, s, env) => table(g, look, { yaw: s.yaw + (env.tall ? s.swing : 0), pitch: s.pitch + (env.tall ? s.lean : 0), focus: [s.fx, s.fy, 0] }); // swing and lean: how a phone looks at it
/** A band of light along one file: x is its middle, wide its half width in millimeters. The rest of the board sinks into the dark. */
function band(w, look, x, wide) {
  const soft = 34 + wide * 0.45, dark = (v) => smooth((Math.abs(v - x) - wide) / soft), B = 4 * S + FRAME;
  w.night = (a) => dark(a);
  flat(w, (g) => { const n = 28, x0 = -B - 1, x1 = B + 1; g.rect(x0, x0, x1 - x0, x1 - x0, { fill: g.linear([x0, 0], [x1, 0], range(n + 1, (i) => [i / n, alpha(look.ground, dark(lerp(x0, x1, i / n)))])) }); }, { layer: -0.9, z: 0.1 });
}
const see = (sq, x = 0, y = 0) => ({ fx: at(sq)[0] + x, fy: at(sq)[1] + y });

export default {
  ask: "Why can the weakest piece on the board become the strongest?",
  opening: { f: 4, r: 6, yaw: 230, pitch: 14, swing: 0, lean: 0, ...see("e7"), wide: 78, may: 0, hit: 0, path: 0, queen: 0, fan: 0 },
  frame: [-130, -120, 260, 190], tall: [-90, -150, 180, 240],
  title: { set: { yaw: 214, swing: -10, pitch: 9, lean: 5 }, frame: [-106, -100, 156, 120], room: [0.36, 0.02, 1, 0.8], tall: [-46, -104, 88, 128] },
  thumb: 6, strip: [2, 4, 6, 8],
  beats: [
    { say: "A pawn walks straight ahead, one square at a time. Only its first step may cover two.", at: "bl", set: { pitch: 34, yaw: 200, ...see("e6"), may: 1 }, frame: [-130, -120, 260, 190], tall: [-90, -150, 180, 240] },
    { say: "It attacks somewhere else: the two squares ahead on the slant.", at: "r", set: { r: 5, yaw: 168, pitch: 46, ...see("e5"), hit: 1 }, frame: [-94, -120, 240, 210], tall: [-84, -150, 168, 230] },
    { say: "So a piece straight ahead stops it. The pawn can't take that piece, and it can't walk around it.", at: "bl", set: { r: 4, yaw: 136, pitch: 10, lean: 14, wide: 33, fx: at("e4")[0], fy: at("e4")[1] + 30 }, frame: [-62, -60, 124, 72], tall: [-42, -72, 84, 118] },
    { say: "A piece on the slant is different. The pawn takes it, and moves over one column.", at: "br", set: { f: 3.56, r: 3.56, yaw: 106, pitch: 22, lean: 12, ...see("d4", 14, 6) }, frame: [-96, -88, 170, 112], tall: [-54, -104, 108, 150] },
    { say: "Every other piece can go back. A pawn never can. Each step it takes is for good.", at: "r", set: { f: 3, r: 1, yaw: 34, pitch: 44, swing: -14, lean: 8, ...see("d5"), path: 1 }, frame: [-240, -190, 470, 400], tall: [-150, -215, 300, 440] },
    { say: "On the last row there is no square ahead of it. It can't turn around, so it would stand here for the rest of the game.", at: "bl", set: { f: 3, r: 0, yaw: 26, pitch: 12, lean: 10, wide: 14, ...see("d1") }, frame: [-66, -62, 116, 78], tall: [-40, -92, 80, 122] },
    { say: "Walk a pawn all the way across, and it can become a queen.", size: "l", at: "r", set: { f: 3, r: 0, yaw: 4, pitch: 20, lean: 6, ...see("d1"), queen: 1, wide: 22 }, frame: [-60, -100, 120, 122], tall: [-40, -114, 80, 138] },
    { say: "A pawn can only go forward, so here it must become another piece. Nearly every player picks a queen. She attacks 21 squares, and one line runs all the way back to the side the pawn came from.", at: "l", set: { f: 3, r: 0, yaw: -14, pitch: 52, swing: 8, lean: 18, fx: 0, fy: 0, queen: 1, wide: 400, fan: 1 }, frame: [-280, -278, 600, 532], tall: [-258, -500, 516, 735] },
  ],
  play: { say: "Walk the pawn along the board. White stands still. Try to pull it back, and find the way that ends in a queen.", at: "bl", set: { f: 4, r: 6, yaw: 68, pitch: 56, swing: -62, lean: 10, fx: 30, fy: 0, queen: 0, fan: 0, wide: 78, hit: 1 }, frame: [-262, -186, 524, 348], tall: [-150, -318, 300, 505] },
  buttons: [{ name: "again", label: "Start again", from: LAST, lasts: 1.4, set: { f: 4, r: 6 } }],
  handles: [{
    key: "f", keys: ["f", "r"], ranges: [[3, 5], [0, 6]], label: ["The pawn's column", "The pawn's row"], from: LAST, value: spoken,
    at: (s, env) => { const h = hero(s, env), q = at(h.p, h.lift + lerp(42, 88, h.queen)); return view(null, env.look, s, env).p(q); },
    // it only ever goes forward: along the step it is on, then along any step that follows
    drag: (p, s, env) => {
      const w = view(null, env.look, s, env), n = nearest([s.f, s.r]), early = n.t < 0.28, best = { d: Infinity };
      const go = (e, from) => { for (let i = 0; i <= 24; i++) { const q = on(e, lerp(from, 1, i / 24)), d = dist(w.p(at(q, lerp(42, 88, phase(step(1 - q[1]), 0.55, 0.98)))), p); if (d < best.d) Object.assign(best, { d, q }); } for (const f of EDGES) if (f.a[0] === e.b[0] && f.a[1] === e.b[1]) go(f, 0); };
      if (early) for (const e of EDGES) { if (e.a[0] === n.e.a[0] && e.a[1] === n.e.a[1]) go(e, 0); } else go(n.e, n.t);
      return { f: best.q[0], r: best.q[1] };
    },
  }],
  draw(g, s, env) {
    const { look } = env, w = view(g, look, s, env), h = hero(s, env), here = WALK[h.sq], tiles = {};
    const now = here ? { ...here.pos, [h.sq]: "p*" } : null;
    if (now && s.hit) for (const q of controls(now, h.sq)) tiles[q] = s.hit * h.set * (1 - h.queen);
    const crown = Math.max(s.fan, env.hands ? h.queen : 0);
    const seat = env.hands && h.queen > s.fan ? h.sq : "d1"; // in the story the light belongs to the last square, also while the piece leaves it
    if (crown && seat in WALK) { const c = fileRank(seat); for (const q of controls({ ...WALK[seat].pos, [seat]: "q" }, seat)) { const d = dist(fileRank(q), c); tiles[q] = Math.max(tiles[q] ?? 0, phase(crown, 0.25 + 0.06 * d, 0.5 + 0.06 * d)); } }
    board(w, look, { tiles, lamp: [1e6, 0, 1e6, 0] });
    band(w, look, at(h.p)[0], lerp(s.wide, 400, env.hands ? h.queen : 0));
    if (s.may) for (const [i, q] of moves(POS, "e7").entries()) { const k = phase(s.may, 0.3 + i * 0.25, 0.7 + i * 0.25); if (k) stud(w, look, q, { r: 2 + 6.6 * k, alpha: phase(k, 0, 0.25) }); }
    if (s.path > 0.03) trail(w, look, ["e7", "e5", "d4", h.sq], { t: s.path, wide: 9 * phase(s.path, 0, 0.25), start: 0, end: 20 });
    pieces(w, look, Object.entries(POS).map(([sq, p]) => {
      if (sq === "e7") return { p, at: at(h.p, h.lift), queen: h.queen };
      const e = { p, at: at(sq) }, t = sq === "d4" ? clamp(4 - h.p[0]) : sq === "f4" ? clamp(h.p[0] - 4) : 0;
      if (t) { // taken: knocked over, then lifted away to the side of the board
        const side = sq === "d4" ? 1 : -1, a = at(sq), b = env.tall ? [side * 170, -330, -18] : [side > 0 ? 34 : 104, -308, -18], off = phase(t, 0.58, 0.88), over = part(t, 0.18, 0.62) ** 1.5; // it lands before the words arrive
        Object.assign(e, { tip: 62 * over * (1 - phase(t, 0.62, 0.84)), toward: side > 0 ? 235 : 305, at: [lerp(a[0], b[0], off), lerp(a[1], b[1], off), lerp(0, b[2], off) + 130 * Math.sin(Math.PI * off)] });
      }
      return e;
    }));
    w.done();
  },
  notes: {
    answer: "A pawn only ever moves forward, so on the far row it would have no square left and would be stuck for good. The rules make it become another piece there, and players nearly always choose a queen, the strongest one. A pawn attacks two squares at most. A queen on that row can attack 21.",
    meet: [
      ["The first move", "On the first turn only pawns and knights can move. Every other piece is shut in until a pawn or a knight gets out of its way."],
      ["Endgames", "With most pieces gone, one extra pawn is often enough to win, because the other side can't stop it from becoming a queen."],
      ["Nine queens", "Each player starts with eight pawns, so by the rules one player could own nine queens at once."],
      ["Old chess", "In the older game of shatranj a pawn on the last row became a counselor, a weak piece that moved one square on the slant."],
    ],
    number: ["2 to 21", "The most squares a pawn can attack, and the squares a queen attacks from the last row when nothing stands in her way."],
    wrong: ["A pawn turns into a piece that was captured earlier.", "It can become a queen, rook, bishop or knight, no matter what has been captured. A player can have two queens on the board at once."],
    about: { name: "Pawn (chess)", wiki: "https://en.wikipedia.org/wiki/Pawn_(chess)" }, see: ["chess/queen", "chess/rule-of-the-square", "watches/ratchet"],
  },
};
