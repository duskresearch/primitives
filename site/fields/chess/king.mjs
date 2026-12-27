// The king's page. The board is cut into 64 wooden blocks. A square White attacks sinks, because the king may not step there.
// Which squares sink is worked out by the rules in parts.mjs, with the king lifted off first, so a line of attack also covers the square behind him.
import { clamp, dist, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { S, at, checkmate, controls, fileRank, flat, inCheck, moves, piece, pieces, square, squares, stud, table, trail } from "./parts.mjs";

const DEEP = 13, LAST = 7; // how far a square sinks, and the pose where the reader takes over
const place = (f, r) => square(Math.round(f), Math.round(r));
const beside8 = (sq) => { const [f, r] = fileRank(sq); return squares.filter((q) => { const [a, b] = fileRank(q); return q !== sq && Math.max(Math.abs(a - f), Math.abs(b - r)) === 1; }); };
/** The white pieces: which, where, and how far each has arrived (0 to 1). */
const whites = (s) => [["R", "d1", s.a], ["R", "e1", s.b], ["K", "e6", s.duel]].filter((v) => v[2] > 0.001);
const seated = (s, q) => ({ ...Object.fromEntries(whites(s).filter((v) => v[2] > 0.5).map(([p, sq]) => [sq, p])), ...(q ? { [q]: "Q" } : {}) });
/** The queen can be between squares: up to four squares around her, and how much she is on each. */
const spots = (s) => { const f = Math.min(6, Math.floor(s.qf)), r = Math.min(6, Math.floor(s.qr)), u = s.qf - f, v = s.qr - r; return [[f, r, (1 - u) * (1 - v)], [f + 1, r, u * (1 - v)], [f, r + 1, (1 - u) * v], [f + 1, r + 1, u * v]].filter((q) => q[2] > 0.001).map(([a, b, k]) => [square(a, b), k]); };
/** In the reader's hands she rests on one square and slides quickly across the line to the next. */
const settle = (n) => Math.floor(n) + smooth(part(n - Math.floor(n), 0.36, 0.64)), hand = (s, env) => (env.hands && env.pos > LAST - 0.01 ? { ...s, qf: settle(s.qf), qr: settle(s.qr) } : s);
/** The queen can't stand on a king. By hand she stops short of him, and with the arrow keys she passes over: 0 to 1, how much she is above one. */
const kings = (s) => [place(s.kf, s.kr), "e6"], over = (s) => spots(s).reduce((n, [sq, k]) => n + (kings(s).includes(sq) ? k : 0), 0);
/** How far each square has sunk, 0 to 1. A new piece opens its lines from itself outward. */
function danger(s) {
  const far = (a, b) => dist(fileRank(a), fileRank(b)), open = (from, t) => (q) => phase(t, 0.42 + 0.035 * far(from, q), 0.62 + 0.035 * far(from, q)), here = whites(s), movers = here.filter((v) => v[2] < 0.999), out = {};
  const stands = s.c > 0.001 ? spots(s).filter(([sq]) => !seated(s)[sq] && sq !== place(s.kf, s.kr)) : [], hers = phase(s.c, 0.7, 0.95), left = 1 - hers * stands.reduce((n, [, t]) => n + t, 0);
  // A piece on its way in or out blocks the lines of the others by degrees: weigh every board that has some of the movers on it
  let boards = [[Object.fromEntries(here.filter((v) => v[2] >= 0.999).map(([p, sq]) => [sq, p])), 1]];
  for (const [p, sq, t] of movers) { const u = phase(t, 0.7, 0.95); boards = boards.flatMap(([b, w]) => [[{ ...b, [sq]: p }, w * u], [b, w * (1 - u)]]).filter((v) => v[1] > 0.001); }
  const seats = [[null, left], ...stands.map(([sq, t]) => [sq, hers * t])].filter((v) => v[1] > 0.001), all = boards.flatMap(([b, w]) => seats.map(([q, u]) => [q ? { ...b, [q]: "Q" } : b, w * u]));
  const line = (p, sq, on, k) => { const o = {}; for (const [b, w] of on) for (const q of controls({ ...b, [sq]: p }, sq)) o[q] = (o[q] ?? 0) + w * k(q); return o; }, most = (o) => { for (const q in o) out[q] = Math.min(1, Math.max(out[q] ?? 0, o[q])); };
  for (const [p, sq, t] of here) most(line(p, sq, all, open(sq, t)));
  const hers2 = {}; for (const [sq, t] of stands) { const o = line("Q", sq, boards, open(sq, s.c)); for (const q in o) hers2[q] = (hers2[q] ?? 0) + t * o[q]; }
  most(hers2);
  return out;
}
/** What the queen does to him from here, for somebody who can't see the board. */
function spoken(s) {
  const q = place(s.qf, s.qr), me = place(s.kf, s.kr); if (kings(s).includes(q)) return `A king stands on ${q}, so the queen can't stop here`;
  const pos = { e6: "K", [q]: "Q", [me]: "k" }, n = moves(pos, me).length, check = inCheck(pos, "black");
  return `Queen on ${q}. ${n ? `The red king is ${check ? "in check" : "not attacked"} and has ${n} safe ${n === 1 ? "square" : "squares"}` : check ? "Checkmate" : "The red king is not attacked but can't move, so the game is a draw"}`;
}
/** Is he checkmated, with the queen where she is? 0 to 1 as she arrives. */
const mated = (s, me) => (s.duel > 0.99 ? spots(s).reduce((n, [sq, k]) => n + (sq !== me && !seated(s)[sq] && checkmate({ ...seated(s, sq), [me]: "k" }, "black") ? k : 0), 0) : 0);
const view = (g, look, s, env) => table(g, look, { yaw: s.yaw + (env.tall ? s.swing : 0), pitch: s.pitch + (env.tall ? s.lean : 0), focus: [s.fx, s.fy, s.fz] });
const see = (sq, x = 0, y = 0) => ({ fx: at(sq)[0] + x, fy: at(sq)[1] + y });

/** The board as blocks. cell(sq) gives { rise: 0-1 how far it has come up, sink: 0-1, red: 0-1 } */
function blocks(w, look, cell) {
  const all = Object.fromEntries(squares.map((sq) => { const c = cell(sq); return [sq, { sq, ...c, z: -DEEP * c.sink - 150 * (1 - c.rise) }]; })), list = Object.values(all).filter((c) => c.rise > 0.02).sort((a, b) => w.depth(at(b.sq)) - w.depth(at(a.sq)));
  const k = [-w.light[0] / w.light[2], -w.light[1] / w.light[2]], h = S / 2 - 0.5;
  const rings = (test) => list.filter(test).map(({ sq }) => { const [x, y] = at(sq), q = S / 2; return [[x - q, -y - q], [x + q, -y - q], [x + q, -y + q], [x - q, -y + q]]; });
  w.area = rings((c) => c.rise > 0.9 && c.sink < 0.5); w.floor = rings((c) => c.sink >= 0.5); // a shadow only falls on ground that is there
  const cap = ({ sq, z, rise, sink, red }) => { // the top of a block
    const g = w.g, near = S / g.px > 90, [x, y] = at(sq), [f, r] = fileRank(sq), i = f + r * 8, pale = (f + r) % 2, P = (u, v) => w.p([x + u, y + v, z]), dusk = (c) => mix(c, look.ground, (1 - rise) ** 0.6), wood = shade(pale ? look.oak : look.walnut, 0.1 * hash(i, 7) - 0.05);
    g.poly([P(-h, -h), P(h, -h), P(h, h), P(-h, h)], { fill: dusk(wood), stroke: look.edge, width: 1.1 });
    if (S / g.px > 26) { const n = near ? 13 : 5; g.line(range(n, (j) => { const u = -h + 2 + ((j + 0.1 + 0.8 * hash(i * 31 + j, 11)) / n) * (2 * h - 4), v0 = -h + 1 + hash(i * 17 + j, 12) * 14, v1 = h - 1 - hash(i * 13 + j, 13) * 14, o = hash(i, 9) * 5; return range(5, (m) => { const v = lerp(v0, v1, m / 4); return P(clamp(u + 2.6 * Math.sin((v / S) * 2.6 + o + j * 0.12), -h + 1, h - 1), v); }); }), { stroke: look.rosewood, width: 0.8, alpha: 0.3 * rise }); }
    for (const [amount, color] of [[red * (1 - sink), look.red], [sink, look.teal]]) if (amount > 0.01) {
      const q = (h - 2.8) * Math.min(1, amount), box = [P(-q, -q), P(q, -q), P(q, q), P(-q, q)]; g.poly(box, { fill: dusk(shade(color, pale ? 0.08 : -0.1)), stroke: look.edge, width: 1 }).line([P(-q + 1.6, -q + 1.6), P(-q + 1.6, q - 1.6), P(q - 1.6, q - 1.6)], { stroke: shade(color, 0.45), width: 1, alpha: 0.5 * rise });
    }
  };
  // where a high block stands in front of a hole, draw its edge again over the foot of the piece in the hole
  w.hide = (sq) => { for (const n of beside8(sq)) if (all[n].z > all[sq].z + 1 && w.depth(at(n)) < w.depth(at(sq)) - 1) { const a = at(sq), b = at(n), ring = range(24, (i) => w.p([a[0] + 36 * Math.cos(i * 0.2618), a[1] + 36 * Math.sin(i * 0.2618), all[sq].z])); w.paint([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], (g) => (g ?? w.g).with({ clip: ring }, () => cap(all[n]))); } };
  w.paint([0, 0, 0], () => {
    const g = w.g, FOOT = g.env.tall ? 380 : 190, near = S / g.px > 90, view = g.env.view;
    for (const { sq, z, rise } of list) {
      const [x, y] = at(sq), [f, r] = fileRank(sq), i = f + r * 8, pale = (f + r) % 2, gone = (1 - rise) ** 0.6, P = (u, v, d = 0) => w.p([x + u, y + v, z - d]);
      const c0 = P(0, 0); if (c0[0] < view[0] - 60 || c0[0] > view[2] + 60 || c0[1] - 60 > view[3] || P(0, 0, FOOT)[1] + 60 < view[1]) continue;
      const wood = shade(pale ? look.oak : look.walnut, 0.1 * hash(i, 7) - 0.05), dusk = (c) => mix(c, look.ground, gone), corner = [[-h, -h], [h, -h], [h, h], [-h, h]];
      for (let j = 0; j < 4; j++) { // the sides you can see, fading into the dark below
        const a = corner[j], b = corner[(j + 1) % 4], n = [(b[1] - a[1]) / (2 * h), (a[0] - b[0]) / (2 * h), 0]; if (!w.faces(n)) continue;
        const lit = dusk(w.tone(n, shade(wood, -0.06), 0.1)), t = P(a[0], a[1]), m = P(a[0], a[1], FOOT);
        g.poly([t, P(b[0], b[1]), P(b[0], b[1], FOOT), m], { fill: g.linear([0, t[1]], [0, m[1]], [[0, lit], [0.12, lit], [1, look.ground]]) });
        g.line([[P(a[0], a[1]), P(a[0], a[1], FOOT * 0.4)], [P(b[0], b[1]), P(b[0], b[1], FOOT * 0.4)]], { stroke: look.edge, width: 1, alpha: 0.55 * rise });
        if (near) g.line(range(7, (q) => { const u = (q + 0.2 + 0.6 * hash(i * 9 + q, 41 + j)) / 7, e = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], d = 4 + 26 * hash(i * 9 + q, 43); return [P(...e, d), P(...e, d + 14 + 30 * hash(i * 9 + q, 44))]; }), { stroke: look.edge, width: 0.9, alpha: 0.28 * rise });
      }
      const top = corner.map((q) => P(...q)); cap(all[sq]);
      // higher neighbors on the side of the light throw their shadow into the hole
      const dark = []; for (const [df, dr] of [[-Math.sign(k[0]), 0], [0, -Math.sign(k[1])]]) { const o = all[square(f + df, r + dr)], d = o && o.rise > 0.9 ? o.z - z : 0; if (d < 0.6) continue; const e = df ? [[df * h, -h], [df * h, h]] : [[-h, dr * h], [h, dr * h]]; dark.push([...e, ...[...e].reverse().map((q) => [q[0] + k[0] * d, q[1] + k[1] * d])].map((q) => P(...q))); }
      if (dark.length && rise > 0.9) g.with({ clip: top }, () => { for (const q of dark) g.poly(q, { fill: look.shadow, alpha: 0.42 }); });
    }
  }, { layer: -2 });
}

export default {
  ask: "Why can the most important piece in chess move only one square?",
  opening: { yaw: 34, pitch: 14, swing: 0, lean: 0, ...see("e5"), fz: 0, kf: 4, kr: 4, land: 0, a: 0, b: 0, c: 0, qf: 5, qr: 0, help: 0, ways: 0, legs: 0, duel: 0, steps: 0 },
  frame: [-140, -130, 280, 240], tall: [-100, -170, 200, 280],
  title: { set: { steps: 1, pitch: 20 }, frame: [-140, -110, 214, 176], tall: [-62, -118, 124, 200] },
  thumb: 5, strip: [1, 2, 3, 5],
  beats: [
    { say: "The king can step one square in any direction. From here that makes eight squares.", at: "r", set: { land: 1, yaw: 28, pitch: 36 }, frame: [-128, -128, 256, 250], tall: [-108, -150, 216, 290] },
    { say: "He may not step onto a square the other side attacks. This rook attacks a whole column, so three of his eight squares sink.", at: "l", set: { land: 2, a: 1, yaw: 18, pitch: 40, ...see("d4") }, frame: [-278, -190, 480, 384], tall: [-150, -230, 300, 440] },
    { say: "A second rook attacks the square under his feet. That is check, and he has to deal with it on this move.", at: "br", set: { land: 2, a: 1, b: 1, yaw: -58, swing: 26, pitch: 32, lean: 6 }, frame: [-262, -126, 370, 222], tall: [-172, -150, 236, 330] },
    { say: "There are three ways out. He steps away, or another piece takes the rook, or a piece stands in between.", at: "l", set: { land: 2, a: 1, b: 1, help: 1, ways: 1, yaw: 12, swing: 0, pitch: 56, lean: 8, fx: 0, fy: -20 }, frame: [-280, -218, 536, 440], tall: [-235, -290, 470, 620] },
    { say: "Every square he can reach is attacked, and so is his own.", size: "l", at: "r", set: { land: 2, a: 1, b: 1, c: 1, yaw: 8, pitch: 26, lean: 0, ...see("e3") }, frame: [-130, -172, 346, 290], room: [-0.029, 0.09, 0.543, 0.946], tall: [-104, -160, 208, 290] },
    { say: "No helper can save him, so this is checkmate and the game is over. If he moved like a queen, he could slide away to 12 safe squares. Because he gets only one step he can be trapped, and the game can end.", at: "l", set: { land: 2, a: 1, b: 1, c: 1, legs: 1, yaw: 10, pitch: 54, lean: 8, fx: 0, fy: 0 }, frame: [-284, -238, 546, 460], tall: [-250, -290, 500, 620] },
  ],
  play: { say: "Six squares let the white queen checkmate the red king. Drag her around until you have found them all.", at: "r", set: { land: 2, a: 0, b: 0, c: 1, duel: 1, kf: 4, kr: 7, qf: 6, qr: 2, yaw: -10, pitch: 54, lean: 8, fx: 0, fy: 0, legs: 0 }, frame: [-262, -284, 524, 500], tall: [-250, -300, 500, 600] },
  handles: [{
    key: "qf", keys: ["qf", "qr"], ranges: [[0, 7], [0, 7]], label: ["The queen's column", "The queen's row"], from: LAST, value: spoken,
    at: (state, env) => { const s = hand(state, env); return view(null, env.look, s, env).p(at([s.qf, s.qr], 80 + 150 * over(s))); },
    // from the page back to the board, as far as the nearest free square
    drag: (p, s, env) => {
      const w = view(null, env.look, s, env), o = w.p([0, 0, 80]), X = w.p([1, 0, 80]), Y = w.p([0, 1, 80]), a = X[0] - o[0], b = Y[0] - o[0], c = X[1] - o[1], d = Y[1] - o[1], u = p[0] - o[0], v = p[1] - o[1], k = a * d - b * c;
      const q = [(u * d - v * b) / k, (a * v - c * u) / k].map((n) => clamp(n / S + 3.5, 0, 7));
      if (kings(s).includes(place(...q))) return {};
      const [qf, qr] = over(hand({ ...s, qf: q[0], qr: q[1] }, env)) ? q.map(Math.round) : q; return { qf, qr }; // beside a king she keeps to the middle of her square
    },
  }],
  draw(g, state, env) {
    const s = hand(state, env), { look } = env, w = view(g, look, s, env), low = danger(s), home = place(s.kf, s.kr), reach = beside8(home), flying = 1 - phase(Math.max(Math.abs(s.kf - Math.round(s.kf)), Math.abs(s.kr - Math.round(s.kr))), 0.02, 0.3), K = fileRank(home);
    blocks(w, look, (sq) => {
      const [f, r] = fileRank(sq), d = Math.max(Math.abs(f - 4), Math.abs(r - 4)), turn = ((Math.atan2(r - 4, f - 4) / Math.PI + 2.25) % 2) / 2;
      const rise = d === 0 ? 1 : d === 1 ? Math.max(lerp(0.34, 0.66, s.steps), phase(s.land, 0.08 + 0.5 * turn, 0.45 + 0.5 * turn)) : Math.max(s.steps * [0, 0, 0.4, 0.18, 0][d], phase(s.land - 1, 0.04 + 0.07 * d, 0.42 + 0.08 * d));
      return { rise, sink: low[sq] ?? 0, red: reach.includes(sq) ? flying * (d === 1 ? phase(rise, 0.7, 1) : 1) : 0 };
    });
    const down = (q) => -DEEP * (typeof q === "string" ? low[q] ?? 0 : 0), drop = (k) => 620 * (1 - smooth(part(k, 0, 0.55))) ** 1.4, list = [], fall = mated(s, home);
    list.push({ p: "k*", at: at([s.kf, s.kr], down(home) * flying + 60 * (1 - flying)), tip: 96 * fall ** 2, toward: 300 });
    for (const [p, sq, k] of whites(s)) list.push({ p, at: at(sq, down(sq) + drop(k)) });
    if (s.c > 0.001) { const near = spots(s), off = 1 - Math.max(...near.map((q) => q[1])); list.push({ p: "Q", at: at([s.qf, s.qr], near.reduce((n, [q, k]) => n + k * down(q), 0) + 26 * off + 150 * over(s) + drop(s.c)) }); }
    if (s.help > 0.001) for (const [p, sq] of [["b", "h4"], ["r", "a3"]]) list.push({ p, at: at(sq, down(sq) + drop(s.help)) });
    // pieces on sunk squares need their own soft shadow on the floor of the hole
    for (const e of list) if (e.at[2] < -0.9 && e.at[2] > -DEEP - 1) flat(w, (q) => q.with({ clip: w.floor }, () => q.shadow([e.at[0] + 7, -e.at[1] - 5], 30, 27, 0.75)), { z: e.at[2], layer: -1.2 });
    if (s.ways) [["e5", "f5", 2], ["h4", "e1", 24], ["a3", "e3", 4]].forEach(([from, to, end], i) => { const q = phase(s.ways, 0.45 + i * 0.12, 0.75 + i * 0.12); if (q > 0.06) trail(w, look, [from, to], { t: q, wide: 9 * phase(q, 0, 0.4), start: 24, end }); });
    if (s.legs) for (const q of FAST) { const d = dist(fileRank(q), K), k = phase(s.legs, 0.35 + 0.06 * d, 0.6 + 0.06 * d); if (k) stud(w, look, q, { r: 2 + 7.1 * k, alpha: phase(k, 0, 0.25) }); }
    pieces(w, look, list.filter((e) => e.at[2] > -1)); for (const e of list) if (e.at[2] <= -1) piece(w, look, e.p, e); // a sunk piece has its shadow already
    if (s.pitch < 50 && !fall && flying === 1) w.hide(home);
    w.done();
    if (s.steps && !env.tall) { const [x0, y0, x1, y1] = env.view, W = x1 - x0, H = y1 - y0; g.with({ at: [x0, y1], scale: [1, (H * 0.62) / (W * 0.72)] }, () => g.circle([0, 0], W * 0.72, { fill: g.radial([0, 0], W * 0.72, [[0, look.ground], [0.5, alpha(look.ground, 0.94)], [0.78, alpha(look.ground, 0.5)], [1, alpha(look.ground, 0)]]), alpha: s.steps })); } // clear ground under the title
  },
  notes: {
    answer: "The aim of chess is to trap the king, and a king who moves one square at a time can be trapped. He can't step onto an attacked square, and he can reach only eight, so a few pieces can cover them all. When he is attacked and nothing can save him, the game is over. A king who moved like a queen would be much harder to catch.",
    meet: [
      ["Saying check", "Players at home often say it aloud. The rules don't ask for it, and in tournaments most people attack the king in silence."],
      ["Castling", "Once in a game the king may move two squares, toward a rook that jumps over him to the other side. It takes him away from the open middle."],
      ["Endgames", "With the queens gone he is in less danger, and he walks up the board to fight. Then he is a strong piece."],
      ["The word checkmate", "It comes through Arabic from the Persian shah mat, usually taken to mean the king is helpless."],
    ],
    number: ["8", "The most squares a king can ever step to. At the edge of the board he has five, and in a corner three."],
    wrong: ["Two kings can stand side by side.", "Each would be on a square the other one attacks, and a king may never step there. At least one square always stays between them."],
    about: { name: "King (chess)", wiki: "https://en.wikipedia.org/wiki/King_(chess)" }, see: ["chess/checkmate", "chess/stalemate", "chess/opposition"],
  },
};
/** Where a piece on e5 that moved like a queen could stand safely, against the two rooks and the queen. */
const NET = { d1: "R", e1: "R", f1: "Q" }, FAST = moves({ ...NET, e5: "q" }, "e5").filter((q) => !Object.keys(NET).some((o) => controls({ ...NET }, o).includes(q)));
