// The queen: a rook's lines and a bishop's slants, laid over each other from one square. Then the few squares she misses, and eight queens who must miss each other.
import { clamp, lerp, phase, range, smooth, sub } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { S, at, board, controls, fileRank, pieces, rim, square, table, trail } from "./parts.mjs";

const HOME = "d4", [HF, HR] = fileRank(HOME), H = at(HOME), FAR = 1100, STEP = 560;
/** The title: one White piece at the end of each of her eight lines. */
const CROWD = { d7: "N", g7: "R", h4: "B", f2: "P", d1: "R", b2: "B", a4: "N", b6: "P" };
const LINES = controls({ [HOME]: "r" }, HOME), SLANTS = controls({ [HOME]: "b" }, HOME), OLD = SLANTS.filter((q) => apart(q, HOME) < 1.5), GAPS = controls({ [HOME]: "n" }, HOME);
function apart(a, b) { const p = fileRank(a), q = fileRank(b); return Math.hypot(p[0] - q[0], p[1] - q[1]); }
/** One of the 92 ways to stand eight queens on a board. Row of the queen in each column. */
const PEACE = [3, 5, 7, 1, 6, 0, 2, 4], keys = range(8, (i) => "c" + i), stand = (rows) => Object.fromEntries(keys.map((k, i) => [k, rows[i]]));
const view = (s, g, env) => { const k = env.tall ? 1 : 0; return table(g, env.look, { yaw: s.yaw + k * s.tyaw, pitch: s.pitch + k * s.tpitch, focus: [s.fx, s.fy, 0] }); };
const touch = (p, w) => { const o = w.p([0, 0, 0]), a = sub(w.p([1, 0, 0]), o), b = sub(w.p([0, 1, 0]), o), q = sub(p, o), D = a[0] * b[1] - a[1] * b[0]; return [(q[0] * b[1] - q[1] * b[0]) / D / S + 3.5, (a[0] * q[1] - a[1] * q[0]) / D / S + 3.5]; };
/** Tiles that open outward from a square as k goes 0 to 1. */
const open = (list, k, from = HOME) => Object.fromEntries(list.map((q) => { const d = apart(q, from) / 7; return [q, phase(k, 0.55 * d, 0.45 + 0.55 * d)]; }));
/** How far a visiting piece stands from her square: 0 is out in the dark, 1 is on it, 2 is gone the other way. */
const pass = (k) => Math.sign(1 - k) * Math.abs(1 - k) ** 1.2 * STEP;
/** What somebody who can't see the board hears about the queen in column f. */
const told = (s, f) => { const all = Object.fromEntries(keys.map((k, i) => [square(i, Math.round(s[k])), "q"])), sees = (q) => controls(all, q).filter((o) => all[o]).length, q = square(f, Math.round(s[keys[f]])), n = sees(q); return Object.keys(all).every((o) => !sees(o)) ? `Queen on ${q}. All eight queens are safe` : n ? `Queen on ${q}, in line with ${n} other queen${n > 1 ? "s" : ""}` : `Queen on ${q}, safe`; };
const home = { fx: H[0], fy: H[1] }, mid = { fx: 0, fy: 0 }, UP = [0, 0.055, 1, 0.83]; // UP: on a phone, everything above the words

/** A phone on its side is short. There the drawing shrinks toward the corner (ax, ay), away from the words. */
const aside = (s, env) => { if (!s.side || env.tall || env.thumb || env.h >= 480) return; const [x, y, X, Y] = env.view; env.ctx.translate((x + (X - x) * s.ax) * s.side, (y + (Y - y) * s.ay) * s.side); env.ctx.scale(1 - s.side, 1 - s.side); };
export default {
  ask: "Why is the queen the strongest piece on the board?",
  opening: { yaw: 24, pitch: 40, tyaw: 0, tpitch: 0, ...home, lamp: 420, names: 1, crowd: 1, old: 0, line: 1, slant: 1, two: 0, faint: 0, up: 0, rook: 0, bishop: 0, gaps: 0, horse: 0, eight: 0, star: 0, hand: 0, side: 0, ax: 1, ay: 1, ...stand(PEACE) },
  frame: [-330, -230, 660, 430], tall: [-230, -270, 460, 520],
  title: { at: "tl", set: { side: 0.1, pitch: 30, yaw: 20, tyaw: -28, tpitch: 20, lamp: 285, names: 0 }, frame: [-250, -196, 470, 322], tall: [-157, -232, 296, 430], room: [0.188, 0.095, 1.088, 1.055], tallRoom: [0, 0.28, 1, 1.02] },
  beats: [
    { say: "The queen was once one of the weakest pieces. For hundreds of years she moved one square at a time, on the slant.", at: "bl", set: { crowd: 0, line: 0, slant: 0, old: 1, yaw: 45, pitch: 24, tpitch: 16, lamp: 190 }, frame: [-150, -130, 300, 210], tall: [-128, -222, 256, 420], tallRoom: UP },
    { say: "In the late 1400s players in Europe changed the rules. The queen was given a rook's straight lines, 14 squares from here.", at: "br", set: { crowd: 0, slant: 0, two: 1, up: 1, rook: 1, yaw: -20, pitch: 26, tpitch: 26, lamp: 400 }, room: [0, 0.04, 1, 0.86], frame: [-245, -165, 480, 290], tall: [-165, -270, 330, 560], tallRoom: UP },
    { say: "And a bishop's slants as well, 13 more.", at: "tl", set: { side: 0.14, crowd: 0, two: 1, faint: 1, up: 1, rook: 2, bishop: 1, yaw: 24, pitch: 28, tpitch: 26, lamp: 400 }, room: [0, 0.1, 1, 1], frame: [-245, -170, 480, 300], tall: [-165, -270, 330, 560], tallRoom: [0, 0.14, 1, 0.98] },
    { say: "Together that makes 27 squares, in eight directions. No other piece gets past 14.", at: "bl", size: "l", set: { crowd: 0, two: 1, rook: 2, bishop: 2, yaw: 45, pitch: 40, tpitch: 6, lamp: 430 }, room: [0.12, 0, 1.02, 0.86], frame: [-230, -190, 460, 320], tall: [-170, -270, 340, 560], tallRoom: UP },
    { say: "Of the squares close to her, she misses only eight. They are the eight a knight can hop to, so a knight can attack her and she can't strike back.", at: "l", set: { crowd: 0, rook: 2, bishop: 2, gaps: 1, horse: 1, names: 0, yaw: 18, pitch: 50, tpitch: 8, lamp: 220 }, room: [0.36, 0.02, 1.04, 1], frame: [-196, -170, 396, 326], tall: [-160, -262, 320, 500], tallRoom: UP },
    { say: "She is a rook and a bishop in one, so nothing else controls as many squares. Eight rooks can share a board without attacking each other in 40,320 ways, eight queens in only 92.", at: "tl", set: { side: 0.15, crowd: 0, line: 0, slant: 0, rook: 2, bishop: 2, eight: 1, star: 1, yaw: -13, pitch: 24, tyaw: 5, tpitch: 41, ...mid, lamp: 900 }, room: [0.02, 0.24, 1.02, 1.01], tallRoom: [0, 0.215, 1, 0.96], frame: [-330, -200, 660, 330], tall: [-259, -330, 518, 660] },
  ],
  play: { say: "Red queens are under attack. Drag queens along their columns until all eight are safe. Two moves are enough.", at: "r", set: { side: 0, ...stand([3, 5, 6, 3, 6, 0, 2, 4]), star: 0, hand: 1, yaw: -13, pitch: 52, tyaw: 5, tpitch: 15 }, room: [0.018, 0.035, 0.668, 0.985], frame: [-330, -300, 660, 600], tall: [-259, -330, 518, 640], tallRoom: UP },
  handles: keys.map((key, f) => ({ key, min: 0, max: 7, step: 1, label: `Queen in column ${"abcdefgh"[f]}, row`, from: 7, value: (s) => told(s, f), at: (s, env) => view(s, null, env).p(at([f, Math.round(s[key])], 40)), drag: (p, s, env) => { const w = view(s, null, env), up = w.p([0, 0, 40])[1] - w.p([0, 0, 0])[1]; return clamp(Math.round(touch([p[0], p[1] - up], w)[1]), 0, 7); } })),
  thumb: 0, strip: [1, 4, 5, 6],
  draw(g, s, env) {
    aside(s, env);
    const { look } = env, w = view(s, g, env), full0 = controls({ [HOME]: "q", ...CROWD }, HOME), free = controls({ [HOME]: "q" }, HOME), shut = phase(s.crowd, 0.2, 0.8), part = (list, k) => { const t = open(list, k); for (const q in t) t[q] *= (free.includes(q) ? 1 - shut : 0) + (full0.includes(q) ? shut : 0); return t; }; // as the crowd leaves, her lines run on to the edge
    const spots = keys.map((k, f) => [f, s[k]]), full = Object.fromEntries(spots.map(([f, r]) => [square(f, Math.round(r)), "q"])), mine = square(HF, Math.round(s[keys[HF]])), row = s[keys[HF]], move = phase(row - Math.floor(row + 1e-6), 0.2, 0.8); // eight queens, one to a column
    const star = {}; if (s.star) for (const [fn, k] of [[(r) => Math.floor(r + 1e-6), 1 - move], [(r) => Math.ceil(r - 1e-6), move]]) if (k > 0.002) { const seat = square(HF, fn(row)), others = { ...full }; delete others[mine]; for (const [q, v] of Object.entries(open(controls({ ...others, [seat]: "q" }, seat), phase(s.star, 0.45, 1), seat))) star[q] = (star[q] ?? 0) + k * v; } // her star moves with her from square to square
    const first = s.old ? open(OLD, s.old) : {}, slant = part(SLANTS, s.slant); for (const q in first) slant[q] = Math.max(slant[q] ?? 0, first[q]);
    const straight = part(LINES, s.line); for (const q in star) straight[q] = Math.max(straight[q] ?? 0, star[q]);
    board(w, look, { tiles: straight, color: shade(mix(look.red, look.walnut, 0.62 * s.faint), -0.16 * s.two), more: [{ tiles: slant, color: shade(look.red, 0.2 * s.two) }], lamp: [s.fx, s.fy, s.lamp, 1], names: s.names });
    const list = [];
    // the eight pieces of the title slide off along her lines
    if (s.crowd > 0.01) for (const [q, p] of Object.entries(CROWD)) { if (env.tall && q === "a4") continue; /* it would stand off the page and leave only its shadow */ const [x, y] = at(q), l = Math.hypot(x - H[0], y - H[1]), k = 1 + (FAR / l) * smooth(1 - s.crowd); list.push({ p, at: [H[0] + (x - H[0]) * k, H[1] + (y - H[1]) * k, 0], turn: 200 }); }
    // a rook comes and goes along the column, a bishop along the slant
    if (s.rook > 0.02 && s.rook < 1.98) list.push({ p: "r*", at: [H[0], H[1] + pass(s.rook), 0] });
    if (s.bishop > 0.02 && s.bishop < 1.98) list.push({ p: "b*", at: [H[0] + pass(s.bishop) * 0.7, H[1] + pass(s.bishop) * 0.7, 0] });
    if (s.gaps > 0.01) for (const q of GAPS) { const k = phase(s.gaps, 0.1, 0.8); rim(w, look, q, q, { wide: 6 * k, alpha: k }); }
    if (s.horse > 0.01) { list.push({ p: "N", at: [at("e6")[0], at("e6")[1] + FAR * (1 - phase(s.horse, 0.2, 1)), 0], turn: 192 }); trail(w, look, ["e6", "e4", "d4"], { t: phase(s.horse, 0.8, 1), wide: 7, start: 22, end: 23 }); }
    const hit = spots.map(([f, r]) => controls(full, square(f, Math.round(r))).some((q) => full[q])); // in play a queen turns red while another can see her
    if (s.eight > 0.01) spots.forEach(([f, r], i) => { const to = at([f, r]), from = i === HF ? H : [to[0], (i % 2 ? 1 : -1) * FAR, 0], k = phase(s.eight, 0.1 + 0.05 * i, 0.6 + 0.05 * i); const red = lerp(i === HF ? 1 : 0, hit[i] ? 1 : 0, phase(s.hand, 0.2, 0.8)); list.push({ p: red > 0.5 ? "q*" : "q", color: red > 0.002 && red < 0.998 ? mix(look.ebony, look.red, red) : undefined, at: [lerp(from[0], to[0], k), lerp(from[1], to[1], k), 0] }); });
    else if (s.up < 0.98) list.push({ p: "q*", at: [H[0], H[1], 640 * s.up ** 1.6] });
    if (s.hand > 0.5) { spots.forEach(([f, r], i) => { for (let j = i + 1; j < 8; j++) { const a = square(f, Math.round(r)), b = square(j, Math.round(spots[j][1])); if (controls(full, a).includes(b)) w.line([at(a, 4), at(b, 4)], { stroke: look.red, width: 4, layer: -0.4 }); } }); }
    if (s.hand > 0.01 && !hit.includes(true)) for (const q in full) rim(w, look, q, q, { wide: 6, alpha: s.hand });
    pieces(w, look, list); w.done();
  },
  notes: {
    answer: "The queen has two sets of moves. She slides in straight lines like a rook and on the slant like a bishop, so from the middle of an empty board she controls 27 squares in eight directions. A rook controls 14 and a bishop at most 13.",
    meet: [
      ["Pawns that make it across", "A pawn that reaches the far end of the board turns into another piece. Players nearly always choose a queen."],
      ["Computer science classes", "Placing eight queens is a classic exercise. A program tries a square, moves on, and steps back when it gets stuck."],
      ["Two attacks at once", "With eight directions to look along, a queen can often check a king and attack a loose piece in the same move."],
    ],
    number: ["27", "The most squares a queen can control. From a corner of an empty board it is still 21, more than any other piece reaches from anywhere."],
    wrong: ["The queen should come out early, since she is so strong.", "She is worth too much to trade for a smaller piece, so nearly every knight or bishop that attacks her makes her run. The other side brings out its pieces for free."],
    about: { name: "Queen (chess)", wiki: "https://en.wikipedia.org/wiki/Queen_(chess)" }, see: ["mathematics/pigeonhole-principle", "chess/knight", "chess/rook", "chess/bishop"],
  },
};
