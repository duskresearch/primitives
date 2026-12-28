// A mill engine lying on its side, cut open down the middle. Steam pushes the piston to the wheel, then the same steam goes to the other end and pushes it back.
// The wheel moves the valve that swaps the ends. Everything follows from one angle, the crank's.
import { TAU, clamp, hash, lerp, mod, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { near, slab, spot, turned } from "./parts.mjs";

// ---- The engine in millimeters. x runs from the boiler to the wheel, y away from us, z up. The crank's axis is x = 0, z = 0.
const R = 160, L = 620, ROD = 500, B = 112, HALF = 34, MID = -(L + ROD), X0 = MID - R - HALF - 14, X1 = MID + R + HALF + 14; // crank, rods, bore, half the piston, the two ends of the cylinder
const SEAT = 190, TOP = 268, JOINT = [-790, 214], THROW = 25.1, LAG = Math.atan(JOINT[1] / -JOINT[0]), EL = Math.hypot(...JOINT); // the valve's seat, the steam chest, the end of the valve's rod
const PORT = [57, 83], LEAVE = 22, WHEEL = { y: 200, r: 600, in: 505, half: 50 }, VIEW = { yaw: -20, pitch: 14 }, U = [1, 0, 0], Z = [0, 0, 1], X = [1, 0, 0];
const RATE = TAU / 4.6, END = -2470; // END: where the steam pipe leaves the boiler
const crossAt = (a) => R * Math.sin(a) - Math.sqrt(L * L - (R * Math.cos(a)) ** 2); // the crosshead, where the two rods meet
/** The small crank that slides the valve sits a quarter turn ahead of the big one (lead 1) or a quarter turn behind it (lead -1). LAG allows for its rod, which slopes. */
const smallAt = (a, lead) => a + lead * (Math.PI / 2) + LAG;
const valveAt = (a, lead) => { const e = smallAt(a, lead), x = THROW * Math.sin(e), z = THROW * Math.cos(e); return x - Math.sqrt(EL * EL - (JOINT[1] - z) ** 2) - JOINT[0]; };
const RUN = 9, TURNS = 3, glide = (t) => { const u = clamp(t / RUN); return TURNS * TAU * smooth(u); }, since = (env, k) => { const v = env.since?.[k]; return Number.isFinite(v) ? v : 0; };
/** The crank's angle now. The running clock is switched in while the engine is off the page. */
function angle(s, env) { const c = mod(RATE * (env.t ?? 0) + Math.PI, TAU) - Math.PI; return rad(s.turn) + c * phase(s.run, 0.35, 0.65) + glide(since(env, "ahead")) - glide(Math.max(0, since(env, "back") - 0.7)); }
const RED = 0.95, page = space({ look: { ink: "#000", edge: "#000" } }, VIEW), grip = (s, env) => page.p(spot([0, -62, 0], R, angle(s, env))); // the reader holds the crank by its pin

/** A block between two corners. */
const block = (w, x0, x1, z0, z1, y0, y1, color, layer, o = {}) => slab(w, { at: [0, y1, 0], u: U, v: Z, shape: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], h: y1 - y0, color, layer: layer ?? near(w, [0, (y0 + y1) / 2, 0]), ...o });
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Steam in a chamber: a flat color with slow curls in it. fresh: 1 is straight from the boiler, 0 has done its work. */
function steam(g, look, shape, fresh, t, seed, [x0, x1, z0, z1], n = 16) {
  const live = mix(look.hot, look.cream, 0.42), spent = mix(look.enamel, look.cream, 0.58), c = mix(spent, live, fresh);
  g.poly(shape, { fill: c });
  g.with({ clip: shape }, () => { for (let i = 0; i < n; i++) { const u = mod(hash(i, seed) + t * (0.03 + 0.05 * hash(i, seed + 1)), 1), v = hash(i, seed + 2), r = (0.1 + 0.16 * hash(i, seed + 3)) * (z1 - z0), a = Math.sin(u * Math.PI), p = [lerp(x0 - r, x1 + r, u), lerp(z0, z1, v) + 6 * Math.sin(t * 1.3 + i)]; g.circle(p, r, { fill: mix(c, look.cream, 0.55), alpha: 0.42 * a }).arc(p, r, 0.4, 2.6, { stroke: shade(c, -0.22), width: 0.9, alpha: 0.5 * a }); } });
  return c;
}
/** Little dashes that run along a passage, as many as the port lets through. */
const stream = (g, pts, color, k, t) => { if (k > 0.02) g.line(pts, { stroke: color, thick: 5, dash: [16, 20], dashAt: -t * 90, cap: "round", join: "round", alpha: k }); };

/** The cut face of the cylinder: walls, passages, the chest above, and steam wherever it can be. */
function section(w, look, a, s, t) {
  const { g } = w, v = valveAt(a, s.lead), c = crossAt(a) - ROD, open = clamp(v / 9, -1, 1), left = 0.5 + 0.5 * smooth(Math.abs(open)) * Math.sign(open), move = Math.abs(Math.cos(a)), wall = mix(look.enamel, look.cream, 0.34);
  const out = [[X0 - 46, -142], [X1 + 46, -142], [X1 + 46, 142], [X1 + 20, 142], [X1 + 20, SEAT], [MID + 196, SEAT], [MID + 196, TOP + 26], [MID - 196, TOP + 26], [MID - 196, SEAT], [X0 - 20, SEAT], [X0 - 20, 142], [X0 - 46, 142]];
  slab(w, { at: [0, 128, 0], u: U, v: Z, shape: out, h: 128, color: look.enamel, cap: wall, layer: near(w, [0, 64, 0]) });
  w.decal([0, -0.1, 0], U, Z, () => {
    g.hatch(out, { gap: 10, stroke: shade(wall, -0.24), width: 0.7 });
    const edge = { stroke: look.edge, width: 1.2 }, deep = (z0, z1, k = 1) => g.linear([0, z1], [0, z0], [[0, shade(look.edge, 0)], [0.16, shade(look.steel, -0.5)], [0.55, shade(look.steel, -0.1)], [1, shade(look.steel, -0.55 * k)]]);
    for (const x of [X0, X1]) g.line([[x, -142], [x, -B - 2]], edge).line([[x, B + 2], [x, 142]], edge); // the two covers are bolted on
    // passages, left and right
    const way = (k) => { const e = k < 0 ? X0 : X1, q = [[MID + k * PORT[0], SEAT], [MID + k * PORT[0], 168], [e - k * 34, 138], [e - k * 34, B - 1], [e, B - 1], [e, 152], [MID + k * PORT[1], 184], [MID + k * PORT[1], SEAT]]; return k < 0 ? q : q.reverse(); };
    const chest = box(MID - 170, MID + 170, SEAT, TOP), bore = box(X0, X1, -B, B), gone = [[MID - LEAVE, SEAT], [MID - LEAVE, 150], [MID + LEAVE, 150], [MID + LEAVE, SEAT]], pipe = [[MID - 142, TOP - 1], [MID - 142, 336], [END, 336], [END, 392], [MID - 100, 392], [MID - 86, 378], [MID - 86, TOP - 1]];
    const outer = [[MID - 156, TOP + 26], [MID - 156, 322], [END, 322], [END, 406], [MID - 94, 406], [MID - 72, 384], [MID - 72, TOP + 26]];
    g.poly(outer, { fill: g.linear([0, 406], [0, 322], [[0, shade(look.brass, 0.3)], [0.6, look.brass], [1, shade(look.brass, -0.4)]]), ...edge }).poly(box(MID - 170, MID - 58, TOP + 24, TOP + 42), { fill: look.brass, ...edge });
    steam(g, look, pipe, 1, t, 3, [-1500, MID - 86, 336, 392], 9); g.line([[MID - 142, TOP], [MID - 142, 336], [END, 336]], edge).line([[MID - 86, TOP], [MID - 86, 378], [MID - 100, 392], [END, 392]], edge);
    g.poly(bore, { fill: deep(-B, B) });
    const l = box(X0, c - HALF, -B, B), r = box(c + HALF, X1, -B, B), z = [-B, B];
    g.with({ alpha: 0.93 }, () => { steam(g, look, l, left, t, 11, [X0, Math.max(c - HALF, X0 + 60), ...z], 15); steam(g, look, r, 1 - left, t, 23, [Math.min(c + HALF, X1 - 60), X1, ...z], 15); });
    g.poly(bore, { fill: g.linear([0, B], [0, -B], [[0, look.edge], [0.25, mix(look.edge, look.enamel, 0.5)], [1, look.edge]]), alpha: 0.12 }).poly(bore, edge);
    steam(g, look, way(-1), left, t, 31, [X0, MID, B, SEAT], 5); steam(g, look, way(1), 1 - left, t, 37, [MID, X1, B, SEAT], 5); g.poly(way(-1), edge).poly(way(1), edge);
    steam(g, look, chest, 1, t, 41, [MID - 170, MID + 170, SEAT, TOP], 9); g.poly(chest, edge).poly([[-57, 0], [-57, 18], [-46, 32], [46, 32], [57, 18], [57, 0]].map(([x, z]) => [MID + v + x, SEAT + z]), { fill: mix(look.enamel, look.cream, 0.58) }); // used steam, shut in under the valve
    steam(g, look, gone, 0, t, 43, [MID - 22, MID + 22, 150, SEAT], 3); g.poly(gone, edge).ellipse([MID, 168], 13, 13, { fill: shade(look.edge, 0.05) });
    // what is flowing where
    const path = (k) => [[MID + k * 70, SEAT + 2], [MID + k * 70, 176], [X0 * (k < 0) + X1 * (k > 0) - k * 17, 146], [X0 * (k < 0) + X1 * (k > 0) - k * 17, 84]], fresh = shade(look.hot, -0.28), old = shade(look.enamel, -0.15), kl = clamp(v / 12) * move, kr = clamp(-v / 12) * move;
    stream(g, [[END, 364], [MID - 114, 364], [MID - 114, 262]], fresh, 0.8 * Math.max(kl, kr), t);
    stream(g, [[MID - 130, 244], ...path(-1)], fresh, kl, t); stream(g, [[MID + 130, 244], ...path(1)], fresh, kr, t);
    stream(g, [...path(1).reverse(), [MID + 60, 206], [MID + 8, 206], [MID, 172]], old, kl, t); stream(g, [...path(-1).reverse(), [MID - 60, 206], [MID - 8, 206], [MID, 172]], old, kr, t);
  }, { layer: near(w, [0, 64, 0]) + 0.02 });
  // valve and its rod
  const vx = MID + v, D = [[-83, 0], [-57, 0], [-57, 18], [-46, 30], [46, 30], [57, 18], [57, 0], [83, 0], [83, 12], [64, 20], [56, 44], [-56, 44], [-64, 20], [-83, 12]].map(([x, z]) => [x + vx, z + SEAT + 0.5]);
  slab(w, { at: [0, 0, 0], u: U, v: Z, shape: D, h: 30, color: look.brass, layer: near(w, [0, -20, 0]) });
  const V = near(w, [0, -21, 0]); turned(w, { at: [vx + 56, -14, JOINT[1]], axis: X, profile: [[0, 0], [8, 0], [8, JOINT[0] - vx - MID - 56 + MID + v], [0, JOINT[0] - vx - 56 + v]], color: look.steel, gloss: 0.5, layer: V });
  turned(w, { at: [MID + 192, -14, JOINT[1]], axis: X, profile: [[14, 0], [22, 2], [22, 26], [14, 30], [9, 30]], color: look.brass, gloss: 0.4, layer: V + 0.2 });
  turned(w, { at: [JOINT[0] + v, -30, JOINT[1]], profile: [[0, 0], [17, 0], [17, 32], [9, 32], [9, 62], [0, 62]], color: look.steel, gloss: 0.4, layer: V + 0.1 }); // the pin that joins it to the rod from the small crank
  // piston, its rod, the gland it leaves by
  const rings = [[B - 2, -HALF], [B - 2, -20], [B - 7, -20], [B - 7, -9], [B - 2, -9], [B - 2, 9], [B - 7, 9], [B - 7, 20], [B - 2, 20], [B - 2, HALF], [0, HALF]];
  const P = near(w, [0, -60, 0]); turned(w, { at: [c, 0, 0], axis: X, profile: [[0, -HALF], ...rings], colors: range(11, (i) => ([3, 7].includes(i) ? shade(look.steel, -0.5) : look.steel)), gloss: 0.45, crease: 0.3, layer: P, width: 1.3 });
  turned(w, { at: [c + HALF, 0, 0], axis: X, profile: [[0, 0], [19, 0], [19, ROD - HALF - 46], [0, ROD - HALF - 46]], color: look.steel, gloss: 0.55, layer: near(w, [0, -30, 0]) });
  turned(w, { at: [X1 + 40, 0, 0], axis: X, profile: [[20, 0], [46, 0], [46, 14], [31, 16], [31, 40], [20, 42]], color: look.brass, gloss: 0.4, layer: P });
}

/** Crosshead, connecting rod, crank, the small crank for the valve, and the bearing they turn in. */
function motion(w, look, a, s) {
  const { g } = w, x = crossAt(a), pin = [R * Math.sin(a), R * Math.cos(a)], e = smallAt(a, s.lead), E = [THROW * Math.sin(e), 34, THROW * Math.cos(e)], iron = shade(look.enamel, -0.12);
  for (const [x0, x1] of [[-860, -826], [-402, -368]]) block(w, x0, x1, -215, 74, -26, 30, iron, near(w, [0, 40, 0]));
  block(w, -862, -366, -76, -54, -30, 30, look.steel, near(w, [0, 8, 0])); block(w, -862, -366, 54, 76, -30, 30, look.steel, near(w, [0, -24, 0]));
  slab(w, { at: [x, 36, 0], u: U, v: Z, shape: [[-46, -53], [46, -53], [46, 53], [-46, 53]], h: 70, color: look.brass, layer: near(w, [0, 2, 0]) });
  // the valve's small crank: a disc set off center, and a collar around it that pulls a rod
  const d = [JOINT[0] - E[0] + valveAt(a, s.lead), JOINT[1] - E[2]], l = Math.hypot(...d), q = [d[0] / l, 0, d[1] / l], n = [-q[2], 0, q[0]];
  slab(w, { at: [E[0], 40, E[2]], u: q, v: n, shape: [[90, -17], [l - 12, -9], [l + 8, -9], [l + 12, 0], [l + 8, 9], [l - 12, 9], [90, 17]], h: -10, color: look.brass, layer: near(w, [0, 39, 0]) });
  w.decal([JOINT[0] + valveAt(a, s.lead), 28.9, JOINT[1]], U, Z, () => g.circle([0, 0], 5.5, { fill: look.steel, stroke: look.edge, width: 1 }), { layer: near(w, [0, 39, 0]) + 0.01 });
  turned(w, { at: E, profile: [[0, -13], [80, -13], [80, -16], [99, -16], [99, 16], [0, 16]], colors: [look.steel, look.steel, look.brass, look.brass, look.brass], gloss: 0.35, layer: near(w, [0, 34, 0]) });
  w.decal([0, 34 - 13.2, 0], U, Z, () => { const c = [E[0], E[2]], u = [c[0] / THROW, c[1] / THROW], p = (r, k) => [c[0] + u[0] * r - u[1] * k, c[1] + u[1] * r + u[0] * k]; g.poly([p(14, -8), p(76, -8), p(76, 8), p(14, 8)], { fill: look.mark, stroke: look.edge, width: 0.8 }); }, { layer: near(w, [0, 34, 0]) + 0.01 });
  // bearing and shaft
  slab(w, { at: [0, 122, 0], u: U, v: Z, shape: [[-150, -216], [150, -216], [120, -180], [74, -10], ...range(13, (i) => polar(74, (i / 12) * Math.PI)), [-120, -180]], h: 54, color: look.enamel, layer: near(w, [0, 95, 0]) });
  turned(w, { at: [0, 50, 0], profile: [[0, 0], [33, 0], [33, 30], [0, 30]], color: look.steel, layer: near(w, [0, 60, 0]) });
  // crank and connecting rod
  const u = [Math.sin(a), 0, Math.cos(a)], v = [-Math.cos(a), 0, Math.sin(a)], arc = (c, r, a0, a1, m = 14) => range(m + 1, (i) => polar(r, lerp(a0, a1, i / m), c));
  slab(w, { at: [0, 16, 0], u, v, shape: [...arc([R, 0], 40, -1.45, 1.45), ...arc([0, 0], 43, 1.5, TAU - 1.5, 22)], h: v[0] * u[2] - v[2] * u[0] > 0 ? -32 : -32, color: look.steel, layer: near(w, [0, 0, 0]) });
  w.decal([0, -16.2, 0], u, v, () => g.poly([[66, -8], [112, -8], [112, 8], [66, 8]], { fill: look.mark, stroke: look.edge, width: 0.9 }).circle([0, 0], 29, { fill: shade(look.steel, 0.12), stroke: look.edge, width: 1.1 }).circle([0, 0], 5, { fill: shade(look.steel, -0.4) }), { layer: near(w, [0, 0, 0]) + 0.01 });
  const D = [pin[0] - x, pin[1]], k = [D[0] / L, 0, D[1] / L], m = [-k[2], 0, k[0]], big = (z) => [...arc([L, 0], z, -2.5, 2.5, 22), [L - 90, 21], [L * 0.45, 25], [80, 15], ...arc([0, 0], 29, 0.6, TAU - 0.6, 18), [80, -15], [L * 0.45, -25], [L - 90, -21]], C = near(w, [0, -48, 0]);
  slab(w, { at: [x, -36, 0], u: k, v: m, shape: big(46), h: 26, color: look.steel, layer: C });
  w.decal([x, -62.2, 0], k, m, () => { g.line([[96, 0], [L - 104, 0]], { stroke: shade(look.steel, 0.5), thick: 4 }).line([[96, -9], [L - 104, -11]], { stroke: shade(look.steel, -0.35), thick: 3 }); for (const [c, r] of [[0, 17], [L, 30]]) g.circle([c, 0], r, { fill: look.brass, stroke: look.edge, width: 1 }).circle([c, 0], r * 0.68, { fill: look.steel, stroke: look.edge, width: 1 }); }, { layer: C + 0.01 });
}

/** Brickwork that the machine stands on, from x0 to x1 and from its top down. Its front is at y0. */
function bricks(w, look, x0, x1, top, y0, y1, layer, arch) {
  const { g } = w, stone = mix(look.tan, look.ground, 0.25), rows = 27; block(w, x0, x1, -2000, top, y0, y1, stone, layer);
  w.decal([0, y0 - 0.2, 0], U, Z, () => { const ls = [], up = []; for (let r = 0; r < rows; r++) { const z = top - r * 62; ls.push([[x0, z], [x1, z]]); for (let x = x0 + (r % 2 ? 75 : 150); x < x1; x += 150) up.push([[x, z], [x, z - 62]]); if (g.px < 3) range(Math.ceil((x1 - x0) / 150) + 1, (i) => { const a = x0 + (r % 2 ? -75 : 0) + i * 150; if (a < x1) g.poly(box(a, a + 150, z - 62, z).map(([x, y]) => [clamp(x, x0, x1), y]), { fill: hash(i, r) > 0.5 ? shade(stone, 0.12) : shade(stone, -0.12), alpha: 0.45 * hash(i, r + 40) }); }); } g.line(ls, { stroke: shade(stone, -0.42), width: 1 }).line(up, { stroke: shade(stone, -0.42), width: 1 });
    if (!arch) return; const [c, foot, r] = arch, round = (q, dx = 0, dz = 0) => [[c - q + dx, -2000], ...range(25, (i) => { const e = Math.PI * (1 - i / 24); return [c + q * Math.cos(e) + dx, foot + q * Math.sin(e) + dz]; }), [c + q + dx, -2000]], edge = { stroke: look.edge, width: 1.2 };
    for (let i = 0; i < 15; i++) { const e = (k) => (k / 15) * Math.PI, at = (k, q) => [c + q * Math.cos(e(k)), foot + q * Math.sin(e(k))]; g.poly([at(i, r), at(i + 0.5, r), at(i + 1, r), at(i + 1, r + 66), at(i + 0.5, r + 66), at(i, r + 66)], { fill: shade(stone, 0.1 - 0.26 * hash(i, 97)), stroke: shade(stone, -0.5), width: 1 }); }
    g.poly(round(r), { fill: shade(stone, -0.34), ...edge }).with({ clip: round(r) }, () => g.poly(round(r, 98, 72), { fill: g.linear([0, foot + r], [0, -1700], [[0, shade(stone, -0.8)], [1, shade(stone, -0.62)]]), ...edge })); // the way through, under the engine
  }, { layer: layer + 0.01 });
}

/** aside: how far it has been rolled away from its shaft. */
function flywheel(w, look, a, aside) {
  a += aside / WHEEL.r; const at = [aside, WHEEL.y, 0], N = near(w, at), h = WHEEL.half, iron = shade(look.enamel, -0.18), o = { at, profile: [[WHEEL.in, h], [WHEEL.in, -h], [WHEEL.r - 10, -h], [WHEEL.r, 10 - h], [WHEEL.r, h - 10], [WHEEL.r - 10, h], [WHEEL.in, h]], colors: [iron, iron, look.steel, look.steel, look.steel, iron], gloss: 0.3, width: 1.4 };
  turned(w, { ...o, only: (i) => i === 0, layer: N - 0.3 });
  for (let i = 0; i < 6; i++) { const b = a + (i / 6) * TAU, u = [Math.sin(b), 0, Math.cos(b)], v = [-Math.cos(b), 0, Math.sin(b)], mid = (t) => 58 * Math.sin(t * Math.PI), line = (k) => range(13, (j) => { const t = j / 12; return [lerp(60, WHEEL.in + 2, t), mid(t) + k * (lerp(34, 19, t) + 12 * phase(t, 0.88, 1))]; }); slab(w, { at: [aside, WHEEL.y + 20, 0], u, v, shape: [...line(-1), ...line(1).reverse()], h: -40, color: iron, layer: N, width: 1.1 }); }
  turned(w, { at, profile: [[0, -58], [82, -58], [92, -48], [92, 40], [0, 40]], color: iron, gloss: 0.3, layer: N + 0.1 });
  turned(w, { ...o, only: (i) => i > 0, mark: { turn: a + RED, half: 0.085, bands: [1, 2, 3, 4] }, layer: N + 0.3 });
}

/** One tongue of fire, standing on z. */
const tongue = (p, z, h, wide, sway) => { const e = (sg) => range(13, (i) => { const u = i / 12; return [p + sway * u * u + sg * wide * (1 - u) ** 0.75 * (0.62 + 0.9 * u * (1 - u) * 1.6), z + h * u]; }); return [...e(-1), ...e(1).reverse()]; };
/** The boiler, cut open: a fire, tubes that carry its heat up through the water, steam under a flat ceiling, and smoke on its way out. */
function boiler(w, look, t) {
  const { g } = w, x = -2750, half = 300, level = 60, roof = 452, iron = shade(look.enamel, -0.2), dome = (r, k) => range(17, (i) => polar(r, (i / 16) * Math.PI, [x, 0])).map(([p, q]) => [p, 470 + q * k]), shell = [[x - half, -640], [x + half, -640], ...dome(half, 0.42)];
  block(w, x - 84, x + 84, 560, 1200, 50, 210, iron, near(w, [0, 200, 0]));
  slab(w, { at: [0, 260, 0], u: U, v: Z, shape: shell, h: 260, color: iron, cap: mix(iron, look.cream, 0.3), layer: near(w, [0, 130, 0]) });
  w.decal([0, -0.1, 0], U, Z, () => {
    const e = { stroke: look.edge, width: 1.2 }, sea = mix(look.enamel, look.cream, 0.42), soot = shade(look.edge, 0.12), wave = (p) => level + 5 * Math.sin(p * 0.05 + t * 2.2) + 3 * Math.sin(p * 0.11 - t * 3);
    g.hatch(shell, { gap: 10, stroke: shade(iron, -0.1), width: 0.7 }); steam(g, look, box(x - 272, x + 272, level - 20, roof), 1, t, 51, [x - 272, x + 272, level, roof], 26); g.poly(box(x - 272, x + 272, level - 20, roof), e);
    const smoke = dome(272, 0.38); g.poly(smoke, { fill: soot, ...e }); g.with({ clip: smoke }, () => range(16, (i) => { const u = mod(hash(i, 91) + t * 0.12, 1); g.circle([lerp(x + 480 * (hash(i, 92) - 0.5), x, u), 470 + 120 * u], 22 + 20 * hash(i, 93), { fill: mix(look.shadow, look.ground, 0.35), alpha: 0.3 * Math.sin(u * Math.PI) }); }));
    const water = [[x - 272, -640], [x + 272, -640], ...range(35, (i) => { const p = x + 272 - i * 16; return [p, wave(p)]; })];
    g.poly(water, { fill: g.linear([0, level], [0, -500], [[0, mix(sea, look.cream, 0.25)], [1, shade(sea, -0.3)]]), ...e });
    for (let i = 0; i < 5; i++) { const p = x - 152 + i * 76; g.poly(box(p - 15, p + 15, -290, roof + 18), { fill: g.linear([p - 15, 0], [p + 15, 0], [[0, shade(look.brass, -0.2)], [0.35, shade(look.brass, 0.35)], [1, shade(look.brass, -0.4)]]), ...e }); }
    for (let i = 0; i < 60; i++) { const u = mod(hash(i, 61) + t * (0.14 + 0.14 * hash(i, 62)), 1), c = i % 6, p = x - 190 + c * 76 + 24 * (hash(i, 63) - 0.5) + 5 * Math.sin(t * 3 + i), z = lerp(-280, level - 4, u), r = lerp(4, 13, u) * (0.6 + 0.6 * hash(i, 64)); g.circle([p, z], r * clamp(u * 9), { fill: mix(look.hot, look.cream, 0.62), stroke: shade(sea, -0.45), width: 0.9, alpha: 0.95 }); }
    const fire = [[x - 214, -640], [x + 214, -640], [x + 214, -330], [x + 170, -286], [x - 170, -286], [x - 214, -330]]; g.poly(fire, { fill: shade(look.edge, 0.06), stroke: look.edge, width: 1.6 });
    g.with({ clip: fire }, () => {
      g.glow([x, -540], 330, look.hot, 0.75);
      [[7, 250, 46, shade(look.hot, -0.34), 0], [6, 190, 40, shade(look.hot, -0.08), 1], [7, 120, 30, mix(look.hot, look.cream, 0.5), 2]].forEach(([n, h, wide, c, k]) => range(n, (i) => { const p = x - 186 + ((i + (k === 1 ? 0.5 : 0) + 0.24 * (hash(i, 70 + k) - 0.5)) / (n - (k === 1 ? 0 : 1))) * 372; g.poly(tongue(p, -590, h * (0.62 + 0.55 * hash(i, 74 + k)) + 16 * Math.sin(t * (4 + 2 * hash(i, 72 + k)) + i * 2), wide, 26 * Math.sin(t * 2.6 + i * 1.7 + k)), { fill: c, alpha: 0.92 }); }));
      for (let i = 0; i < 22; i++) g.circle([x - 210 + (i % 11) * 42 + (i > 10 ? 20 : 0), -590 - (i > 10 ? 26 : 0)], 23, { fill: mix(look.edge, look.hot, 0.18 + 0.34 * hash(i, 73)), stroke: look.edge, width: 1 });
    }); g.poly(fire, { stroke: look.edge, width: 1.6 });
  }, { layer: near(w, [0, 130, 0]) + 0.02 });
}

export default {
  ask: "Steam pushes a piston away. What brings it back?",
  live: true, still: 4.6,
  opening: { turn: -52, run: 0, lead: 1, aside: 0 },
  frame: [-1400, -760, 2060, 1080], tall: [-1400, -760, 1260, 1240],
  title: { set: { run: 1 }, frame: [-1330, -738, 1960, 960], tall: [-1350, -1010, 960, 1540], at: "tl", room: [0.02, 0.22, 0.99, 1.08], tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "Fire heats water in a boiler. As the water turns to steam it needs about 1,600 times more room, so it shoves hard at every wall.", at: "l", set: { run: 1 }, frame: [-2900, -722, 640, 1130], tall: [-2890, -880, 720, 1330] },
    { say: "A pipe leads the steam to one end of a cylinder. It pushes the piston along, and the piston pushes a rod.", at: "l", set: { turn: -14 }, frame: [-1370, -500, 640, 640], tall: [-1340, -520, 580, 720] },
    { say: "Then the brass valve slides, and more steam pushes the piston back.", size: "l", at: "l", set: { turn: 166 } },
    { say: "Steam that has done its work slips out under the valve, into the dark hole and up the pipe behind it.", at: "l", set: { turn: 212 }, frame: [-1296, -416, 440, 300], tall: [-1215, -470, 330, 440] },
    { say: "Outside, a second rod joins the piston to a crank. Pushed out and pulled back, the crank goes around and takes the wheel with it.", at: "r", set: { turn: 318 }, frame: [-840, -640, 1530, 960], tall: [-640, -760, 1140, 1560] },
    { say: "Roll the wheel aside. Behind the crank, a smaller one turns on the same shaft and slides the valve. It sits a quarter turn ahead, so the valve moves before the piston does.", at: "r", set: { turn: 446, aside: 1, run: 1 }, frame: [-1235, -430, 1420, 680], tall: [-700, -520, 850, 1000] },
    { say: "At each end the rod and crank make one straight line, and steam cannot turn them. The heavy wheel is already moving, so it carries them past.", at: "r", set: { turn: 450 }, frame: [-640, -640, 1350, 940], tall: [-560, -650, 1160, 1450] },
    { say: "Twice in every turn, the wheel slides the valve across. Fresh steam then comes in behind the piston and drives it the other way.", at: "tl", set: { turn: 668, run: 1 }, frame: [-1400, -640, 2030, 960], tall: [-1340, -700, 900, 1360], room: [0.02, 0.22, 0.99, 1.08] },
  ],
  play: { say: "Turn the crank, and find the two places where no steam can get in. Then press Reverse: the small crank swings over, and the same steam drives the wheel backward.", at: "tl", set: { turn: 676, run: 0 }, tall: [-1330, -1050, 1480, 2300], room: [0.02, 0.22, 0.99, 1.08] },
  handles: [{ key: "turn", min: -7200, max: 7200, fine: 2400 /* six degrees to a key. At the usual hundredth of the way the keys jumped over what the page asks for */, label: "Angle of the crank, in degrees", value: (s, env) => { const a = angle(s, env), v = valveAt(a, s.lead); return `The piston is ${Math.round(clamp((crossAt(a) + L + R) / (2 * R)) * 100)} percent of the way toward the wheel. ${Math.abs(v) < 2 ? "The valve shuts off both ends" : `Steam comes in at the end ${v > 0 ? "far from" : "near"} the wheel`}`; }, from: 9, at: grip, drag: ([x, y], s, env) => { const c = page.p([0, -62, 0]), q = grip(s, env), d = Math.atan2(y - c[1], x - c[0]) - Math.atan2(q[1] - c[1], q[0] - c[0]); return s.turn + ((mod(d + Math.PI, TAU) - Math.PI) * 180) / Math.PI; } }],
  choices: true, buttons: [{ name: "ahead", label: "Forward", from: 9, lasts: RUN, set: { lead: 1 }, says: "The wheel has made three turns clockwise and stopped" }, { name: "back", label: "Reverse", from: 9, lasts: RUN + 0.7, set: { lead: -1 }, says: "The small crank has swung to the other side, and the wheel has made three turns counterclockwise" }],
  draw(g, s, env) {
    const { look } = env, [x0, , x1] = env.view, w = space(g, VIEW), a = angle(s, env), t = env.t ?? 0, px = (x) => page.p([x, 0, 0])[0], sees = (a0, a1) => px(a1) > x0 - 60 && px(a0) < x1 + 60;
    const D = near(w, [0, 146, 0]);
    if (sees(-1500, 300)) {
      bricks(w, look, -1470, 215, -290, -130, 140, D, [-960, -1530, 250]); block(w, -1430, 185, -290, -262, -118, 134, shade(look.enamel, -0.22), D + 0.1); block(w, -1410, 165, -262, -215, -100, 128, look.enamel, D + 0.2);
      block(w, MID - 190, MID - 110, -216, -140, -20, 110, look.enamel, near(w, [0, 66, 0])); block(w, MID + 110, MID + 190, -216, -140, -20, 110, look.enamel, near(w, [0, 66, 0]));
    }
    const aside = 2100 * s.aside; if (sees(aside - 650, aside + 640)) flywheel(w, look, a, aside);
    if (sees(-900, 260)) motion(w, look, a, s);
    if (sees(-1500, -800)) {
      section(w, look, a, s, t);
      turned(w, { at: [MID + 60, 170, 140], axis: Z, profile: [[30, 0], [30, 238], [40, 244], [40, 260], [24, 260], [24, 238]], color: look.brass, gloss: 0.45, layer: near(w, [0, 170, 0]) });
      const beat = a / Math.PI + 0.5; w.paint([MID + 60, 170, 400], () => { for (let k = 0; k < 2; k++) { const age = (mod(beat, 1) + k) / 2, n = Math.floor(beat) - k; range(7, (i) => { const [x, y] = w.p([MID + 60, 170, 400]), u = clamp(age * 1.15 - i * 0.03); if (u > 0) g.circle([x + (hash(i, 81 + mod(n, 7)) - 0.5) * 70 * u + 215 * u, y - 16 - 56 * Math.sqrt(u) - 18 * hash(i, 83)], 14 + 40 * u * (0.7 + 0.6 * hash(i, 84)), { fill: mix(look.cream, look.enamel, 0.12), alpha: 0.75 * clamp(u * 8) * (1 - u) ** 1.2 }); }); } }, { layer: near(w, [0, 170, 0]) - 0.1 });
    } else if (sees(END, -1500)) w.decal([0, 0, 0], U, Z, () => { g.poly(box(END, -1200, 322, 406), { fill: g.linear([0, 406], [0, 322], [[0, shade(look.brass, 0.3)], [0.6, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 }); steam(g, look, box(END, -1200, 336, 392), 1, t, 3, [END, -1300, 336, 392], 14); g.poly(box(END, -1200, 336, 392), { stroke: look.edge, width: 1.2 }); stream(g, [[END, 364], [-1200, 364]], shade(look.hot, -0.28), 0.8, t); }, { layer: near(w, [0, 0, 0]) });
    if (sees(-3200, -2300)) { bricks(w, look, -3130, -2370, -640, -90, 340, near(w, [0, 330, 0]) - 1); boiler(w, look, t); }
    w.done();
  },
  notes: {
    answer: "More steam. The cylinder is closed at both ends, and a sliding valve sends steam first to one side of the piston and then to the other, while the used steam is let out. A rod and a crank turn the back and forth into spinning, and the turning wheel moves the valve at the right moments.",
    meet: [
      ["Steam trains", "The chuffing sound is used steam bursting up the chimney. Most locomotives have two cylinders, and each lets out steam from both ends, so one turn of the driving wheels makes four chuffs."],
      ["The Titanic", "Its two outer propellers were turned by piston steam engines. Each engine used the same steam three times, in larger and larger cylinders, as the steam grew weaker."],
      ["Power stations", "Coal and nuclear stations still boil water. Their steam blows through the blades of a turbine, which spins without going back and forth."],
      ["James Watt", "Early engines were pushed or pulled in one direction only. In 1782 Watt patented an engine that worked in both."],
    ],
    number: ["1,600×", "How much more room water takes as steam, at ordinary air pressure. One cup of water fills about two bathtubs."],
    wrong: ["Steam pushes the piston out, and a spring or the wheel brings it back.", "In most steam engines with pistons, steam pushes on both sides in turn. The wheel only helps it past the two ends."],
    about: { name: "Steam engine", wiki: "https://en.wikipedia.org/wiki/Steam_engine" }, see: ["mechanics/crank", "mechanics/flywheel", "chemistry/boiling", "wheels/four-stroke-cycle"],
  },
};
