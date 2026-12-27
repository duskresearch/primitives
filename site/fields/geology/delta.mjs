// A river mouth from straight above, which tips back and opens along the river. x runs out to sea, y is north (up the page), depth goes down.
// Each path the river takes is a small tree of channels. Land grows along the channels that carry water, and T counts the paths so far.
// The falling grains are worked out from two numbers each: how fast the spreading river still moves, and how fast that grain sinks.
import { clamp, hash, lerp, noise2, part, range, smooth, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { grain, push, river, strata } from "./parts.mjs";

const RAD = Math.PI / 180, PATHS = [[0, 318], [-46, 318], [41, 336], [-82, 262], [76, 276], [-23, 372], [19, 378]], LAST = 6;
/** One path of the river: a trunk and the arms that leave it. Every point is at a share u of the full length, so a path can grow. */
const TREES = PATHS.map(([, r], k) => {
  const trunk = (u) => [u * r, k ? 15 * Math.sin(u * 8 + k * 2) * u * (1 - u) * 2.6 : 0], arms = [{ a: 0, b: 1, w0: 15, w1: 8, land: 1, p: trunk }];
  [[0.36, 31, 0.9], [0.52, -30, 0.95], [0.68, 24, 0.98], [0.8, -21, 1]].forEach(([a, turn, b], i) => { const flip = k % 2 ? -1 : 1, o = trunk(a), d = (turn + 5 * spread(k * 9 + i, 2)) * flip * RAD, len = (b - a) * r * 1.06, bow = (6 + 7 * hash(k * 9 + i, 4)) * Math.sign(spread(k * 9 + i, 3)); arms.push({ a, b, w0: 7.5 - i, w1: 4, land: 0.8, p: (u) => { const v = (u - a) / (b - a), s = Math.sin(v * Math.PI) * bow; return [o[0] + Math.cos(d) * len * v - Math.sin(d) * s, o[1] + Math.sin(d) * len * v + Math.cos(d) * s]; } }); });
  return arms;
});
const RINGS = TREES.map((arms, k) => arms.map((m, i) => range(i ? 13 : 20, (j) => lerp(m.a, m.b, (j + 0.6) / (i ? 13 : 20)))));
const MARKS = TREES.map((arms, k) => arms.flatMap((m, i) => range(i ? 13 : 24, (j) => { const id = k * 400 + i * 50 + j; return { m, u: lerp(m.a, m.b, hash(id, 1) * 0.96), off: (hash(id, 2) < 0.5 ? -1 : 1) * (0.32 + 0.52 * hash(id, 3)), pond: hash(id, 4) < 0.3, r: 1.6 + 3.2 * hash(id, 5) ** 2, id }; })));
const wideAt = (m, u, g) => (25 + 20 * u) * m.land * Math.sqrt(clamp((g - u) / 0.2 + 0.06));

// the old sea floor, and the face of the growing pile when the shore has reached X
const BED = 13, floor = (x) => BED + 76 * smooth(clamp((x + 18) / 118)) + 0.11 * Math.max(0, x);
const face = (x, X) => { const d = x - X; return Math.min(floor(x) - (X / 318) * 13 * Math.exp(-Math.max(0, d - 90) / 150) * smooth(clamp((x + 10) / 90)), d < 0 ? BED : BED + 132 * (1 - Math.exp(-((d / 88) ** 1.45)))); };
const X0 = 112, FLOW = 27;
/** Sinking speeds, in depth units a second. On this scale sand really sinks a few hundred times faster than fine mud, so most mud leaves the picture. */
const KINDS = [["sand", 13, 10, 2.6], ["sand", 18, 9, 3.1], ["sand", 9, 9, 2.1], ["silt", 4.2, 14, 1.7], ["silt", 2.4, 14, 1.4], ["mud", 0.7, 60, 1.15], ["mud", 0.25, 60, 1]].map(([name, sinks, n, r]) => {
  const P = []; let x = X0 - 250, z = 0; for (let i = 0; i < 1000; i++) { P.push([x, z]); const d = Math.max(0, x - X0); x += (FLOW / (1 + d / 30)) * 0.1; if (d > 0) z += sinks * 0.1 * (1 - Math.exp(-d / 14)); if (z > 200 || x > X0 + 330) break; }
  return { name, n, r, P };
});

const sea = "sea";
export default {
  ask: "Rivers wear the land away. So why do so many build new land where they meet the sea?",
  live: true, still: 3.4,
  opening: { T: 7, pitch: 90, cut: 0, grains: 0, pace: 0, mud: 0, aim: 19, reach: 378, sink: 0 },
  frame: [-150, -330, 900, 660], tall: [-30, -350, 470, 720],
  title: { flood: sea, frame: [-60, -350, 640, 700], tall: [10, -350, 400, 640], at: "br", room: [0, 0, 0.72, 1], tallRoom: [0, 0.06, 1, 0.78] },
  beats: [
    { say: "A river carries sand and mud down from the hills. At its mouth it runs out into the sea.", flood: sea, set: { T: 0 }, frame: [-250, -120, 330, 240], tall: [-130, -170, 230, 330], at: "r" },
    { say: "Cut it open along the river. Between its banks the water runs fast enough to keep the sand moving. In the open sea it fans out and slows down.", flood: sea, set: { T: 0.352, pitch: 24, cut: 1, grains: 1, pace: 1 }, frame: [-40, -30, 330, 165], tall: [32, -50, 165, 230], at: "tr", room: [0, 0.3, 1, 1.04], tallRoom: [0, 0.27, 1, 1] },
    { say: "Slow water can't hold sand up.", size: "l", flood: sea, set: { T: 0.352, pitch: 17, cut: 1, grains: 1 }, frame: [88, -8, 168, 96], tall: [98, -16, 104, 160], at: "tr", room: [0, 0.3, 1, 1.02], tallRoom: [0, 0.27, 1, 1] },
    { say: "The sand drops first, close to the mouth. Mud sinks hundreds of times more slowly, so most of it drifts far out before it settles.", flood: sea, set: { T: 0.352, pitch: 20, cut: 1, grains: 1, mud: 1 }, frame: [112, -10, 300, 142], tall: [104, -20, 146, 205], at: "tr", room: [0, 0.3, 1, 1.02], tallRoom: [0, 0.27, 1, 1] },
    { say: "Layer lands on layer, and the slope moves out to sea. Floods add mud on top until plants can grow. The river now runs across land it built, called a delta. In life the slope is far gentler.", flood: sea, set: { T: 1, pitch: 36, cut: 1, grains: 1 }, frame: [-60, -95, 540, 225], tall: [210, -100, 176, 270], at: "tr", room: [0, 0.2, 1, 1.02], tallRoom: [0, 0.27, 1, 1] },
    { say: "Now its way to the sea is long and almost flat, and sand clogs the channel. In a flood the river breaks through its bank and takes a shorter way down.", flood: sea, set: { T: 1.6 }, frame: [-70, -98, 350, 272], tall: [-30, -100, 240, 330], at: "tr", room: [0, 0.31, 0.92, 1.03], tallRoom: [0, 0.27, 1, 1] },
    { say: "That path grows long and clogs as well, so the river breaks out again. Each time it leaves an old channel behind and starts a new tongue of land.", flood: sea, set: { T: 2.72 }, frame: [-70, -262, 470, 480], tall: [-20, -280, 370, 560], at: "r", room: [0, 0, 0.7, 1] },
    { say: "Tongue beside tongue, they fill out a fan. The sea stops the river, the river drops its load, and the load keeps getting in the river's way.", flood: sea, set: { T: 7 }, frame: [-60, -335, 560, 670], tall: [10, -350, 400, 640], at: "r", room: [0, 0, 0.7, 1] },
  ],
  play: { say: "Drag the river's mouth and try to keep the whole fan above water. Where no new mud arrives, the land sinks, and only thin islands of sand are left.", flood: sea, set: { T: 7, sink: 1, reach: 385, aim: -30 }, frame: [-60, -385, 600, 745], tall: [0, -385, 440, 715], at: "r", room: [0, 0, 0.7, 1] },
  handles: [{ keys: ["aim", "reach"], key: "aim", min: -55, max: 55, ranges: [[-55, 55], [240, 385]], label: ["Which way the river's mouth points, in degrees", "How far the river reaches into the sea"], value: (s) => { const a = Math.round(s.aim), far = Math.round((100 * (s.reach - 240)) / 145), aim = `The river's mouth points ${a ? `${Math.abs(a)} degrees ${a > 0 ? "up the coast" : "down the coast"}` : "straight out to sea"}. The land ${a > 6 ? "below" : a < -6 ? "above" : "on both sides of"} it is sinking`; return [aim, `The mouth lies ${far < 4 ? "close to the old shore" : `${far} percent of the way out`}. ${aim}`]; }, from: 9, at: (s) => [s.reach * Math.cos(s.aim * RAD), -s.reach * Math.sin(s.aim * RAD)], drag: (p) => ({ aim: Math.atan2(-p[1], Math.max(1, p[0])) / RAD, reach: Math.hypot(p[0], p[1]) }) }],
  strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look } = env, sn = Math.sin(s.pitch * RAD), cs = Math.cos(s.pitch * RAD), [x0, y0, x1, y1] = env.view, M = shape(look, s);
    g.flood(look.sea); const far = [[x0 - 9, y0 - 9], [x1 + 9, y0 - 9], [x1 + 9, 0], [x0 - 9, 0]], drop = (y1 + 60) * smooth(s.cut) * 1.02;
    if (s.cut < 0.002) return map(g, look, env, s, M);
    g.with({ clip: far }, () => g.with({ scale: [1, sn] }, () => map(g, look, env, s, M)));
    if (cs > 0.01) cutaway(g, look, env, s, cs);
    if (s.cut < 0.999) g.with({ at: [0, drop] }, () => g.with({ clip: [[x0 - 9, 0], [x1 + 9, 0], [x1 + 9, y1 + 9], [x0 - 9, y1 + 9]] }, () => { g.rect(x0 - 9, 0, x1 - x0 + 18, y1 + 9, { fill: look.sea }); g.with({ scale: [1, sn] }, () => map(g, look, env, s, M)); g.line([[x0 - 9, 0], [x1 + 9, 0]], { stroke: look.edge, width: 1.6 }); }));
  },
  notes: {
    answer: "A river can carry sand and mud only while it moves. At the sea its water fans out and slows, so the load sinks. If waves and tides leave it there, the pile reaches the surface and becomes land. The river then clogs its own path, breaks out a shorter way and starts again. The strips of land add up to a fan, called a delta.",
    meet: [
      ["The Greek letter", "The Nile's delta is a triangle, like the capital letter delta, Δ. The ancient Greeks named it after the letter, and every other delta after it."],
      ["New Orleans", "The city stands on land the Mississippi built within the last few thousand years. The river has changed its main path to the sea several times since then."],
      ["Mars", "In 2021 the rover Perseverance landed beside a dried-up delta. It shows that a river once ran into a lake there."],
      ["Behind a dam", "Much of a river's sand and mud settles in the still water behind a dam and never reaches the coast. Dams on the Nile set waves wearing back the edge of its delta about a century ago, and the Aswan High Dam, finished in 1970, made it much worse."],
    ],
    number: ["7,000", "Years, roughly the age of most of the big deltas we see today. Rivers could start building them once the sea stopped rising fast after the last ice age."],
    wrong: ["Once a delta is built, it stays.", "Its mud packs down and sinks a little every year. Without fresh mud from the river, the sea comes back over it."],
    about: { name: "River delta", wiki: "https://en.wikipedia.org/wiki/River_delta" }, see: ["geology/meander", "geology/glacier", "objects/snow-globe", "plants/branching"],
  },
};

/** Which paths are there, how far each has grown, and the outline of all the land, as circles strung along the channels. */
function shape(look, s) {
  const lobes = PATHS.map(([deg, r], k) => {
    const grown = smooth(part(s.T, k, k + 1)) * 0.35 + part(s.T, k, k + 1) * 0.65, last = k === LAST, aim = last ? s.aim : deg, gone = last ? 0 : s.sink * smooth(clamp((Math.abs(deg - s.aim) - 12) / 62)), size = (last ? s.reach / r : 1) * (1 - 0.36 * gone), a = -aim * RAD, c = Math.cos(a) * size, d = Math.sin(a) * size;
    const fresh = last ? 1 : 1 - smooth(part(s.T, k + 1.05, k + 1.6)); // 1 while the river uses this path
    return { k, grown, gone, size, fresh, aim, r, at: ([x, y]) => [x * c - y * d, x * d + y * c] };
  }).filter((l) => l.grown > 0.004);
  const rings = lobes.flatMap((l) => TREES[l.k].flatMap((m, i) => RINGS[l.k][i].filter((u) => u < l.grown).map((u) => { const c = l.at(m.p(u)), R = wideAt(m, u, l.grown) * (0.72 + 0.28 * l.size) * (1 - 0.3 * l.gone); return { c, w: range(26, (e) => { const t = (e / 26) * TAU, x = Math.cos(t), y = Math.sin(t); const a = c[0] + x * R, b = c[1] + y * R; return [x, y, R + 6 * noise2(a / 21, b / 21, 6) + 2.6 * noise2(a / 8, b / 8, 7)]; }) }; })));
  if (s.T > 0) { const c = [-10, 0], R = 42 * smooth(clamp(s.T * 2.5)); rings.push({ c, w: range(26, (e) => { const t = (e / 26) * TAU, x = Math.cos(t), y = Math.sin(t); return [x, y, R + 4 * noise2(x * 2, y * 2, 6)]; }) }); } // the corner they all start from
  return { lobes, rings, land: (d) => rings.map(({ c, w }) => w.map(([x, y, r]) => [c[0] + x * Math.max(0.1, r + d), c[1] + y * Math.max(0.1, r + d)])) };
}
const coast = (y) => -16 - 0.1 * Math.abs(y) + 9 * noise2(y / 42, 1, 3) * smooth(clamp(Math.abs(y) / 40)) + 4 * noise2(y / 13, 2, 3) * smooth(clamp(Math.abs(y) / 40)) - 17 * Math.exp(-((y / 13) ** 2)), COAST = [...range(60, (i) => -990 + i * 12.8), ...range(290, (i) => -222 + i * 1.536), ...range(60, (i) => 235 + i * 12.8)].map((y) => [coast(y), y]);
const shore = (d) => [...COAST.map(([x, y]) => [x + d, y]), [-1600, 990], [-1600, -990]];
const LAKES = [[-96, 46, 22, 2.4], [-215, -78, 27, -0.5], [-330, 120, 25, 1.9]]; // old bends of the river, cut off and left as lakes
const inY = (x) => smooth(clamp((-x - 150) / 200)) * (46 * Math.sin(x / 78) + 18 * Math.sin(x / 41 + 1)), INLAND = range(80, (i) => { const x = lerp(-1100, -13, i / 79); return [x, inY(x)]; });
const WOODS = range(190, (i) => { const c = Math.floor(i / 9), y = -420 + 840 * hash(c, 41), x = coast(y) - 34 - 380 * hash(c, 42), p = [x + 25 * spread(i, 43), y + 20 * spread(i, 44)]; return [...p, 4 + 4 * hash(i, 45)]; }).filter(([x, y]) => x < coast(y) - 16 && INLAND.every((p) => Math.hypot(p[0] - x, p[1] - y) > 27) && LAKES.every(([a, b, r]) => Math.abs(Math.hypot(a - x, (b - y) / 0.86) - r) > 17) && Math.abs(y) > 24).sort((a, b) => a[1] - b[1]);
const blob = (c, rx, ry, n = 9) => range(n, (e) => [c[0] + rx * Math.cos((e / n) * TAU), c[1] + ry * Math.sin((e / n) * TAU)]);

/** Everything seen from above. */
function map(g, look, env, s, M) {
  const { lobes, land } = M, t = env.t, green = mix(look.moss, look.basalt, 0.08), sand = mix(look.ochre, look.cream, 0.62), tips = lobes.filter((l) => l.fresh > 0.02).flatMap((l) => TREES[l.k].filter((m) => l.grown > m.a + 0.03).map((m, i) => ({ c: l.at(m.p(Math.min(l.grown, m.b))), r: (i ? 44 : 88) * clamp((l.grown - m.a) * 6) * l.fresh, i })));
  for (const l of lobes.filter((e) => e.gone > 0.02).sort((a, b) => a.gone - b.gone)) { const a = -l.aim * RAD, c = Math.cos(a), d = Math.sin(a), full = ([x, y]) => [x * c - y * d, x * d + y * c], k = smooth(l.gone);
    for (const [wide, tone] of [[1.12, 0.09], [0.86, 0.17]]) g.poly(TREES[l.k].flatMap((m, i) => RINGS[l.k][i].map((u) => { const p = full(m.p(u)), r = wideAt(m, u, 1) * wide; return range(18, (e) => { const w = (e / 18) * TAU, x = p[0] + r * Math.cos(w), y = p[1] + r * Math.sin(w), q = 1 + 0.16 * noise2(x / 19, y / 19, 8); return [p[0] + r * q * Math.cos(w), p[1] + r * q * Math.sin(w)]; }); })), { fill: mix(look.sea, mix(shade(look.sea, 0.3), look.moss, 0.5), tone * 3 * k) });
    g.line(TREES[l.k].map((m, i) => range(14, (j) => full(m.p(lerp(m.a, m.b, j / 13))))), { stroke: look.sea, thick: 5, cap: "round", alpha: 0.7 * k }); }
  // shallow water, then the mud the river is putting out now
  for (const [d, k] of [[40, 0.07], [25, 0.15], [12, 0.25]]) { const c = mix(shade(look.sea, k), look.ochre, k * 0.35); g.poly([shore(d), ...land(d)], { fill: c }); }
  const plume = (c, r, a) => g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(look.ochre, 0.75 * a)], [0.45, alpha(look.ochre, 0.32 * a)], [1, alpha(look.ochre, 0)]]) });
  for (const p of tips) plume(p.c, p.r, 1); if (s.T < 1) plume([lerp(-8, 0, s.T), 0], 88 * (1 - s.T), 1);
  for (const l of lobes) if (l.gone > 0.25) { const k = smooth(clamp((l.gone - 0.25) / 0.5)), a = -l.aim * RAD; for (const [m, w, off] of [[-0.21, 0.035, -9], [-0.08, 0.075, 2], [0.075, 0.055, 0], [0.19, 0.028, -8]]) { const P = range(23, (i) => { const u = i / 22, v = 2 * u - 1, b = a + m + 0.03 * spread(l.k, 5) + v * w * k, r = l.r * 1.02 + off - 105 * w * v ** 4 + 4 * noise2(u * 2.2, l.k + m * 9, 2); return [r * Math.cos(b), r * Math.sin(b), (3 + 40 * w) * k * (1 - v ** 4) ** 0.6 * (0.8 + 0.5 * noise2(u * 4, l.k * 3 + m * 7, 5))]; }), b = P.map(([x, y, h]) => [x * (1 + h / 330), y * (1 + h / 330)]), c = P.map(([x, y, h]) => [x * (1 - h / 330), y * (1 - h / 330)]).reverse(); g.line(b.map(([x, y]) => [x * 1.012, y * 1.012]), { stroke: shade(look.sea, 0.45), width: 2, alpha: 0.7 * k }).poly([...b, ...c], { fill: sand, stroke: look.edge, width: 1.1, alpha: k }); } }
  // land: a dark edge, a beach, then green
  g.with({ clip: [[[-2e3, -2e3], [2e3, -2e3], [2e3, -9], [-2e3, -9]], [[-2e3, 9], [2e3, 9], [2e3, 2e3], [-2e3, 2e3]], [[2, -9.5], [2e3, -9.5], [2e3, 9.5], [2, 9.5]]] }, () => g.with({ at: [2.6, 3.4] }, () => g.poly([shore(1), ...land(1)], { fill: shade(look.sea, -0.45), alpha: 0.55 }))); // no shade across the mouth itself
  g.poly([shore(1.3 * g.px), ...land(1.3 * g.px)], { fill: look.edge }); g.poly([shore(0), ...land(0)], { fill: sand }); g.poly([shore(-6), ...land(-5)], { fill: green }); g.poly([shore(-22), ...land(-17)], { fill: shade(green, 0.09) });
  // ponds and reeds
  const ponds = [], dark = [], tufts = [];
  for (const l of lobes) for (const q of MARKS[l.k]) { const k = clamp((l.grown - q.u - 0.13) * 9); if (k < 0.05) continue; const W = wideAt(q.m, q.u, l.grown), a = l.at(q.m.p(q.u)), b = l.at(q.m.p(Math.min(1.05, q.u + 0.01))), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = q.off * (W - 9) * (0.72 + 0.28 * l.size) * (1 - 0.3 * l.gone), c = [a[0] - ((b[1] - a[1]) / d) * o, a[1] + ((b[0] - a[0]) / d) * o]; if (q.pond) { const r = (q.r + 3.5 * l.gone) * k; ponds.push(range(9, (e) => { const w = (e / 9) * TAU, v = r * (1 + 0.3 * spread(q.id + e, 7)); return [c[0] + 1.5 * v * Math.cos(w), c[1] + v * Math.sin(w)]; })); } else for (const e of [-1, 0, 1]) tufts.push([c, [c[0] + e * 1.7 * k, c[1] - (4.2 - Math.abs(e)) * k]]); }
  if (ponds.length) g.poly(ponds, { fill: shade(look.sea, 0.14), stroke: look.edge, width: 0.8 }); if (tufts.length) g.line(tufts, { stroke: mix(look.moss, look.basalt, 0.75), width: 1.1, alpha: 0.75 });
  g.poly(WOODS.map(([x, y, r]) => blob([x + r * 0.45, y + r * 0.55], r, r, 12)), { fill: look.edge, alpha: 0.3 }); for (const [x, y, r] of WOODS) { g.circle([x, y], r, { fill: mix(look.moss, look.basalt, 0.42), stroke: look.edge, width: 0.8 }); g.circle([x - r * 0.25, y - r * 0.3], r * 0.5, { fill: mix(look.moss, look.basalt, 0.16) }); }
  for (const [x, y, r, a] of LAKES) { const P = range(40, (i) => { const e = a + (i / 39) * 3.9; return [x + r * Math.cos(e), y + r * 0.86 * Math.sin(e)]; }); g.line(P, { stroke: shade(green, 0.24), thick: 15, cap: "round" }).line(P, { stroke: look.edge, thick: 8.5 + 2.2 * g.px, cap: "round" }).line(P, { stroke: shade(look.sea, 0.08), thick: 8.5, cap: "round" }); }
  // channels: the old ones silt up, the one in use runs over them
  g.with({ clip: [shore(1.8 * g.px), ...land(1.8 * g.px)] }, () => river(g, look, INLAND, { width: 17, t: t * 0.8, bank: mix(green, sand, 0.7) }));
  if (s.T < 0.15) { const w = shade(look.sea, 0.1), a = 1 - s.T / 0.15; const lip = range(15, (i) => { const u = i / 14; return [lerp(-46, -3, u), 7.4 + 15 * u ** 3.2]; }); g.poly([...lip.map(([x, y]) => [x, -y]), ...lip.reverse()], { fill: g.linear([-46, 0], [-3, 0], [[0, alpha(w, 0)], [0.25, alpha(w, a)], [0.5, alpha(w, 0.85 * a)], [0.75, alpha(w, 0.35 * a)], [1, alpha(w, 0)]]) }); } // where the river opens into the sea
  const arm = (l, m, n = 26) => { const e = Math.min(l.grown, m.b); return e - m.a < 0.012 ? null : range(n, (i) => l.at(m.p(lerp(m.a, e, i / (n - 1))))); }, water = shade(look.sea, 0.1), old = mix(green, look.sea, 0.8);
  for (const l of lobes) { const w = l.fresh > 0.98 ? water : mix(old, water, l.fresh), thin = lerp(0.36, 1, l.fresh), A = TREES[l.k].map((m, i) => [m, arm(l, m), (i ? m.w0 * clamp((l.grown - m.a) * 9) : 13) * thin]).filter((a) => a[1]); if (!A.length) continue;
    const fork = A.map(([m, P, b]) => [m, P, b]); for (const [, P, b] of fork) g.line(P, { stroke: mix(shade(green, 0.24), sand, 0.6 * l.fresh), thick: b * lerp(2.5, 1.5, l.fresh), cap: "round" }); for (const [, P, b] of fork) g.line(P, { stroke: mix(shade(green, -0.42), look.edge, l.fresh), thick: b + 2.2 * g.px, cap: "butt" }); for (const [, P, b] of fork) g.line(P, { stroke: w, thick: b, cap: "round" });
    if (l.fresh > 0.02) for (const [, P, b] of fork) g.line(P, { stroke: shade(look.sea, 0.5), thick: b * 0.13, dash: [b * 0.9, b * 1.7], dashAt: -t * 9, cap: "round", alpha: 0.8 * l.fresh }); }
  if (s.T > 0.02) g.line([[-30, 0], [9, 0]], { stroke: water, thick: 14, cap: "butt", alpha: clamp(s.T * 9 - 0.2) });
  // sand and mud on their way down the river in use and out into the sea
  for (const l of lobes.length ? lobes.filter((e) => e.fresh > 0.02) : [null]) { const tip = l ? l.grown * l.r * l.size : -12, a0 = l ? l.fresh : 1, S = [], K = []; for (let i = 0; i < 110; i++) { const u = (t * 0.045 + (i + hash(i, 61)) / 110) % 1, d = lerp(-300, tip + 110, u ** (l ? 1 : 0.8)), off = spread(i, 62), out = Math.max(0, d - tip), side = off * (5 + 0.62 * out), a = clamp(u * 12) * clamp((1 - u) * 7); if (a < 0.05) continue; let p; if (d < 0 && (!l || tip > 0)) p = d < tip ? [d, inY(d) + side] : [d, side]; else if (l) { const e = l.at(TREES[l.k][0].p(d / (l.r * l.size))), c = -l.aim * RAD; p = [e[0] - Math.sin(c) * side, e[1] + Math.cos(c) * side]; } else p = [d, side]; const r = (1 + 0.7 * hash(i, 63)) * a; (i % 3 ? S : K).push(blob(p, r, r, 7)); } if (S.length) g.poly(S, { fill: mix(look.ochre, look.cream, 0.45), alpha: a0 }); if (K.length) g.poly(K, { fill: mix(look.ochre, look.rust, 0.3), alpha: a0 }); }
}

/** The cut along the middle of the river, down through everything it has laid there. */
function cutaway(g, look, env, s, cs) {
  const g0 = part(s.T, 0, 1), X = 318 * (smooth(g0) * 0.35 + g0 * 0.65), [x0, , x1, y1] = env.view, a = Math.min(x0 - 20, -300), b = Math.max(x1 + 20, 700), deep = (y1 + 40) / cs, xs = range(221, (i) => lerp(-60, b, i / 220)), xo = range(161, (i) => lerp(a, b, i / 160));
  g.with({ clip: [[x0 - 9, 0], [x1 + 9, 0], [x1 + 9, y1 + 9], [x0 - 9, y1 + 9]] }, () => g.with({ scale: [1, cs] }, () => {
    g.rect(a, 0, b - a, deep, { fill: g.linear([0, 0], [0, 150], [[0, shade(look.sea, 0.13)], [0.3, look.sea], [1, shade(look.sea, -0.42)]]) });
    // what the river has laid down: each band is the shore moving out one more step, sand high up and mud at its foot
    const step = 19, n = Math.ceil((X + 20) / step), coarse = mix(look.ochre, look.cream, 0.25), fine = mix(look.slate, look.basalt, 0.12); let low = xs.map(floor);
    for (let k = 1; k <= n; k++) { const Xk = Math.min(X, k * step - 20 + 6 * spread(k, 4)), top = xs.map((x) => Math.min(face(x, Math.max(0, Xk)), floor(x))), y = k % 2 ? 0.1 : -0.06; g.poly([...xs.map((x, i) => [x, top[i]]), ...xs.map((x, i) => [x, low[i] + 0.4]).reverse()], { fill: g.linear([0, 12], [0, 112], [[0, shade(coarse, y)], [0.38, shade(mix(coarse, look.rust, 0.18), y)], [0.75, shade(mix(coarse, fine, 0.75), y)], [1, shade(fine, y)]]) }); if (k < n) g.line(xs.map((x, i) => [x, top[i]]).filter((p, i) => low[i] - p[1] > 0.7), { stroke: look.edge, width: 1.1, alpha: 0.6 }); low = top; }
    // sand is speckled near the top of the pile
    const S = [], S2 = []; for (let i = 0; i < 1100; i++) { const x = lerp(-20, 420, hash(i, 51)), v = hash(i, 52) ** 1.5, t = face(x, X), f = floor(x); if (f - t < 5) continue; const y = lerp(t + 2.5, f - 2, v); if (y > 78 || x - X > 60) continue; const r = 0.4 + 0.6 * hash(i, 53) ** 2; (i % 3 ? S : S2).push(blob([x, y], r * 1.1, r * 0.9, 7)); } if (S.length) g.poly(S, { fill: shade(look.ochre, -0.38), alpha: 0.6 }); if (S2.length) g.poly(S2, { fill: shade(look.cream, 0.1), alpha: 0.6 });
    // the ground that was there first
    const O = strata(g, look, { layers: [{ kind: "shale", h: 26 }, { kind: "sandstone", h: 15 }, { kind: "basalt", h: 1400 }], x0: a, x1: b, y: floor, mark: 9, seed: 4, step: 6, marks: 0.8 }); g.line(O[0], { stroke: look.edge, width: 1.9 });
    const skin = xo.concat(xs).sort((p, q) => p - q).filter((x) => x > X - 40); g.line(skin.map((x) => [x, face(x, X)]), { stroke: look.edge, width: 1.9 });
    g.line([[x0 - 9, 0.4], [x1 + 9, 0.4]], { stroke: look.ice, width: 2, alpha: 0.9 });
    if (s.pace > 0.01) for (const [d, y] of env.tall ? [[-64, 6.4], [22, 15], [72, 15]] : [[-78, 6.4], [26, 15], [92, 15]]) { const v = FLOW / (1 + Math.max(0, d) / 30), k = smooth(s.pace); push(g, look, [X + d, y], [X + d + v * 1.9 * k, y], { thick: 4.8, alpha: clamp(k * 3) }); } // length is speed
    if (s.grains > 0.01) falling(g, look, env, s, X);
  }));
}
function falling(g, look, env, s, X) {
  const fade = smooth(s.grains), rest = 26; let star = null;
  KINDS.forEach(({ name, n, r, P }, q) => { const N = P.length + rest, dots = [], big = r / g.px > 3.2; for (let i = 0; i < n; i++) {
    const id = q * 100 + i, u = ((env.t * 10) / N + (i + 0.5 * hash(id, 1)) / n) % 1, f = u * N, j = Math.min(P.length - 1, Math.floor(f)), p = P[j], p1 = P[Math.min(P.length - 1, j + 1)], x = X - X0 + lerp(p[0], p1[0], f % 1), from = 2.4 + 8 * hash(id, 2), sway = 0.9 * Math.sin(f / 9 + id) * (x < X + 20 ? 1 : 0.6), stop = face(x, X) - r * 0.7, stir = name === "mud" ? 26 * hash(id, 9) ** 1.4 * smooth(clamp((x - X) / 210)) : 0, y = Math.min(stop, from + stir + sway + lerp(p[1], p1[1], f % 1));
    const landed = y >= stop - 0.01, a = clamp(f / 12) * clamp((N - f) / 12); if (landed && x > X + 4 && f < P.length - 2) { /* it rolls no farther: hold it where it touched down */ let e = j; while (e > 0 && from + P[e][1] > face(X - X0 + P[e][0], X) - r * 0.7) e--; const xe = X - X0 + P[e][0], k = clamp(1 - (f - e) / 30); if (k > 0.02) (k > 0.98 ? dots : dots).push([xe, face(xe, X) - r * 0.6, k, id]); continue; }
    if (q === 0 && i === 2) star = [x, y, a]; else dots.push([x, y, a, id]); }
    const lit = name === "mud" ? smooth(s.mud) : 0, c = lit ? mix(mix(look.slate, look.cream, 0.55), look.cream, 0.6 * lit) : name === "sand" ? mix(look.ochre, look.cream, 0.45) : name === "silt" ? mix(look.ochre, look.rust, 0.45) : mix(look.slate, look.cream, 0.55);
    for (const [x, y, a, id] of dots) g.poly(blob([x, y], (r + 0.35 * lit) * (0.85 + 0.3 * hash(id, 5)), r * (0.75 + 0.2 * hash(id, 6)), 13).map((p, e) => [p[0] + 0.09 * r * spread(id * 13 + e, 8), p[1] + 0.09 * r * spread(id * 13 + e, 9)]), { fill: shade(c, 0.2 * spread(id, 7)), stroke: big ? look.edge : undefined, width: 1, alpha: a * fade }); });
  if (star) grain(g, look, star, Math.max(3.2, 5 * g.px), { worn: 1, turn: env.t, alpha: star[2] * fade });
}
