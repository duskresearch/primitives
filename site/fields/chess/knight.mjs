// The knight: why the square next door takes three hops. Every hop is found by the rules in parts.mjs, every route by counting outward one hop at a time.
import { part, phase, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { S, START, at, board, controls, fileRank, flat, glide, moves, pieces, rim, square, squares, stud, table, trail } from "./parts.mjs";

const CAMP = Object.entries(START).filter(([q, p]) => +q[1] > 6 && q !== "b8").map(([q, p]) => ({ p, at: q }));
const REACH = Math.hypot(1, 2) * S; // from the middle of one square to the middle of the next, in one hop
const SIZE = [0, 1, 0.76, 0.54, 0.42, 0.35, 0.3]; // the more hops, the smaller the tile
const STEP = 0.85; // seconds for one hop on the last screen

/** Fewest hops from a square to every other: look one hop out, then two, and so on. */
const seen = {}, hops = (from) => (seen[from] ??= (() => { const n = { [from]: 0 }; let edge = [from]; while (edge.length) { const next = []; for (const a of edge) for (const b of controls({ [a]: "n" }, a)) if (!(b in n)) { n[b] = n[a] + 1; next.push(b); } edge = next; } return n; })());
/** A shortest way. Of all of them, take the straightest, or for a square next door the widest loop, which is the easiest to follow. */
const ways = {}, route = (from, to) => (ways[from + to] ??= (() => {
  const n = hops(from), all = (q) => (q === from ? [[q]] : controls({ [q]: "n" }, q).filter((p) => n[p] === n[q] - 1).flatMap((p) => all(p).map((w) => [...w, q])));
  const [a, b] = [from, to].map((q) => at(q)), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, off = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const cost = (w) => { const P = w.map((q) => at(q)); return L < 1.1 * S ? -Math.abs(P.reduce((k, p, i) => { const q = P[(i + 1) % P.length]; return k + p[0] * q[1] - q[0] * p[1]; }, 0)) + P[1][1] : P.reduce((k, p) => k + Math.abs(off(p)) / L, 0); };
  return from === to ? [from] : all(to).map((w) => ({ w, c: cost(w) })).sort((x, y) => x.c - y.c)[0].w;
})());
/** Upright pages see the board from a little higher, or square on: tyaw and tpitch are added there. */
const view = (s, g, env) => { const k = env.tall ? 1 : 0; return table(g, env.look, { yaw: s.yaw + k * s.tyaw, pitch: s.pitch + k * s.tpitch, focus: [s.fx, s.fy, 0] }); };
/** A number lying on the board at [x, y], turned to the reader. */
const numeral = (w, n, [x, y], size, o) => { const a = (w.yaw * Math.PI) / 180, u = [Math.cos(a), -Math.sin(a), 0], v = [-Math.sin(a), -Math.cos(a), 0], b = o.toward ?? 0; w.decal([x + v[0] * b, y + v[1] * b, 0.3], u, v, (g) => g.with({ scale: [1, Math.min(1.7, 1 / Math.sin((w.pitch * Math.PI) / 180))] }, () => g.type(String(n), [0, 0], size, o)), { layer: -0.55 }); };
/** One hop as a loop of brass cord. t: how much of it is drawn, 0 to 1. lead: how far from the middle of the first square it starts, to clear the knight's foot. */
function loop(w, look, a, b, t, high, lead) {
  const d = [b[0] - a[0], b[1] - a[1]], s = lead / Math.hypot(...d), n = Math.max(3, Math.round(34 * t)), r = 2.1, k = [-w.light[0] / w.light[2], -w.light[1] / w.light[2]];
  const pts = range(n + 1, (j) => { const u = (j / n) * t, v = s + (1 - s) * u; return [a[0] + d[0] * v, a[1] + d[1] * v, 1 + high * 4 * u * (1 - u)]; });
  flat(w, (g) => g.line(pts.map(([x, y, z]) => [x + k[0] * z, -(y + k[1] * z)]), { stroke: look.shadow, thick: 5, alpha: 0.3 }), { layer: -0.6, z: 0.3 });
  w.paint([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], () => { const g = w.g, q = pts.map(w.p); g.line(q, { stroke: look.edge, thick: 2 * r + 2.4 * g.px }).line(q, { stroke: shade(look.brass, -0.06), thick: 2 * r }).line(q.map(([x, y]) => [x - 0.32 * r, y - 0.42 * r]), { stroke: shade(look.brass, 0.45), thick: 0.5 * r, alpha: 0.85 }); });
}
/** From a point on the page back to a square of the board. */
const touch = (p, s, env) => { const w = view(s, null, env), o = w.p([0, 0, 0]), a = w.p([1, 0, 0]).map((v, i) => v - o[i]), b = w.p([0, 1, 0]).map((v, i) => v - o[i]), q = [p[0] - o[0], p[1] - o[1]], D = a[0] * b[1] - a[1] * b[0]; return [(q[0] * b[1] - q[1] * b[0]) / D / S + 3.5, (a[0] * q[1] - a[1] * q[0]) / D / S + 3.5]; };
const sq = (f, r) => square(Math.min(7, Math.max(0, Math.round(f))), Math.min(7, Math.max(0, Math.round(r))));
const see = (q, x = 0, y = 0) => ({ fx: at(q)[0] + x, fy: at(q)[1] + y }), home = { fx: 0, fy: 0 }, UP = [0, 0.055, 1, 0.83]; // UP: on a phone, everything above the words
/** Where the knight is: on its way out of the camp, standing, or riding the route on the last screen. */
function place(s, env, way) {
  const legs = way.length - 1, sent = env.hands ? env.since.go : Infinity, gone = sent < 60 ? Math.min(legs, sent / STEP) : 0, i = Math.min(legs - 1, Math.floor(gone)), k = Math.min(1, Math.floor(s.hop));
  if (sent < 60 && legs) return { p: glide(way[i], way[i + 1], part(gone - i, 0.12, 0.9), 96), lean: part(gone - i, 0.12, 0.9) };
  return s.hop >= 2 ? { p: at(way[0]), lean: 0 } : { p: glide(STAND[k], STAND[k + 1], s.hop - k, 96), lean: k ? 0 : s.hop };
}
/** The trip in words, for somebody who can't see the board. */
const trip = (s) => { const a = sq(s.kf, s.kr), b = sq(s.tf, s.tr), n = route(a, b).length - 1; return n ? `From ${a} to ${b} in ${n} ${n > 1 ? "hops" : "hop"}, by way of ${route(a, b).slice(1, -1).join(", ") || "no other square"}` : `The knight stands on the target, ${a}`; };
/** The three places the knight stands in the story: b8, c6, d4. `hop` counts between them. */
const STAND = ["b8", "c6", "d4"];

/** A phone on its side is short. There the drawing shrinks toward the corner (ax, ay), away from the words. */
const aside = (s, env) => { if (!s.side || env.tall || env.thumb || env.h >= 480) return; const [x, y, X, Y] = env.view; env.ctx.translate((x + (X - x) * s.ax) * s.side, (y + (Y - y) * s.ay) * s.side); env.ctx.scale(1 - s.side, 1 - s.side); };
export default {
  ask: "Why does a knight need three hops to reach the square next door?",
  opening: { yaw: 38, pitch: 12, tyaw: 0, tpitch: 0, names: 1, ...see("c7"), lx: 30, ly: -20, lamp: 190, hop: 0.6, camp: 1, out: 0, bend: 0, eight: 0, ring: 0, walk: 0, near: 0, two: 0, arcs: 0, map: 0, turn: 325, kf: 3, kr: 3, tf: 4, tr: 3, side: 0, ax: 1, ay: 0 },
  frame: [-300, -260, 600, 500], tall: [-275, -290, 550, 560],
  title: { at: "tl", set: { side: 0.12, ay: 1 }, frame: [-90, -158, 180, 165], tall: [-66, -166, 132, 206], room: [0.3, 0.02, 1.02, 0.98], tallRoom: [0, 0.3, 1, 1] },
  beats: [
    { say: "At the start of a game the big pieces are shut in behind their own pawns. Only the knights can get out.", at: "br", set: { hop: 0, out: 1, yaw: -20, pitch: 34, tpitch: 18, ...see("c7", 20, -10), lamp: 330 }, frame: [-215, -150, 430, 250], tall: [-168, -176, 320, 510], tallRoom: UP },
    { say: "A knight goes two squares one way and one to the side. It hops, so nothing in between can stop it.", at: "bl", set: { hop: 1, bend: 1, yaw: 34, pitch: 40, tpitch: 6, ...see("b7"), lamp: 230 }, frame: [-120, -125, 270, 200], tall: [-95, -166, 200, 334], tallRoom: UP },
    { say: "In the open it reaches eight squares, all the same distance away.", at: "r", room: [0, 0.02, 0.66, 1], set: { hop: 2, camp: 0, eight: 1, ring: 1, names: 0, yaw: -24, pitch: 46, tpitch: 14, turn: 350, ...see("d4"), lx: -8, ly: 6, lamp: 206 }, frame: [-196, -172, 392, 344], tall: [-160, -240, 320, 510], tallRoom: UP },
    { say: "Walk one hop step by step: light, dark, light. Every step changes the color, so three steps always end on the other color.", at: "br", room: [0, 0, 1, 0.9], set: { hop: 2, camp: 0, walk: 1, turn: 48, yaw: -52, pitch: 34, tpitch: 12, ...see("d5", 30, 10), lamp: 190 }, frame: [-100, -88, 200, 140], tall: [-98, -150, 196, 330], tallRoom: UP },
    { say: "Now aim for the square next door, marked in brass. One hop, in red, lands too far out. Two hops, in teal, land back on the dark squares.", at: "l", room: [0.45, 0.03, 1.11, 0.97], set: { hop: 2, camp: 0, eight: 1, near: 1, two: 1, names: 0, yaw: -27, pitch: 46, tpitch: 10, turn: 350, ...see("d4", 20), lamp: 300 }, frame: [-205, -185, 420, 370], tall: [-175, -250, 350, 540], tallRoom: UP },
    { say: "So it takes three. Out, around, and back.", size: "l", at: "bl", room: [0, -0.03, 1, 0.77], set: { side: 0.15, hop: 2, camp: 0, near: 1, arcs: 1, yaw: 30, pitch: 30, tpitch: 14, turn: 330, ...see("e4"), lamp: 230 }, frame: [-130, -112, 340, 182], tall: [-92, -190, 252, 350], tallRoom: UP },
    { say: "The numbers count the hops from here. Every hop changes color, so a light square always takes an odd number. One hop lands too far out. The next odd number is three.", at: "r", room: [0.008, 0.02, 0.65, 1], set: { hop: 2, camp: 0, map: 1, near: 1, yaw: -14, pitch: 54, tyaw: 14, tpitch: 14, ...home, lamp: 900 }, frame: [-330, -292, 652, 580], tall: [-242, -330, 484, 640], tallRoom: UP },
  ],
  play: { say: "The longest trip on the board takes six hops. Drag the knight and the brass ring until you find it, then send the knight.", at: "r", room: [0.008, 0.02, 0.65, 1], set: { hop: 2, camp: 0, map: 1, arcs: 1, near: 1, yaw: -14, pitch: 52, tyaw: 14, tpitch: 14, ...home, lamp: 900, tf: 7, tr: 7 }, frame: [-330, -300, 652, 580], tall: [-242, -330, 484, 600], tallRoom: [0, 0.055, 1, 0.78] },
  handles: [
    { keys: ["tf", "tr"], ranges: [[0, 7], [0, 7]], step: 1, label: ["Target column", "Target row"], from: 8, value: trip, at: (s, env) => view(s, null, env).p(at(sq(s.tf, s.tr))), drag: (p, s, env) => { const [tf, tr] = touch(p, s, env); return { tf, tr }; } },
    { keys: ["kf", "kr"], ranges: [[0, 7], [0, 7]], step: 1, label: ["Knight's column", "Knight's row"], from: 8, value: trip, at: (s, env) => { const { p } = place(s, env, route(sq(s.kf, s.kr), sq(s.tf, s.tr))); return view(s, null, env).p([p[0], p[1], p[2] + 34]); }, drag: (p, s, env) => { const w = view(s, null, env), up = w.p([0, 0, 34])[1] - w.p([0, 0, 0])[1], [kf, kr] = touch([p[0], p[1] - up], s, env); return { kf, kr }; } },
  ],
  buttons: [{ name: "go", label: "Send the knight", from: 8, lasts: 6 * STEP }],
  thumb: 0, strip: [2, 3, 5, 7],
  draw(g, s, env) {
    aside(s, env);
    const { look } = env, w = view(s, g, env), k0 = sq(s.kf, s.kr), goal = sq(s.tf, s.tr), n = hops(k0), way = route(k0, goal), tiles = {}, twos = {};
    const eight = controls({ [k0]: "n" }, k0), grow = (q, k, a = 0.2, slow = 0.05) => { const [f, r] = fileRank(q), d = Math.hypot(f - s.kf, r - s.kr); return phase(k, a + slow * d, a + 0.3 + slow * d); };
    if (s.eight) for (const q of eight) tiles[q] = grow(q, s.eight);
    if (s.two) for (const q of squares) if (n[q] === 2) twos[q] = 0.8 * grow(q, s.two, 0.3);
    if (s.map) for (const q of squares) if (n[q]) tiles[q] = Math.max(tiles[q] ?? 0, SIZE[n[q]] * grow(q, s.map));
    board(w, look, { tiles, more: s.two ? [{ tiles: twos, color: look.teal }] : [], lamp: [s.fx + s.lx, s.fy + s.ly, s.lamp, 1], names: s.names });
    // the way out, and the shape of one hop
    if (s.out) for (const q of [...moves(START, "b8"), ...moves(START, "g8")]) stud(w, look, q, { alpha: s.out });
    if (s.bend && s.hop <= 1) trail(w, look, ["b8", "b6", "c6"], { t: phase(s.bend, 0.1, 0.9), wide: 10, start: 0, end: 21 });
    else if (s.bend) { // when the knight moves on, the tail of the arrow runs in after its head
      const [x, y] = at("b8"), [X, Y] = at("c6"), k = s.hop - 1, u = 150 * phase(k, 0.02, 0.5), wide = 10 * (1 - phase(k, 0.36, 0.6));
      if (wide > 0.4) trail(w, look, u < 116 ? [[x, y - u, 0], [x, Y, 0], [X, Y, 0]] : [[x + Math.max(0, u - 120), Y, 0], [X, Y, 0]], { wide, start: 0, end: 21 });
    }
    if (s.ring > 0.36) flat(w, (g) => { const [x, y] = at(k0), a = -Math.PI / 2, b = a + 2 * Math.PI * smooth(part(s.ring, 0.35, 1)); g.arc([x, -y], REACH, a, b, { stroke: look.edge, thick: 5.4 }).arc([x, -y], REACH, a, b, { stroke: look.brass, thick: 3.4 }); }, { layer: -1.3, z: 0.3 });
    if (s.walk) ["d5", "d6", "e6"].forEach((q, i) => numeral(w, i + 1, at(q), 40, { fill: i % 2 ? look.ink : look.edge, alpha: phase(s.walk, 0.2 + i * 0.22, 0.4 + i * 0.22) }));
    if (s.walk) rim(w, look, "e6", "e6", { alpha: phase(s.walk, 0.8, 1), wide: 8, color: look.red });
    if (s.map) flat(w, (g) => { for (const q of squares) if (n[q]) { const [x, y] = at(q), k = SIZE[n[q]]; g.type(String(n[q]), [x, -y + 1.5], 40 * k + 4, { fill: look.ink, alpha: phase(s.map, 0.7, 1) }); } }, { layer: -1.2, z: 0.3 });
    if (s.near) rim(w, look, goal, goal, { alpha: s.near, wide: 7 });
    // each hop as a loop of brass cord, with its number where it comes down
    const legs = way.length - 1;
    if (s.arcs) for (let i = 0; i < legs; i++) {
      const t = phase(s.arcs, 0.1 + (0.8 * i) / legs, 0.1 + (0.8 * (i + 1)) / legs), end = way[i + 1]; if (t < 0.02) continue;
      loop(w, look, at(way[i]), at(end), t, 78 - 26 * s.map, i ? 0 : 24);
      const down = phase(t, 0.9, 1); if (down > 0.02) stud(w, look, end, { r: 6, alpha: down });
      if (s.map < 0.98) { const [f, r] = fileRank(end); numeral(w, i + 1, at(end), 23, { toward: 25, fill: (f + r) % 2 ? look.edge : look.ink, alpha: down * (1 - s.map) }); }
    }
    const { p, lean } = place(s, env, way);
    const camp = s.camp > 0.01 ? CAMP.map((c) => ({ ...c, at: [at(c.at)[0], at(c.at)[1] + 420 * (1 - smooth(s.camp)), 0], turn: c.at === "g8" ? 330 : undefined })) : [];
    pieces(w, look, [...camp, { p: "n*", at: p, turn: s.turn, tip: 16 * Math.sin(Math.PI * smooth(lean)), toward: 145 }]);
    w.done();
  },
  notes: {
    answer: "A hop is two squares one way and one to the side. That makes three steps, and every step changes color, so a hop always lands on the other color. The square next door is that color too, so it needs an odd number of hops. One hop goes too far. The next odd number is three.",
    meet: [
      ["The first move of a game", "Of the eight pieces in the back row, only the two knights can move first. All the others are shut in by their own side."],
      ["The edge of the board", "In the middle a knight has eight squares to go to. In a corner it has two, so players bring their knights toward the middle early."],
      ["Programming classes", "Finding the fewest hops between two squares is a classic exercise. The program marks every square one hop away, then two, then three, until it meets the target."],
    ],
    number: ["3", "The fewest hops from a knight to any square that shares a side with its own, wherever it stands. Next to it on the slant takes two, unless one of the two squares is a corner. Then it takes four."],
    wrong: ["A knight slides along an L, so a piece in the corner can block it.", "It goes straight from one square to the other. Whatever stands in between makes no difference. Only the square it lands on counts."],
    about: { name: "Knight (chess)", wiki: "https://en.wikipedia.org/wiki/Knight_(chess)" }, see: ["computing/parity-bit", "mathematics/pythagorean-theorem", "chess/fork", "chess/bishop"],
  },
};
