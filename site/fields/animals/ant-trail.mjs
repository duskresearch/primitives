// Seen from straight above, 1 unit = 1 mm. The two ways around the stone are the tightest paths past it, worked out from where the stone lies.
// How many ants take each way comes from a small model of the colony: they leave the nest one a second, choose by smell at both ends, lay scent as they walk, and the scent fades.
import { P, TAU, add, along, clamp, gauss, hash, length, lerp, mod, part, perp, polar, range, smooth, spread, through, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ant, mark } from "./parts.mjs";

const NEST = [-122, 0], FOOD = [122, 0], CX = 4, RX = 62, RY = 78, GAP = 10.5, DOWN = 47, PACE = 20;
/** The two ways from nest to crumb around a stone lying at height y: [over it, under it], 90 points each. */
function ways(y) {
  const side = (k) => {
    const hull = []; for (const q of [NEST, ...range(61, (i) => { const a = Math.PI + (i / 60) * Math.PI; return [CX + (RX + GAP) * Math.cos(a), y + k * (RY + GAP) * Math.sin(a)]; }), FOOD]) { while (hull.length > 1) { const [a, b] = hull.slice(-2); if (k * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) > 0) break; hull.pop(); } hull.push(q); }
    const L = length(hull), p = range(90, (i) => { const u = i / 89, q = along(hull, u); return add(q.p, perp(q.dir), 4 * wobble(u * 5 + 1.7 * k, 6 + k) * Math.sin(Math.PI * u) ** 0.5 * -k + (-k) * 2); }).map((p, i) => (i === 0 ? NEST : i === 89 ? FOOD : p)); return { p, L };
  };
  return [side(1), side(-1)];
}
/** The colony's choice after T seconds: the share that go over the stone, and the scent on each way. */
function colony(LA, LB, T) {
  const dA = Math.round(LA / PACE), dB = Math.round(LB / PACE), k = 12, fade = 1 / 220, oA = [], oB = [], rA = [], rB = [], pick = (a, b) => (k + a) ** 2 / ((k + a) ** 2 + (k + b) ** 2); let a0 = 0, b0 = 0, a1 = 0, b1 = 0, was = [0.5, 0, 0], now = was;
  for (let t = 0; t <= Math.ceil(T); t++) {
    const q = pick(a0, b0), inA = (oA[t] = q, oA[t - dA] ?? 0), inB = (oB[t] = 1 - q, oB[t - dB] ?? 0), back = inA + inB, z = pick(a1, b1); rA[t] = back * z; rB[t] = back * (1 - z);
    a0 += q + (rA[t - dA] ?? 0) - a0 * fade; b0 += 1 - q + (rB[t - dB] ?? 0) - b0 * fade; a1 += inA + rA[t] - a1 * fade; b1 += inB + rB[t] - b1 * fade; was = now; now = [q, (a0 + a1) / 2, (b0 + b1) / 2];
  }
  const f = T - Math.floor(T); return f ? now.map((v, i) => lerp(was[i], v, f)) : now;
}
const STORY = ways(DOWN), A0 = STORY[0].L, B0 = STORY[1].L, ANTS = 26, SIZE = 1.25;

export default {
  ask: "How do ants find the shortest way around a stone?",
  live: true, still: 1,
  opening: { y: DOWN, T: 700, busy: 1, scent: 1, scout: 0, race: 0, lone: 0 },
  frame: [-160, -70, 340, 215], tall: [-64, -158, 204, 336],
  title: { set: {}, frame: [-164, -64, 336, 200], tall: [-64, -158, 204, 336], at: "br", room: [0, 0.02, 0.8, 1] },
  beats: [
    { say: "An ant has found a crumb of bread. She carries a piece home and touches her tail to the ground as she goes, leaving a line of scent.", set: { T: 0, busy: 0, scent: 0, scout: 1 }, frame: [52, -54, 100, 60], tall: [-46, 44, 86, 112], at: "bl" },
    { say: "The others smell it and come out. One ant's line is too faint to steer them all, so at the stone about half go each way.", set: { T: 45 }, frame: [-162, -58, 340, 196], tall: [-56, -158, 196, 336], at: "r", room: [0, 0, 0.655, 1] },
    { say: "Follow two ants that leave the crumb together. One is home and on her way out again while the other is still walking.", set: { T: 45, busy: 0, scent: 0, race: 1 }, frame: [-152, -46, 330, 178], tall: [-56, -158, 196, 336], at: "bl", room: [0.12, 0.02, 1, 0.86] },
    { say: "The short way gets fresh scent more often. Where the ways part, most ants take the one that smells stronger.", set: { T: 190 }, frame: [-158, -44, 124, 98], tall: [-46, -152, 100, 128], at: "l" },
    { say: "More scent brings more ants.", size: "l", set: { T: 400 }, frame: [-162, -60, 340, 196], tall: [-56, -158, 196, 336], at: "br", room: [0, 0, 0.74, 0.92] },
    { say: "And more ants leave more scent. The long way is marked less and less, and the scent on it fades until hardly anyone follows it.", set: { T: 620, lone: 1 }, frame: [-42, 74, 112, 70], tall: [72, -48, 88, 116], at: "bl", room: [0, 0, 1, 0.92] },
    { say: "The shorter walk was marked more often, so it smelled stronger, and the whole nest followed its nose.", set: { T: 900 }, frame: [-60, -88, 124, 80], tall: [-64, -62, 92, 126], at: "tl", room: [0, 0, 1, 1] },
  ],
  play: { say: "Drag the stone across the line. The ants start fresh, and settle on the side that is now shorter. Find the spot where they take longest to choose.", set: { T: 520, y: 30 }, frame: [-150, -128, 310, 256], tall: [-134, -158, 268, 336], at: "l" },
  handles: [{ key: "y", min: -50, max: 50, label: "Where the stone lies, in millimeters from the straight line", value: (s) => { const [o, u] = ways(s.y), k = Math.round(100 * colony(o.L, u.L, s.T)[0]); return `One way is ${Math.round(o.L / 10)} centimeters long, the other ${Math.round(u.L / 10)}. ${k} ants in 100 take the first, ${100 - k} the second`; }, from: 8, at: (s, env) => (env?.tall ? [s.y, CX] : [CX, s.y]) }],
  thumb: 0, strip: [1, 2, 3, 7],
  // on a phone the same ground is turned on its diagonal, so the nest is at the top, the crumb at the bottom, and the light still comes from the upper left
  draw(g, s, env) { if (env.tall) g.with({ rot: TAU / 4, scale: [1, -1] }, () => scene(g, s, env)); else scene(g, s, env); },
  notes: {
    answer: "Many kinds of ants leave a line of scent, called a pheromone, as they walk home with food, and others follow it. When two ways lead to the food, ants on the shorter one finish their trips sooner, so it is marked more often and smells stronger. More ants choose it and mark it again. The longer way is left to fade.",
    meet: [
      ["The kitchen line", "Ants crossing a counter are following scent. Wipe the line away with soapy water and they mill about until one finds the way again."],
      ["Delivery routes", "Since the 1990s, planners have let thousands of pretend ants loose on a map in a computer. Their pretend scent settles on short routes for trucks."],
      ["Stuck in a habit", "In a lab test, a shorter bridge was opened after Argentine ants already had a strong trail. Most of them kept to the long one."],
      ["The ant mill", "Army ants cut off from the main column can end up following each other in a circle, round and round, until they die of exhaustion."],
    ],
    number: ["1989", "The year scientists in Brussels [showed this](https://doi.org/10.1007/BF00462870) with Argentine ants and a bridge that had a short branch and a long one.", "Argentine ants choosing between bridge routes"],
    wrong: ["A scout or a queen works out the best route and tells the others.", "No ant has to know the route. Most follow the stronger smell and add a little more."],
    about: { name: "Trail pheromone", wiki: "https://en.wikipedia.org/wiki/Trail_pheromone" }, see: ["animals/flocking", "animals/waggle-dance", "internet/routing"],
  },
};

/** Everything on the ground, from the sand up. */
function scene(g, s, env) {
  const { look } = env, t = env.t ?? 0, W = ways(s.y), [over, under] = W, [share, cA, cB] = colony(over.L, under.L, s.T), most = Math.max(cA, cB, 60);
  ground(g, look, env.tall);
  if (s.scent > 0.01) { scent(g, look, over, (cA / most) ** 0.8 * s.scent, 1); scent(g, look, under, (cB / most) ** 0.8 * s.scent, 2); }
  nest(g, look); crumb(g, look);
  if (s.lone > 0.01) walker(g, look, under, 0.26 + 0.5 * mod(t / 15 + 0.36, 1), 1, { alpha: smooth(s.lone * 2 - 1), i: 5 });
  if (s.scout > 0.01) scout(g, look, over, t, s.scout);
  if (s.race > 0.01) race(g, look, W, t, s.race);
  stone(g, look, s.y);
  // the nest at work: every ant has her own beat, out one way and home the same or the other
  if (s.busy > 0.01) for (let i = 0; i < ANTS; i++) {
    const here = clamp(s.busy * 1.6 * ANTS - i * 1.6 + 0.4) * clamp(s.busy * 9), out = clamp((share - (i * 0.618 % 1)) * 160 + 0.5), home = clamp((share - ((i * 0.618 + 0.37) % 1)) * 160 + 0.5); if (here < 0.01) continue;
    const Lo = out > 0.5 ? A0 : B0, Lh = home > 0.5 ? A0 : B0, rest = 1.5, all = (Lo + Lh) / PACE + rest + 0.8, u = mod(t / all + (i + 0.45 * hash(i, 77)) / ANTS, 1) * all, a = Lo / PACE, b = a + rest, c = b + Lh / PACE; if (u > c) continue;
    const leg = u < b ? (out > 0.5 ? over : under) : home > 0.5 ? over : under, sure = Math.abs((u < b ? out : home) * 2 - 1), k = u < a ? u / a : u < b ? 1 : 1 - (u - b) / (c - b), way = u < b ? 1 : -1, turn = u > a && u < b ? smooth((u - a) / rest) : 0;
    walker(g, look, leg, k, way, { alpha: here * sure, i, turn, load: u > a + rest * 0.6 });
  }
}

/** One ant on a way. k: 0 at the nest, 1 at the crumb. way: 1 out, -1 home. turn: 0 to 1 while she turns around at the crumb. */
function walker(g, look, leg, k, way, { alpha: a = 1, i = 0, turn = 0, load = false, big = 1 } = {}) {
  const q = along(leg.p, clamp(k)), d = k * leg.L, n = perp(q.dir), lane = way * lerp(1, -1, turn) * 3.9 + 1.1 * Math.sin(d * 0.11 + i * 2.1), edge = clamp((d - 9) / 6), rot = Math.atan2(q.dir[1], q.dir[0]) + (way < 0 ? Math.PI : 0) + turn * Math.PI + 0.16 * Math.cos(d * 0.11 + i * 2.1), at = add(q.p, n, lane * clamp(d / 16));
  if (a * edge < 0.01) return at;
  const f = [Math.cos(rot), Math.sin(rot)], z = SIZE * big; g.with({ at: [0.9, 1.3], alpha: 0.28 * a * edge }, () => g.poly([[-2.9, 2, 1.3], [0.7, 1.2, 0.8], [3, 1, 0.9]].map(([c, rx, ry]) => range(12, (j) => { const e = (j / 12) * TAU, u = c + rx * Math.cos(e), v = ry * Math.sin(e); return [at[0] + z * (u * f[0] - v * f[1]), at[1] + z * (u * f[1] + v * f[0])]; })), { fill: look.edge }));
  ant(g, look, { at, size: z, rot, walk: d / 5.4, load: load ? look.bone : undefined, alpha: a * edge, color: shade(look.coal, 0.04) }); return at;
}

/** Scent as the ants leave it: small dabs along a way, as thick as the smell is strong (0 to 1). */
function scent(g, look, leg, strong, seed, from = 0, to = 1) {
  const n = Math.round(leg.L * 3.4), dabs = []; for (let j = 0; j < n; j++) { const u = (j + hash(j, seed + 20)) / n, r = 0.8 * clamp((strong * 1.04 - hash(j, seed)) * 7) * clamp((u - from) * 90) * clamp((to - u) * 90); if (r < 0.06) continue; const q = along(leg.p, u), c = add(add(q.p, perp(q.dir), clamp(gauss(j, seed + 5), -2, 2) * 2.9), q.dir, spread(j, seed) * 0.8), k = hash(j, seed + 9) * 2; dabs.push(range(12, (i) => polar(r * (0.75 + 0.35 * hash(j, seed + 11)), (i / 12) * TAU + k, c))); }
  // the ground is stained where the smell is strong, and the newest dabs lie on top
  if (strong > 0.02) g.line(leg.p.slice(3, -3), { stroke: look.carmine, thick: 12.5, alpha: 0.13 * strong, cap: "round" }).line(leg.p.slice(3, -3), { stroke: look.carmine, thick: 8, alpha: 0.16 * strong, cap: "round" });
  if (dabs.length) g.poly(dabs.filter((_, i) => i % 3), { fill: look.carmine, alpha: 0.9 }).poly(dabs.filter((_, i) => i % 3 === 0), { fill: shade(look.carmine, -0.28), alpha: 0.9 });
}

/** One ant walking home from the crumb with a dab of scent for every few steps. Goes around every seven seconds. */
function scout(g, look, way, t, a) {
  const T = mod(t + 1.9, 7.4), d = T * 13 + 5, fade = a * (1 - smooth(part(T, 6.6, 7.3))) * clamp(T * 3), k = 1 - d / way.L, tail = [];
  for (let e = 9; e < d - 4.5; e += 3.1) { const j = Math.round(e / 3.1), q = along(way.p, 1 - e / way.L), c = add(q.p, perp(q.dir), -3.9 + 1.1 * Math.sin((way.L - e) * 0.11)), fresh = clamp((d - 4.5 - e) / 1.4); tail.push(range(12, (i) => polar(0.72 * fresh * (0.85 + 0.3 * hash(j, 3)), (i / 12) * TAU, c))); }
  if (tail.length) { g.poly(tail, { fill: look.carmine, alpha: fade }); g.poly(tail.map((p) => p.map((q) => P(p[7], q, 0.3))), { fill: mix(look.carmine, look.bone, 0.5), alpha: fade }); }
  walker(g, look, way, k, -1, { alpha: fade, load: true });
}

/** Two ants leave the crumb at the same moment at the same pace, one each way. The first one home turns around and goes out again. */
function race(g, look, [over, under], t, a) {
  const pace = 34, all = under.L / pace + 1.6, T = mod(t + 6.3, all), d = T * pace, fade = a * (1 - smooth(part(T, all - 0.7, all - 0.05))) * clamp(T * 4), home = over.L, again = d - home - 14;
  g.with({ alpha: fade }, () => {
    trail(g, look, over, 1 - Math.min(1, d / over.L), 1, 3.9); if (again > 0) trail(g, look, over, 0, again / over.L, -3.9);
    trail(g, look, under, 1 - Math.min(1, d / under.L), 1, 3.9);
  });
  if (d < home) walker(g, look, over, 1 - d / over.L, -1, { alpha: fade, load: true, big: 1.5 }); else if (again > 0) walker(g, look, over, again / over.L, 1, { alpha: fade, big: 1.5 });
  if (d < under.L) walker(g, look, under, 1 - d / under.L, -1, { alpha: fade, load: true, big: 1.5 });
}
/** The dabs one ant leaves between two places on a way. */
function trail(g, look, leg, from, to, off) { const n = Math.round(leg.L / 4.2), dabs = []; for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, r = 1.15 * clamp((u - from) * n * 0.7) * clamp((to - u) * n * 0.7 + (to >= 1 ? 1 : 0)); if (r > 0.05) { const q = along(leg.p, u); dabs.push(range(10, (i) => polar(r, (i / 10) * TAU, add(q.p, perp(q.dir), -off)))); } } if (dabs.length) g.poly(dabs, { fill: look.carmine }); }

/** Dry ground: grains of sand, and one dry blade of grass. */
function ground(g, look, tall) {
  const [a, b, c, d] = g.view ?? [-400, -300, 400, 300], tone = [shade(look.ground, -0.13), shade(look.ground, 0.22), mix(look.ground, look.tawny, 0.55)], sets = [[], [], []];
  for (let i = 0; i < 1500; i++) { const x = -330 + 660 * hash(i, 31), y = -250 + 520 * hash(i, 32), r = 0.35 + 0.95 * hash(i, 33) ** 3; if (x < a || x > c || y < b || y > d) continue; sets[i % 3].push(range(8, (j) => polar(r * (0.8 + 0.4 * hash(i * 8 + j, 34)), (j / 8) * TAU, [x, y]))); }
  sets.forEach((q, i) => q.length && g.poly(q, { fill: tone[i] }));
  const blade = (p, w) => { g.poly(mark(p.map(([x, y]) => [x + 4, y + 6]), w, 10), { fill: look.shadow, alpha: 0.3 }); g.poly(mark(p, w, 10), { fill: mix(mix(look.honey, look.bone, 0.55), look.river, 0.08), stroke: look.edge, width: 1 }); g.line(through(p, 10), { stroke: shade(look.tawny, -0.1), width: 0.9, alpha: 0.7 }); };
  blade(tall ? [[-206, -92], [-172, -114], [-126, -128], [-70, -132]] : [[-316, -74], [-280, -110], [-232, -132], [-172, -142]], 4);
}

/** The way into the nest: a hole in the middle of the soil the ants have carried up. */
function nest(g, look) {
  g.circle(add(NEST, [3, 4]), 32, { fill: g.radial(add(NEST, [3, 4]), 32, [[0, alpha(look.shadow, 0.5)], [0.6, alpha(look.shadow, 0.32)], [1, alpha(look.shadow, 0)]]) });
  const bits = range(300, (i) => ({ r: 8.5 + 11.5 * Math.min(2.1, Math.abs(gauss(i, 41))) ** 0.85, a: hash(i, 42) * TAU, z: 1.1 + 1.5 * hash(i, 43), i })).sort((p, q) => q.r - p.r);
  for (const { r, a, z, i } of bits) { const q = polar(r, a, NEST), lit = Math.cos(a + 2.4), body = mix(look.tawny, lit > 0 ? look.bone : look.coal, Math.abs(lit) * (lit > 0 ? 0.16 : 0.24) + 0.05 * hash(i, 47)), lump = (k, dx) => through(range(6, (j) => polar(z * k * (0.8 + 0.35 * hash(i * 6 + j, 44)), (j / 6) * TAU + i, [q[0] - dx, q[1] - dx])), 3, true); g.poly(lump(1, 0), { fill: shade(body, -0.3), stroke: look.edge, width: 0.7 }).poly(lump(0.72, z * 0.2), { fill: body }); }
  g.poly(through(range(13, (i) => polar(8.2 + 1.1 * spread(i, 48), (i / 13) * TAU, NEST)), 6, true), { fill: g.radial(add(NEST, [2, 3]), 11, [[0, look.edge], [0.7, look.edge], [1, shade(look.tawny, -0.5)]]), stroke: look.edge, width: 1.2 });
}

/** A crumb of bread with its crust on the far side. */
function crumb(g, look) {
  const c = [FOOD[0] + 27, 2], rim = (k, dx = 0, dy = 0) => through(range(15, (i) => { const a = (i / 15) * TAU; return polar((25 + 4.6 * spread(i, 51)) * k, a, [c[0] + dx, c[1] + dy]); }), 5, true), R = rim(1);
  g.poly(rim(1.02, 6, 8), { fill: look.shadow, alpha: 0.42 }); g.poly(R, { fill: mix(look.bone, look.honey, 0.12), stroke: look.edge, width: 1.5 });
  g.with({ clip: R }, () => {
    g.poly(rim(1, -7, -8), { fill: mix(look.bone, look.honey, 0.02) }); g.poly([[c[0] + 15, -40], [c[0] + 19, -14], [c[0] + 15, 12], [c[0] + 20, 44], [c[0] + 60, 44], [c[0] + 60, -40]], { fill: look.tawny }).line(through([[c[0] + 15, -40], [c[0] + 19, -14], [c[0] + 15, 12], [c[0] + 20, 44]], 8), { stroke: shade(look.tawny, -0.35), width: 1.2 });
    for (let i = 0; i < 26; i++) { const q = [c[0] - 24 + 38 * hash(i, 53), c[1] - 25 + 50 * hash(i, 54)], r = 0.9 + 2.9 * hash(i, 55) ** 2; g.ellipse(q, r * 1.25, r, { fill: mix(look.tawny, look.bone, 0.42) }, i).ellipse(add(q, [r * 0.3, r * 0.35]), r * 0.85, r * 0.65, { fill: mix(look.bone, look.tawny, 0.22) }, i); }
  });
}

/** The stone, smooth and pale, with one white vein. Light from the upper left. */
function stone(g, look, y) {
  const c = [CX, y], body = mix(mix(look.river, look.bone, 0.42), look.tawny, 0.13), rim = (k, dx = 0, dy = 0, m = 0.02) => range(150, (i) => { const a = (i / 150) * TAU, w = 1 + m * Math.sin(2 * a + 0.6) + m * 0.8 * Math.sin(3 * a + 2) - m; return [c[0] + dx + RX * k * w * Math.cos(a), c[1] + dy + RY * k * w * Math.sin(a)]; }), R = rim(1);
  g.poly(rim(1.01, 8, 11), { fill: look.shadow, alpha: 0.34 }); g.poly(rim(1.005, 3, 4), { fill: look.shadow, alpha: 0.5 });
  g.poly(R, { fill: g.radial([c[0] + 10, c[1] + 14], 104, [[0, shade(body, 0.1)], [0.55, body], [0.85, shade(body, -0.22)], [1, shade(body, -0.4)]], [c[0] - 26, c[1] - 34]), stroke: look.edge, width: 1.7 });
  g.with({ clip: R }, () => {
    const v = (d, w) => mark([[c[0] - 80, c[1] + 34 + d], [c[0] - 34, c[1] + 12 + d], [c[0] + 8, c[1] + 16 + d * 0.6], [c[0] + 44, c[1] - 12 + d], [c[0] + 80, c[1] - 20 + d]], (u) => w * (0.7 + 0.4 * Math.sin(u * 11) + 0.2 * Math.sin(u * 23)), 12);
    g.poly(v(0, 3.4), { fill: mix(look.bone, body, 0.15), alpha: 0.9 }).poly(v(9, 0.8), { fill: look.bone, alpha: 0.5 }).poly(v(-46, 0.6), { fill: look.bone, alpha: 0.35 });
    const spots = [[], []]; for (let i = 0; i < 420; i++) { const q = [c[0] + RX * 1.05 * spread(i, 61), c[1] + RY * 1.05 * spread(i, 62)], r = 0.3 + 0.75 * hash(i, 63) ** 2; spots[i % 2].push(range(10, (j) => polar(r, (j / 10) * TAU, q))); } g.poly(spots[0], { fill: shade(body, -0.35), alpha: 0.55 }).poly(spots[1], { fill: look.bone, alpha: 0.5 });
    g.circle([c[0] - 24, c[1] - 34], 46, { fill: g.radial([c[0] - 24, c[1] - 34], 46, [[0, alpha(look.bone, 0.42)], [1, alpha(look.bone, 0)]]) });
  });
}
