import { P, TAU, add, clamp, cubic, dist, hash, hit, lerp, part, polar, range, smooth, solve, spread, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SAUCEPAN, burner, cells, liquid, spoon, steam, vessel } from "./parts.mjs";

// Sauce running off a spoon, 4.5 units to the millimeter. Far inside it, the grains of starch, on a scale of their own.
// swell: 0 a dry grain, 1 a grain so full of water that it touches all its neighbors. It starts at 57 degrees C and is done by 86.
const LEVEL = 118, TIP = [-6, -452], TILT = 1.27, LIT = unit([-0.55, -0.84]), M = [62, -62], GAP = 3, EYE = 0.26;
const GRAINS = cells([M[0] - 42, M[1] - 28, M[0] + 42, M[1] + 28], { gap: GAP, wall: 0.07, uneven: 0.62, seed: 9 }).map((c, i) => {
  const raw = c.shape.map((p) => [p[0] - c.at[0], p[1] - c.at[1]]), reach = range(72, (j) => { const d = polar(1, (j / 72) * TAU); for (let k = 0; k < raw.length; k++) { const h = hit([0, 0], d, raw[k], raw[(k + 1) % raw.length]); if (h) return h.t; } return 1.5; });
  const rel = reach.map((_, j) => polar(range(9, (k) => reach[(j + k - 4 + 72) % 72]).reduce((a, b) => a + b, 0) / 9, (j / 72) * TAU)), mean = rel.reduce((a, p) => a + Math.hypot(...p), 0) / rel.length, a0 = TAU * hash(i, 1), r = 0.7 * (0.78 + 0.4 * hash(i, 6));
  return { i, at: c.at, full: rel, a0, r, mean, dry: rel.map((p) => { const a = Math.atan2(p[1], p[0]), b = a - a0; return polar(r * (1 + 0.15 * Math.cos(b) + 0.05 * Math.sin(2 * b + i)), a); }) };
});
const HERO = [...GRAINS].sort((a, b) => dist(a.at, M) - dist(b.at, M))[0]; HERO.r = 0.74;
const REACH = HERO.full.reduce((b, p, i) => (Math.abs(Math.atan2(p[1], p[0])) < Math.abs(Math.atan2(HERO.full[b][1], HERO.full[b][0])) ? i : b), 0); // the point on its rim that the reader takes hold of
const FILLS = GRAINS.filter((g) => dist(g.at, M) < 14).reduce((a, g, _, all) => a + (g.r / g.mean) ** 2 / all.length, 0); // the share of the sauce that dry grains take up
const crowd = (k) => lerp(Math.sqrt(FILLS), 1, k) ** 2, runs = (k) => (Math.max(0, 1 - crowd(k)) / (1 - FILLS)) ** 2; // how easily a crowd that dense still moves: the fuller, the stiffer
const degrees = (k) => 57 + 29 * solve((u) => smooth(u) - k, 0, 1);
/** Where stirring has carried a grain. The same push every time: a loose crowd swings far, a packed one hardly gives. */
const sway = (c, s, t) => { const m = runs(s.swell) * s.stir; const from = [c.at[0] - HERO.at[0], c.at[1] - HERO.at[1]], d = Math.hypot(...from) || 1, off = (2.1 * s.cut * Math.exp(-d / 9)) / d; // its neighbors make room for the one that is cut open
  return [c.at[0] + off * from[0] + m * (1.75 * Math.sin(t * 1.1) * (1 + 0.24 * Math.sin(c.at[1] * 0.5)) + 0.16 * Math.sin(t * 1.9 + c.i)), c.at[1] + off * from[1] + m * 0.24 * Math.sin(t * 1.5 + c.i * 2.3)]; };
const rimAt = (c, k, i) => P(c.dry[i], c.full[i], k);
const near = (w, h) => [M[0] - w / 2, M[1] - h / 2, w, h], one = (w, h, dx = 0, dy = 0) => [HERO.at[0] - w / 2 + dx, HERO.at[1] - h / 2 + dy, w, h];
const whole = [-215, -520, 610, 640], wholeUp = [-203, -560, 420, 690];

export default {
  ask: "Why does flour thicken a sauce only when it is hot?",
  live: true, still: 1.2,
  opening: { thick: 0, fire: 0, swell: 0, stir: 1, cut: 0 },
  frame: whole, tall: wholeUp,
  title: { set: { thick: 1, fire: 1, swell: 1 }, frame: [-600, -516, 960, 600], tall: [-205, -520, 430, 640], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.23, 1, 1] },
  beats: [
    { say: "Stir flour into cold milk, and it runs off the spoon as thin as ever.", at: "l", set: {}, frame: whole, tall: wholeUp },
    { say: "Flour is mostly tiny grains of starch. In the cold they stay small and hard, with plenty of water between them, so everything slides about.", at: "bl", flood: "water", set: {}, frame: near(23, 13), tall: near(16, 19) },
    { say: "Cut one open. It is built in layers, like an onion. Its long chains are packed so tightly that hardly any cold water gets in.", at: "r", flood: "water", set: { cut: 1, stir: 0 }, frame: one(2.02, 1.76), tall: one(1.7, 1.9) },
    { say: "At about 60 °C (140 °F) the heat shakes the chains loose. Water pushes in between them, and the grain begins to swell.", at: "r", flood: "water", set: { cut: 1, stir: 0, swell: 0.42 }, frame: one(1.86, 1.69, 0.38), tall: one(1.8, 2.2) },
    { say: "Every grain in the pan does the same. They take in more and more of the water around them.", at: "bl", flood: "water", set: { swell: 0.62 }, frame: near(23, 13), tall: near(16, 19) },
    { say: "Now they touch. Hardly any water is left to run between them, and no grain can move without shoving its neighbors.", at: "bl", flood: "water", set: { swell: 1 }, frame: near(14, 8), tall: near(10, 12) },
    { say: "The sauce leaves the spoon as a slow ribbon.", size: "l", at: "l", set: { thick: 1, fire: 1, swell: 1 }, frame: [-204, -268, 330, 196], tall: [-105, -290, 210, 230] },
    { say: "It takes heat to loosen the grains and let the water pour in. Then they swell until they crowd the whole pan, and that crowd is what makes the sauce thick.", at: "l", set: { thick: 1, fire: 1, swell: 1 }, frame: whole, tall: wholeUp },
  ],
  play: { say: "Here is a fresh, cooler pan. Pull the edge of a grain outward, and all of them swell. The stirring never changes. Find the size where it can hardly move them.", at: "bl", flood: "water", set: { swell: 0.2, thick: 0, fire: 0 }, frame: near(21, 12), tall: near(14.5, 17) },
  handles: [{ key: "swell", min: 0, max: 1, label: "How much water the grains have taken in", value: (s) => `${Math.round(degrees(s.swell))} °C. ${s.swell > 0.9 ? "The grains are packed tight, and the stirring hardly moves them" : s.swell > 0.55 ? "The grains crowd each other, and the stirring moves them only a little" : "The grains have room, and the stirring carries them back and forth"}`, from: 9, at: (s, env) => add(sway(HERO, s, env.t), rimAt(HERO, s.swell, REACH)), drag: (p, s, env) => { const o = sway(HERO, s, env.t), a = HERO.dry[REACH], b = HERO.full[REACH]; return (dist(p, o) - Math.hypot(...a)) / (Math.hypot(...b) - Math.hypot(...a)); } }],
  thumb: 0, strip: [1, 2, 4, 6],
  draw(g, s, env) {
    // the camera goes in through the cut side of the sauce. The small world stays inside the sauce, around the spot the camera is heading for, and never looks smaller than you could make out
    const { look, t, view } = env, size = Math.sqrt((view[2] - view[0]) * (view[3] - view[1])), k = Math.max(1, size / 34);
    const small = () => { if (size > 325) return; const fill = 1 - smooth(part(size, 50, 170)); if (fill > 0) g.rect(view[0] - 1, view[1] - 1, view[2] - view[0] + 2, view[3] - view[1] + 2, { fill: look.water, alpha: fill });
      g.with({ alpha: 1 - smooth(part(size, 170, 325)), at: [M[0] * (1 - k), M[1] * (1 - k)], scale: k }, () => sauce(g, look, s, view.map((v, i) => M[i % 2] + (v - M[i % 2]) / k), t, env.hands && k < 1.1)); };
    if (size > 56) kitchen(g, look, s, env, small); else small();
  },
  notes: {
    answer: "Flour is mostly starch, packed in tiny hard grains. Cold water hardly gets into them, so a cold mix stays thin. At about 60 °C (140 °F) heat loosens the chains inside. Water pushes in, and the grains swell to many times their size. Soon they crowd together, nothing can slide past, and the sauce turns thick. This swelling is called gelatinization.",
    meet: [["Lumps", "Drop dry flour into hot milk and the outside of each clump swells first, into a skin. Water cannot get past it, so the middle stays dry. Mixing flour with butter or cold milk first keeps the grains apart."], ["The spoon test", "Cooks dip a spoon and draw a finger across the back of it. When the line stays open, the sauce is thick enough."], ["Rice and pasta", "They soften in the pot because their starch takes up water. The cloudy water left behind is starch that leaked out, and a spoonful of it helps a sauce cling."], ["Stale bread", "As bread gets old, its swollen starch packs together again and turns firm. Toasting loosens it for a while."]],
    number: ["60 °C", "About where wheat starch starts to swell (140 °F). A sauce keeps getting thicker until it is close to a boil, so bring it to a simmer before you judge it."],
    wrong: ["Flour thickens a sauce by soaking up water as soon as it is stirred in.", "Cold grains take in very little. Only when heat loosens them does the water get in, and then the change is quick."],
    about: { name: "Starch gelatinization", wiki: "https://en.wikipedia.org/wiki/Starch_gelatinization" }, see: ["cooking/leavening", "cooking/gelatin", "cooking/protein-setting", "chemistry/osmosis"],
  },
};

// ---- The stove
const SAUCE = (() => { const r = [[175.5, 3 - LEVEL], [168, -40], ...cubic([168, -40], [166, -18], [152, -8], [130, -8], 10)]; return [...r, ...[...r].reverse().map(([x, y]) => [-x, y])]; })(); // its cut side, under the surface
function kitchen(g, look, s, env, small) {
  const { t, view: [x0, , x1, y1] } = env, k = s.thick, milk = mix(shade(look.white, 0.25), mix(look.white, look.dough, 0.42), k), Y = -LEVEL;
  g.rect(x0 - 9, 92, x1 - x0 + 18, Math.max(60, y1 - 80), { fill: g.linear([0, 92], [0, 190], [[0, shade(look.white, 0.3)], [0.12, look.white], [1, shade(look.white, -0.14)]]), stroke: look.edge, width: 1.4 }); g.ellipse([26, 99], 230, 6, { fill: look.shadow, alpha: 0.4 });
  vessel(g, look, { shape: SAUCEPAN, part: "shadow", shadow: [20, 26] }); burner(g, look, { r: 176, on: s.fire, t, shadow: [10, 12] });
  spoon(g, look, { at: add(TIP, [20, 26]), rot: TILT, side: true, color: mix(look.ground, look.shadow, 0.27) });
  if (s.fire > 0) steam(g, look, { at: [10, Y - 74], w: 270, h: 250, n: 5, t, alpha: 0.75 * s.fire });
  vessel(g, look, { shape: SAUCEPAN, part: "back" }); liquid(g, look, { shape: SAUCEPAN, level: LEVEL, color: milk, alpha: 1, t: t * lerp(1, 0.25, k) }); g.with({ clip: SAUCE }, small);
  // where it lands: rings on thin milk, folds on thick sauce
  const loose = 1 - k, land = [TIP[0] - 3, Y - 1];
  if (loose > 0.02) for (let i = 0; i < 4; i++) { const u = (t * 0.55 + i / 4) % 1, r = 10 + 118 * u; g.ellipse(land, r, r * 0.1, { stroke: shade(milk, -0.4), width: 1.3, alpha: (1 - u) * Math.min(1, u * 8) * loose * 0.9 }); }
  const coil = 1.9 * t, H = 13, turns = 4, at = (j, a) => [land[0] + 4 * Math.sin(j * 2.2 + 1) + lerp(50, 25, j / (turns - 1)) * Math.cos(a), land[1] - j * H + 60 * loose + lerp(13, 7.5, j / (turns - 1)) * Math.sin(a)];
  const pool = [[-190, -900], [190, -900], ...range(41, (i) => { const a = (i / 40) * Math.PI; return [land[0] + 96 * Math.cos(a), land[1] + 15 * Math.sin(a) ** 0.6]; })];
  const fold = (j, part) => { const line = range(61, (i) => at(j, (i / 60) * TAU * part)), w = lerp(20, 17, j / 3), sun = range(26, (i) => add(at(j, ((i + 3) / 60) * TAU), [0, w * 0.1])); rope(g, look, milk, line, w); g.line(sun, { stroke: shade(milk, 0.6), thick: w * 0.2, cap: "round", alpha: 0.85 }); };
  if (k > 0.02) g.with({ clip: pool }, () => { g.ellipse([land[0], land[1] + 3 + 30 * loose], 92, 12, { fill: shade(milk, 0.22), stroke: shade(milk, -0.36), width: 1 }); for (let j = 0; j < turns; j++) fold(j, 1); });
  // the stream speeds up as it falls, so it gets thinner on the way
  const top = [(at(turns - 1, 0)[0] + at(turns - 1, Math.PI)[0]) / 2 + 5 * Math.cos(coil), at(turns - 1, 0)[1] + 3 + 2 * Math.sin(coil)], end = k > 0.02 ? P(land, top, smooth(part(k, 0.3, 1))) : land, from = add(TIP, [-1, 4]), n = 90, wide = (u) => { const y = u * (end[1] - from[1]); return lerp(9.5, 21, k) * (1 + y / lerp(38, 74, k)) ** -0.36 * 0.94 + (1 - k) * 1.5 * Math.sin(y * 0.085 - t * 13) * u ** 0.6; };
  const mid = range(n + 1, (i) => { const u = i / n; return [lerp(from[0] - 9 * (1 - (1 - Math.min(1, u * 5)) ** 2), end[0], smooth(part(u, 0.45, 1))) + (1 - k) * 1.1 * Math.sin(u * 11 - t * 7) * u, lerp(from[1], end[1], u)]; }), L = mid.map((p, i) => [p[0] - wide(i / n), p[1]]), R = mid.map((p, i) => [p[0] + wide(i / n), p[1]]);
  g.poly([...L, ...[...R].reverse()], { fill: g.linear([from[0] - 24, 0], [from[0] + 12, 0], [[0, shade(milk, -0.05)], [0.3, shade(milk, 0.5)], [0.62, milk], [1, shade(milk, -0.18)]]) }).line([L, R], { stroke: look.edge, width: 1.4 }).line(range(80, (i) => P(L[i + 5], R[i + 5], 0.28)), { stroke: shade(look.white, 0.6), thick: lerp(1.6, 4.4, k), alpha: 0.9, cap: "round" });
  if (k > 0.02) g.with({ clip: pool }, () => fold(turns - 1, 0.5)); // the near side of the fold it is laying down passes in front of it
  vessel(g, look, { shape: SAUCEPAN, part: "front", warmth: s.fire * 0.8 });
  spoon(g, look, { at: TIP, rot: TILT, side: true });
  g.with({ at: TIP, rot: TILT }, () => { // what is still in the bowl, running to the tip
    const h = lerp(5, 22, k), w = lerp(5, 11, k), top = range(41, (i) => { const u = i / 40; return [-11 - h * Math.sin(Math.PI * Math.min(1, u * 1.02) ** 0.72) ** 0.75, -122 * u + 4]; }); g.poly([...top, [-9, -118], [-8, -60], [4, -14], [w, 3], [6, 10], [-6, 9]], { fill: g.linear([-32, 0], [6, 0], [[0, shade(milk, 0.5)], [0.5, milk], [1, shade(milk, -0.16)]]), stroke: look.edge, width: 1.4 }).line(top.slice(7, 32).map((p) => [p[0] + 4.5, p[1]]), { stroke: shade(look.white, 0.6), thick: lerp(1.4, 4.4, k), cap: "round", alpha: 0.9 });
  });
}
const rope = (g, look, c, line, w) => g.line(line, { stroke: look.edge, thick: w + 2.6 * g.px }).line(line, { stroke: shade(c, -0.2), thick: w }).line(line.map((p) => add(p, LIT, w * 0.1)), { stroke: c, thick: w * 0.76 });

// ---- Far inside the sauce
function sauce(g, look, s, [x0, y0, x1, y1], t, hands) {
  const k = s.swell, m = runs(k) * s.stir, seen = (p, r) => p[0] > x0 - r && p[0] < x1 + r && p[1] > y0 - r && p[1] < y1 + r;
  // glints on the water, carried along by the stirring
  const far = part(x1 - x0, 5, 12); if (far > 0) for (let i = 0; i < 620; i++) { const home = [M[0] - 40 + 80 * hash(i, 41), M[1] - 26 + 52 * hash(i, 42)], p = add(home, [m * 2.3 * Math.sin(t * 1.1), 0.1 * Math.sin(t + i)]), L = 0.12 + 0.34 * hash(i, 43) + 0.5 * m * Math.abs(Math.cos(t * 1.1)); if (seen(p, 1)) g.line([[p[0] - L, p[1]], [p[0] + L, p[1]]], { stroke: shade(look.water, 0.5), thick: 0.055, cap: "round", alpha: 0.75 * far }); }
  const all = GRAINS.map((c) => ({ c, o: sway(c, s, t) })).filter((q) => seen(q.o, 2.4)), leak = smooth(part(k, 0.5, 1));
  if (leak > 0) for (const { c, o } of all) for (let i = 0; i < 8; i++) { const j = Math.floor(((i + 0.6 * hash(i, c.i)) / 8) * c.full.length), foot = rimAt(c, k, j), d = unit(foot), L = c.r * (0.7 + 1.1 * hash(i, c.i + 2)) * leak, line = range(16, (n) => { const u = n / 15; return add(add(add(o, foot, 0.94), d, u * L), [-d[1], d[0]], 0.16 * u * Math.sin(u * 9 + i * 2 + t * 0.9)); }); g.line(line, { stroke: look.edge, thick: 0.075 + 1.6 * g.px }).line(line, { stroke: shade(look.dough, 0.5), thick: 0.075 }); }
  for (const { c, o } of all) kernel(g, look, c, o, k, c === HERO ? s.cut : 0, t);
  if (hands) { const T = Math.round(degrees(k)); g.label(`${T} °C (${Math.round(T * 1.8 + 32)} °F)`, add(sway(HERO, s, t), [0, -lerp(1.15, 0.2, smooth(part(k, 0.3, 0.8)))]), { anchor: "middle", size: 16, bold: true, halo: true }); }
}
/** One grain: layered and hard when dry, clear and soft once the water is in. cut shows the chains it is made of. */
function kernel(g, look, c, o, k, cut, t) {
  const rim = c.dry.map((_, i) => add(o, rimAt(c, k, i))), R = lerp(c.r, c.mean, k), eye = add(o, polar(c.r * EYE, c.a0 + Math.PI)), body = mix(look.dough, look.white, 0.8 * k), N = rim.length;
  g.poly(rim, { fill: g.radial(o, R * 1.2, [[0, shade(body, 0.55)], [0.5, body], [1, mix(shade(body, -0.22), look.water, 0.5 * k)]], add(o, LIT, R * 0.4)), stroke: look.edge, width: 1.4 });
  if (cut < 1) { g.with({ alpha: 1 - cut }, () => { if (k < 0.97) for (let j = 1; j < 6; j++) g.poly(rim.map((p) => P(eye, p, j / 6)), { stroke: shade(look.dough, -0.36), width: 0.9, alpha: 0.75 * (1 - k) * (0.4 + 0.12 * j) }); g.circle(eye, c.r * 0.07, { fill: shade(look.dough, -0.5), alpha: 1 - k }).line(range(9, (i) => polar(R * 0.72, Math.atan2(LIT[1], LIT[0]) + lerp(-0.4, 0.4, i / 8), o)), { stroke: shade(look.white, 0.7), thick: R * 0.08, alpha: 0.7, cap: "round" }); }); }
  if (cut <= 0) return;
  const on = (a, q) => { const u = ((a / TAU) % 1 + 1) % 1 * N, i = Math.floor(u), p = P(rim[i % N], rim[(i + 1) % N], u - i); return P(eye, p, q); };
  const layers = 9, gapOf = lerp(0.16, 0.34, k);
  g.with({ alpha: cut }, () => {
    g.with({ clip: rim }, () => {
      for (let j = layers; j >= 1; j--) { const q = 0.965 * (j / layers) ** 0.86; g.poly(range(90, (i) => on((i / 90) * TAU, q)), { fill: j % 2 ? mix(shade(look.dough, 0.42), mix(look.white, look.water, 0.24), 0.75 * k) : mix(shade(look.dough, -0.05), mix(look.white, look.water, 0.5), 0.75 * k), stroke: shade(look.dough, -0.4), width: 0.9 }); }
    });
    // the chains stand side by side across every layer. Heat makes them writhe and lean apart
    const lines = [[], []]; for (let j = 1; j <= layers; j++) { const q0 = 0.965 * ((j - 1) / layers) ** 0.86, q1 = 0.965 * (j / layers) ** 0.86, n = 8 + j * 9; for (let i = 0; i < n; i++) { const a = ((i + 0.5 * (j % 2)) / n) * TAU, h = hash(i, j + 20), line = range(9, (e) => { const u = e / 8, w = k * (0.9 * Math.sin(u * 7 + h * 6 + t * (1.4 + h)) + 0.8 * spread(i, j)) * u; return on(a + (w * 0.5) / (j + 0.6), lerp(q0, q1, lerp(gapOf / 2, 1 - gapOf / 2, u))); }); lines[i % 2].push(line); } }
    g.line(lines.flat(), { stroke: shade(look.dough, -0.62), thick: 0.0125, cap: "round" }).line(lines[0], { stroke: look.yolk, thick: 0.0075, cap: "round" }).line(lines[1], { stroke: shade(look.white, 0.2), thick: 0.0075, cap: "round" });
    g.circle(eye, c.r * 0.045, { fill: shade(look.dough, -0.5) }).poly(rim, { stroke: look.edge, width: 2 });
    // water: it bounces off the cold grain and slips between the loosened chains
    for (let i = 0; i < 260; i++) { const a = i * 2.39996 + 0.12 * spread(i, 71), early = i % 24 === 7, inQ = early ? 0.86 + 0.07 * hash(i, 72) : Math.sqrt(hash(i, 72)) * 0.93, start = 0.06 + 0.3 * hash(i, 73), go = early ? 1 : smooth(part(k, start, start + 0.2)), j0 = Math.round((((a / TAU) % 1) + 1) * N) % N, out = add(o, polar(Math.hypot(rim[j0][0] - o[0], rim[j0][1] - o[1]) + 0.045 + 0.34 * hash(i, 74) ** 1.5, a)), j = 0.018 * (1 - 0.4 * go), p = add(P(out, on(a + 0.4 * spread(i, 75), inQ), go), [j * Math.sin(t * 3 + i), j * Math.cos(t * 2.6 + i * 2)]); g.circle(p, 0.016, { fill: mix(shade(look.water, 0.62), shade(look.water, -0.1), go), stroke: shade(look.water, -0.6), width: 1 }); }
  });
}
