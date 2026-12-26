// One position, played twice: once with White to move and once with Black. The lines come from solving king and pawn against king backward; every move in them is checked by the rules in parts.mjs.
import { alpha } from "../../engine/color.mjs";
import { lerp, part, phase, range, smooth, sub } from "../../engine/math.mjs";
import look from "./look.mjs";
import { at, board, clock, controls, flat, glide, kingOf, moves, pieces, play, stalemate, stud, table, trail } from "./parts.mjs";

const POS = { e4: "k*", e5: "p", e2: "K" };
/** The squares still in front of the pawn: the ones the red king guards, and the ones only White's king does. */
const road = ({ pos, red, white }) => { const n = +(Object.keys(pos).find((q) => pos[q] === "p") ?? "e1")[1], ahead = ["e1", "e2", "e3", "e4"].slice(0, n - 1); return { red: ahead.filter((q) => red.includes(q)), white: ahead.filter((q) => white.includes(q) && !red.includes(q)) }; };
/** Every position along a line, with its move and the squares each king guards. */
const walk = (line) => { const list = [{ pos: POS }]; for (const m of line.split(" ")) { const a = m.slice(0, 2), b = m.slice(2), pos = list.at(-1).pos; if (!moves(pos, a).includes(b)) throw new Error(`${line}: ${m} is not legal`); list.push({ a, b, pos: play(pos, a, b, pos[a] === "p" && b[1] === "1" ? "q" : undefined) }); } for (const v of list) v.red = controls(v.pos, kingOf(v.pos, "black")), v.white = controls(v.pos, kingOf(v.pos, "white")), v.road = road(v); return list; };
const FIRST = Object.fromEntries([ // White moves first: each of its five moves, and how Black wins
  "e2d1 e4d3 d1e1 e5e4 e1f2 d3d2 f2g3 e4e3 g3f3 e3e2 f3f2 e2e1", "e2d2 e4f3 d2d3 e5e4 d3d2 f3f2 d2c3 e4e3 c3d3 e3e2 d3d2 e2e1", "e2e1 e4e3 e1d1 e3f2 d1d2 e5e4 d2c3 e4e3 c3d3 e3e2 d3d2 e2e1",
  "e2f1 e4e3 f1g2 e5e4 g2g3 e3d2 g3f2 e4e3 f2f1 e3e2 f1f2 e2e1", "e2f2 e4d3 f2f3 e5e4 f3f2 d3d2 f2g3 e4e3 g3f3 e3e2 f3f2 e2e1"].map((l) => [l.slice(2, 4), walk(l)]));
const SECOND = walk("e4d4 e2d2 e5e4 d2e2 e4e3 e2e1 d4d3 e1d1 e3e2 d1e1 d3e3"), WAYS = moves(POS, "e2"), HOME = "d2", LAST = 12, DRAWN = SECOND.length - 1;
if (WAYS.length !== 5 || WAYS.some((q) => !FIRST[q]) || !stalemate(SECOND[DRAWN].pos, "white")) throw new Error("The lines are not what the words say");
/** The five squares in the order a hand passes them, and after each the red king's answer. */
const RING = ["d2", "d1", "e1", "f1", "f2"], ANSWER = RING.map((q) => FIRST[q][2]); if (RING.some((q) => !WAYS.includes(q))) throw new Error("The ring is not where the king can go");
const between = (v) => { const i = Math.min(Math.floor(v), RING.length - 2); return [i, i + 1, v - i]; };

const view = (g, s, env) => table(g, look, { yaw: env?.tall ? s.yawT : s.yaw, pitch: env?.tall ? s.pitchT : s.pitch, focus: [s.fx, s.fy, 0] });
/** The page box that holds these points, seen through this camera: [square, height]. pad: top, right, bottom, left. */
const box = (cam, tall, list, pad = [0, 0, 0, 0]) => { const w = view(null, cam, { tall }), q = list.map(([sq, z = 0]) => w.p(typeof sq === "string" ? at(sq, z) : [...sq, z])), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const cam = (sq, yaw, pitch, yawT = yaw, pitchT = pitch, x = 0, y = 0) => ({ yaw, pitch, yawT, pitchT, fx: at(sq)[0] + x, fy: at(sq)[1] + y });
const same = (cam, list, pad, padT = pad) => ({ frame: box(cam, 0, list, pad), tall: box(cam, 1, list, padT) });

const CLOCK = [-336, -90, -18]; // it stands on the table, on the far side of the duel, and slides in along the edge of the board
const DUEL = cam("e3", -90, 15, -90, 18), MAP = cam("e3", -26, 56, -22, 58), WALL = cam("e3", -56, 27, -40, 32), TIME = cam("e3", -98, 11, -98, 13), STEP = cam("e3", 20, 48, 14, 52), CROWN = cam("e2", 8, 21, 8, 27), AGAIN = cam("e3", -10, 47, -12, 54), END = cam("e2", -114, 17, -108, 25), HAND = cam("e3", -18, 40, -14, 56);
const KINGS = [["e2"], ["e2", 100], ["e4"], ["e4", 100]];
const FACE = [[CLOCK[0], CLOCK[1]], 84];
export default {
  ask: "How can having to move lose you the game?",
  opening: { ...DUEL, lx: 0, ly: 0, lamp: 300, names: 0, clock: 0, twist: 0, u: 0, halo: 0, arrows: 0, road: 0, studs: 0, way: 0 },
  ...same(MAP, [["d1"], ["f5"], ["c2"], ["g4"]], [30, 20, 30, 30]),
  title: { set: { clock: 1, twist: 58, lx: -30, ly: 62, lamp: 212 }, frame: box(DUEL, 0, [...KINGS, ["e5"], FACE], [10, 20, 10, 34]), tall: box(DUEL, 1, [...KINGS, FACE], [16, 22, 40, 30]), room: [0.45, 0.08, 1, 0.87] },
  beats: [
    { say: "A king guards every square around it, and no king may step onto a square the other one guards. So two kings can never stand side by side.", at: "l", set: { ...MAP, halo: 1, lamp: 262, lx: 66, ly: 0 }, room: [0.42, 0.1, 1, 0.99] },
    { say: "With one square between them, they both guard the same three squares. Neither king can get past the other, and White has nothing else to move.", at: "bl", set: { ...WALL, halo: 1, lamp: 250, lx: 0, ly: 0 }, frame: box(WALL, 0, [...KINGS, ["d3"], ["f3"]], [6, 40, 40, 40]), tall: box(WALL, 1, [...KINGS, ["d3"], ["e5"]], [6, 24, 40, 38]), room: [0, 0.11, 1, 0.84] },
    { say: "It is White's turn, and in chess you can't pass.", size: "l", at: "l", set: { ...TIME, clock: 1, twist: 50, halo: 0, lamp: 420 }, frame: box(TIME, 0, [["e2"], ["e2", 100], ["e5"], [[CLOCK[0], CLOCK[1] + 70], 84]], [22, 20, 22, 26]), tall: box(TIME, 1, [["e2", 52], ["e2", 100], [[CLOCK[0], CLOCK[1] - 70], 30], [[CLOCK[0], CLOCK[1] + 70], 84]], [16, 12, 60, 20]), room: [0.38, 0.1, 1, 1] },
    { say: "White's king has to give way. It steps to one side, and the red king goes past on the other.", at: "l", set: { ...STEP, halo: 1, u: 2, arrows: 1, lamp: 250, lx: 56 }, ...same(STEP, [["d2"], ["d2", 90], ["f3", 90], ["e5", 60], ["g2"], ["c1"]], [20, 20, 20, 20]), room: [0.4, 0.06, 1, 0.96] },
    { say: "Now the red king guards the squares in front of its pawn. The pawn walks to the end and becomes a queen.", at: "bl", set: { ...CROWN, road: 1, u: LAST, lamp: 250, lx: 0 }, ...same(CROWN, [["e1"], ["e1", 100], ["f2", 90], ["d2", 90], ["d1"]], [30, 40, 40, 40]) },
    { say: "Go back, and let Black move first. This time the red king has to step aside. White's king steps the same way and blocks it again.", at: "r", set: { ...AGAIN, halo: 1, u: -2, arrows: 1, lamp: 236, lx: -150, ly: 30 }, frame: box(AGAIN, 0, [["c1"], ["c5"], ["e5", 60], ["e1"], ["d4", 100]], [6, 38, 34, 40]), tall: box(AGAIN, 1, [["d2"], ["d2", 90], ["d4", 90], ["e5", 60], ["f2"], ["b1"]], [20, 20, 20, 20]), room: [0.02, 0.12, 0.52, 0.99] },
    { say: "White keeps doing that, so the pawn is stopped and the game is a draw. When two kings face off, the one that doesn't have to move has the opposition. The other has to give way.", at: "bl", set: { ...END, twist: 86, road: 1, u: -DRAWN, lamp: 260, lx: 0 }, ...same(END, [["e1"], ["e1", 100], ["e3"], ["e3", 100]], [10, 40, 40, 40]), room: [0, 0.11, 1, 0.84] },
  ],
  play: { say: "Try to stop the pawn. Put White's king on any of its five squares and play it out. If nothing works, let Black move first.", at: "l", set: { ...HAND, twist: 10, road: 1, u: 2, studs: 1, lamp: 250, lx: 64 }, ...same(HAND, [["c3"], ["g3"], ["d1"], ["f1"], ["d4", 100]], [6, 22, 22, 22]), room: [0.4, 0.12, 1, 0.88] },
  buttons: [{ name: "out", label: "Play it out", from: 8, lasts: 8 }, { name: "black", label: "Black moves first", from: 8, lasts: 9.6 }],
  handles: [{ key: "way", min: 0, max: 4, step: 1, glide: true, label: "The square White's king steps to", from: 8,
    value: (s) => { const i = Math.round(s.way), { pos, road } = ANSWER[i]; return `White's king on ${RING[i]}, red king on ${kingOf(pos, "black")}. Red guards ${road.red.length} of the ${Object.keys(pos).find((q) => pos[q] === "p")[1] - 1} squares in front of the pawn, and the pawn gets through`; },
    at: (s, env) => { const p = scene(s, env).find((v) => v.p === "K").at; return view(null, s, env).p([p[0], p[1], p[2] + 50]); },
    drag: (p, s, env) => { const w = view(null, s, env), far = RING.map((q) => Math.hypot(...sub(w.p(at(q, 50)), p))); return far.indexOf(Math.min(...far)); } }],
  draw(g, s, env) {
    const w = view(g, s, env), n = now(s, env), a = n.list[n.i], b = n.list[Math.min(n.i + 1, n.list.length - 1)], tiles = {}, more = {}, t = phase(n.k, 0.3, 0.9);
    const put = (o, A, B, k, much) => { if (much > 0.01) for (const q of new Set([...A, ...B])) o[q] = Math.max(o[q] ?? 0, much * (!A.includes(q) ? phase(k, 0.5, 1) : B.includes(q) ? 1 : 1 - phase(k, 0, 0.5))); }; // one color leaves a square before the other arrives
    const halo = phase(s.halo, 0.5, 1), way = phase(s.road, 0, 0.5); put(tiles, a.red, b.red, t, halo); put(more, a.white, b.white, t, halo);
    const [i, j, f] = between(s.way), [c, d, k] = n.held ? [ANSWER[i], ANSWER[j], f] : [a, b, t]; // the squares in front of the pawn, and whose they are
    put(tiles, c.road.red, d.road.red, k, way); put(more, c.road.white, d.road.white, k, way);
    const white = (n.i + (n.k > 0.5 ? 1 : 0)) % 2 === (n.list === SECOND ? 1 : 0);
    const come = phase(s.clock, 0.5, 1); if (come) clock(w, look, { at: [CLOCK[0], CLOCK[1] + 520 * (1 - come), CLOCK[2]], turn: 90, move: white ? "white" : "black", white: 42, black: 38, layer: -2 });
    const side = env.tall ? 0.35 : 1, lx = s.fx + s.lx * side, ly = s.fy + s.ly * side; // the lamp leans away from words at the side, and phones have none there
    board(w, look, { tiles, more: [{ tiles: more, color: look.teal }], lamp: [lx, ly, s.lamp, 1], names: s.names });
    // the board's shadow on the table fades out with the lamp
    flat(w, (g) => g.rect(-900, -900, 1800, 1800, { fill: g.radial([lx, -ly], s.lamp * 1.2, range(13, (i) => [i / 12, alpha(look.ground, smooth(((i / 12) * 1.2 - 0.45) / 0.75))])) }), { z: -18, layer: -4.5 });
    const grow = phase(s.studs, 0.55, 1);
    if (grow > 0.01 && env.hands && !n.pressed) for (const q of RING) if (q !== RING[Math.round(s.way)]) stud(w, look, q, { r: 8 * grow });
    const run = phase(s.arrows, 0.6, 1); if (run) for (const m of n.list.slice(1, 3)) trail(w, look, [m.a, m.b], { t: run, start: -16, end: 24, wide: 7 * Math.min(1, 4 * run) });
    pieces(w, look, scene(s, env).map((p) => ({ ...p, turn: p.p === "K" || p.p === "k*" ? s.twist : 0, night: Math.min(0.08, w.night(p.at[0], p.at[1])) })));
    w.done();
  },
  notes: {
    answer: "When two kings stand face to face with one square between them, each blocks the other. If nothing else can move, whoever's turn it is has to step aside, and that lets the other king through. The king that doesn't have to move is said to have the opposition.",
    meet: [
      ["King and pawn endings", "With one pawn left on the board, the opposition often decides between a win and a draw."],
      ["At a distance", "The kings can also face each other with three or five empty squares between them. The same rule holds: the one who doesn't have to move is better off."],
      ["Zugzwang", "This German word means being forced to move when any move makes things worse. The opposition is one example."],
    ],
    number: ["5", "Moves White's king has in the first position. All five lose. If it were Black's turn instead, the same position would be a draw."],
    wrong: ["The player to move always has the advantage.", "Usually it helps to have the move. Here it hurts, because the only thing White can do is step out of the way."],
    about: { name: "Opposition (chess)", wiki: "https://en.wikipedia.org/wiki/Opposition_(chess)" }, see: ["chess/king", "chess/stalemate", "chess/pawn"],
  },
};
/** Which line is being played, how many moves are done (i), and how far the next one has gone (k). u counts moves: above zero White went first, below zero Black did. */
function now(s, env) {
  const { out, black } = env.since, pressed = out < 1e6 ? "out" : black < 1e6 ? "black" : "", u = pressed === "out" ? 2 + out / 0.75 : pressed ? -Math.max(0, black - 0.8) / 0.75 : s.u;
  const list = pressed === "black" || u < 0 ? SECOND : FIRST[env.hands && s.u > 1.99 ? RING[Math.round(s.way)] : HOME], v = Math.min(Math.abs(u), list.length - 1), i = Math.floor(v);
  return { list, i, k: v - i, pressed, held: !pressed && Math.abs(s.u - 2) < 0.01, back: pressed === "black" ? part(black, 0, 0.6) : 1 }; // back: the kings go home before Black moves first
}
/** Where every piece stands. */
function scene(s, env) {
  const { list, i, k, held, back } = now(s, env), a = list[i], m = list[i + 1], t = smooth(part(k, 0.1, 0.9)), out = [], last = list[list.length - 1], swap = m && last === m && last.pos.e1 === "q" ? part(k, 0.45, 1) : 0;
  const [from, to, f] = between(s.way), hand = (p) => (p === "K" ? glide(RING[from], RING[to], f, 10) : p === "k*" ? glide(kingOf(ANSWER[from].pos, "black"), kingOf(ANSWER[to].pos, "black"), f, 10) : null);
  for (const q in a.pos) {
    const p = a.pos[q], go = m?.a === q; let spot = go ? glide(q, m.b, swap || (last.pos.e1 === "q" && i === list.length - 2) ? smooth(part(k, 0, 0.45)) : t, p === "p" ? 0 : 14) : at(q);
    if (held) spot = hand(p) ?? spot; else if (back < 1 && hand(p)) { const h = hand(p), v = smooth(back); spot = [lerp(h[0], spot[0], v), lerp(h[1], spot[1], v), 14 * Math.sin(Math.PI * v)]; }
    if (go && swap) out.push({ p, at: [spot[0] + 10 * swap, spot[1] - 90 * swap, -18 * phase(swap, 0.6, 1)], tip: 92 * swap ** 1.3, toward: 280 }, { p: "q", at: at("e1", 150 * (1 - smooth(swap)) ** 1.5) });
    else out.push({ p, at: spot });
  }
  return out;
}
