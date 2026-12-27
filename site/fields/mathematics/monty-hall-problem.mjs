import { clamp, hash, lerp, phase, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { blockShadow, point } from "./parts.mjs";

// A wooden stage with three stalls that have no roof: from the front you see doors, from above you see what the host sees.
// Doors are 64 wide and 102 high, and hang on their left side. The stage floor is z = 0, the table z = FLOOR. The red ball is your pick.
const FLOOR = -12, DOOR = 64, TALL = 102, WALL = 124, DEEP = 120, X = [-100, 0, 100], START = 26;
const GOAT = through([[-20.5, 0], [-15.5, 0], [-15.5, 13], [-13, 15.5], [-11.5, 13], [-11, 0], [-6, 0], [-5.5, 15], [0, 18], [9, 18.5], [12.5, 14], [12, 8], [13.5, 0], [18.5, 0], [17.5, 9], [18.6, 13], [20, 8], [21, 0], [26, 0], [24.5, 12], [25.5, 22], [25.5, 31], [29.5, 38], [27.5, 40], [22, 36.5], [10, 34.5], [-4, 36], [-11, 41], [-13.6, 47], [-9, 48.5], [-8.6, 50.5], [-14, 51.5], [-11.5, 57], [-5.5, 61], [-6.5, 63], [-14, 61], [-18, 55], [-20.5, 53.5], [-27, 48], [-33, 43.5], [-33, 40], [-29.5, 38.6], [-28.6, 32], [-26.6, 32], [-25.8, 38.8], [-22.5, 38], [-22.8, 27], [-21, 16]], 4, true);
const CAR = through([[-29, 7], [-30, 13], [-28, 18.5], [-16, 21.5], [-9, 32], [-4, 34], [8, 34], [13, 32], [19, 22], [27, 20], [30, 15], [30, 7]], 4, true).filter((p) => p[1] > 6.9);

// The rounds of the game. In one round of three the car is behind the door you pick, and in the others behind one of the other two.
// Rolling the ball to another door shuts them all and deals a fresh round, so nobody can find the car by trying the doors in turn.
const lucky = (i) => hash(i, 11) < 1 / 3;
const carOf = (i, pick) => (lucky(i) ? pick : (pick + 1 + (hash(i, 23) < 0.5 ? 0 : 1)) % 3);
const hostOf = (i, pick, car) => { const free = [0, 1, 2].filter((d) => d !== pick && d !== car); return free[free.length > 1 && hash(i, 31) < 0.5 ? 1 : 0]; };
const wins = (n) => { let stay = 0; for (let i = 0; i < n; i++) stay += lucky(i); return [stay, n - stay]; };
let played = START; // the rounds on the board, read by the buttons so that a press adds to them
const more = (n) => ({ get r() { return played + n; } });

// When the choice is made the host walks out of the way first, then the ball rolls over, then the doors open. In the three small theaters the prize behind the ball's door then slides out on its truck.
const hopOf = (s) => phase(s.swap, 0.18, 0.56), openOf = (v) => phase(v, 0.46, 0.76), outOf = (s) => phase(s.give, 0.68, 1), idle = 154, walk = (door, k) => [lerp(idle, SPOT(door), k), -62 - 26 * Math.sin(Math.PI * k)];
/** What the stage shows right now, from the numbers and the button pressed last. */
function game(s, env) {
  const since = env.since ?? {}, T = ["stay", "swap", "many"].map((k) => since[k] ?? Infinity), t = Math.min(...T), who = t === Infinity ? -1 : T.indexOf(t), add = who === 2 ? 60 : 1;
  let R = Math.ceil(s.r - 0.001); if (who >= 0 && t < 0.12 && Math.abs(s.r - Math.round(s.r)) < 0.001) R = Math.round(s.r) + add;
  const pick = Math.round(s.pick), still = clamp(1 - 4 * Math.abs(s.pick - pick)), solo = who === 0 || who === 1, old = solo && t < 3.1, i = Math.max(0, old ? R - 1 : R), car = carOf(i, pick), host = hostOf(i, pick, car), other = 3 - pick - host;
  const shut = solo ? phase(t, 2.5, 3.05) : 0, again = who < 0 ? 1 : solo ? (old ? 1 - shut : phase(t, 3.2, 3.8)) : phase(t, 3.5, 4), show = solo && old ? 1 - shut : 0, first = who === 1 ? other : pick;
  const open = [0, 0, 0]; open[host] = s.host * again * still;
  open[first] = Math.max(show * phase(t, 0.95, 1.55), openOf(first === other ? s.reveal : s.stay)); const rest = first === other ? pick : other; open[rest] = Math.max(show * phase(t, 1.15, 1.8), openOf(rest === other ? s.reveal : s.stay));
  const hop = Math.max(hopOf(s), who === 1 && old ? phase(t, 0.35, 0.95) * (1 - phase(t, 2.6, 3.05)) : 0), up = who === 2 ? R - 60 + 60 * phase(t, 0.5, 3.4) : R;
  return { t, who, R, car, host, other, open, ball: [lerp(X[0] + 100 * s.pick, X[other], hop), 42 * Math.sin(Math.PI * hop) + 42 * Math.sin(Math.PI * s.pick) ** 2], n: Math.max(0, solo && t < 2.2 ? R - 1 : up), fall: solo && t > 1.5 && t < 2.2 ? (t - 1.5) / 0.7 : -1, near: s.host * again * still * (1 - phase(s.reveal, 0, 0.35)) * (solo && old ? 1 - phase(t, 0.05, 0.55) : 1) };
}

/** A low truck on small wheels, as stagehands use. Its deck is 6.4 above the floor. */
function truck(w, look, [x, y], L) {
  for (const a of [-21, 21]) w.cylinder({ r: 3.2, h: 4, axis: "y", at: [x + a, y - 14, 3.2], color: look.ink, layer: L, depth: w.depth([x, y + 20, 0]) });
  w.box({ size: [60, 32, 3], at: [x, y, 3.4], color: shade(look.box, -0.12), layer: L, depth: w.depth([x, y + 18, 0]) });
}
function goat(w, look, [x, y], L) {
  truck(w, look, [x + 1.4, y], L);
  w.extrude({ shape: GOAT.map(([a, b]) => [a * 0.93, b * 0.93 + 6]), h: 9, turn: [["x", 90]], at: [x + 3, y + 5, 0.5], color: look.plaster, smooth: true, layer: L, side: shade(look.plaster, -0.1) });
  w.decal([x + 3, y - 4.2, 0], [1, 0, 0], [0, 0, -1], () => { const g = w.g; g.circle([-21, -49.8], 1.2, { fill: look.edge }); }, { layer: L, nudge: -9 });
}
function car(w, look, [x, y], L) {
  const c = look.pine, Z = 7, glass = mix(look.ground, look.plaster, 0.5);
  truck(w, look, [x, y], L);
  w.extrude({ shape: CAR, h: 24, turn: [["x", 90]], at: [x, y + 12, Z], color: c, smooth: true, layer: L, gloss: 0.3 });
  for (const [n, a, za, b, zb] of [[[-0.83, 0, 0.55], -15.4, 23, -9.8, 31.4], [[0.86, 0, 0.52], 18.4, 23.4, 13.8, 31]]) if (w.faces(n)) w.face([[x + a, y - 9.5, Z + za], [x + a, y + 9.5, Z + za], [x + b, y + 9.5, Z + zb], [x + b, y - 9.5, Z + zb]], { fill: glass, edge: look.edge, width: 0.9, layer: L, depth: w.depth([x, y - 24, 30]) });
  w.decal([x, y - 12.2, Z], [1, 0, 0], [0, 0, -1], () => { const g = w.g; g.poly([[-11, -22.5], [-5.5, -30.5], [1.5, -30.5], [1.5, -22.5]], { fill: glass, stroke: look.edge, width: 0.9 }).poly([[4, -22.5], [4, -30.5], [8.5, -30.5], [14, -22.5]], { fill: glass, stroke: look.edge, width: 0.9 }).line([[-28, -15], [28, -16.5]], { stroke: shade(c, 0.5), width: 1, alpha: 0.7 }).circle([-27, -16], 1.8, { fill: look.brass, stroke: look.edge, width: 0.7 }); }, { layer: L, nudge: -20 });
  for (const a of [-17, 17]) { w.cylinder({ r: 8, h: 5, axis: "y", at: [x + a, y - 16, 14.4], color: look.box, layer: L, depth: w.depth([x, y - 20, 8]) }); w.decal([x + a, y - 16.2, 14.4], [1, 0, 0], [0, 0, -1], () => w.g.circle([0, 0], 2.6, { fill: look.brass, stroke: look.edge, width: 0.8 }), { layer: L, nudge: -26 }); }
}
function host(w, look, [x, y], L, reach = 44, z = 0) {
  const c = shade(look.ink, 0.12);
  w.decal([x, y, z + 0.3], [1, 0, 0], [0, -1, 0], () => w.g.line([[0, 0], [reach, 0]], { stroke: look.shadow, thick: 20, cap: "round", alpha: 0.34 }), { layer: L - 1.5 });
  w.lathe({ profile: [[0, 0], [12, 0], [13, 3], [12, 16], [10, 30], [6.5, 39], [4, 42]], at: [x, y, z], color: c, gloss: 0.25, layer: L });
  w.sphere({ at: [x, y, z + 49], r: 9, color: look.plaster, layer: L, depth: w.depth([x, y - 2, z + 60]) });
  w.cylinder({ at: [x, y, z + 54], r: 12, h: 2, color: c, layer: L, depth: w.depth([x, y - 3, z + 66]) }); w.cylinder({ at: [x, y, z + 56], r: 7.6, h: 12, color: c, layer: L, depth: w.depth([x, y - 4, z + 72]) });
  w.paint([x, y - 14, z + 30], () => { const p = w.p([x, y - 10, z + 31]); w.g.circle(p, 1.7, { fill: look.brass, stroke: look.edge, width: 0.7 }); }, { layer: L, nudge: -12 });
}

/** One stage. o: { at, car, open: [three doors, 0 shut to 1 open], ball: [x, how far it rolls out around the host and the open doors], host: [x, y], out: [door, 0 inside to 1 on the stage], mark (0 to 1: a chalk ring where the ball was first), pitch (how far the eye looks down), L (layer) } */
function stage(w, look, o) {
  const high = phase(o.pitch, 32, 56), back = lerp(46, 82, high); // the prizes stand near the door, and are pushed back to where they can be seen from above
  const g = w.g, [ox, oy] = o.at, L = o.L, P = (x, y, z) => [ox + x, oy + y, z], box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  blockShadow(w, look, box(-170, 170, -100, 136), 12, { at: [ox, oy, FLOOR], layer: L, depth: 9e6 }); blockShadow(w, look, box(-153, 153, 0, 126), WALL, { at: [ox, oy, 0], floor: FLOOR, layer: L, depth: 8e6, strength: 0.26 });
  w.box({ size: [340, 236, 12], at: P(0, 18, FLOOR), color: look.box, layer: L + 1 });
  w.decal(P(0, 0, 0.1), [1, 0, 0], [0, -1, 0], () => { g.line(range(7, (i) => [[-170, 100 - (i + 1) * 13.4], [170, 100 - (i + 1) * 13.4]]), { stroke: shade(look.box, -0.35), width: 0.8, alpha: 0.6 }); }, { layer: L + 2 });
  w.face([P(-150, 0, 0.2), P(150, 0, 0.2), P(150, DEEP, 0.2), P(-150, DEEP, 0.2)], { fill: shade(look.rose, -0.12), edge: null, layer: L + 2 });
  w.box({ size: [306, 6, WALL], at: P(0, DEEP + 3, 0), color: look.plaster, layer: L + 3 });
  w.face([P(-150, DEEP - 0.2, 0), P(150, DEEP - 0.2, 0), P(150, DEEP - 0.2, WALL), P(-150, DEEP - 0.2, WALL)], { color: look.rose, normal: [0, -1, 0], layer: L + 3.1 });
  [-150, -50, 50, 150].forEach((x, i) => w.box({ // the eye is always to the right of the stage, so walls and prizes are painted from left to right
    size: [6, DEEP, WALL], at: P(x, DEEP / 2, 0), color: x === -150 || x === 150 ? look.plaster : mix(look.plaster, look.rose, 0.35), layer: L + 4 + 0.2 * i }));
  X.forEach((x, i) => {
    const t = o.out && o.out[0] === i ? o.out[1] : 0, y = lerp(back, -36, t), px = x - lerp(i === o.car ? lerp(7, 11, high) : lerp(9, 15, high), 3, clamp(t * 1.6)); // once it is well inside the doorway it is in front of the wall
    w.face([P(px - 27, y - 19, 0.4), P(Math.min(px + 48, x + 47), y - 19, 0.4), P(Math.min(px + 48, x + 47), y + 13, 0.4), P(px - 27, y + 13, 0.4)], { fill: alpha(look.shadow, 0.42), edge: null, layer: L + 2.5 });
    (i === o.car ? car : goat)(w, look, [ox + px, oy + y], y > 12 ? L + 4.1 + 0.2 * i : L + 6.05);
  });
  const comb = [[-153, 0], ...X.flatMap((x) => [[x - 32, 0], [x - 32, TALL], [x + 32, TALL], [x + 32, 0]]), [153, 0], [153, WALL], [-153, WALL]];
  w.extrude({ shape: comb, h: 6, turn: [["x", 90]], at: P(0, 0, 0), color: look.plaster, layer: L + 5, width: 1.2 });
  w.decal(P(0, -6.1, 0), [1, 0, 0], [0, 0, -1], () => g.line([[-150, -WALL + 4], [150, -WALL + 4]], { stroke: shade(look.plaster, 0.8), width: 1.2 }).line(X.map((x) => [[x - 35, 0], [x - 35, -TALL - 3], [x + 35, -TALL - 3], [x + 35, 0]]), { stroke: shade(look.plaster, -0.32), width: 0.9, alpha: 0.8 }), { layer: L + 5.1 });
  X.forEach((x, i) => {
    const a = o.open[i] * 104, c = Math.cos((a * Math.PI) / 180), k = Math.sin((a * Math.PI) / 180), u = [c, -k, 0], n = [-k, -c, 0], hinge = P(x - 32, -3, 0), face = w.faces(n), q = face ? 4.1 : -0.1, depth = w.depth(P(x - 32 + 32 * c, -3 - 32 * k, 40));
    if (a > 1) w.face([[x - 32, -5], [x + 39, -5], [x + 39 + 64 * c, -5 - 64 * k], [x - 32 + 64 * c, -5 - 64 * k]].map(([p, q]) => P(Math.min(p, 170), q, 0.3)), { fill: alpha(look.shadow, 0.22), edge: null, layer: L + 2.6 });
    w.extrude({ shape: [[0, -4], [DOOR, -4], [DOOR, 0], [0, 0]], h: TALL, turn: [["z", -a]], at: hinge, color: look.indigo, layer: L + 6, depth });
    w.decal([hinge[0] + n[0] * q, hinge[1] + n[1] * q, TALL], u, [0, 0, -1], () => {
      const lit = shade(look.indigo, 0.42), dark = shade(look.indigo, -0.45);
      for (const [y, h] of [[8, 46], [62, 36]]) g.rect(9, y, 46, h, { fill: shade(look.indigo, face ? 0.1 : -0.06), stroke: dark, width: 0.9 }).line([[9, y + h], [55, y + h], [55, y]], { stroke: lit, width: 1, alpha: 0.7 });
      if (face) g.type(String(i + 1), [32, 32], 34, { fill: look.plaster, weight: 600 });
      g.circle([57.5, 58], 3.1, { fill: g.radial([57.5, 58], 3.4, [[0, shade(look.brass, 0.7)], [0.5, look.brass], [1, shade(look.brass, -0.4)]], [56.5, 57]), stroke: look.edge, width: 0.8 });
    }, { layer: L + 6, nudge: -8 + (w.depth(hinge) - depth) * -1 });
  });
  if (o.mark > 0) w.decal(P(X[0], -48, 0.15), [1, 0, 0], [0, -1, 0], () => g.circle([0, 0], 15, { stroke: look.plaster, thick: 3.4, alpha: 0.95 * o.mark }), { layer: L + 2.55 });
  const b = P(o.ball[0], -48 - o.ball[1], 9);
  w.decal(P(o.ball[0] + 6, -48 - o.ball[1], 0.4), [1, 0, 0], [0, -1, 0], () => g.ellipse([0, 0], 11, 9, { fill: look.shadow, alpha: 0.42 }), { layer: L + 2.7 });
  point(w, look, b, { floor: null, layer: L + (o.out?.[1] > 0 ? 6.1 : 6), nudge: 30 });
  if (o.host != null) host(w, look, [ox + o.host[0], oy + o.host[1]], L + 6, clamp(160 - o.host[0], 4, 44));
}

/** A hundred painted doors on one thick flat, let down on ropes in front of the stage, base and host and all. He is as tall as a door. Yours is number 34, and he leaves 77 shut. */
const CELL = [64, 78], MINE = 34, LEFT = 77;
function hundred(w, look, s) {
  const g = w.g, W = CELL[0] * 10, Hh = CELL[1] * 10, up = 2900 * (1 - phase(s.wall, 0, 1)), y = -190, z = FLOOR + 14 + up, near = phase(s.wall, 0.72, 1), box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  blockShadow(w, look, box(-W / 2 - 60, W / 2 + 130, -290, -130), 14, { at: [0, 0, z - 14], floor: FLOOR, layer: 88, depth: 9e6, strength: 0.3 * near }); blockShadow(w, look, box(-W / 2 - 14, W / 2 + 14, -195, -149), Hh + 28, { at: [0, 0, z], floor: FLOOR, layer: 88, depth: 8e6, strength: 0.26 * near });
  w.box({ size: [W + 190, 160, 14], at: [35, -210, z - 14], color: look.box, layer: 89, width: 1.4 });
  w.face(box(W / 2 + 14, W / 2 + 130, -195, -149).map(([p, q]) => [p, q, z + 0.2]), { fill: alpha(look.shadow, 0.3), edge: null, layer: 89.5 });
  w.box({ size: [W + 28, 46, Hh + 28], at: [0, y + 18, z], color: look.plaster, layer: 90, width: 1.4 });
  w.box({ size: [W + 56, 66, 13], at: [0, y + 16, z + Hh + 28], color: look.box, layer: 92, width: 1.4 });
  if (s.wall > 0) host(w, look, [W / 2 + 72, -236], 93, 40, z);
  const o = w.p([0, 0, 0]), a = w.p([1, 0, 0]), b = w.p([0, 0, -1]), c = w.p([0, -1, 0]), [ax, ay, bx, by, cx, cy] = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1], c[0] - o[0], c[1] - o[1]], D = ax * by - bx * ay, out = [(cx * by - bx * cy) / D, (ax * cy - cx * ay) / D];
  w.decal([-W / 2, y - 5.2, z + Hh + 14], [1, 0, 0], [0, 0, -1], () => {
    for (const x of [70, W - 70]) g.line([[x, -26], [x, -3000]], { stroke: look.edge, thick: 5 + 2 * g.px }).line([[x, -26], [x, -3000]], { stroke: look.box, thick: 5 });
    g.line(range(9, (i) => [[-8, (i + 1) * CELL[1]], [W + 8, (i + 1) * CELL[1]]]), { stroke: shade(look.plaster, -0.22), width: 1 });
    for (let i = 99; i >= 0; i--) {
      const n = i + 1, x = (i % 10) * CELL[0] + 13, t = Math.floor(i / 10) * CELL[1] + 15, dw = 40, dh = 60, order = ((i % 10) + Math.floor(i / 10)) / 18, f = n === MINE ? 0 : n === LEFT ? s.prize : phase(s.op, order * 0.6, 0.4 + order * 0.6), th = f * 1.8, ce = Math.cos(th), si = Math.sin(th), e = [x + dw * (ce + si * out[0]), dw * si * out[1]];
      if (f > 0) {
        g.rect(x, t, dw, dh, { fill: g.linear([x, t], [x + dw, t + dh], [[0, shade(look.rose, -0.24)], [1, look.rose]]), stroke: look.edge, width: 0.9 });
        const k = n === LEFT ? 0.6 : 0.62, shape = (n === LEFT ? CAR : GOAT).map(([p, q]) => [x + 21.5 + p * k, t + dh - 1 - q * k]);
        g.poly(shape.map((p) => [p[0] + 2, p[1] + 0.6]), { fill: look.shadow, alpha: 0.4 }).poly(shape, { fill: n === LEFT ? look.pine : look.plaster, stroke: look.edge, width: 0.9 });
        if (n === LEFT) for (const q of [-10, 10]) g.circle([x + 21.5 + q, t + dh - 5.4], 4.6, { fill: look.box, stroke: look.edge, width: 0.9 });
      }
      const quad = [[x, t], [e[0], t + e[1]], [e[0], t + dh + e[1]], [x, t + dh]], outside = e[0] > x;
      g.poly(quad, { fill: outside ? shade(look.indigo, 0.04) : shade(look.indigo, 0.26), stroke: look.edge, width: 0.9 });
      if (f < 0.02) { g.rect(x + 5, t + 5, 30, 26, { stroke: shade(look.indigo, 0.42), width: 0.8, alpha: 0.7 }).rect(x + 5, t + 36, 30, 19, { stroke: shade(look.indigo, 0.42), width: 0.8, alpha: 0.7 }); g.type(String(n), [x + 20, t + 18.6], 15, { fill: look.plaster, weight: 600 }); g.circle([x + 36, t + 33.6], 1.8, { fill: look.brass, stroke: look.edge, width: 0.6 }); }
    }
  }, { layer: 91 });
  const m = MINE - 1; point(w, look, [-W / 2 + (m % 10) * CELL[0] + 33, y - 16, z + Hh + 14 - Math.floor(m / 10) * CELL[1] - 66], { floor: null, r: 9, layer: 91.5 });
}

/** The two piles of counters. Every round one of the two choices would have won, and gets the counter. */
function piles(w, look, s, G, tall) {
  const g = w.g, n = Math.floor(G.n + 1e-6), part = G.n - n, count = wins(n), u = Math.min(7, (tall ? 104 : 150) / (G.n * 0.7 + 2)), slide = 700 * (1 - phase(s.piles, 0.1, 1)) ** 2, r = 34;
  [0, 1].forEach((k) => {
    const x = (k ? 1 : -1) * ((tall ? 92 : 236) + slide) + (tall ? 54 : 0), y = tall ? -392 : -30, hi = count[k] * u, z = FLOOR + 7, L = 60;
    blockShadow(w, look, range(28, (i) => [44 * Math.cos((i / 28) * 6.2832), 44 * Math.sin((i / 28) * 6.2832)]), 7, { at: [x, y, FLOOR], layer: L - 1, depth: 9e5 }); if (hi) blockShadow(w, look, range(28, (i) => [r * Math.cos((i / 28) * 6.2832), r * Math.sin((i / 28) * 6.2832)]), hi, { at: [x, y, z], floor: FLOOR, layer: L - 1, depth: 8e5, strength: 0.3 });
    w.cylinder({ at: [x, y, FLOOR], r: 44, h: 7, color: look.box, layer: L });
    if (hi) { w.cylinder({ at: [x, y, z], r, h: hi, color: look.pine, layer: L + 1, gloss: 0.2, width: 1.2 }); w.paint([x, y, z], () => { const arc = (h, q = r) => range(25, (i) => w.p([x + q * Math.cos(Math.PI + (i / 24) * Math.PI), y + q * Math.sin(Math.PI + (i / 24) * Math.PI), z + h])); const each = Math.ceil((2.2 * g.px) / u); g.line(range(Math.floor((count[k] - 1) / each), (i) => arc((i + 1) * each * u)), { stroke: shade(look.pine, -0.5), width: clamp(u / g.px / 6, 0.5, 1.1) }); const c = w.p([x, y, z + hi]), se = Math.sin((tilt(s, tall) * Math.PI) / 180); g.ellipse(c, r * 0.72, r * 0.72 * se, { stroke: shade(look.pine, 0.4), width: 1 }); }, { layer: L + 2 }); }
    const chip = (h) => w.cylinder({ at: [x, y, z + hi + h], r, h: Math.max(2.5, u), color: look.pine, layer: L + 3 });
    if (G.fall >= 0 && (lucky(G.R - 1) ? 0 : 1) === k) chip((tall ? 64 : 210) * (1 - G.fall ** 2));
    if (G.who === 2 && G.t > 0.3 && G.t < 3.4) { let up = 0; for (let j = 0; j < (tall ? 3 : 7) && n + j < G.R; j++) if ((lucky(n + j) ? 0 : 1) === k) chip((j + 1 - part) * (tall ? 19 : 38) + up++); }
    const p = w.p([x, y - 44, FLOOR]); g.px && w.paint([x, y - 60, 0], () => g.label(`${k ? "Switching" : "Staying"} wins ${count[k]}`, [w.p([x, y, 0])[0], p[1] + 20 * g.px], { size: 14, anchor: "middle", color: look.ink, bold: true, halo: false }), { layer: L + 5 });
  });
}

const FRONT = { yaw: -11, pitch: 14 }, HIGH = { yaw: -12, pitch: 58, host: 1, rows: 1 }, SPOT = (d) => X[d] + 55;
const tilt = (s, tall) => s.pitch + (tall ? 11 * (1 - phase(s.pitch, 22, 52)) * (1 - s.wall) : 0); // a phone looks down a little more, so the stage fills a tall screen
const eye = (s, tall) => { const a = (s.yaw * Math.PI) / 180, b = (tilt(s, tall) * Math.PI) / 180; return ([x, y, z]) => [x * Math.cos(a) - y * Math.sin(a), -((x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b) + z * Math.cos(b))]; };
export default {
  ask: "Three doors, one car. Should you switch?",
  opening: { ...FRONT, pick: 0, r: START, host: 0, swap: 0, reveal: 0, stay: 0, give: 0, rows: 0, wall: 0, op: 0, prize: 0, piles: 0 },
  frame: [-190, -176, 380, 230], tall: [-184, -190, 368, 270],
  title: { at: "bl", set: { host: 1, yaw: -15, pitch: 16 }, frame: [-186, -172, 372, 214], room: [0.21, 0.05, 1.05, 0.76], tall: [-164, -215, 326, 310], tallRoom: [0, 0.08, 1, 0.78] },
  beats: [
    { say: "Behind one of these doors is a car. Behind each of the others is a goat. You pick door 1.", at: "tl", frame: [-184, -182, 368, 228], tall: [-160, -210, 326, 300] },
    { say: "The host opens another door and shows you a goat. You may keep your door or take the other one. With two doors left, it feels like even odds.", at: "r", set: { host: 1, yaw: -13, pitch: 12 }, frame: [-58, -132, 250, 166], room: [0, 0, 0.66, 1], tall: [30, -158, 156, 206] },
    { say: "The host is not guessing. He knows what you can see from up here, and he always opens a door with a goat.", at: "l", set: { host: 1, yaw: -9, pitch: 60 }, frame: [-186, -200, 380, 320], tall: [-180, -210, 366, 340] },
    { say: "The car can start in three places, each as likely as the others. Play all three, and pick door 1 every time.", at: "tl", set: { ...HIGH, host: 0 }, frame: [-562, -508, 1124, 890], room: [0, 0, 1, 1], tall: [-272, -500, 550, 920] },
    { say: "When the car is not behind your door, the host has no choice. He opens the only other goat, and the door he leaves shut hides the car.", at: "br", set: HIGH, room: [0, 0, 1, 1] },
    { say: "Stay, and you win in one. Switch, and you win in two.", size: "l", at: "tl", set: { ...HIGH, swap: 1, reveal: 1, stay: 1, give: 1 }, room: [0, 0, 1, 1] },
    { say: "With a hundred doors, your pick is almost surely a goat.", at: "l", set: { yaw: -25, pitch: 12, wall: 1 }, frame: [-382, -836, 760, 962], room: [0.32, 0, 1, 1], tall: [-404, -850, 756, 960] },
    { say: "He opens ninety-eight doors, all goats, and steers around number 77. Yours was a blind guess. That one he left shut on purpose.", at: "l", set: { yaw: -12, pitch: 7, wall: 1, op: 1 }, frame: [-345, -640, 600, 520], room: [0.36, 0, 1, 1], tall: [-215, -640, 430, 560] },
    { say: "Your first pick is right one time in three. He can always find a goat, so showing you one tells you nothing about your door. The other two times, he has shown you where the car is by leaving it shut.", at: "l", set: { host: 1, swap: 1, reveal: 1, yaw: -8, pitch: 20 }, frame: [-182, -166, 240, 222], room: [0.36, 0, 1, 1], tall: [-92, -170, 190, 240] },
  ],
  play: { say: "Stay, switch, or roll the ball for a fresh round. The choice that would have won gets a counter. Try to make the left pile the taller one.", at: "tc", set: { host: 1, piles: 1, yaw: -8, pitch: 18, swap: 0, reveal: 0 }, frame: [-292, -176, 590, 268], tall: [-190, -120, 380, 450] },
  buttons: [
    { name: "stay", label: "Stay", from: 10, lasts: 4, set: more(1), says: (s) => `Every door opens and shuts again. Staying has won ${wins(Math.round(s.r))[0]} rounds and switching ${wins(Math.round(s.r))[1]}. A new round begins` },
    { name: "swap", label: "Switch", from: 10, lasts: 4, set: more(1), says: (s) => `The ball moves to the other shut door, and every door opens. Staying has won ${wins(Math.round(s.r))[0]} rounds and switching ${wins(Math.round(s.r))[1]}. A new round begins` },
    { name: "many", label: "Play 60 rounds", from: 10, lasts: 4.2, set: more(60), says: (s) => `Sixty counters fall. Staying has won ${wins(Math.round(s.r))[0]} rounds and switching ${wins(Math.round(s.r))[1]}` },
  ],
  handles: [{ key: "pick", min: 0, max: 2, step: 1, glide: true, from: 10, label: "The door you pick, 1 to 3", value: (s) => `The doors shut for a fresh round. You pick door ${Math.round(s.pick) + 1}, and the host opens door ${hostOf(Math.round(s.r), Math.round(s.pick), carOf(Math.round(s.r), Math.round(s.pick))) + 1}`, at: (s, env) => { const G = game(s, env); return eye(s, env.tall)([G.ball[0], -48 - G.ball[1], 9]); } }],
  draw(g, s, env) {
    if (env.hands && !env.thumb) played = Math.ceil(s.r - 0.001);
    const look = env.look, w = space(g, { yaw: s.yaw, pitch: tilt(s, env.tall) }), G = game(s, env), covered = s.wall > 0.985;
    if (!covered) stage(w, look, { at: [0, 0], car: G.car, open: G.open, ball: [G.ball[0], G.ball[1] + 36 * outOf(s)], host: walk(G.host, G.near), out: [G.other, outOf(s)], mark: s.rows, pitch: tilt(s, env.tall), L: 20 });
    if (s.rows > 0.001) for (const k of [-1, 1]) {
      const e = 1 - phase(s.rows, k < 0 ? 0 : 0.15, k < 0 ? 0.85 : 1), xo = env.tall ? 0 : 292, other = 2, opened = 1, inside = k < 0 ? 0 : 2; // in front the car is behind door 1, at the back behind door 3
      stage(w, look, { at: [k * (xo + 1100 * e), k * (350 + 520 * e)], car: inside, open: [openOf(s.stay), s.host, openOf(s.reveal)], ball: [lerp(X[0], X[other], hopOf(s)), 42 * Math.sin(Math.PI * hopOf(s)) + 36 * outOf(s)], out: [other, outOf(s)], mark: 1, pitch: tilt(s, env.tall), host: walk(opened, s.host * (1 - phase(s.reveal, 0, 0.35))), L: k < 0 ? 40 : 0 });
    }
    if (s.piles > 0.001) piles(w, look, s, G, env.tall);
    if (s.wall > 0.001) hundred(w, look, s);
    w.done();
  },
  notes: {
    answer: "Yes. Switching wins two times in three. Your first pick is right one time in three. The other two times the car is behind one of the other doors, and the host, who knows where it is, must open the goat and leave the car shut. He can always find a goat, so seeing one tells you nothing about your own door. This is the Monty Hall problem.",
    meet: [
      ["A magazine column", "Marilyn vos Savant printed the right answer in 1990. About 10,000 readers wrote in, and most of them told her she was wrong."],
      ["A host who guesses", "If he opens a door at random and it happens to show a goat, the odds really are even. The two in three comes from what he knows."],
      ["A hundred doors", "Pick one, let him open ninety-eight goats, and switching wins 99 times in 100."],
    ],
    number: ["2 in 3", "How often switching wins, as long as the host knows, always shows a goat and always lets you switch."],
    wrong: ["Two doors are left, so each has an even chance.", "You picked one of them blind. The other was left shut by someone who knew."],
    about: { name: "Monty Hall problem", wiki: "https://en.wikipedia.org/wiki/Monty_Hall_problem" }, see: ["statistics/bayes-theorem", "mathematics/independence", "mathematics/expected-value"],
  },
};
