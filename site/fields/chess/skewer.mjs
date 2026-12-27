// A real trap from rook endgames. The rook leaves the pawn, comes back along the king's row, and wins the rook behind the king. Every move is checked by the rules in parts.mjs.
import { add, lerp, part, phase, smooth, sub } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import look from "./look.mjs";
import { at, board, controls, glide, moves, pieces, play, rim, stud, table, trail } from "./parts.mjs";

const POS = [{ a1: "r*", a2: "p", a8: "R", f2: "K", h7: "k" }];
for (const [a, b] of [["a1", "h1"], ["a8", "a2"], ["h1", "h2"]]) { if (!moves(POS.at(-1), a).includes(b)) throw new Error(`${a} ${b} is not legal`); POS.push(play(POS.at(-1), a, b)); }
const HIT = POS[3], OUT = moves(HIT, "f2"), row = (pos) => controls(pos, "h2").filter((q) => q[1] === "2" && q[0] < "h"); // the king's ways out, and the red rook's line
const SHORT = row(HIT), LONG = row(play(HIT, "f2", "f3"));
for (const q of OUT) { const next = play(HIT, "f2", q); if (!moves(next, "h2").includes("a2") || Object.keys(next).some((p) => p !== "a2" && next[p] < "a" && moves(play(next, "h2", "a2"), p).includes("a2"))) throw new Error(`the king on ${q} saves the rook`); }

const RING = ["e1", "f1", "g1", "g3", "f3", "e3"]; if (RING.length !== OUT.length || !RING.every((q) => OUT.includes(q))) throw new Error("The ring is not where the king can go");
/** Where the king is when the grip stands at v: on a square of the ring, or stepping between two. */
const around = (v) => { const i = Math.min(Math.floor(v), RING.length - 2); return glide(RING[i], RING[i + 1], v - i, 12); };
const view = (g, s, env) => table(g, look, { yaw: env?.tall ? s.yawT : s.yaw, pitch: env?.tall ? s.pitchT : s.pitch, focus: [s.fx, s.fy, 0] });
/** The page box that holds these points, seen through this camera: [square, height]. pad: top, right, bottom, left. */
const box = (cam, tall, list, pad = [0, 0, 0, 0]) => { const w = view(null, cam, { tall }), q = list.map(([sq, z = 0]) => w.p(at(sq, z))), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const cam = (sq, yaw, pitch, yawT = yaw, pitchT = pitch, x = 0, y = 0) => ({ yaw, pitch, yawT, pitchT, fx: at(sq)[0] + x, fy: at(sq)[1] + y });

const END = cam("e2", -60, 14, -70, 24), CORNER = cam("a1", 30, 22, 24, 26), WIDE = cam("d4", 45, 24, 7, 60, 30, 30), BEHIND = cam("d2", 62, 16, 72, 28, 30), OVER = cam("f2", -24, 48, -24, 56), DOWN = cam("d2", -50, 20, -64, 32, 30), TAKE = cam("a2", 58, 22, 50, 26), HAND = cam("e2", -14, 36, -52, 48);
const THREE = [["h2"], ["h2", 60], ["f2", 100], ["a2"], ["a2", 60]];
export default {
  ask: "How can an attack on a king win the piece standing behind it?",
  opening: { ...END, lx: 0, ly: 0, lamp: 330, names: 1, trap: 1, check: 1, away: 0, way: 5, line: 0, rod: 0, studs: 0, take: 0, corner: 0, paths: 0 },
  frame: box(CORNER, 0, [["a1"], ["a2", 60], ["b1"]], [10, 10, 14, 20]), tall: box(CORNER, 1, [["a1"], ["a2", 60], ["b1"]], [6, 0, 20, 14]),
  title: { set: { rod: 1, names: 0 }, frame: box(END, 0, THREE, [6, 24, 26, 26]), tall: box(END, 1, THREE, [6, 26, 24, 26]), room: [0.3, 0.07, 0.97, 0.84] },
  beats: [
    { say: "Black's pawn needs one more step to become a queen, but the red rook is standing on that square.", at: "r", set: { ...CORNER, trap: 0, check: 0, lamp: 112, lx: -14, ly: 30, corner: 1 } },
    { say: "So the red rook gets out of the way. White's rook comes down and takes the pawn.", at: "tl", set: { ...WIDE, check: 0, lamp: 560, lx: -60, ly: -60, paths: 1 }, frame: box(WIDE, 0, [["a1"], ["h1"], ["a8", 50], ["h7", 100]], [0, 40, 40, 40]), tall: box(WIDE, 1, [["a1"], ["h1"], ["a8", 50], ["h8"]], [0, 30, 40, 30]), room: [0, 0.08, 1, 0.98], tallRoom: [0, 0.2, 1, 0.94] },
    { say: "Now White's king and White's rook stand in one row. The red rook steps up into that row. Its line goes through the king to the rook behind.", at: "br", set: { ...BEHIND, rod: 1, line: 0.5, lamp: 325, ly: -60 }, frame: box(BEHIND, 0, THREE, [6, 40, 24, 44]), tall: box(BEHIND, 1, THREE, [6, 30, 24, 40]), room: [0.03, 0.12, 0.97, 0.85] },
    { say: "The king is attacked, so White has to spend this move on saving it. There are six safe squares. None of them is in the row.", at: "bl", set: { ...OVER, line: 0.5, studs: 1, lamp: 290 }, frame: box(OVER, 0, [["e1"], ["g1"], ["e3"], ["h2"], ["f2", 100]], [22, 0, 26, 0]), tall: box(OVER, 1, [["e1"], ["g1"], ["e3"], ["h2"], ["f2", 100]], [10, 20, 30, 20]) },
    { say: "Wherever the king goes, the row opens.", size: "l", at: "tr", set: { ...DOWN, line: 1, away: 1, lamp: 325, ly: -60 }, frame: box(DOWN, 0, [["h2"], ["h2", 60], ["a2"], ["a2", 60], ["e3", 100]], [10, 40, 24, 40]), tall: box(DOWN, 1, [["h2"], ["h2", 60], ["a2"], ["a2", 60], ["e3", 100]], [16, 30, 24, 30]), room: [0.02, 0.24, 0.98, 0.98] },
    { say: "White has had its move, so the red rook runs down the row and takes. This is a skewer: one line through two pieces, and the piece in front has to move.", at: "bl", set: { ...TAKE, line: 1, away: 1, take: 0.8, lamp: 250, lx: 50 }, frame: box(TAKE, 0, [["a2"], ["a2", 60], ["d2"]], [10, 0, 60, 90]), tall: box(TAKE, 1, [["a2"], ["a2", 60], ["b2"]], [16, 20, 70, 116]), tallRoom: [0.05, 0.13, 0.95, 0.77] },
  ],
  play: { say: "Try to save the white rook. Move the king to any of its six squares, then let the red rook have its turn.", at: "bl", set: { ...HAND, take: 0, away: 1, studs: 1, lamp: 460 }, frame: box(HAND, 0, [["h1"], ["a1"], ["e3", 100], ["h3"]], [10, 4, 14, 142]), tall: box(HAND, 1, [["h2"], ["g1"], ["a2"], ["g3", 90], ["a2", 60]], [0, 20, 30, 40]), tallRoom: [0.05, 0.11, 0.95, 0.68] },
  buttons: [{ name: "take", label: "Take the rook", from: 7, lasts: 2 }],
  handles: [{ key: "way", min: 0, max: 5, step: 1, glide: true, label: "The king's square", from: 7, value: (s) => `King on ${RING[Math.round(s.way)]}, out of the row. The red rook on h2 can take the rook on a2`,
    at: (s, env) => { const [x, y, z] = around(s.way); return view(null, s, env).p([x, y, z + 50]); },
    drag: (p, s, env) => { const w = view(null, s, env), far = RING.map((q) => Math.hypot(...sub(w.p(at(q, 50)), p))); return far.indexOf(Math.min(...far)); } }],
  draw(g, s, env) {
    const w = view(g, s, env), t = env.since.take, take = t < 1e6 ? lerp(s.take, part(t, 0, 1.6), part(env.pos, 6.2, 6.8)) : s.take, tiles = {}, grow = (v) => (v < 0.06 ? 0 : v);
    // where everything stands
    const go = smooth(part(take, 0, 0.55)), hit = part(take, 0.46, 1), out = part(s.trap, 0.82, 1);
    const red = take > 0 ? glide("h2", "a2", go) : at([7 * smooth(part(s.trap, 0, lerp(0.45, 1, s.check))), smooth(part(s.check, 0.45, 0.8))]);
    const down = glide("a8", "a2", part(s.trap, 0.42, 0.9)), step = glide("f2", "e3", s.away), held = around(s.way), king = step.map((v, i) => v + held[i] - at("e3")[i]), shove = take > 0 ? Math.max(0, 37 - red[0] + at("a2")[0]) : 0; // the red rook pushes the white one off its square, and it topples
    const lit = (p) => Math.min(0.08, w.night(p[0], p[1])), seat = [env.tall ? -440 : lerp(-312, -440, part(env.pos, 6, 7)), 40, -18], pawn = [lerp(at("a2")[0], seat[0], out), lerp(at("a2")[1], seat[1], out), lerp(0, seat[2], out) + 90 * Math.sin(Math.PI * out)];
    SHORT.forEach((q) => (tiles[q] = grow(phase(s.line * s.check, 0.14, 0.45)))); LONG.forEach((q, i) => { if (!SHORT.includes(q)) tiles[q] = grow(phase(s.line, 0.5 + 0.07 * (i - 2), 0.72 + 0.07 * (i - 2))); });
    board(w, look, { tiles, lamp: [s.fx + s.lx, s.fy + s.ly, s.lamp, 1], names: s.names });
    if (s.corner) rim(w, look, "a1", "a1", { alpha: s.corner });
    const left = s.paths > 0 ? 1 - phase(s.check, 0, 0.5) : 0; // each arrow grows behind its rook
    trail(w, look, ["a1", "h1"], { t: left * part(s.trap, 0, 0.45), color: look.red, end: 30 }); trail(w, look, ["a8", "a2"], { t: left * part(s.trap, 0.42, 0.9), end: 38 });
    if (s.studs > 0.4) for (const q of OUT) stud(w, look, q, { r: 9 * phase(s.studs, 0.1, 1) });
    const push = phase(s.rod * s.check, 0.64, 1); if (push > 0.01) rod(w, look, push);
    pieces(w, look, [
      { p: "r*", at: red, night: lit(red) }, { p: "K", at: king }, { p: "k", at: "h7" }, { p: "p", at: pawn },
      { p: "R", at: [down[0] - shove - (env.tall && env.hands ? 150 : 48) * hit, down[1] + 10 * hit, down[2] - 18 * phase(hit, 0.6, 0.95)], tip: 96 * hit ** 1.4, toward: 172, night: lit(down) },
    ]);
    w.done();
  },
  notes: {
    answer: "In a skewer, one line of attack passes through two pieces, with the more valuable one in front. When the front piece is a king, it is in check and has to be saved first. That uses up the whole move, so whatever stood behind it is left on the open line and usually gets taken.",
    meet: [
      ["Rook endgames", "The trap on this page is a standard one. It works because the king has wandered into the open, in the same row as the pawn."],
      ["[Queens](/chess/queen)", "The front piece doesn't have to be a king. If a bishop lines up a queen with a rook behind her, the queen usually runs and the rook is lost."],
      ["Only three pieces can do it", "A skewer needs a piece that moves in long lines. That means a bishop, a rook or a queen."],
    ],
    number: ["1", "One move per turn. White needs two here, one for the king and one for the rook."],
    wrong: ["A skewer is another word for a pin.", "The order is reversed. In a pin the valuable piece is behind, so the front one is stuck. In a skewer it is in front, so it has to leave."],
    about: { name: "Skewer (chess)", wiki: "https://en.wikipedia.org/wiki/Skewer_(chess)" }, see: ["chess/absolute-pin", "chess/rook", "chess/fork"],
  },
};
/** The line of attack as a brass rod: out of the red rook, through the king, into the rook behind. Each length is painted between the two pieces it joins, so the nearer one hides its end. Where it meets the farther one there is a dark hole. */
function rod(w, look, k) {
  const z = 23, g = w.g, X = (q) => at(q)[0], y = at("h2")[1], reach = lerp(X("h2"), X("a2") - 62, smooth(k));
  for (const [a, b, r] of [["h2", "f2", 9], ["f2", "a2", 9], ["a2", null, 10]]) {
    const end = b ? X(b) : X(a) - 62, step = w.depth([end, y, 0]) - w.depth(at(a)), nears = step < 0, x0 = X(a) - (nears ? r : 0), x1 = Math.max(reach, end + (b && !nears ? r + 1 : 0)); if (x1 >= x0) continue;
    const tip = !b || reach > x1 - 0.01, hole = (x, sq) => g.ellipse(w.p([x, y, z]), 2.8, 3.4, { fill: shade(sq === "h2" ? look.red : look.boxwood, -0.6) });
    w.paint(at(a), () => {
      if (nears) hole(x0, a); else if (!tip) hole(x1, b);
      const A = w.p([x0, y, z]), B = w.p([x1, y, z]);
      if (!tip) return g.cord([A, B], 4.4, look.brass);
      const N = w.p([Math.min(x0, x1 + 16), y, z]), d = [B[0] - N[0], B[1] - N[1]], L = Math.hypot(...d) || 1, n = [-d[1] / L, d[0] / L];
      g.cord([A, N], 4.4, look.brass); g.poly([add(N, n, 2.2), B, add(N, n, -2.2)], { fill: look.brass, stroke: look.edge, width: 1 });
    }, { nudge: step / 2 });
  }
}
