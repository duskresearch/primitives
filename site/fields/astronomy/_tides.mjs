// The harbor for tides. It stands on the rim of the globe, so one drawing holds from the boat to the whole Earth. Rock ends at 100, and one unit is about 30 cm of quay.
import { P, clamp, hash, lerp, phase, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade, watcher } from "./parts.mjs";

const BEND = 1 / 112, WALL = 12, TOP = 30;
/** A place x along the harbor and v above the rock, with the harbor at the top of the globe. */
export const Q = (x, v) => [(100 + v) * Math.sin(x * BEND), -(100 + v) * Math.cos(x * BEND)];
const BED = [[-74, -2], [-52, 1], [-34, 4.4], [-18, 8.6], [-6, 11.4], [6, 13], [WALL, 13.8]];
export const bed = (x) => { let i = 0; while (i < BED.length - 2 && x > BED[i + 1][0]) i++; return lerp(BED[i][1], BED[i + 1][1], clamp((x - BED[i][0]) / (BED[i + 1][0] - BED[i][0]))) + 0.12 * Math.sin(x * 1.9) + 0.2 * Math.sin(x * 0.53); };
const rigid = (g, x, v, tilt, fn) => g.with({ at: Q(x, v), rot: x * BEND + tilt }, fn);

/** Where the boat is when the water stands `v` above the rock. It floats until its keel meets the mud. */
export function boatAt(v, t, rock = 1) {
  const x = -2.5, draft = 2.3, ground = bed(x) + 0.25, afloat = v - draft, k = phase(afloat - ground, -0.6, 1.6);
  return { x, v: Math.max(ground, afloat) + 0.16 * k * rock * Math.sin(t * 1.3), tilt: lerp(-0.15, 0.022 * rock * Math.sin(t * 0.9 + 1), k) };
}
function boat(g, look, b) {
  rigid(g, b.x, b.v, b.tilt, () => {
    const E = { stroke: look.edge, thick: 0.22 }, red = look.rust, sheer = (k, n = 22) => range(n + 1, (i) => { const u = i / n, x = lerp(-9.4, 7.6, u), low = [lerp(-6.4, 6.6, u), 0], y = -(4.3 + 2.5 * (1 - u) ** 2.4 * 1.05 + 0.9 * u ** 3); return P(low, [x, y], k); });
    const top = sheer(1), hull = [...top, [7.2, -1.2], [6.4, 0], ...sheer(0).reverse(), [-7.6, -2.2], [-8.8, -5]];
    g.line([[-9.2, -6.6], [-1.6, -19.4]], { stroke: look.moon, thick: 0.1, alpha: 0.8 }).line([[7.4, -5.2], [-1.6, -19.4]], { stroke: look.moon, thick: 0.1, alpha: 0.8 });
    g.poly([[-1.95, -4], [-1.8, -20], [-1.4, -20], [-1.2, -4]], { fill: shade(look.brass, -0.1), ...E }); // mast
    g.poly(through([[-1.2, -9.2], [2, -10], [6, -9.7], [9, -8.9], [9.1, -8.2], [5, -8.2], [1, -8], [-1.2, -8.2]], 5, true), { fill: mix(look.cream, look.moon, 0.4), ...E }); // the sail, rolled up along its spar
    g.line(range(6, (i) => [[0.6 + i * 1.5, -9.9], [0.2 + i * 1.5, -8.1]]), { stroke: look.edge, thick: 0.13, alpha: 0.6 }).line([[-1.2, -7.9], [9.8, -8.1]], { stroke: shade(look.brass, -0.1), thick: 0.42 });
    g.poly([[1.6, -4], [1.4, -7.6], [5.4, -7.6], [5.9, -4]], { fill: shade(look.cream, -0.1), ...E }).poly([[1, -7.5], [1.2, -8.1], [5.8, -8.1], [6, -7.5]], { fill: shade(look.brass, -0.25), ...E }).rect(2.1, -6.9, 1.2, 1.4, { fill: look.light, ...E }).rect(3.8, -6.9, 1.2, 1.4, { fill: look.light, ...E });
    g.poly([[6.6, -4], [8.3, -3.6], [8.4, -0.6], [7.6, 0.2], [6, 0.2]], { fill: shade(look.brass, -0.4), ...E });
    g.poly(hull, { fill: g.linear([0, -6.5], [0, 0.4], [[0, shade(red, 0.22)], [0.5, red], [1, shade(red, -0.42)]]), ...E });
    for (const k of [0.36, 0.58, 0.8]) g.line(sheer(k).slice(2, -1), { stroke: shade(red, -0.5), thick: 0.13, alpha: 0.7 });
    g.line(top, { stroke: look.edge, thick: 0.95 }).line(top, { stroke: look.cream, thick: 0.6 });
    g.glow([-1.6, -20.6], 4, look.light, 0.5).circle([-1.6, -20.6], 0.5, { fill: look.light });
  });
}
/** Everything that the water covers: weed on the wall, the mooring rope, the boat and a buoy. `sea(x)` is the height of the water. */
export function wet(g, look, sea, t, rock) {
  const weed = mix(look.land, look.edge, 0.5);
  for (let i = 0; i < 44; i++) { const v = lerp(14, 25.6, hash(i, 402)), l = 0.7 + 1.5 * hash(i, 403); g.line([Q(WALL, v), Q(WALL - 0.35 - 0.4 * hash(i, 404), v - l * 0.5), Q(WALL - 0.15, v - l)], { stroke: i % 3 ? weed : mix(look.land, look.edge, 0.3), thick: 0.42 }); }
  const b = boatAt(sea(-2.5), t, rock), c = b.x * BEND + b.tilt, o = Q(b.x, b.v), stern = [o[0] + 7.2 * Math.cos(c) + 5 * Math.sin(c), o[1] + 7.2 * Math.sin(c) - 5 * Math.cos(c)], post = Q(13.7, TOP + 1.2), d = Math.hypot(stern[0] - post[0], stern[1] - post[1]), sag = Math.sqrt(Math.max(0.2, (3 / 8) * d * (19.2 - d) * 0.5));
  for (const [x, v0] of [[-37, 0]]) { const v = Math.max(sea(x), bed(x) + 1.2) + 0.12 * rock * Math.sin(t * 1.1 + 2); g.line([Q(x, v), Q(x + 1.5, lerp(bed(x), v, 0.4)), Q(x + 2.4, bed(x) + v0)], { stroke: look.moon, thick: 0.18, alpha: 0.6 }); rigid(g, x, v, 0.07 * rock * Math.sin(t * 0.8), () => g.line([[0, 0], [0, -3.6]], { stroke: look.edge, thick: 0.5 }).circle([0, -0.3], 1.45, { fill: g.radial([0, -0.3], 1.5, [[0, shade(look.brass, 0.4)], [1, shade(look.brass, -0.25)]], [-0.5, -0.8]), stroke: look.edge, thick: 0.2 }).circle([0, -3.8], 0.5, { fill: look.light })); }
  boat(g, look, b);
  g.cord(range(25, (i) => { const u = i / 24, q = P(post, stern, u); return [q[0], q[1] + 4 * sag * u * (1 - u) * 0.8]; }), 0.34, mix(look.brass, look.cream, 0.4), { outline: 0.5, light: 0 });
}
/** The island: mud, quay, house and lighthouse. All of it stays put. */
export function dry(g, look, moonAt, detail) {
  const mud = mix(look.brass, look.edge, 0.56), stone = mix(look.moon, look.ground, 0.42), line = { stroke: look.edge, thick: 0.2 }, rock = mix(look.brass, look.edge, 0.76), sink = (x0, x1, v) => g.poly([...range(9, (i) => Q(lerp(x0 - 0.5, x1 + 0.5, i / 8), -2)), ...range(9, (i) => Q(lerp(x1 + 0.5, x0 - 0.5, i / 8), v))], { fill: g.radial([0, 0], 100 + v, [[0, rock], [100 / (100 + v), rock], [1, alpha(rock, 0)]]) }), xs = range(87, (i) => lerp(-74, WALL, i / 86)), top = xs.map((x) => Q(x, bed(x)));
  g.poly([...top, Q(WALL, -2), ...range(12, (i) => Q(lerp(WALL, -74, i / 11), -3))], { fill: g.radial([0, 0], 116, [[0.8, mix(look.brass, look.edge, 0.8)], [0.94, shade(mud, -0.2)], [1, mud]]) });
  if (detail > 0) for (let i = 0; i < 90; i++) { const x = lerp(-70, 11, hash(i, 411)), v = bed(x) - 0.7 - 7 * hash(i, 412) ** 1.6; g.line([Q(x, v), Q(x + 0.7 + 1.6 * hash(i, 413), v + 0.15)], { stroke: i % 3 ? look.edge : look.brass, thick: 0.16, alpha: 0.5 * detail }); }
  g.line(top, { stroke: mix(look.brass, look.cream, 0.35), thick: 0.34 });
  // the back of the island
  const back = through([Q(40, TOP), Q(47, 28.6), Q(53, 20), Q(59, 8), Q(68, -1)], 6);
  g.poly([Q(38, TOP), ...back, Q(60, -1), Q(50, -1), Q(38, -1)], { fill: g.linear(Q(44, TOP), Q(56, 0), [[0, mix(look.land, look.edge, 0.45)], [1, mix(look.land, look.edge, 0.76)]]) }).line(back, line);
  g.with({ clip: [...back, Q(66, -2), Q(50, -2), Q(38, -2)] }, () => sink(39, 69, 9));
  // the quay, cut through so its courses of stone show
  g.poly([Q(WALL, -1), Q(WALL, TOP), ...range(9, (i) => Q(lerp(WALL, 40, i / 8), TOP)), Q(40, -1)], { fill: g.linear(Q(WALL, 20), Q(40, 20), [[0, shade(stone, 0.12)], [0.35, stone], [1, shade(stone, -0.35)]]) }).line([[Q(WALL, 0), Q(WALL, TOP)], [Q(40, 0), Q(40, TOP)]], line);
  const rows = range(10, (i) => TOP - 2.2 - i * 2.8); g.line(rows.map((v) => range(8, (i) => Q(lerp(WALL, 40, i / 7), v))), line).line(rows.flatMap((v, r) => range(7, (i) => { const x = WALL + 1.4 + ((r % 2) * 2.1 + i * 4.2 + 1.1 * hash(r * 9 + i, 415)); return x < 40 ? [Q(x, v), Q(x, v - 2.8)] : null; }).filter(Boolean)), line);
  for (let i = 0; i < 26; i++) { const r = Math.floor(hash(i, 416) * 8), x = lerp(14, 38, hash(i, 417)); g.line([Q(x, rows[r] - 0.6), Q(x + 1 + 1.2 * hash(i, 418), rows[r] - 0.7)], { stroke: shade(stone, 0.35), thick: 0.14, alpha: 0.5 }); }
  sink(WALL, 40, 13);
  g.poly([Q(WALL - 0.7, TOP), ...range(9, (i) => Q(lerp(WALL - 0.7, 40.4, i / 8), TOP + 0.9)), Q(40.4, TOP), ...range(9, (i) => Q(lerp(40.4, WALL - 0.7, i / 8), TOP - 0.1))], { fill: shade(look.moon, 0.02), ...line });
  // the tide staff, painted on the quay: one mark every 20 cm and a number for every meter
  if (detail > 0) { const M = 1 / 0.3, face = (x, v) => Q(WALL + x, 14 + v * M); g.with({ alpha: detail }, () => { g.poly([face(0.9, 0), face(0.9, 4.6), face(3.3, 4.6), face(3.3, 0)], { fill: shade(look.cream, -0.12), stroke: look.edge, thick: 0.2 }); for (let i = 1; i < 23; i++) g.line([face(0.9, i / 5), face(i % 5 ? 1.55 : 3.3, i / 5)], { stroke: look.edge, thick: i % 5 ? 0.2 : 0.26, cap: "butt" }); for (let i = 0; i < 5; i++) g.type(String(i), face(2.45, i + 0.3), 2.3, { fill: look.edge, weight: 600, rot: (WALL + 2.4) * BEND }); }); }
  // ladder and mooring post
  g.line([[Q(WALL - 0.7, TOP), Q(WALL - 0.7, 15.5)], ...range(9, (i) => [Q(WALL - 1.25, 16.4 + i * 1.6), Q(WALL, 16.4 + i * 1.6)])], { stroke: look.edge, thick: 0.52, cap: "butt" }).line([[Q(WALL - 0.7, TOP), Q(WALL - 0.7, 15.5)], ...range(9, (i) => [Q(WALL - 1.2, 16.4 + i * 1.6), Q(WALL, 16.4 + i * 1.6)])], { stroke: look.brass, thick: 0.26, cap: "butt" });
  rigid(g, 13.7, TOP + 0.9, 0, () => g.poly([[-0.5, 0], [-0.4, -1.5], [-0.8, -1.7], [-0.8, -2.2], [0.8, -2.2], [0.8, -1.7], [0.4, -1.5], [0.5, 0]], { fill: shade(look.brass, -0.3), stroke: look.edge, thick: 0.18 }));
  // house
  rigid(g, 24, TOP + 0.9, 0, () => { const E = { stroke: look.edge, thick: 0.22 }; g.rect(-3.4, -6, 6.8, 6, { fill: g.linear([-3.4, 0], [3.4, 0], [[0, shade(look.cream, -0.12)], [1, shade(look.cream, -0.45)]]), ...E }).rect(1, -11.2, 1.2, 3, { fill: shade(look.brass, -0.4), ...E }).poly([[-4.2, -5.7], [-2.6, -9.8], [2.6, -9.8], [4.2, -5.7]], { fill: mix(look.brass, look.edge, 0.42), ...E }).rect(-2.3, -4.2, 1.5, 1.8, { fill: look.light, ...E }).rect(0.7, -3.9, 1.5, 3.9, { fill: shade(look.brass, -0.45), ...E }); g.glow([-1.5, -3.3], 4, look.light, 0.35); });
  // lighthouse
  rigid(g, 34, TOP + 0.9, 0, () => { const E = { stroke: look.edge, thick: 0.24 }, side = (y) => lerp(3, 1.75, -y / 21); g.poly([[-3, 0], [-1.75, -21], [1.75, -21], [3, 0]], { fill: g.linear([-3, 0], [3, 0], [[0, look.cream], [0.45, shade(look.cream, -0.12)], [1, shade(look.cream, -0.52)]]), ...E }); for (const [a, b] of [[-5, -9.4], [-14, -18]]) g.poly([[-side(a), a], [-side(b), b], [side(b), b], [side(a), a]], { fill: g.linear([-3, 0], [3, 0], [[0, mix(look.sea, look.ground, 0.15)], [1, mix(look.sea, look.ground, 0.72)]]), ...E }); g.rect(-0.45, -12.6, 0.9, 1.7, { fill: look.light, ...E }).rect(-2.6, -21.7, 5.2, 0.9, { fill: shade(look.brass, -0.2), ...E }).rect(-1.4, -24.6, 2.8, 2.9, { fill: look.light, ...E }).line([[-0.4, -24.6], [-0.4, -21.7]], line).line([[0.5, -24.6], [0.5, -21.7]], line).poly([[-1.8, -24.5], [0, -26.8], [1.8, -24.5]], { fill: shade(look.brass, -0.3), ...E }); g.glow([0, -23.2], 9, look.light, 0.55); });
  watcher(g, look, Q(17.2, TOP + 0.9), 5.6, moonAt, { color: shade(look.edge, -0.3), rim: mix(look.cream, look.sea, 0.25), point: 1 });
}
/** Lines that water would follow if the leftover pull were all it felt. Each keeps (distance out)² times (distance along) the same, which is exact for a far Moon. `u` points to the Moon. */
export function currents(g, look, u, a, t) {
  const n = [-u[1], u[0]], O = Array(12).fill(0).map((_, i) => 70 + i * 21);
  g.with({ alpha: a }, () => { for (const [i, r] of O.entries()) for (const s of [-1, 1]) for (const q of [-1, 1]) {
    const c = 2 * (r / Math.sqrt(3)) ** 3, x0 = c / 420 ** 2, pts = range(61, (k) => { const x = x0 * (430 / x0) ** (k / 60), y = Math.sqrt(c / x); return [u[0] * x * s + n[0] * y * q, u[1] * x * s + n[1] * y * q]; });
    g.line(pts, { stroke: mix(look.sea, look.cream, 0.35), width: 0.9, alpha: 0.5 }).line(pts, { stroke: look.cream, width: 1.5, dash: [16, 150], dashAt: -(t * 26 + 166 * hash(i * 4 + s + 2 * q, 421)), alpha: 0.85 });
  } });
}
