import { TAU, add, angle, clamp, dist, lerp, mod, perp, rad, range, solve, sub, turn, unit } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { orbit, planet, sun } from "./parts.mjs";
import { balance, pane, pool, pulls, trail, wires } from "./_slices.mjs";
import { calm } from "./_calm.mjs";

// One invented orbit, as long as Earth's (so a year is 12 months) but stretched to 0.5: the far end is three times as far as the near end.
// The Sun is the origin. Everything is worked out with the near end on the right and then turned to suit the page.
const A = 300, O = orbit({ a: A, e: 0.5 }), KMS = 29.785, LAP = 18, PULLED = 0.175;
const flat = ([x, y]) => [x, -y], slice = (m0, m1, n = 26) => [[0, 0], ...O.pts(m0, m1, n).map(flat)];
// Newton's argument: coast straight for ten days, then one tug toward the Sun, over and over. Every slice has the same area, however hard the tug.
const N = 36, GM = (4 * Math.PI ** 2 * A ** 3) / N ** 2, V0 = (f) => f * Math.sqrt((GM * 1.5) / (A * 0.5)), R0 = A * 0.5;
function walk(tug, f, n = N) { const p = [[R0, 0], [R0 - (0.5 * GM * tug) / R0 ** 2, -V0(f)]]; while (p.length <= n) { const [a, b] = p.slice(-2), k = (GM * tug) / Math.hypot(...b) ** 3; p.push([2 * b[0] - a[0] - b[0] * k, 2 * b[1] - a[1] - b[1] * k]); } return p; }
const around = (p) => { let s = 0; for (let i = 1; i < p.length; i++) { const d = angle([0, 0], p[i - 1]) - angle([0, 0], p[i]); s += mod(d, TAU); } return s; }, F = solve((f) => around(walk(1, f)) - TAU, 0.85, 1.05);
const FULL = [0.01, 0.07, 0.99, 0.82];

const study = {
  ask: "Why does a planet go faster when it is near the Sun?",
  live: true, still: 5.2,
  // ring 1: each month is a piece of track. ring 0: its inner edge has run in to the Sun, and it is a slice.
  opening: { turn: 160, up: 90, m: 0, run: 0, world: 1, big: 20, spots: 0, fan: 12, ring: 1, lift: 0, pull: 0, newton: 0, tug: 0, n: 0, joint: 0, one: 0 },
  frame: [-172, -262, 632, 600], tall: [-272, -195, 544, 660], tallRoom: FULL,
  title: { set: { ring: 0, world: 0 }, at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [-400, -315, 690, 431], tall: [-215, -430, 430, 930] },
  beats: [
    { say: "Here is one planet seen twelve times, a month apart. Near the Sun the gaps are long. Far out they are short. This orbit is more stretched than Earth's or Mercury's, to make the change easy to see.", at: "l", set: { spots: 1, run: 1 } },
    { say: "Draw a line from the Sun to each spot, and every month becomes a slice. Near the Sun it is short and wide. Far out it is long and thin.", at: "l", set: { spots: 1, ring: 0, world: 0 }, frame: [-150, -262, 470, 450], tall: [-265, -190, 530, 650] },
    { say: "Cut out the widest slice and the longest, from one sheet of metal, and hang them on a balance. It stays level, so they have the same area.", at: "r", set: { ring: 0, lift: 1, world: 0 }, frame: [-266, -150, 480, 645], tall: [-278, -150, 496, 690], tallRoom: [0, 0.03, 1, 0.84] },
    { say: "Equal times, equal areas.", size: "l", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { ring: 0, world: 0 }, frame: [-330, -170, 440, 275], tall: [-135, -330, 270, 584] },
    { say: "The Sun does the work. As the planet falls in, the pull points partly forward and speeds it up. As it climbs out, the pull points partly backward and slows it down.", at: "l", set: { turn: 180, pull: 1, newton: 1, n: 0, world: 0 }, frame: [-186, -352, 600, 684], tall: [-280, -230, 560, 690], low: { frame: [-186, -372, 600, 724] } },
    { say: "Without that pull it would coast straight on, the same distance every step. Slices with the same base and the same height have the same area.", at: "bl", set: { turn: 270, up: 180, fan: 0, newton: 1, tug: 0, n: 8, world: 0 }, frame: [-60, -90, 800, 300], tall: [-190, -80, 260, 690] },
    { say: "Now add a tug toward the Sun. It slides the corner along the dashed line, so the slice leans over. Its base and its height stay the same, and so does its area.", at: "r", set: { turn: 270, up: 180, fan: 0, newton: 1, tug: 1, n: 2, joint: 1, world: 0 }, frame: [-60, -46, 290, 250], tall: [-190, -50, 230, 290] },
    { say: "Tug after tug, the line bends into an orbit and no slice changes size. Near the Sun a slice is short, so it has to be wide. The planet must hurry to cross it in time.", at: "l", set: { fan: 0, newton: 1, tug: 1, n: 36, world: 0 }, frame: [-172, -262, 632, 600], tall: [-272, -195, 544, 660], tallRoom: FULL },
  ],
  play: { say: "Drag the planet around. Find its top speed, then the place where it drops to a third of that. The slice behind it never changes size.", at: "l", set: { fan: 0, newton: 1, tug: 1, n: 0, one: 1, world: 1, m: 0.93, big: 23 }, frame: [-172, -296, 632, 650], tall: [-290, -240, 580, 660], tallRoom: [0.01, 0.06, 0.99, 0.78] },
  handles: [{ key: "m", min: 0, max: 2, label: "Trips around the Sun", value: (s) => { const q = O.at(s.m); return `${Math.round(Math.hypot(...q.v) * KMS)} kilometers a second, ${Math.round((q.r / A) * 149.6)} million kilometers from the Sun. The slice is as big as ever`; }, from: 9, at: (s, env) => turn(flat(O.at(s.m).p), -rad(env.tall ? s.up : s.turn)) }],
  buttons: [{ name: "year", label: "Run a year", from: 9, lasts: 14, says: "The planet goes once around, fastest near the Sun, and every slice is the same size" }],
  thumb: 2, strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look, t } = env, px = g.px, spin = -rad(env.tall ? s.up : s.turn), T = (p) => turn(p, spin), all = (pts) => pts.map(T), cell = (m0, m1, k) => ({ pts: all(slice(m0, m1)), r: O.at((m0 + m1) / 2).r, k });
    const going = env.hands && env.since.year < 1e6, u = going ? Math.min(1, env.since.year / 14) : 0, m = going ? s.m + u : s.m + s.run * mod(t / LAP, 1), rim = all(O.pts().map(flat));
    calm(g, look, study, { t, n: 170, seed: 4 });
    // twelve months, as track or as slices
    const fan = s.fan * (1 - s.lift), lay = (cells, ring = 0, dim = 0) => { for (const c of cells) pane(g, look, c.pts, c.r, c.k, { ring, dim }); wires(g, look, cells, ring, dim); };
    if (fan > 0.01) { if (s.ring > 0) pool(g, look, rim, s.ring * clamp(s.fan / 9 - 0.33)); lay(range(12).filter((i) => i < fan && (s.lift <= 0 || i % 6)).map((i) => cell((i - 0.5) / 12, (i + 0.5) / 12, clamp(fan - i))), s.ring); }
    if (s.one > 0) {
      const k = clamp(s.one * 5), at = (i) => s.m + i / 12;
      lay(range(12, (i) => cell(at(i), at(i + 1), k)), 0, 1);
      lay(going ? range(Math.ceil(u * 12 - 1e-6), (i) => cell(at(i), Math.min(at(i + 1), s.m + u), 1)) : [cell(at(-1), at(0), k)]);
    }
    if (s.newton > 0) newton(g, look, T, s, px);
    if (s.run > 0 && s.world > 0) trail(g, look, all(O.pts(m - 1 / 24, m, 30).map(flat)), s.run * s.world);
    const w = space(g, { yaw: 0, pitch: 90 }), lamp = [0, 0, 0], ball = (at, r, k, layer = 2) => { const p = T(flat(O.at(at).p)); planet(w, look, { kind: "venus", at: [...flat(p), 0], r, sun: lamp, alpha: k, layer }); return p; };
    if (s.lift < 1) sun(w, look, { r: 27, alpha: 1 - s.lift, shine: 0.85 });
    if (s.spots > 0) for (let i = 0; i < 12; i++) ball((i + 0.5) / 12, lerp(11, 14, s.ring), s.spots * clamp(fan - i));
    if (s.pull > 0) { pulls(g, look, [1 - PULLED, PULLED].map((at) => { const q = O.at(at); return { p: T(flat(q.p)), v: T(flat(q.v)), r: q.r, falling: at > 0.5 }; }), clamp(s.pull * 4 - 3), px, env.tall); for (const at of [PULLED, 1 - PULLED]) ball(at, 27, clamp(s.pull * 4 - 2)); }
    if (s.world > 0) {
      const p = ball(m, s.big, clamp(s.world * 4 - 1), 3), out = unit(p);
      if (s.one > 0.5) { w.done(); g.label(`${Math.round(Math.hypot(...O.at(m).v) * KMS)} km/s`, [clamp(p[0] + out[0] * 34 * px, env.view[0] + 50 * px, env.view[2] - 64 * px), p[1] + (out[1] < 0 ? -1 : 1) * (s.big + 20 * px)], { size: 20, bold: true, color: look.light, alpha: clamp(s.one * 2 - 1), halo: true }); }
    }
    w.done();
    if (s.lift > 0) balance(g, look, [[0, -1], [6, 1]].map(([i, side]) => ({ side, r: O.at(i / 12).r, pts: slice((i - 0.5) / 12, (i + 0.5) / 12), T })), s.lift, t);
  },
  notes: {
    answer: "The Sun's pull speeds a planet up as it falls closer and slows it down as it climbs away. Because the pull always points at the Sun, a line from the Sun to the planet sweeps the same area every month. Near the Sun that slice is short, so it has to be wide, and the planet covers more path. This is Kepler's second law, published in 1609.",
    meet: [["A shorter winter", "Earth moves fastest in early January. In the northern half of the world, fall and winter together last about a week less than spring and summer."], ["Halley's Comet", "It passes the Sun at about 55 kilometers a second. At the far end of its trip it drifts along at less than 1."], ["Weighing a shape", "In 1599 Galileo cut a curve out of sheet metal and weighed it to find its area. The balance on this page does the same."], ["A spinning skater", "Arms in, she turns faster. It is the same rule: closer to the middle, the sweep needs more speed."]],
    number: ["1 km/s", "How much faster Earth moves in early January, when it is nearest the Sun, than in early July."],
    wrong: ["Planets move at a steady speed.", "Each one speeds up and slows down once on every trip. Mercury goes about half as fast again at its nearest as it does at its farthest."],
    about: { name: "Kepler's laws of planetary motion", wiki: "https://en.wikipedia.org/wiki/Kepler%27s_laws_of_planetary_motion" }, see: ["motion/angular-momentum", "astronomy/eccentricity", "spaceflight/orbit"],
  },
};

export default study;

/** Straight steps and tugs. */
function newton(g, look, T, s, px) {
  const pts = walk(s.tug, F).map(T), n = clamp(s.n, 0, N), k = s.newton, fine = Math.round(clamp(80 / (n + 1), 1, 14)), edge = (a, b) => range(fine + 1, (i) => [lerp(a[0], b[0], i / fine), lerp(a[1], b[1], i / fine)]);
  const cells = range(Math.ceil(n), (i) => ({ pts: [[0, 0], ...edge(pts[i], pts[i + 1])], r: lerp(150, 450, clamp((dist(pts[i], [0, 0]) - 150) / 300)), k: k * clamp(n - i) })), base = pts[0], dir = unit(sub(pts[1], pts[0])), P1 = pts[1], P2 = pts[2], coast = add(P1, sub(P1, pts[0])), j = clamp(s.joint * 3 - 2) * k;
  if (j > 0) g.poly([[0, 0], P1, coast], { fill: look.cream, alpha: 0.1 * j }).line([[0, 0], coast, P1], { stroke: look.cream, width: 1.3, dash: [3, 5], alpha: 0.9 * j });
  for (const c of cells) pane(g, look, c.pts, c.r, c.k); wires(g, look, cells);
  const r = lerp(8.5, 6, clamp((n - 10) / 20)), flatten = clamp(1 - s.tug * 4) * clamp(n - 1) * k; // the height all the straight slices share
  if (flatten > 0) g.line([add(base, dir, -40), add(pts[8], dir, 40)], { stroke: look.cream, width: 1.2, dash: [3, 6], alpha: 0.6 * flatten });
  if (j > 0) {
    const base = Math.hypot(...P1), along = unit(P1), side = perp(along), high = P2[0] * side[0] + P2[1] * side[1], pull = unit(sub(P2, coast)), on = (u, h = 0) => add(add([0, 0], along, base * u), side, h), o = { size: 17, bold: true, alpha: j };
    g.line([on(1), on(1.46)], { stroke: look.cream, width: 1.3, dash: [3, 5], alpha: 0.8 * j }).line([on(0.62, high), on(1.52, high)], { stroke: look.light, width: 1.8, dash: [8, 7], alpha: j });
    g.arrow(on(1.36), on(1.36, high), { stroke: look.cream, width: 1.6, head: 10, both: true, alpha: j }).label("height", add(on(1.36, high * 0.5), along, 26 * px), { ...o, color: look.cream }).label("base", on(0.6, 0.115 * high), { ...o, color: look.edge });
    g.arrow(coast, add(P2, pull, -r - 1), { stroke: look.rust, thick: 2.6, head: 12, alpha: j }).circle(coast, 5 * px, { fill: look.ground, stroke: look.cream, width: 1.6, alpha: j }).label("tug", add(add(coast, pull, dist(P2, coast) * 0.42), side, Math.sign(high) * 26 * px), { ...o, color: shade(look.rust, 0.36), halo: true });
  }
  const w = space(g, { yaw: 0, pitch: 90 }); for (const c of [...cells.map((c, i) => ({ i, k: c.k })), { i: cells.length, k: cells.at(-1)?.k ?? 0 }]) planet(w, look, { kind: "venus", at: [...flat(pts[c.i]), 0], r, sun: [0, 0, 0], alpha: c.k, layer: 1 }); w.done();
}
