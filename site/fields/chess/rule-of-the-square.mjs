import { clamp, lerp, part, phase, rad, smooth } from "../../engine/math.mjs";
import { FRAME, S, THICK, board, flat, pieces, table, trail } from "./parts.mjs";
import { OTHER, race, settle, steps } from "./_rule-of-the-square.mjs";

// A Black pawn on the a-file runs for the corner and the white king chases it. The board is lit only inside the pawn's square,
// which is every square from which a king reaches the corner in as many steps as the pawn has left.
const PACE = 0.42; // the pawn starts on a5; seconds for each step of the race
const view = (s, { tall }, g, look = { ink: "", edge: "" }) => table(g, look, { yaw: s.yaw + (tall ? s.turn : 0), pitch: s.pitch + (tall ? s.up : 0), focus: [s.fx, s.fy, 0] });
/** Where everything is after `ply` steps of the race, the pawn going first. */
function after(k, p, ply) {
  const o = { king: k, pawn: [0, p, 0], queen: 0, tip: 0 };
  race(k, p).list.forEach((m, i) => {
    const t = part(ply, i, i + 1); if (t <= 0) return; const u = smooth(t);
    o[m.who] = [lerp(m.from[0], m.to[0], u), lerp(m.from[1], m.to[1], u), m.takes ? 34 * Math.sin(Math.PI * u) : 0];
    if (m.who === "pawn" && m.to[1] === 0) o.queen = phase(t, 0.45, 1);
    if (m.takes) o.tip = t;
  });
  return o;
}
/** The same for a king between two files, while the page moves from one beat to the next. */
function scene(s, env) {
  const p = Math.round(s.p), kr = Math.round(s.kr), ply = env.hands && env.since.run < 60 ? env.since.run / PACE : s.ply, lo = Math.floor(s.kf + 1e-6), t = env.hands ? Math.round(s.kf - lo) : s.kf - lo;
  const A = after(settle([lo, kr], p), p, ply); if (t < 1e-3) return A; const B = after(settle([lo + 1, kr], p), p, ply), mid = (a, b) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i] ?? 0, t)) : lerp(a, b, t));
  return Object.fromEntries(Object.keys(A).map((k) => [k, mid(A[k], B[k])]));
}
const spot = ([f, r, z = 0]) => [(f - 3.5) * S, (r - 3.5) * S, z];
/** Where the pawn is: on its square, or knocked off the board once it has been taken. It lands beside the board, or in front of it on the last screen of a phone, where there is room. */
const front = (env) => env.tall && env.hands, falls = (w, env) => (front(env) ? 8 : 190) - w.yaw;
function body(now, tall) { const a = spot(now.pawn), u = smooth(now.tip); return [lerp(a[0], tall ? -180 : -4 * S - FRAME - 60, u), tall ? lerp(a[1], -4 * S - FRAME - 46, u) : a[1] - 20 * u, lerp(0, -THICK, u) + 50 * Math.sin(Math.PI * u)]; }
const box = (n, m = n, e = 0) => [[-4 * S - e, 4 * S + e], [(m - 4) * S + e, 4 * S + e], [(m - 4) * S + e, (4 - n) * S - e], [-4 * S - e, (4 - n) * S - e]]; // n rows tall, m columns wide, from the corner a1

/** The race in words, for somebody who can't see the board. */
const chase = (s) => { const p = Math.round(s.p), k = settle([s.kf, s.kr], p), n = steps(...k), many = (v) => `${v} ${v === 1 ? "step" : "steps"}`; return `The pawn needs ${many(p)} and the king ${many(n)}. ${race(k, p).caught ? "He catches it" : "He is too late"}`; };

export default {
  ask: "How can you tell at a glance whether a king will catch a running pawn?",
  opening: { yaw: 40, pitch: 38, up: 0, turn: 0, fx: -90, fy: -90, p: 4, kf: 4, kr: 4, ply: 0, light: 1, open: 1, nums: 0, road: 0, nest: 0 },
  frame: [-300, -230, 600, 440], tall: [-215, -260, 430, 520],
  title: { set: { pitch: 34, up: 24 }, room: [0.35, 0.06, 1, 0.9], tallRoom: [0.02, 0.08, 0.98, 0.66], frame: [-224, -200, 448, 350], tall: [-205, -270, 410, 470] },
  beats: [
    { say: "A pawn that reaches the last row can become a queen. This red one will. It is four steps away, and nothing stands in front of it.", at: "l", set: { yaw: 13, pitch: 30, up: 0, turn: 17, fx: -200, fy: -90, open: 0, road: 1 }, frame: [-84, -178, 330, 262], tall: [-92, -170, 184, 292] },
    { say: "The white king has to reach that corner in time, and each number is how many steps he needs from that square. A slanting step takes him over a column and down a row at once.", at: "r", set: { yaw: 10, pitch: 62, up: 10, turn: -10, fx: 0, fy: 0, light: 0, open: 0, nums: 1 }, frame: [-275, -270, 550, 530], tall: [-226, -413, 452, 660] },
    { say: "Light up every number up to four, and they make a square.", size: "l", at: "l", set: { yaw: 10, pitch: 62, up: 14, fx: -80, fy: -80, nums: 1 }, frame: [-205, -205, 400, 400], tall: [-190, -385, 380, 600] },
    { say: "The square is as wide and as tall as the pawn's road, so each step of the pawn cuts off a row and a column. The king answers with a slanting step, over one and down one, and stays in the light.", at: "l", set: { ply: 4, nest: 1, yaw: 28, pitch: 46, up: 14 }, frame: [-196, -196, 400, 390], tall: [-186, -375, 372, 600] },
    { say: "On its fourth step the pawn becomes a queen, and he takes her at once. A king who starts inside the square is always in time.", at: "bl", set: { ply: 7.62, nest: 1, yaw: 32, pitch: 17, up: 12, fx: -210, fy: -210 }, frame: [-140, -140, 280, 182], tall: [-150, -240, 260, 350] },
    { say: "Start him one column farther out, and the light shrinks as fast as he walks, so he is always one column short. In the square he catches the pawn, and outside it he is too late.", at: "l", set: { kf: 5, ply: 7, nest: 1, yaw: 26, pitch: 44, up: 14 }, frame: [-190, -190, 410, 390], tall: [-176, -375, 380, 612] },
  ],
  play: { say: "Start the king as far out as you can and still catch the pawn. Let it run to find out. Slide the pawn to change the square.", at: "r", set: { kf: 5, kr: 4, ply: 0, nest: 0, yaw: 22, pitch: 52, up: 14, turn: -14, fx: 0, fy: 0 }, frame: [-318, -278, 616, 550], tall: [-250, -472, 500, 700] },
  buttons: [{ name: "run", label: "Let the pawn run", from: 7, lasts: 5 }],
  handles: [
    { key: "kf", keys: ["kf", "kr"], ranges: [[0, 7], [0, 5]], step: 1, label: ["The king's column", "The king's row"], from: 7, value: chase, at: (s, env) => view(s, env).p([...spot(scene(s, env).king).slice(0, 2), 52]), drag: (p, s, env) => { const q = ground(view(s, env), p, 52); return { kf: q[0], kr: q[1] }; } },
    { key: "p", min: 1, max: 5, step: 1, label: "How many steps the pawn has left", from: 7, value: chase, at: (s, env) => { const now = scene(s, env), b = body(now, front(env)), w = view(s, env), a = rad(falls(w, env)), d = 24 * smooth(now.tip); return w.p([b[0] + d * Math.cos(a), b[1] + d * Math.sin(a), b[2] + lerp(42, 10, now.tip)]); }, drag: (p, s, env) => ground(view(s, env), p, 42)[1] },
  ],
  draw(g, s, env) {
    const { look } = env, w = view(s, env, g, look), now = scene(s, env), nest = env.hands && env.since.run < 60 ? 1 : s.nest, rows = now.pawn[1] + 1, cols = 1 + (rows - 1) * s.open;
    board(w, look, { names: 1 });
    // outside the square the board sinks into the dark, and so does anything standing there
    const edge = [cols - 4, rows - 4].map((v) => v * S), out = (x, y) => Math.max(x - edge[0], y - edge[1], 0), k = 0.76 * s.light; w.night = (x, y) => k * smooth(clamp(out(x, y) / 34));
    if (k > 0) {
      const E = 4 * S + FRAME + 1;
      flat(w, (d) => d.poly([[[-E, -E], [E, -E], [E, E], [-E, E]], box(rows, cols)], { fill: look.ground, alpha: k, rule: "evenodd" }), { layer: -0.9, z: 0.1 });
      w.paint([0, 0, -THICK], () => { for (const [a, b, n] of [[[-E, -E], [E, -E], [0, -1, 0]], [[E, -E], [E, E], [1, 0, 0]], [[-E, E], [-E, -E], [-1, 0, 0]]]) if (w.faces(n)) g.poly([[...a, -THICK - 1], [...b, -THICK - 1], [...b, 0], [...a, 0]].map(w.p), { fill: look.ground, alpha: k }); }, { layer: -2.5 });
    }
    if (s.nums) flat(w, (d) => { for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) { const n = steps(f, r), a = phase(s.nums, 0.09 * n, 0.3 + 0.09 * n); d.type(String(n), [(f - 3.5) * S, -(r - 3.5) * S + 2], 34, { fill: look.ink, alpha: 0.95 * a, rot: rad(w.yaw), weight: 500 }); } }, { layer: -1.2, z: 0.1 });
    // the brass frame around the square, and the frames it has left behind
    const ring = (n, m, wide, a) => flat(w, (d) => d.poly([box(n, m, wide / 2), box(n, m, -wide / 2)], { fill: look.brass, stroke: look.edge, width: 1, rule: "evenodd", alpha: a }), { layer: -0.8, z: 0.3 });
    if (nest) for (let n = Math.round(s.p) + 1; n > rows + 0.05; n--) ring(n, n, 2.4, 0.6 * nest * clamp((n - rows) * 1.5));
    ring(rows, cols, 6, Math.max(s.light, s.open));
    if (s.road) trail(w, look, [[0, 4], [0, 0]], { t: s.road, start: 20, end: 24, wide: 8 });
    // the way each of them has come
    if (s.nest) for (const [from, to, o] of [[[Math.min(7, s.kf), s.kr], now.king, 26], [[0, s.p], now.pawn, 22]]) if (Math.hypot(from[0] - to[0], from[1] - to[1]) > 0.9 && !now.tip) trail(w, look, [from, [to[0], to[1]]], { t: s.nest, start: 4, end: o, wide: 6 });
    const list = [{ p: "K", at: spot(now.king) }, { p: "k", at: spot(OTHER) }];
    if (s.road > 0.61) list.push({ p: "q*", at: spot([0, 0]), ghost: 0.42 * phase(s.road, 0.6, 1) }); // a ghost of 0 would be drawn solid
    list.push({ p: "p*", at: body(now, front(env)), queen: now.queen, ...(now.tip ? { tip: 96 * smooth(now.tip), toward: falls(w, env) } : {}) });
    pieces(w, look, list);
    w.done();
  },
  notes: {
    answer: "Draw a square whose side is the pawn's road to the last row. If the king stands inside it when the pawn sets off, and his way is clear, he catches the pawn. A king's slanting step covers a row and a column at once, so inside the square he never needs more steps than the pawn does.",
    meet: [["At the board", "To find the far corner of the square, players run a slanting line in their head from the pawn to the last row. No counting is needed, even with seconds on the clock."], ["A famous puzzle", "In 1921 Richard Réti composed an ending where the white king stands two steps too far away and still saves the game, because his path also threatens something else."], ["Warehouse cranes", "An overhead crane can roll along and across at the same time. If it is equally fast both ways, its travel time follows the king's rule: the longer of the two distances decides."]],
    number: ["5 × 5", "The size of the square when the pawn has four steps to go. The side is one more than the steps, because the pawn's own square counts too."],
    wrong: ["The square settles every race.", "It needs an open road. A piece in the king's way or a second king helping the pawn changes the result. And a pawn that has not moved yet may jump two rows, so its square is drawn one row smaller."],
    about: { name: "Rule of the square", wiki: "https://en.wikipedia.org/wiki/Rule_of_the_square" }, see: ["chess/opposition", "chess/pawn"],
  },
};
/** The square under a page point, for something held `z` above the board. */
function ground(w, q, z) {
  const o = w.p([0, 0, z]), ca = Math.cos(rad(w.yaw)), sa = Math.sin(rad(w.yaw)), se = Math.sin(rad(w.pitch)), u = q[0] - o[0], v = -(q[1] - o[1]) / se;
  return [(u * ca + v * sa) / S + 3.5, (-u * sa + v * ca) / S + 3.5];
}
