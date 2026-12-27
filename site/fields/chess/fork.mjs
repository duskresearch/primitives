// The fork's page. One knight, two targets, one move to answer with. We sit on Black's side of the board, behind the red knight,
// so that its two lines of attack open away from us like the prongs of a fork. Every set of squares is worked out by the rules in parts.mjs.
import { clamp, part, phase, smooth } from "../../engine/math.mjs";
import { S, at, board, controls, glide, pieces, square, table, trail } from "./parts.mjs";

const LAST = 8; // the pose where the reader takes over
const REST = { g8: "k", f8: "r", g7: "p", h7: "p", a2: "P", b2: "P" };
const hops = (sq) => controls({ [sq]: "n" }, sq); // where a knight on this square could go, and so also where it could come from
const KING = hops("g1"), QUEEN = hops("d2");
/** The queen can be between squares: up to four squares around her, and how much she is on each. */
const spots = (s) => { const f = Math.min(6, Math.floor(s.qf)), r = Math.min(6, Math.floor(s.qr)), u = s.qf - f, v = s.qr - r; return [[f, r, (1 - u) * (1 - v)], [f + 1, r, u * (1 - v)], [f, r + 1, (1 - u) * v], [f + 1, r + 1, u * v]].filter((q) => q[2] > 0.001).map(([a, b, k]) => [square(a, b), k]); };
/** In the reader's hands she rests on one square and slides quickly across the line to the next. */
const settle = (n) => Math.floor(n) + smooth(part(n - Math.floor(n), 0.36, 0.64)), hand = (s, env) => (env.hands && env.pos > LAST - 0.01 ? { ...s, qf: settle(s.qf), qr: settle(s.qr) } : s);
/** An arrow comes out of its piece thin and short, so no stub of its head is left showing under the base. */
const aim = (w, look, from, to, t, end = 22) => t > 0.06 && trail(w, look, [from, to], { t, wide: 9 * phase(t, 0, 0.4), start: 22, end });
/** The white king stands on d4. By hand the queen stops short of him, and with the arrow keys she passes over: 0 to 1, how much she is above him. */
const over = (s) => spots(s).reduce((n, [sq, k]) => n + (sq === "d4" ? k : 0), 0);
/** Which squares fork her now, for somebody who can't see the board. */
const spoken = (s) => { const q = square(Math.round(s.qf), Math.round(s.qr)), list = hops(q).filter((k) => hops("d4").includes(k)); return q === "d4" ? "The king stands on d4, so the queen can't stop here" : `Queen on ${q}. ${list.length ? `A knight could fork her from ${list.join(" or ")}` : "No knight can fork her here"}`; };
const view = (g, look, s, env) => table(g, look, { yaw: s.yaw + (env.tall ? s.swing : 0), pitch: s.pitch + (env.tall ? s.lean : 0), focus: [s.fx, s.fy, s.fz] });
const mid = (list, x = 0, y = 0) => { const p = list.map((q) => at(q)); return { fx: p.reduce((n, q) => n + q[0], 0) / p.length + x, fy: p.reduce((n, q) => n + q[1], 0) / p.length + y }; };
const lamp = (list, lr, lk = 1) => { const c = mid(list); return { lx: c.fx, ly: c.fy, lr, lk }; };
const forkAt = mid(["f3", "d2", "g1"]);

export default {
  ask: "Why can't you save both pieces when one knight attacks two?",
  opening: { yaw: 198, pitch: 22, swing: 0, lean: 0, ...forkAt, fz: 0, ...lamp(["f3", "d2", "g1"], 260), q: 1, k: 0, n: 1, aim: 0, pk: 1, pq: 1, rings: 0, reach: 0, duel: 0, own: 0, qf: 6, qr: 4 },
  frame: [-150, -130, 300, 200], tall: [-110, -170, 220, 300],
  title: { at: "tl", set: { lean: 14 }, frame: [-150, -122, 262, 176], tall: [-128, -150, 258, 394], room: [0.16, 0.42, 1, 1.02], tallRoom: [0, 0.31, 1, 1.02] },
  thumb: 0, strip: [1, 3, 5, 6],
  beats: [
    { say: "The red knight attacks every red square, and the white queen is standing on one. If she stays, it takes her.", at: "br", set: { q: 0, n: 0, reach: 1, aim: 1, pk: 0, pq: 0, yaw: 160, pitch: 38, lean: 6, ...mid(["d4", "e2"]), ...lamp(["d4", "d4", "e2"], 300) }, frame: [-200, -142, 400, 292], tall: [-125, -210, 250, 340] },
    { say: "White gets one move, and one move is enough. She steps out of its reach.", at: "bl", set: { q: 1, n: 0, reach: 1, pk: 0, pq: 0, yaw: 176, pitch: 42, lean: 6, ...mid(["d4", "d2"]), ...lamp(["d4", "d4", "e2"], 300) }, frame: [-200, -156, 400, 306], tall: [-125, -210, 250, 340] },
    { say: "Now the knight jumps again. From here it attacks the queen and the king at the same time. That is a fork.", at: "br", set: { q: 1, n: 1, aim: 0, yaw: 202, pitch: 34, lean: 10 }, frame: [-160, -140, 320, 220], tall: [-110, -160, 220, 300] },
    { say: "White still gets one move, and a king in check has to be saved first. He steps aside.", at: "l", set: { k: 1, pk: 0, yaw: 226, pitch: 40, lean: 6, ...lamp(["f3", "d2", "g1"], 290) }, frame: [-150, -140, 290, 230], tall: [-120, -170, 240, 320] },
    { say: "The queen never got her move.", size: "l", at: "br", set: { k: 1, n: 1.74, pk: 0, pq: 0, yaw: 150, pitch: 16, lean: 8, ...mid(["d2"]), ...lamp(["d2"], 250) }, frame: [-110, -126, 210, 150], tall: [-70, -152, 140, 205] },
    { say: "Go back to before the fork. On a red square a knight would attack the king, and on a gold square the queen. Only one square does both.", at: "l", set: { n: 0, k: 0, pk: 0, pq: 0, rings: 1, yaw: 184, pitch: 58, lean: 10, ...mid(["e3"]), ...lamp(["e2"], 268) }, frame: [-262, -222, 496, 386], tall: [-195, -268, 390, 480] },
    { say: "Any piece can do it, even a pawn. You get one move, and one move saves one piece. The other is usually lost.", at: "br", set: { pk: 0, pq: 0, duel: 1, yaw: 187, pitch: 20, lean: 10, ...mid(["d5", "c4", "e4"]), ...lamp(["d5", "c4", "e4"], 250) }, frame: [-120, -96, 240, 138], tall: [-88, -120, 176, 220] },
  ],
  play: { say: "Drag the white queen. A knight lands on every square that would fork her. Where is she safe?", at: "l", set: { n: 0, k: 0, pk: 0, pq: 0, rings: 0, reach: 0, duel: 0, aim: 0, own: 1, yaw: 192, swing: -10, pitch: 54, lean: 16, fx: 0, fy: 0, lx: 0, ly: 0, lr: 900, lk: 0, qf: 6, qr: 4 }, frame: [-316, -290, 632, 552], tall: [-248, -395, 496, 600] },
  handles: [{
    key: "qf", keys: ["qf", "qr"], ranges: [[0, 7], [0, 7]], label: ["The queen's column", "The queen's row"], from: LAST, value: spoken,
    at: (state, env) => { const s = hand(state, env); return view(null, env.look, s, env).p(at([s.qf, s.qr], 72 + 150 * over(s))); },
    // from the page back to the board, as far as the nearest free square
    drag: (p, s, env) => {
      const w = view(null, env.look, s, env), o = w.p([0, 0, 72]), X = w.p([1, 0, 72]), Y = w.p([0, 1, 72]), a = X[0] - o[0], b = Y[0] - o[0], c = X[1] - o[1], d = Y[1] - o[1], u = p[0] - o[0], v = p[1] - o[1], k = a * d - b * c;
      const q = [(u * d - v * b) / k, (a * v - c * u) / k].map((n) => clamp(n / S + 3.5, 0, 7)); if (Math.round(q[0]) === 3 && Math.round(q[1]) === 3) return {};
      const [qf, qr] = over(hand({ ...s, qf: q[0], qr: q[1] }, env)) ? q.map(Math.round) : q; return { qf, qr }; // beside the king she keeps to the middle of her square
    },
  }],
  draw(g, state, env) {
    const s = hand(state, env), { look } = env, w = view(g, look, s, env), free = s.own, off = phase(s.duel, 0.2, 0.7), away = Math.max(phase(free, 0, 0.45), off), out = phase(s.duel, 0.02, 0.28), // the board clears as the pawn and the rooks come down, and Black goes dark first
      home = phase(free, 0.2, 0.7), show = phase(free, 0.7, 1);
    // the two sets of squares: a knight there would attack the king, or the queen
    const toKing = {}, toQueen = {}, both = {};
    if (s.rings > 0.01) { for (const q of KING) toKing[q] = phase(s.rings, 0.35, 0.7); for (const q of QUEEN) toQueen[q] = phase(s.rings, 0.55, 0.9); }
    if (show > 0.01) { for (const q of hops("d4")) toKing[q] = Math.max(toKing[q] ?? 0, show); for (const [sq, k] of spots(s)) if (sq !== "d4") for (const q of hops(sq)) toQueen[q] = Math.min(1, (toQueen[q] ?? 0) + k * show); for (const q in toKing) if (toQueen[q] && q !== "d4") { both[q] = Math.min(toKing[q], toQueen[q]); toQueen[q] = toQueen[q] > 0.5 ? toKing[q] : 0; } }
    if (s.reach > 0.01) for (const q of hops("d4")) toKing[q] = phase(s.reach, 0.5, 0.95);
    if (s.pk > 0.01) toKing.g1 = phase(s.pk, 0.6, 1); if (s.pq > 0.01) toKing.d2 = phase(s.pq, 0.6, 1);
    if (s.duel > 0.01) for (const q of controls({ d5: "p" }, "d5")) toKing[q] = phase(s.duel, 0.8, 1);
    board(w, look, { names: 0, tiles: toKing, more: [{ tiles: toQueen, color: look.brass }], lamp: [s.lx, s.ly, s.lr * (env.tall ? 1.2 + 0.25 * s.rings : 1), s.lk] });
    const down = phase(1 - Math.abs(s.n - 1), 0.8, 1), back = phase(1 - s.n, 0.8, 1); // no arrow is drawn until the knight has landed
    aim(w, look, "d4", "e2", Math.min(phase(s.aim, 0.4, 1), back));
    aim(w, look, "f3", "g1", Math.min(phase(s.pk, 0.4, 1), down)); aim(w, look, "f3", "d2", Math.min(s.pq, down));
    aim(w, look, "d4", "f3", phase(s.rings, 0.8, 1), 8);
    if (s.duel > 0.6) for (const q of controls({ d5: "p" }, "d5")) aim(w, look, "d5", q, phase(s.duel, 0.75, 1));
    const up = (p, k) => [p[0], p[1], p[2] + 1500 * k ** 1.5], drop = (k) => 1 - smooth(part(k, 0, 0.55)), list = Object.entries(REST).filter(([, p]) => p < "a" || out < 0.98).map(([q, p]) => { const a = at(q); return { p, at: up(a, away), night: p < "a" ? undefined : Math.max(out, w.night(a[0], a[1])) }; });
    const hop = s.n < 1 ? glide("d4", "f3", s.n, 90) : glide("f3", "d2", s.n - 1, 90), hit = clamp((s.n - 1.4) / 0.6);
    list.push({ p: "n*", at: up(hop, away) });
    list.push({ p: "K", at: up(free > 0.001 ? glide("g1", "d4", home, 60) : glide("g1", "g2", s.k), off) });
    list.push({ p: "Q", at: up(free > 0.001 ? glide("d2", [s.qf, s.qr], home, 60).map((v, i) => v + (i === 2 ? 150 * over(s) * home : 0)) : glide("e2", "d2", s.q), off), tip: 96 * hit ** 1.4, toward: 206 });
    if (s.duel > 0.001) { list.push({ p: "p*", at: up(at("d5"), drop(s.duel)) }); for (const q of ["c4", "e4"]) list.push({ p: "R", at: up(at(q), drop(s.duel)) }); }
    for (const q in both) list.push({ p: "n*", at: up(at(q), 0.5 * (1 - smooth(both[q]))) });
    pieces(w, look, list.filter((e) => e.at[2] < 1300));
    w.done();
  },
  notes: {
    answer: "You get one move a turn. One attack can be answered with one move: step away, block it, or take the attacker. A fork is two attacks at once, so one move answers one of them and the other piece is usually lost. When the king is one of the two, you don't even get to choose.",
    meet: [
      ["The same color", "A knight always hops to the other color. So it can only fork two pieces that stand on the same color as each other. Keep them on different colors and no knight can."],
      ["Royal forks", "A knight that attacks the king and the queen together is called a royal fork. With a rook as well, it is sometimes called a family fork."],
      ["Getting out", "A fork may fail if the attacker can be taken, or if one of the two pieces can step away and give check. The check has to be answered first, and that buys a move."],
      ["Tic-tac-toe", "Make two lines that each need one more mark. The other player can block only one. That is a fork too."],
    ],
    number: ["1", "Moves you get in a turn. Every fork works because of this number."],
    wrong: ["Only knights can fork.", "Every piece can, even the king. Knights are known for it because nothing else moves as they do, so a queen can never take the knight that attacks her."],
    about: { name: "Fork (chess)", wiki: "https://en.wikipedia.org/wiki/Fork_(chess)" }, see: ["chess/knight", "chess/skewer", "chess/discovered-attack"],
  },
};
