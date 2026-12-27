// The Chess page: one red pawn, followed through Bogoljubow against Alekhine, Hastings, 21 September 1922.
// `ply` counts half-moves and drives every piece. The whole game is replayed from its record by the rules in parts.mjs.
import { clamp, lerp, part, phase, rad, range, ring, smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { S, START, THICK, at, beside, board, controlled, controls, fileRank, flat, glide, moves, piece, pieces, play, rim, sideOf, table, trail } from "./parts.mjs";

const RECORD = "d4 f5 c4 Nf6 g3 e6 Bg2 Bb4+ Bd2 Bxd2+ Nxd2 Nc6 Ngf3 O-O O-O d6 Qb3 Kh8 Qc3 e5 e3 a5 b3 Qe8 a3 Qh5 h4 Ng4 Ng5 Bd7 f3 Nf6 f4 e4 Rfd1 h6 Nh3 d5 Nf1 Ne7 a4 Nc6 Rd2 Nb4 Bh1 Qe8 Rg2 dxc4 bxc4 Bxa4 Nf2 Bd7 Nd2 b5 Nd1 Nd3 Rxa5 b4 Rxa8 bxc3 Rxe8 c2 Rxf8+ Kh7 Nf2 c1=Q+ Nf1 Ne1 Rh2 Qxc4 Rb8 Bb5 Rxb5 Qxb5 g4 Nf3+ Bxf3 exf3 gxf5 Qe2 d5 Kg8 h5 Kh7 e4 Nxe4 Nxe4 Qxe4 d6 cxd6 f6 gxf6 Rd2 Qe2 Rxe2 fxe2 Kf2 exf1=Q+".split(" ");
const HERO = "b7", QUEENS = { b7: 66, e7: 98 }; // the pawn we follow, the one that finishes the game, and the half-moves on which they become queens

// ---- Replay: every piece gets a list of the places it goes and when
const crew = Object.entries(START).map(([sq, p]) => ({ p: sq === HERO ? p + "*" : p, stops: [{ ply: 0, sq }], out: Infinity }));
const POS = (() => {
  let pos = { ...START }; const who = Object.fromEntries(crew.map((c) => [c.stops[0].sq, c])), all = [pos], gone = { white: 0, black: 0 };
  const go = (ply, a, b, becomes) => { const hit = who[b]; if (hit) Object.assign(hit, { out: ply, seat: beside(gone[sideOf(hit.p)]++, sideOf(hit.p)) }); who[b] = who[a]; delete who[a]; who[b].stops.push({ ply, sq: b }); pos = play(pos, a, b, becomes); };
  RECORD.forEach((san, i) => {
    const ply = i + 1, me = i % 2 ? "black" : "white";
    if (san === "O-O") { const r = me === "white" ? 1 : 8; go(ply, "e" + r, "g" + r); go(ply, "h" + r, "f" + r); }
    else { const [, t, file, to, up] = san.match(/^([NBRQK]?)([a-h]?)x?([a-h][1-8])(?:=(\w))?/), cap = (c) => (me === "white" ? c : c.toLowerCase()); go(ply, Object.keys(pos).find((q) => pos[q] === cap(t || "P") && (!file || q[0] === file) && moves(pos, q).includes(to)), to, up && cap(up)); }
    all.push(pos);
  });
  return all;
})();
const hero = crew.find((c) => c.p.includes("*"));
hero.seat = [16, -322, 3.6 - THICK]; // when the red queen is taken she is laid down on the table in front of the board
/** Where a piece is at a moment. Early moves run together, later ones take their turn. */
function place(c, ply, away) {
  let k = c.stops.length - 1; const long = (i) => { const a = c.stops[i], D = a.ply <= 52 ? Math.min(2.6, a.ply - c.stops[i - 1].ply) : 0.9; return [a.ply - D, a.ply]; };
  while (k > 0 && ply <= long(k)[0]) k--;
  const t = k ? part(ply, ...long(k)) : 1, here = k && t < 1 ? glide(c.stops[k - 1].sq, c.stops[k].sq, t, c.p[0].toLowerCase() === "n" ? 96 : 16) : at(c.stops[k].sq);
  const off = smooth(part(ply, c.out - 0.25, c.out + 0.95)); if (!off) return here;
  const x = c.seat[0] + (c === hero ? 0 : Math.sign(c.seat[0]) * 420 * away); // away: captured pieces are swept off to the sides
  return [lerp(here[0], x, off), lerp(here[1], c.seat[1], off), lerp(here[2], c.seat[2], off) + (c === hero ? 64 : 130) * Math.sin(Math.PI * off)];
}
/** The red queen as she falls and lies, with a shadow that stays under her, on the board and on the table below it. */
const BODY = [[15.4, 3], [6, 32], [9.6, 59], [8.4, 76], [3, 88]];
function fallen(w, look, e) {
  const t = rad(e.tip), d = rad(e.toward), dir = [Math.sin(t) * Math.cos(d), Math.sin(t) * Math.sin(d), Math.cos(t)], R = 16.4, slip = R * (1 - Math.cos(t)), k = [-w.light[0] / w.light[2], -w.light[1] / w.light[2]];
  const blobs = (plane, soft) => range(30, (i) => { const z = lerp(3, 88, i / 29), j = Math.max(1, BODY.findIndex((b) => b[1] >= z - 1e-6)), [a, b] = [BODY[j - 1], BODY[j]], r = lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1])) * lerp(1, 1.2, e.tip / 96), h = Math.max(0, e.at[2] - plane + R * Math.sin(t) + dir[2] * z); return ring([e.at[0] + slip * Math.cos(d) + dir[0] * z + k[0] * h, -(e.at[1] + slip * Math.sin(d) + dir[1] * z + k[1] * h)], Math.max(1, r + soft * (1 + h * 0.022)), 18); });
  for (const plane of [0, -THICK]) flat(w, (g) => g.with(plane ? {} : { clip: w.area }, () => { for (const [soft, a] of [[1.5, 0.2], [0.9, 0.24], [0.3, 0.28], [-0.3, 0.3]]) g.poly(blobs(plane, soft), { fill: plane ? look.shadow : mix(look.rosewood, look.walnut, 0.25), alpha: a, blend: "multiply" }); }), { z: plane, layer: plane ? -4 : -1 });
  piece(w, look, e.p, { ...e, keep: true });
}
/** Squares lighting up one after another, outward from a piece. */
const spill = (list, from, k) => { const [f, r] = fileRank(from), o = {}; for (const q of list) { const [a, b] = fileRank(q), d = Math.hypot(a - f, b - r); o[q] = phase(k, 0.3 + 0.055 * d, 0.52 + 0.055 * d); } return o; };
const MAP = Object.keys(controlled(POS[52], "black")), see = (sq, x = 0, y = 0) => ({ fx: at(sq)[0] + x, fy: at(sq)[1] + y });
const UP = [0, 0.055, 1, 0.82], HIGH = [0, 0.055, 1, 0.72]; // on a phone: everything above the words, and above a stop's heading

/** A phone on its side is short. There the drawing shrinks toward the corner (ax, ay), away from the words. */
const aside = (s, env) => { if (!s.side || env.tall || env.thumb || env.h >= 480) return; const [x, y, X, Y] = env.view; env.ctx.translate((x + (X - x) * s.ax) * s.side, (y + (Y - y) * s.ay) * s.side); env.ctx.scale(1 - s.side, 1 - s.side); };
export default {
  flow: true,
  ask: "Every piece changes which squares are safe. In this game from 1922, a pawn got all the way across, and then another.",
  opening: { ply: 0, yaw: -37, pitch: 14, tyaw: 0, tpitch: 0, ...see("b7"), lx: 26, ly: 22, lamp: 136, map: 0, jump: 0, fork: 0, rank: 0, wide: 0, cage: 0, heir: 0, away: 0, side: 0, ax: 0, ay: 0 },
  frame: [-70, -82, 140, 92], tall: [-44, -98, 92, 128],
  title: { set: {}, room: [0.22, 0.05, 0.92, 0.74] },
  cover: 0, thumb: 0,
  stops: [
    { stop: "How pieces move", say: "Every piece controls squares in a pattern of its own. This is Bogoljubow against Alekhine in 1922, after 26 moves. Black controls every red square, and the red pawn has not moved yet.", go: 0,
      set: { ply: 52, lx: 0, ly: 0, yaw: -9, pitch: 54, tyaw: 9, tpitch: 16, fx: 0, fy: 0, lamp: 900, map: 1 }, frame: [-264, -268, 584, 504], tall: [-250, -330, 500, 640], tallRoom: HIGH, at: "l" },
    { say: "The pawn's first step may be two squares long. Then a knight jumps to d3 and controls eight squares. One is c1, and a pawn that gets that far can become a queen.",
      set: { ply: 56, lx: 0, ly: 0, yaw: 42, pitch: 42, tyaw: -42, tpitch: 22, ...see("d3"), lamp: 270, jump: 1, side: 0.14 }, frame: [-285, -140, 520, 270], tall: [-162, -330, 322, 520], tallRoom: UP, at: "br", room: [0, 0.03, 1, 0.86] },
    { say: "The weakest piece on the board takes the strongest.", size: "l",
      set: { ply: 59.5, lx: 0, ly: 0, yaw: 24, pitch: 17, tyaw: -8, tpitch: 13, ...see("c3"), lamp: 210 }, frame: [-95, -98, 180, 118], tall: [-82, -146, 150, 251], tallRoom: UP, at: "bl" },
    { stop: "Tactics", say: "One move creates two threats, and usually only one can be answered. The pawn can step to c1 or take the knight on d1. Either way Black will trade it for a queen.", go: 1,
      set: { ply: 62, lx: 44, ly: 0, yaw: 27, pitch: 44, ...see("c2"), lamp: 165, fork: 1 }, frame: [-90, -104, 210, 190], tall: [-50, -118, 156, 226], tallRoom: HIGH, at: "l", room: [0.36, 0.02, 1.02, 1] },
    { say: "On the last row Black trades the pawn for a queen, and her line runs all the way to the white king.",
      set: { ply: 66, lx: 120, ly: 0, yaw: 27, pitch: 20, tyaw: 43, tpitch: 18, ...see("c1"), lamp: 250, rank: 1 }, frame: [-43, -147, 300, 168], tall: [-37, -230, 156, 270], at: "tl", tallRoom: [0, 0.215, 1, 1] },
    { stop: "Endgames", say: "With few pieces left, lines are long and every step counts. From e2 the red queen controls squares all the way to a2 and a6, at the edge of the board.", go: 2,
      set: { ply: 80, lx: 0, ly: 0, yaw: 78, pitch: 40, tyaw: 12, tpitch: 22, fx: 0, fy: 0, lamp: 620, wide: 1, away: 1 }, frame: [-322, -292, 644, 526], tall: [-184, -286, 430, 620], tallRoom: HIGH, at: "l", room: [0.335, 0.03, 1, 1] },
    { say: "The aim is to attack the king and leave it no way out. The queen and a pawn control every square around White's king except h1.",
      set: { ply: 94, lx: 0, ly: 0, yaw: 14, pitch: 34, tpitch: 16, ...see("f1", 0, 40), lamp: 330, cage: 1, away: 1, side: 0.14 }, frame: [-164, -120, 300, 170], tall: [-101, -240, 268, 410], tallRoom: UP, at: "br", room: [0.03, 0.02, 0.97, 0.76] },
    { say: "White's rook takes her. The pawn beside her takes the rook, then a knight, and becomes a queen too. Four moves later White gave up.",
      set: { ply: 99, lx: -10, ly: 0, yaw: 40, pitch: 25, tyaw: 0, tpitch: 16, ...see("f1"), lamp: 236, heir: 1, away: 1, side: 0.26, ax: 0.7, ay: 1 }, frame: [-176, -118, 372, 212], tall: [-97, -168, 218, 300], at: "tl", room: [0, 0.245, 1, 1.01], tallRoom: [0, 0.2, 1, 1] },
  ],
  draw(g, s, env) {
    aside(s, env);
    const { look } = env, k = env.tall ? 1 : 0, w = table(g, look, { yaw: s.yaw + k * s.tyaw, pitch: s.pitch + k * s.tpitch, focus: [s.fx, s.fy, 0] }), tiles = {};
    const lay = (o) => { for (const q in o) tiles[q] = Math.max(tiles[q] ?? 0, o[q]); };
    if (s.map) lay(spill(MAP, "e8", s.map));
    if (s.jump) lay(spill(controls(POS[56], "d3"), "d3", s.jump));
    if (s.fork) lay(spill(["c1", "d1"], "c2", s.fork));
    if (s.rank) lay(spill(["d1", "e1", "f1", "g1"], "c1", s.rank));
    if (s.wide) lay(spill(controls(POS[80], "e2"), "e2", s.wide));
    if (s.cage) lay(spill(Object.keys(controlled(POS[94], "black")), "e2", s.cage));
    board(w, look, { tiles, lamp: [s.fx + s.lx, s.fy + s.ly, s.lamp, 1] });
    if (s.map) rim(w, look, HERO, HERO, { alpha: phase(s.map, 0.5, 0.9) * (1 - phase(s.ply, 52, 53)) });
    if (s.jump) { rim(w, look, "c1", "c1", { alpha: phase(s.jump, 0.7, 0.95) }); trail(w, look, ["b7", "b5"], { t: phase(s.jump, 0.5, 0.85), wide: 8, end: 20 }); }
    if (s.cage) rim(w, look, "h1", "h1", { alpha: phase(s.cage, 0.7, 0.95) });
    if (s.fork) for (const q of ["c1", "d1"]) trail(w, look, ["c2", q], { t: phase(s.fork, 0.6, 0.95), wide: 8, start: 2, end: q === "d1" ? 22 : 8 });
    if (s.heir) trail(w, look, ["f3", "e2", "f1"], { t: phase(s.heir, 0.6, 0.98), wide: 8, start: 0, end: 23 });
    const all = crew.map((c) => {
      const e = { p: c.p, at: place(c, s.ply, s.away) };
      if (c.stops[0].sq === "c8") e.turn = 52; // its notch shows on the title
      const up = QUEENS[c.stops[0].sq]; if (up) e.queen = phase(s.ply, up - 0.7, up);
      if (c === hero && s.ply > 94) { e.tip = 96 * part(s.ply, 94.4, 94.98) ** 1.6; e.toward = 350; } // the rook knocks her over, and she stays down
      if (c.out === 60) { e.tip = 96 * part(s.ply, 59.12, 59.8) ** 1.6 * (1 - phase(s.ply, 60.1, 60.9)); e.toward = 315; }
      return e;
    }), down = s.ply > 94 && all[crew.indexOf(hero)];
    if (down) fallen(w, look, { tip: 0, toward: 350, ...down });
    pieces(w, look, all.filter((e) => e !== down));
    w.done();
  },
};
