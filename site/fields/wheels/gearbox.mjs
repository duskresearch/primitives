// A four speed gearbox laid open. The engine never changes its pace on this page: only the collar that is locked decides how fast the wheel shaft turns.
// y runs along the shafts, 0 is the middle of the box. The output shaft lies on the origin, the engine's shaft beside and above it.
import { add3, space } from "../../engine/solid.mjs";
import { clamp, lerp, mod, phase, polar, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bar, CAR, cog, mesh, near, slab, turned } from "./parts.mjs";

const TO = CAR.toIn, D = ((CAR.pairs[0][0] + CAR.pairs[0][1]) * CAR.module) / 2, E = [Math.sin(TO) * D, 0, Math.cos(TO) * D];
const ROWS = CAR.rows.map((y) => y - 130), COLLARS = [-50, 50], THROW = 9; // where the pairs stand, where the two collars rest, how far they slide
const RAILS = [-40, -62], RAIL_Z = 84, PIVOT = [-51, 0, 128], ARM = 42, LEVER = 152, WALL = 106;
const KX = (11 / ARM) * LEVER, KY = (THROW / ARM) * LEVER, KZ = PIVOT[2] + LEVER; // half the size of the H the knob draws
const PACE = TAU * 0.3; // the engine, in radians per second
const grip = (v) => phase(Math.abs(v), 0.5, 1); // how firmly a collar holds its gear
/** A driver's round: the lever rests at each stop [u, v, seconds] and moves on through the middle of the H. Worked out once: where it stands, and how far the wheel shaft has turned by then. */
function round(stops, move, start) {
  const T = stops.reduce((a, q) => a + q[2] + move, 0), DT = 0.01, at = (t) => { let x = mod(t, T); for (const [i, a] of stops.entries()) { if (x < a[2]) return a; x -= a[2]; const b = stops[(i + 1) % stops.length], q = x / move; if (q < 1) return a[0] === b[0] ? [a[0], lerp(a[1], b[1], smooth(q))] : q < 0.36 ? [a[0], a[1] * (1 - smooth(q / 0.36))] : q < 0.64 ? [lerp(a[0], b[0], smooth((q - 0.36) / 0.28)), 0] : [b[0], b[1] * smooth((q - 0.64) / 0.36)]; x -= move; } return stops[0]; };
  const turned = [0]; for (let i = 0; i * DT < T; i++) { const [u, v] = at(i * DT), [a, b] = CAR.pairs[(u < 0 ? 0 : 2) + (v > 0 ? 0 : 1)]; turned.push(turned[i] - PACE * (a / b) * grip(v) * DT); }
  return (t) => { const x = mod(t + start, T), k = Math.floor(x / DT), [u, v] = at(x); return { u, v, out: Math.floor((t + start) / T) * turned.at(-1) + lerp(turned[k], turned[k + 1] ?? turned[k], x / DT - k) }; };
}
const SHIFT = round([[-1, 1, 2.2], [-1, -1, 2.2], [1, 1, 2.2], [1, -1, 2.6]], 0.9, 3.4), COLLAR = round([[-1, -1, 2.8], [-1, 0, 1.3]], 0.55, 0.8); // up through all four gears, and one collar on and off its gear
const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI;

/** The gate: the lever crosses from side to side only in the middle, so it can't be in two gears at once. */
const gate = (s) => ({ u: clamp(s.u, -1, 1), v: clamp(s.v, -1, 1) * phase(Math.abs(s.u), 0.5, 0.95) });
const view = (g, s, env) => { const o = { yaw: env?.tall && s.yawT != null ? s.yawT : s.yaw, pitch: s.pitch }, e = space(g, o).p([s.fx, s.fy, s.fz]); return space(g, { ...o, at: [-e[0], -e[1]] }); };
const blank = { look: { ink: "#000", edge: "#000" } };
const knobAt = (s, { u, v } = gate(s)) => { return [PIVOT[0] + u * KX, v * KY, KZ + s.drop * 420]; };

/** A round bar in pieces, so that the gears on it sort between them. */
function rod(w, look, { x = 0, z = 0, cuts, r, turn, splines = 0, half = 0.36 }) {
  for (const [i, a] of cuts.slice(0, -1).entries()) { const b = cuts[i + 1], first = i === 0, last = i === cuts.length - 2, prof = [...(first ? [[0, 0], [r - 2, 0], [r, 2]] : [[r, 0]]), ...(last ? [[r, b - a - 2], [r - 2, b - a], [0, b - a]] : [[r, b - a]])];
    turned(w, { at: [x, a, z], axis: [0, 1, 0], profile: prof, color: look.steel, gloss: 0.45, layer: near(w, [x, (a + b) / 2, z]), mark: { turn, half, bands: [first ? 2 : 0] }, ticks: splines ? [{ n: splines, turn, bands: [first ? 2 : 0], alpha: 0.6 }] : [] }); }
}
/** What the light leaves in the shade on the floor under the box. solids: lists of points in space that wrap one part each. */
function shade0(w, look, solids, k) {
  const Q = w.light, fall = (q) => w.p(add3(q, Q, -(q[2] - FLOOR) / Q[2])); if (k > 0.01) w.paint([0, 0, FLOOR], () => w.g.poly(solids.map((l) => hull(l.map(fall))), { fill: look.shadow, alpha: 0.3 * k }), { layer: -1e6 });
}
const FLOOR = -74, disc = (x, z, r, ys, n = 22) => ys.flatMap((y) => range(n, (i) => [x + r * Math.sin((i / n) * TAU), y, z + r * Math.cos((i / n) * TAU)]));
/** The outline that wraps both shafts, the rails and the lever's ball, for the blue wall at the back. */
function hull(list) { const pts = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => l.reduce((h, p) => { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); return [...h, p]; }, []); return [...half(pts).slice(0, -1), ...half([...pts].reverse()).slice(0, -1)]; }
const HULL = hull([[0, 0, 74], [E[0], E[2], 54], [-51, 84, 30], [PIVOT[0], PIVOT[2] - 2, 20]].flatMap(([x, z, r]) => range(56, (i) => [z + r * Math.cos((i / 56) * TAU), x + r * Math.sin((i / 56) * TAU)])));

function draw(g, s, env) {
  const { look } = env, w = view(g, s, env), m = CAR.module, clock = env.t ?? 0, t = clock * PACE + 0.5, A1 = SHIFT(clock + s.lead * 6.2), A2 = COLLAR(clock), hand = gate(s), mixed = (k) => lerp(lerp(hand[k], A1[k], s.shift), A2[k], s.collar), u = mixed("u"), v = mixed("v"); // the lever: in the reader's hand, or on its round
  const free = CAR.pairs.map(([a, b]) => mesh(t, a, b, TO + Math.PI)), first = u < 0 ? 0 : 2, on = first + (v > 0 ? 0 : 1), hold = grip(v); // which gear is held, and how firmly
  const out = lerp(lerp(hold * wrap(free[on]), wrap(A1.out), s.shift), wrap(A2.out), s.collar), gold = (k) => mix(look.steel, look.brass, k);
  const come = (i) => (1 - smooth(clamp(s.load * 1.6 - i * 0.2))) * 620; // the other pairs slide in along the shafts, one after another
  // the back wall, which carries every shaft
  const wy = WALL + (1 - s.forks) * 700;
  if (s.forks > 0.02) slab(w, { at: [0, wy, 0], u: [0, 0, 1], v: [1, 0, 0], shape: HULL, h: 13, color: look.enamel, layer: near(w, [0, wy + 6, 0]) - 80 });
  const tail = WALL + 60 * s.short * (1 - s.load), seats = ROWS.map((y, i) => y + (i ? come(i - 1) : 0)).filter((y) => y < tail - 4), late = phase(s.pinion, 0.7, 1), pin = -130 - (1 - late) * 460; // the shafts are cut only inside a gear, where no seam shows
  shade0(w, look, [disc(E[0], E[2], 13, [-205 + 96 * s.short, tail]), disc(0, 0, 15, [-168 + 60 * s.short, tail]), ...CAR.pairs.flatMap(([a, b], i) => { const y = ROWS[i] + (i ? come(i - 1) : 0); return [disc(E[0], E[2], (a * m) / 2 + 1, [y - 9, y + 9]), disc(0, 0, (b * m) / 2 + 1, [y - 9, y + 9])]; }),
    [...disc(E[0], E[2], 13, [ROWS[0], lerp(ROWS[0], ROWS[3], phase(s.load, 0.85, 1))]), ...disc(0, 0, 15, [ROWS[0], lerp(ROWS[0], ROWS[3], phase(s.load, 0.85, 1))])], ...[0, 1].flatMap((k) => { const y = COLLARS[k] + (k ? come(1.5) : come(0) * 0.98); return y > 560 ? [] : [disc(0, 0, 40, [y - 22, y + 22])]; }), ...(late > 0 ? [disc(0, 0, 26, [pin - 15, pin + 15])] : []), ...(s.forks > 0.02 ? [[wy, wy + 13].flatMap((y) => HULL.map(([z, x]) => [x, y, z]))] : [])], phase(s.pitch, 4, 20));
  rod(w, look, { x: E[0], z: E[2], cuts: [-205 + 96 * s.short, ...seats, tail], r: 13, turn: t }); rod(w, look, { cuts: [-168 + 60 * s.short, ...(pin > -164 + 60 * s.short ? [pin] : []), ...seats, tail], r: 15, turn: out, splines: 14 });
  if (late > 0) { cog(w, look, { at: [0, pin, 0], teeth: CAR.last[0], module: CAR.lastModule, face: 30, turn: out, helix: -1, bore: 0, mark: false, web: 0, color: gold(hold) }); }
  CAR.pairs.forEach(([a, b], i) => { const dy = i ? come(i - 1) : 0, y = ROWS[i] + dy, far = i % 2 ? -1 : 1, color = gold(i === on ? hold : 0); if (dy > 600) return;
    cog(w, look, { at: [E[0], y, E[2]], teeth: a, module: m, turn: t, helix: 1, bore: 0, web: 0, color, mark: false }); // fixed to the shaft, whose red line shows its turn
    cog(w, look, { at: [0, y, 0], teeth: b, module: m, turn: free[i], helix: -1, bore: 15, color });
    cog(w, look, { at: [0, y + far * 13, 0], teeth: 26, module: 1.7, face: 8, turn: free[i], bore: 15, color: shade(color, -0.12), mark: false, web: 0 }); });
  // two collars that turn with the output shaft, the blue forks that slide them, and their rails
  const lift = (1 - s.forks) * 460, A = Math.max(come(0) * 0.98, 0);
  for (const k of [0, 1]) { const mine = first / 2 === k, dy = k ? come(1.5) : A, y = COLLARS[k] - (mine ? v * THROW : 0) + dy, S = [0, y, 0], L = near(w, S), R = [RAILS[k], y, RAIL_Z], tilt = Math.atan2(R[0], R[2]); if (dy > 600) continue;
    turned(w, { at: S, axis: [0, 1, 0], profile: [[15, -11], [31, -11], [31, -4], [27, -4], [27, 4], [31, 4], [31, 11], [15, 11]], color: look.brass, gloss: 0.4, layer: L, ticks: [{ n: 26, turn: out, bands: [1, 5], alpha: 0.5 }] });
    if (lift > 440) continue;
    const q = polar(1, tilt), far = Math.hypot(R[0], R[2]), arc = [...range(15, (i) => polar(41, tilt + lerp(-1.6, 1.6, i / 14))), ...range(15, (i) => polar(28.5, tilt + lerp(1.6, -1.6, i / 14)))], up = [0, 0, lift];
    slab(w, { at: add3([0, y - 3, 0], up), u: [0, 0, 1], v: [1, 0, 0], shape: arc, h: 6, color: look.enamel, layer: L + 0.004 });
    bar(w, { from: add3([q[1] * 40, y, q[0] * 40], up), to: add3([q[1] * (far - 4), y, q[0] * (far - 4)], up), r: 6, color: look.enamel, layer: L + 0.006 });
    const slide = mine ? -v * THROW : 0, x = RAILS[k], z = RAIL_Z + lift, a = k ? -34 : -88, back = near(w, [0, WALL, 0]);
    bar(w, { from: [x, a + slide, z], to: [x, WALL + 4, z], r: 6, color: look.steel, gloss: 0.45, layer: back - 20 + (k ? -0.5 : 0) });
    const block = (y0, y1, z0, z1, n) => w.box({ at: [x, slide + (y0 + y1) / 2, z + z0], size: [17, y1 - y0, z1 - z0], color: look.enamel, layer: back - 10 + n - k * 0.5 });
    block(-19, 19, -8, 2, 0); block(7, 19, 2, 16, 0.1); block(-19, -7, 2, 16, 0.3); }
  // the lever, on a ball held by the wall
  if (s.drop < 0.99) { const H = s.drop * 420, P = add3(PIVOT, [0, 0, H]), K = knobAt(s, { u, v }), n = add3(K, P, -1).map((q) => q / Math.hypot(...add3(K, P, -1))), top = 9e3, tip = add3(P, n, -ARM);
    bar(w, { from: [P[0], WALL + 2, P[2]], to: [P[0], 12, P[2]], r: 7, color: look.enamel, layer: near(w, [0, WALL, 0]) - 5 });
    bar(w, { from: tip, to: P, r: 5, color: look.steel, layer: top }); w.sphere({ at: tip, r: 6.2, color: look.steel, layer: top - 1 });
    turned(w, { at: add3(P, n, 0), axis: n, profile: [[5, 0], [6.5, 20], [5, LEVER - 24], [0, LEVER - 24]], color: look.steel, gloss: 0.5, layer: top + 1 });
    w.sphere({ at: P, r: 12, color: look.brass, gloss: 0.5, layer: top + 2 });
    turned(w, { at: add3(K, n, -26), axis: n, profile: [[0, 0], [8, 0], [10, 5], [19, 13], [28, 22], [28, 31], [24, 39], [0, 39]], color: look.cream, gloss: 0.35, crease: 0.5, layer: top + 3 });
    const face = add3(K, n, 13.2), X = [1 - n[0] * n[0], -n[0] * n[1], -n[0] * n[2]], x = X.map((q) => q / Math.hypot(...X)), y = [n[2] * x[1] - n[1] * x[2], n[0] * x[2] - n[2] * x[0], n[1] * x[0] - n[0] * x[1]]; // y: toward the reader's side of the knob
    w.decal(face, x, y, (d) => { d.line([[[-8, -7], [-8, 7]], [[8, -7], [8, 7]], [[-8, 0], [8, 0]]], { stroke: look.ink, thick: 2, cap: "round" }); for (const [i, c] of [[-8.5, -11.5], [-8.5, 17], [8.5, -11.5], [8.5, 17]].entries()) d.type(String(i + 1), c, 9, { weight: 600, fill: look.ink, anchor: "middle" }); }, { layer: top + 4 }); }
  w.done();
  // flat marks on top: the same push at the end of a short arm and a long one
  if (s.arms > 0.002) { const r2 = (CAR.pairs[0][1] * m) / 2, y = ROWS[0] - 40, C = [Math.sin(TO) * r2, y, Math.cos(TO) * r2], push = 46 * phase(s.arms, 0.55, 1), grow = phase(s.arms, 0, 0.6), f = [-Math.cos(TO), 0, Math.sin(TO)], c = w.p(C);
    for (const [o, k] of [[[0, y, 0], 1], [[E[0], y, E[2]], -1]]) { const a = w.p(o), b = w.p([0, 1, 2].map((i) => lerp(o[i], C[i], grow)));
      g.line([a, b], { stroke: look.edge, thick: 5.4, cap: "round" }).line([a, b], { stroke: look.cream, thick: 3.6, cap: "round" }); g.circle(a, 4.4, { fill: look.cream, stroke: look.edge, width: 1.2 });
      if (push > 1) g.arrow(c, w.p(add3(C, f, k * push)), { stroke: look.ink, thick: 3, head: 9 }); } g.circle(c, 2.6 * grow, { fill: look.ink }); }
  const seen = (y, r, pick) => disc(0, 0, r, [y - 9, y + 9], 36).map(w.p).reduce((a, b) => (pick(b) < pick(a) ? b : a)), names = phase(s.names, 0.6, 1), count = phase(s.count, 0.6, 1), k = g.px, tall = env.tall;
  if (names > 0.02) { const o = { alpha: names, size: 15 }, a = w.p([E[0], -188, E[2]]), b = w.p([0, tall ? 40 : -150, 0]); g.label("engine shaft", [a[0] + 12 * k, a[1] + 13 + 20 * k], { ...o, anchor: "start" }); g.label("wheel shaft", [b[0] - 10 * k, b[1] - 15 - 12 * k], { ...o, anchor: "end" }); }
  if (count > 0.02) ROWS.forEach((y, i) => { const r = (CAR.pairs[i][1] * m) / 2 + 3, c = tall ? seen(y, r, (q) => q[0]) : seen(y, r, (q) => q[1]); g.label(["first", "second", "third", "fourth"][i], tall ? [c[0] - 5 * k, c[1] - 9 * k] : [c[0], c[1] - 12 * k], { size: 16, anchor: tall ? "end" : "middle", alpha: count }); });
}

const box = (w, h, x = 0, y = 0) => [x - w / 2, y - h / 2, w, h], BARE = { forks: 0, drop: 1 };
export default {
  ask: "Why does a car need low gears to start and high gears to cruise?",
  live: true, still: 0.62,
  opening: { yaw: -48, yawT: -50, pitch: 34, fx: 0, fy: -6, fz: 112, u: -1, v: -1, load: 1, forks: 1, drop: 0, pinion: 1, short: 0, arms: 0, names: 0, count: 0, shift: 0, collar: 0, lead: 0 },
  frame: box(350, 400), tall: box(330, 420),
  title: { set: {}, frame: box(270, 368), tall: box(300, 400), room: [0.42, 0.09, 0.98, 0.93] },
  beats: [
    { say: "The engine spins one shaft. The other shaft turns the wheels of the car. A pair of gears joins them.", at: "bl", set: { ...BARE, yaw: -62, yawT: -42, pitch: 40, fx: 34, fy: -56, fz: 6, u: -1, v: 1, load: 0, pinion: 0, names: 1 }, frame: box(300, 178, 0, 12), tall: box(214, 300) },
    { say: "A small gear turns a big one. The engine goes around almost three and a half times while the big gear goes around once.", at: "l", set: { ...BARE, yaw: -30, yawT: -30, pitch: 16, fx: 26, fy: -78, fz: 6, u: -1, v: 1, load: 0, pinion: 0, short: 1 }, frame: box(170, 146), tall: box(140, 200, 6) },
    { say: "Slower also means stronger. The teeth push equally hard on both gears, but the big gear takes that push at the end of a longer arm. A longer arm turns harder, like a longer wrench.", at: "r", set: { ...BARE, yaw: 0, yawT: 0, pitch: 0, fx: 22, fy: -78, fz: 8, u: -1, v: 1, load: 0, pinion: 0, short: 1, arms: 1 }, frame: box(150, 138), tall: box(130, 190, 8) },
    { say: "First gear is strong but slow. Each pair after it gives up some strength for speed.", at: "bl", set: { ...BARE, yaw: -76, yawT: -47, pitch: 58, fx: 28, fy: 6, fz: 6, count: 1, shift: 1, short: 1, pinion: 0 }, frame: box(262, 180, 0, -4), tall: box(260, 330, -26) },
    { say: "All four pairs are turning, yet the wheel shaft stands still.", size: "l", at: "tl", set: { ...BARE, yaw: -60, yawT: -40, pitch: 46, fx: 14, fy: 4, fz: 4, u: 0, v: 0, short: 1, pinion: 0 }, frame: box(190, 156, 0, -5), tall: box(190, 270), room: [0.2, 0.2, 1.1, 1.05] },
    { say: "The gears on the wheel shaft fit loosely, so they spin around it. To use one, a brass collar slides over the small teeth on its side. Now the gear, the collar and the shaft turn as one.", at: "l", set: { ...BARE, yaw: -66, yawT: -52, pitch: 44, fx: 6, fy: -42, fz: 2, u: -1, v: -1, short: 1, pinion: 0, collar: 1 }, frame: box(148, 122, 6), tall: box(120, 176), room: [0.355, 0, 1.02, 1] },
    { say: "A blue fork moves the collar, and the gear lever moves the fork. Sideways picks a collar. Forward or back slides it to a gear. That is why the lever moves in an H.", at: "tr", set: { yaw: -34, yawT: -34, pitch: 46, fx: -40, fy: 0, fz: 182, shift: 1 }, frame: box(230, 240), tall: box(230, 290), room: [0.02, 0.05, 0.72, 1] },
    { say: "A heavy car needs a strong push to get moving, so it starts in a low gear. But an engine can only spin so fast. High gears let the wheels go faster without the engine having to.", at: "l", set: { yaw: -24, yawT: -24, pitch: 22, fx: 14, fy: -40, fz: 34, shift: 1, lead: 1 }, frame: box(200, 176), tall: box(230, 270), room: [0.36, 0, 1, 1] },
  ],
  play: { say: "Shift up from first to fourth. The engine never changes its pace, but the wheel shaft does. Then try to lock two gears at once.", at: "l", set: { yaw: -48, yawT: -50, pitch: 38, fx: -6, fy: -8, fz: 120, u: -1, v: 1, forks: 1, drop: 0, shift: 0, lead: 1 }, frame: box(290, 372), tall: box(300, 420), room: [0.34, 0.1, 0.97, 0.98], low: { frame: box(290, 412, 0, -20) } },
  handles: [{ key: "u", keys: ["u", "v"], ranges: { u: [-1, 1], v: [-1, 1] }, min: -1, max: 1, label: ["Gear lever, from side to side", "Gear lever, forward and back"], from: 9,
    value: (s) => { const { u, v } = gate(s), i = (u < 0 ? 0 : 2) + (v > 0 ? 0 : 1), [a, b] = CAR.pairs[i]; return Math.abs(v) < 0.75 ? "Out of gear. The wheel shaft stands still" : `In ${["first", "second", "third", "fourth"][i]} gear. The engine turns 10 times while the wheel shaft turns ${((10 * a) / b).toFixed(1)} times`; },
    at: (s, env) => { const w = view(blank, s, env), K = knobAt(s); return w.p([K[0], K[1], K[2] + 10]); },
    drag: (p, s, env) => { const w = view(blank, s, env), o = w.p([PIVOT[0], 0, KZ + 10]), a = w.p([PIVOT[0] + KX, 0, KZ + 10]).map((q, i) => q - o[i]), b = w.p([PIVOT[0], KY, KZ + 10]).map((q, i) => q - o[i]), d = [p[0] - o[0], p[1] - o[1]], k = a[0] * b[1] - a[1] * b[0], x = clamp((d[0] * b[1] - d[1] * b[0]) / k, -1, 1), y = (a[0] * d[1] - a[1] * d[0]) / k, side = phase(Math.abs(y), 0.15, 0.5);
      return { u: lerp(x, x < 0 ? -1 : 1, side), v: Math.sign(y) * phase(Math.abs(y), 0.25, 0.8) }; } }],
  thumb: 0, strip: [1, 3, 6, 7],
  draw,
  notes: {
    answer: "An engine turns fast but pushes weakly. In a low gear, a small gear drives a big one, which makes the wheels slower and stronger, enough to get a heavy car moving. Once the car rolls it needs less push and more speed, so a higher gear lets the wheels turn faster while the engine keeps an easy pace.",
    meet: [
      ["The whine of reverse", "The forward gears have slanted teeth that meet a little at a time and run quietly. In many cars reverse has straight teeth, and you can hear them."],
      ["Bicycles", "The same trade, made with a chain. A big cog at the back climbs hills, a small one is for the flat."],
      ["Wind turbines", "Many run a gearbox the other way around. The blades turn slowly and hard, and the generator needs to spin about a hundred times faster."],
      ["Electric cars", "Most have a single gear. An electric motor pushes hard from a standstill and can spin much faster than a fuel engine."],
    ],
    number: ["3.4×", "In this first gear the shaft to the wheels turns 3.4 times slower than the engine, and 3.4 times as hard."],
    wrong: ["Changing gear pulls one pair of gears apart and pushes another pair together.", "In a modern car that you shift by hand, the pairs for driving forward stay together. A collar slides along the shaft and chooses which one is locked to it."],
    about: { name: "Manual transmission", wiki: "https://en.wikipedia.org/wiki/Manual_transmission" }, see: ["mechanics/gear-ratio", "mechanics/leverage", "wheels/clutch", "wheels/differential"],
  },
};
