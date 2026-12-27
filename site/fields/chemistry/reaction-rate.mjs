import { TAU, add, clamp, gauss, hash, lerp, mod, phase, polar, rad, range, turn, wobble } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { beaker, bond, glass, liquid, molecule, table, thermometer, tumble } from "./parts.mjs";

// Light from a glow stick follows the Arrhenius law with 56.4 kJ/mol (measured on Cyalume sticks from -5 to 50 degrees C, J. Chem. Educ. 1981).
const HOT = 50, rate = (T) => Math.exp((-56400 / 8.314) * (1 / (T + 273.15) - 1 / (HOT + 273.15))); // 1 at 50 degrees, 1/47 at 0
const FLASHES = 47, hours = (T) => (8 * rate(20)) / rate(T); // for a stick that lasts 8 hours in a room at 20 degrees
const lasting = (T, h = hours(T)) => (h >= 36 ? `${Math.round(h / 24)} days` : h >= 1.5 ? `${Math.round(h)} hours` : `${Math.max(5, Math.round((h * 60) / 5) * 5)} minutes`);
const glowOf = (T) => clamp(0.8 + (0.6 * Math.log(rate(T))) / Math.log(FLASHES)); // the eye judges brightness by ratios
const pace = (T) => Math.sqrt((T + 273.15) / 273.15); // how much faster than at 0 degrees
const X1 = -178, K = 0.002, L = 420, LEAN = -5, DEEP = 150, apart = (env) => (env?.tall ? 268 : 330); // from one glass to the other
const foot = (x) => [x - 28, -20], S = add(foot(X1), turn([0, -DEEP], rad(LEAN))); // S: the place in the first stick that the camera goes to
const halo = (b) => 0.42 * b + 0.17 * phase(b, 0.06, 0.2); // even a dim stick lights the dark around it

export default {
  ask: "Why does a glow stick last longer in the cold?",
  live: true, still: 0.6,
  // The camera goes into glass A cold and comes out of it hot. Glass B is hot and to the right of it at first, cold and to the left from then on.
  // lateA, lateB: that stick has burned out. soft, hard: a slow and a fast molecule arrive (2 is gone again). lit: the energy goes to a dye (2 is over). arrows: speeds shown. aside: glass A leaves.
  opening: { T: 0, T2: HOT, side: 1, lateA: 0, lateB: 0, soft: 0, hard: 0, lit: 0, arrows: 0, aside: 0, time: 0, deep: 44 },
  frame: [-343, -480, 660, 545], tall: [-314, -770, 540, 836],
  title: { set: { deep: 64 }, at: "tl", frame: [-817, -669, 1134, 709], room: [0, 0, 1, 1], tall: [-314, -960, 540, 1168], tallRoom: [0, 0, 1, 1], flood: "night" },
  beats: [
    { say: "Two glow sticks, bent and lit at the same moment. One stands in ice water. The other is in hot water, at 50 °C.", at: "bl", flood: "night", set: {}, tallRoom: [0, 0.06, 1, 0.8] },
    { say: "An hour later the hot one is nearly spent. The cold one is dim, and will still be glowing tomorrow.", at: "l", flood: "night", set: { lateB: 1 }, frame: [-312, -444, 602, 452], tall: [-300, -720, 508, 790], tallRoom: [0, 0.06, 1, 0.82] },
    { say: "Inside the cold stick, large molecules and small ones drift in a liquid. They bump into each other all the time, and hardly ever does a hit give off light.", at: "bl", flood: "water", set: { lateB: 1 }, frame: box(-3900, -2900, 7800, 5800), tall: box(-2500, -3200, 5000, 6400) },
    { say: "A small one drifts in and bounces off. The atoms in each molecule hold on to each other, and a soft knock can't shake them loose.", at: "bl", flood: "water", set: { lateB: 1, soft: 1 }, frame: box(-1080, -960, 2160, 1560), tall: box(-1020, -1150, 2040, 2100) },
    { say: "This one comes in fast. It hits so hard that the old bonds break, and the atoms change partners.", at: "bl", flood: "water", set: { lateB: 1, soft: 2, hard: 1 }, frame: box(-1340, -800, 2680, 1500), tall: box(-1280, -1200, 2560, 2300) },
    { say: "The energy left over jumps to a dye in the liquid, and the dye gives it off as light.", at: "bl", flood: "water", set: { lateB: 1, soft: 2, hard: 1, lit: 1 }, frame: box(500, -1150, 3700, 2000), tall: box(1500, -1700, 2900, 3300) },
    { say: "The arrows show speed. Molecules keep knocking each other about, so most are slow and a few are fast. Only the fastest, in red, can break a bond.", at: "br", flood: "water", set: { lateB: 1, soft: 2, hard: 1, lit: 2, arrows: 1 }, frame: box(-3900, -2900, 7800, 5800), tall: box(-2500, -3200, 5000, 6400) },
    { say: "Warm the liquid to 50 degrees. Every arrow grows by only 9 percent, but that is enough to turn many more of them red.", at: "br", flood: "chlorine", set: { T: HOT, T2: 0, side: -1, soft: 2, hard: 1, lit: 2, arrows: 1 } },
    { say: "About 50 flashes in the heat, one in the cold.", size: "l", at: "tl", flood: "night", set: { T: HOT, T2: 0, side: -1, soft: 2, hard: 1, lit: 2, deep: 64 }, frame: [-1038, -462, 1018, 516], room: [0, 0.19, 1, 1], tall: [-582, -960, 540, 1168], tallRoom: [0, 0, 1, 1] },
    { say: "Both sticks had the same amount of light to give. In the heat, hard hits used it up in about an hour. In the cold, hard hits are rare, and the light lasts for two days.", at: "l", flood: "night", set: { T: HOT, T2: 0, side: -1, lateA: 1, soft: 2, hard: 1, lit: 2 }, frame: [-938, -510, 778, 486], room: [0, 0, 1, 1], tall: [-546, -500, 316, 500], tallRoom: [0, 0.08, 1, 0.78] },
  ],
  play: { say: "Drag the red line of the thermometer. Make the light last a whole day, then burn it all in ten minutes.", at: "l", flood: "night", set: { T2: 20, aside: 1, time: 1 }, frame: [X1 - 330 - 160, -470, 330, 490], tall: [X1 - 268 - 146, -490, 300, 520] },
  handles: [{ key: "T2", min: 0, max: 80, from: 11, label: "Temperature of the water, in degrees Celsius", value: (s) => `${Math.round(s.T2)} degrees, glows for about ${lasting(s.T2)}`, at: (s, env) => [X1 - apart(env) + 60, reading(s.T2)] }],
  thumb: 0, strip: [1, 5, 6, 10],
  draw(g, s, env) {
    const { look, t = 0 } = env, xa = X1 + 1500 * s.aside, xb = X1 + (s.side > 0 ? 1 : -1) * apart(env), ba = lerp(glowOf(s.T), 0.05, phase(s.lateA, 0, 1)), bb = lerp(glowOf(s.T2), 0.05, phase(s.lateB, 0, 1)), within = env.view[2] - env.view[0] < 60;
    g.flood(look.night); table(g, look, 0, { deep: s.deep + (env.tall ? 4 * Math.max(0, s.deep - 44) : 0), back: 40 });
    g.rect(env.view[0] - 5, -40, env.view[2] - env.view[0] + 10, 4000, { fill: look.night, alpha: 0.62 });
    for (const [x, b] of within ? [[xa, ba]] : [[xa, ba], [xb, bb]]) g.glow([x, -10], 330, tone(look, b), 0.5 * b * b).glow([x - 40, -230], 420, tone(look, b), halo(b));
    tumbler(g, look, xa, { T: s.T, b: ba, n: FLASHES * rate(s.T) * (1 - phase(s.lateA, 0, 1)), t }, () => crowd(g, look, s, env, t));
    if (!within) tumbler(g, look, xb, { T: s.T2, b: bb, n: FLASHES * rate(s.T2) * (1 - phase(s.lateB, 0, 1)), t: t + 11 });
    if (s.time > 0.01) { g.label("glows for about", [xb + 72, -416 - Math.max(30, 27 * g.px)], { size: 14, anchor: "middle", color: look.cream, alpha: s.time }).label(lasting(s.T2), [xb + 72, -416], { size: env.tall ? 25 : 32, serif: true, anchor: "middle", color: tone(look, Math.max(0.45, bb)), alpha: s.time }); }
  },
  notes: {
    answer: "A glow stick makes light when two kinds of molecule in it hit hard enough to break their bonds, and pass the energy on to a dye. In the cold, hard hits are rare. The stick glows dimly but uses up its molecules slowly, so its light lasts for days. How fast molecules react is called the reaction rate.",
    meet: [
      ["The freezer trick", "Put a lit glow stick in the freezer and it nearly goes dark. Warm it in your hand the next day and it glows again."],
      ["[Refrigerators](/chemistry/refrigerator)", "Food spoils by chemical reactions, in the food and in the microbes that live on it. Cold slows nearly all of them, so milk lasts days in place of hours."],
      ["Baking", "The reactions that brown a crust are very slow below about 140 °C. That is why boiled bread dough stays pale and baked dough turns gold."],
      ["Fireflies", "Their light also comes from molecules reacting. On cool evenings they flash more slowly."],
    ],
    number: ["About 50×", "as many flashes at 50 °C as at 0 °C, although the molecules move only 9 percent faster."],
    wrong: ["A night in the freezer recharges a glow stick.", "It only slows the stick down. Molecules that have reacted are used up for good, and a stick that has burned out stays dark."],
    about: { name: "Reaction rate", wiki: "https://en.wikipedia.org/wiki/Reaction_rate" }, see: ["chemistry/catalyst", "chemistry/combustion"],
  },
};

function box(x, y, w, h) { return [S[0] + x * K, S[1] + y * K, w * K, h * K]; }
const TH = { h: 300, w: 11 }, reading = (T) => -52 - TH.w * 2 - (T / 100) * TH.h;
const tone = (look, b) => ramp([mix(look.night, look.water, 0.42), look.water, mix(look.water, look.chlorine, 0.6), shade(look.chlorine, 0.12), mix(look.chlorine, look.cream, 0.45)], b < 0.2 ? b * 1.25 : 0.25 + ((b - 0.2) / 0.8) * 0.75);

/** A glass of water with a glow stick and a thermometer in it. Ice floats in it while it is cold, steam leaves it when it is hot. */
function tumbler(g, look, x, { T, b, n, t }, inside) {
  if (x - 200 > g.env.view[2] || x + 200 < g.env.view[0]) return;
  const V = beaker({ at: [x, 0], w: 116, h: 318, flare: 8, thick: 7 }), level = -262, light = tone(look, b), ice = 1 - phase(T, 0, 16), steam = phase(T, 32, 62);
  g.with({ at: [x + 12, 1], scale: [1, 0.09] }, () => g.circle([0, 0], 158, { fill: g.radial([0, 0], 158, [[0, alpha(look.edge, 0.8)], [0.7, alpha(look.edge, 0.65)], [1, alpha(look.edge, 0)]]) })); glass(g, look, V, { part: "back", fill: 0.12 });
  liquid(g, look, V, { level, color: mix(look.water, light, 0.35), strength: 0.5, t, calm: 0.85 });
  thermometer(g, look, { at: [x + 60, -52], h: TH.h, w: TH.w, T }); range(6, (i) => g.type(String(i * 20), [x + 60 - TH.w * 1.3, reading(i * 20)], TH.w * 1.05, { fill: look.cream, anchor: "right" }));
  g.rect(x + 60 - TH.w * 0.24, reading(T), TH.w * 0.48, 8, { r: 2, fill: look.oxygen }).line([[x + 60, reading(T) + 2], [x + 60, -56]], { stroke: look.oxygen, thick: TH.w * 0.5 }).circle([x + 60, -52], TH.w * 1.08, { fill: look.oxygen, stroke: look.edge, width: 0.9 }).ellipse([x + 56, -56], 3.4, 2.2, { fill: look.cream, alpha: 0.85 }, -0.7);
  stick(g, look, foot(x), b, n, t, inside);
  if (ice > 0.02) for (const [dx, dy, r, a] of [[-92, 4, 30, 0.3], [-24, 8, 27, -0.25], [4, -15, 21, 0.5], [92, 6, 27, -0.12], [-66, -16, 24, 0.9]]) cube(g, look, [x + dx * lerp(0.92, 1, ice), level + dy + 1.6 * wobble(t * 0.7, dx) + 8 * (1 - ice)], r * Math.sqrt(ice), a + 0.05 * wobble(t * 0.5, dx + 4), light);
  glass(g, look, V, { part: "front" });
  if (steam > 0.01) for (let i = 0; i < 5; i++) { const c = mod(t * 0.13 + i / 5, 1), a = Math.sin(Math.PI * c) * steam * 0.17, x0 = x - 70 + 35 * i, p = range(20, (j) => { const u = j / 19; return [x0 + 15 * Math.sin(u * 4 + i * 2 + t * 0.6) * u, level - 14 - c * 110 - u * 105]; }); g.poly([...p.map((q, j) => [q[0] - 11 * Math.sin((j / 19) * Math.PI), q[1]]), ...[...p].reverse().map((q, j) => [q[0] + 11 * Math.sin((j / 19) * Math.PI), q[1]])], { fill: look.cream, alpha: a }); }
}
function cube(g, look, at, r, a, light) {
  const sq = (k, o = [0, 0]) => range(4, (i) => polar(r * k, a + Math.PI / 4 + (i * TAU) / 4, add(at, o))), c = mix(look.glass, light, 0.3), P = sq(1.2);
  g.poly(P, { fill: g.linear(P[2], P[0], [[0, alpha(shade(c, 0.3), 0.78)], [1, alpha(shade(c, -0.22), 0.62)]]), stroke: look.edge, width: 1.1, join: "round" }).poly(sq(0.78), { fill: alpha(look.cream, 0.26) }).line([P[1], P[2], P[3]].map((p) => add(p, [(at[0] - p[0]) * 0.1, (at[1] - p[1]) * 0.1])), { stroke: look.cream, width: 1.6, alpha: 0.9 });
}
/** A glow stick: a soft plastic tube, and in it the broken pieces of the thin glass vial that kept the two liquids apart. */
function stick(g, look, at, b, n, t, inside) {
  const c = tone(look, b), top = -L + 62, wide = 24, inner = 19.5, near = clamp((g.px - 0.03) / 0.2), core = 0.42 * near * phase(b, 0.06, 0.2); // lit from inside, brightest in the middle
  g.with({ at, rot: rad(LEAN) }, () => {
    for (const y of [-60, -170, -280]) g.glow([0, y], 125, c, 1.3 * halo(b));
    const tube = (w, a, z) => [...range(13, (i) => polar(w, Math.PI - (i / 12) * Math.PI, [0, a - w])), [w, z], [-w, z]];
    g.poly(tube(wide, 0, top + 4), { fill: mix(mix(look.glass, look.night, 0.5), c, 0.5), stroke: look.edge, width: 1.4 }).poly(tube(inner, -4, top + 26), { fill: g.linear([-inner, 0], [inner, 0], [[0, c], [0.42, shade(c, core)], [1, shade(c, -0.1 * near)]]) });
    g.ellipse([0, top + 26], inner, 4, { fill: shade(c, 0.35) });
    if (!inside) return;
  });
  inside?.();
  g.with({ at, rot: rad(LEAN) }, () => {
    const c2 = shade(c, 0.6);
    for (const [x, y, h, w, r] of [[-8, -34, 38, 9, 0.12], [7, -46, 52, 8, -0.1], [-3, -78, 30, 7, 0.5], [9, -92, 26, 6, 0.25], [-10, -88, 24, 6, -0.2]]) g.with({ at: [x, y], rot: r }, () => g.poly([[-w / 2, -h / 2 + 5], [w * 0.1, -h / 2], [w / 2, -h / 2 + 8], [w / 2, h / 2 - 3], [0, h / 2], [-w / 2, h / 2 - 7]], { fill: alpha(look.cream, 0.2), stroke: c2, width: 1 }));
    // each spark stands for the same number of reactions
    if (near > 0) for (let i = 0; i < Math.min(140, Math.ceil(n)); i++) { const w = clamp(n - i), u = mod(t / 2.3 + hash(i, 31), 1), a = Math.sin(Math.PI * clamp(u / 0.5)) * w * near; if (a > 0.02) { const p = [(hash(i, 32) - 0.5) * 30, lerp(-18, top + 40, hash(i, 33))]; g.glow(p, 13, look.cream, 0.7 * a).circle(p, 2.3 * a, { fill: look.cream }); } }
    g.line([[-wide + 3.4, -26], [-wide + 3.4, top + 14]], { stroke: look.cream, thick: 2.6, alpha: 0.35 + 0.5 * b }).line([[wide - 3, -40], [wide - 3, top + 40]], { stroke: shade(c, -0.4), thick: 2, alpha: 0.6 });
    const cap = mix(mix(look.glass, look.night, 0.42), c, 0.55), o = { stroke: look.edge, width: 1.4 };
    g.circle([0, -L - 2], 11, { stroke: look.edge, thick: 9 }).circle([0, -L - 2], 11, { stroke: cap, thick: 6.4 });
    g.poly([[-wide - 1, top + 8], [-wide - 1, top - 14], [-15, -L + 16], [-10, -L + 5], [10, -L + 5], [15, -L + 16], [wide + 1, top - 14], [wide + 1, top + 8]], { fill: g.linear([-wide, 0], [wide, 0], [[0, shade(cap, -0.1)], [0.25, shade(cap, 0.45)], [0.5, cap], [1, shade(cap, -0.4)]]), ...o }).line([[-wide - 1, top - 6], [wide + 1, top - 6]], { stroke: look.edge, width: 1, alpha: 0.6 });
  });
}

// ---- inside the liquid. Units: an oxygen atom has radius 100
const CC = bond("C", "C").d, CO = bond("C", "O").d, CO2 = bond("C", "O", 2).d, CH = bond("C", "H").d, OH = bond("O", "H").d, OO = bond("O", "O").d;
/** Diphenyl oxalate, true in every atom: two carbons side by side in the middle, each with a doubly bonded oxygen and, over another oxygen, a ring of six. */
const ESTER = (() => {
  const atoms = [], bonds = [], put = (el, p, to) => { atoms.push({ el, p: [p[0], p[1], 0] }); if (to != null) bonds.push([to, atoms.length - 1]); return atoms.length - 1; };
  const half = (v) => { const c = put("C", [v * CC / 2, 0]), at = atoms[c].p, d = put("O", add(at, polar(CO2, rad(60)), v), c), o = put("O", add(at, polar(CO, rad(-60)), v), c), r0 = add(atoms[o].p, [v * CO, 0]), mid = add(r0, [v * CC, 0]), ring = range(6, (i) => put("C", polar(CC, rad(180 + i * 60) + (v < 0 ? Math.PI : 0), mid), i ? undefined : o)); ring.forEach((a, i) => { bonds.push([a, ring[(i + 1) % 6]]); if (i) put("H", polar(CC + CH, rad(180 + i * 60) + (v < 0 ? Math.PI : 0), mid), a); }); return { c, d, o, ring }; };
  const l = half(-1), r = half(1); bonds.push([l.c, r.c]); return { atoms, bonds, l, r };
})();
/** The dye of a green glow stick, 9,10-bis(phenylethynyl)anthracene: three rings side by side and an arm above and below, each a triple bond and one more ring. */
const DYE = (() => {
  const d = CC, tri = bond("C", "C", 3).d, atoms = [], bonds = [], rings = [];
  const C = (x, y) => { const i = atoms.findIndex((a) => Math.hypot(a.p[0] - x, a.p[1] - y) < 20); return i < 0 ? atoms.push({ el: "C", p: [x, y, 0] }) - 1 : i; };
  const link = (a, b) => { if (!bonds.some((q) => q.includes(a) && q.includes(b))) bonds.push([a, b]); };
  const hex = (x, y) => { const v = range(6, (i) => C(...polar(d, rad(90 + 60 * i), [x, y]))); v.forEach((a, i) => link(a, v[(i + 1) % 6])); rings.push([x, y]); };
  for (const x of [0, -1, 1]) hex(x * Math.sqrt(3) * d, 0);
  for (const v of [-1, 1]) { hex(0, v * (4 * d + tri)); const arm = [1, 2, 2 + tri / d, 3 + tri / d].map((y) => C(0, v * y * d)); for (let i = 1; i < 4; i++) link(arm[i - 1], arm[i]); }
  const n = atoms.length; for (let i = 0; i < n; i++) { const p = atoms[i].p, r = rings.find((q) => Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - d) < 5); if (r && bonds.filter((q) => q.includes(i)).length === 2) bonds.push([i, atoms.push({ el: "H", p: [...add(r, [p[0] - r[0], p[1] - r[1]], (d + CH) / d), 0] }) - 1]); }
  return { atoms, bonds, rings };
})(), DYE0 = { atoms: DYE.atoms, bonds: [] }, DYES = [9, 18, 24, 5, 22, 30, 12, 27]; // which of the large molecules are dye
const QUICK = { atoms: ESTER.atoms, bonds: [] }; // for the crowd: the same molecule, its balls not fitted to each other
/** Hydrogen peroxide: two oxygens, a hydrogen on each. */
const PEROXIDE = { atoms: [{ el: "O", p: [-OO / 2, 0, 0] }, { el: "O", p: [OO / 2, 0, 0] }, { el: "H", p: [-OO / 2 - OH * 0.2, -OH * 0.75, OH * 0.62] }, { el: "H", p: [OO / 2 + OH * 0.2, -OH * 0.75, -OH * 0.62] }], bonds: [[0, 1], [0, 2], [1, 3]] };
const BIG = range(35, (i) => { const c = (i % 7) - 3, r = Math.floor(i / 7) - 2; return { at: [c * 2520 + (r % 2 ? 1180 : 0) + 260 * (hash(i, 41) - 0.5), r * 1500 + 300 * (hash(i, 42) - 0.5)], a: DYES.includes(i) ? (i === 18 ? -20 : 30 * (hash(i, 43) - 0.5)) : 70 * (hash(i, 43) - 0.5) + (hash(i, 44) > 0.7 ? 60 : 0), dye: DYES.includes(i), i, me: c === 0 && r === 0 }; }).map((p) => { const d = Math.hypot(p.at[0], p.at[1] * 1.5); return p.me || d > 4200 ? p : { ...p, at: p.at.map((v) => v * (1 + (4200 - d) / 9000)) }; });
const SMALL = range(42, (i) => { const c = (i % 7) - 3, r = Math.floor(i / 7) - 2.5; const v = Math.hypot(gauss(i, 51), gauss(i, 52), gauss(i, 53)) / Math.sqrt(3); return { at: [c * 2520 + (Math.round(r + 2.5) % 2 ? 700 : 1700) + 500 * (hash(i, 45) - 0.5), r * 1500 + 260 * (hash(i, 46) - 0.5)], v, dir: hash(i, 47) * TAU, i }; }).filter((p) => Math.hypot(p.at[0], p.at[1] * 1.4) > 1500).map((p) => {
  let at = p.at; // step aside until it lies on no large one
  for (let n = 0; n < 12; n++) for (const b of BIG) { const u = polar(1, rad(b.a + 8)), v = [at[0] - b.at[0], at[1] - b.at[1]], far = b.dye ? 1150 : 760, near = b.dye ? 980 : 640, l = clamp(v[0] * u[0] + v[1] * u[1], -far, far), q = [v[0] - u[0] * l, v[1] - u[1] * l], d = Math.hypot(...q) || 1; if (d < near) at = add(at, q, (near + 10 - d) / d); }
  return { ...p, at };
}).map((p, i, all) => { // the same spread of speeds, dealt out so that every part of the page has its share of slow and fast ones
  const far = (q) => Math.max(Math.abs(q.at[0]) / 1900, Math.abs(q.at[1]) / 2600), k = all.filter((q) => far(q) < far(p)).length, v = all.map((q) => q.v).sort((a, b) => b - a);
  return { ...p, v: v[(k * 3) % v.length] };
});

function crowd(g, look, s, env, t) {
  const seen = (100 * K) / g.px, a = clamp((seen - 2) / 3); if (a < 0.02) return;
  const FAR = seen < 15 ? QUICK : ESTER, M = (p) => [S[0] + p[0] * K, S[1] + p[1] * K], w = pace(s.T), drift = (i, far) => [far * w * wobble(t * 0.5 + i * 5, i), far * w * wobble(t * 0.5 + i * 9, i + 50)];
  const n = FLASHES * rate(s.T), shine = Object.fromEntries(DYES.map((i) => [i, 0])), flashes = [], swing = (p) => p.a + 7 * w * wobble(t * 0.4, p.i + 9);
  for (let i = 0; i < Math.min(140, Math.ceil(n)); i++) { const p = BIG[DYES[i % DYES.length]], u = mod(t / 2.3 + hash(i, 71), 1), e = Math.sin(Math.PI * clamp(u / 0.7)) * clamp(n - i); if (e > 0.02) { shine[p.i] = Math.max(shine[p.i], e); flashes.push([add(p.at, turn([1900 * (hash(i, 72) - 0.5), 900 * (hash(i, 73) - 0.5)], rad(p.a))), e, i]); } }
  const on = phase(s.lit, 0.56, 0.96) * (1 - phase(s.lit, 1.04, 1.7)), mine = add(BIG[18].at, drift(18, 70)); shine[18] = Math.max(shine[18], on);
  g.with({ alpha: a }, () => {
    if (on > 0.01) burst(g, look, M(mine), 1500 * K * on * (0.96 + 0.04 * wobble(t * 2, 5)), on * 0.9, 0.2);
    for (const p of BIG) if (!p.me) { const at = M(add(p.at, drift(p.i, 70))), quiet = p.i === 18 ? 0.45 * (1 - on) : 0.45; if (p.dye) dye(g, look, at, swing(p) + 90, shine[p.i], quiet, FAR === ESTER); else molecule(g, look, FAR, { at, k: K, mid: true, turn: swing(p), quiet }); }
    for (const p of SMALL) {
      const at = add(p.at, drift(p.i + 100, 110)), len = 760 * p.v * w * phase(s.arrows, 0, 1), fast = clamp((p.v * w - 1.356) / 0.006 + 0.5); // red once it is over the mark
      molecule(g, look, PEROXIDE, { at: M(at), k: K, mid: true, turn: tumble(p.i, t, 1.6, 7), quiet: 0.45 * (1 - fast) });
      if (len > 40) g.arrow(M(add(at, polar(150, p.dir))), M(add(at, polar(150 + len, p.dir))), { stroke: mix(look.ink, shade(look.oxygen, -0.25), fast), width: lerp(2.2, 4.2, fast), head: lerp(9, 14, fast) });
    }
    for (const [p, e, i] of flashes) burst(g, look, M(p), 430 * K * e, e, i);
    meeting(g, look, s, M, t, mine);
  });
}
/** A dye molecule. Its rings fill with light when it takes up the energy of a hit. */
function dye(g, look, at, a, e, quiet, sharp) {
  if (e > 0.02) g.glow(at, 1700 * K, look.cream, 0.6 * e);
  g.poly(DYE.rings.map((r) => range(6, (i) => add(at, turn(polar(CC, rad(90 + 60 * i), r), rad(a)), K))), { fill: mix(mix(look.chlorine, look.cream, 0.3), look.cream, e), alpha: 0.6 + 0.4 * e });
  molecule(g, look, sharp ? DYE : DYE0, { at, k: K, turn: a, quiet });
}
/** A flash. */
function burst(g, look, at, r, e, seed = 0) { g.glow(at, r * 2.1, look.cream, 0.75 * e); g.poly(range(24, (i) => polar(r * (i % 2 ? 0.26 : i % 4 ? 0.62 : 1), (i / 24) * TAU + seed, at)), { fill: look.cream, alpha: 0.95 * Math.min(1, e * 1.4) }); }

/** The followed pair: a small molecule that bounces off the large one, then another that hits it hard. */
function meeting(g, look, s, M, t, goal) {
  // the soft knock. Dots mark where it was at equal moments, so close dots mean slow
  const hitAt = [70, -372], from = [4700, -5000], to = [-800, -720], gone = [-5200, -2700], soft = s.soft, P = soft < 0.55 ? add(from, [hitAt[0] - from[0], hitAt[1] - from[1]], soft / 0.55) : soft < 1 ? add(hitAt, [to[0] - hitAt[0], to[1] - hitAt[1]], phase(soft, 0.55, 1) * 0.5 + ((soft - 0.55) / 0.45) * 0.5) : add(to, [gone[0] - to[0], gone[1] - to[1]], clamp(soft - 1));
  const q = (a, b) => phase(s.hard, a, b), knock = 34 * phase(soft, 0.55, 0.8) * (1 - phase(soft, 0.8, 1)), trail = phase(soft, 0.1, 0.5) * (1 - phase(soft, 1, 1.35));
  if (trail > 0.01) { const back = [from[0] - hitAt[0], from[1] - hitAt[1]], u = 1 / Math.hypot(...back), out = [to[0] - hitAt[0], to[1] - hitAt[1]], v = 1 / Math.hypot(...out); for (let i = 1; i < 22; i++) { const d = i * 108; if (soft > 0.5) g.circle(M(add(hitAt, back, d * u)), 15 * K, { fill: look.ink, alpha: trail }); if (d < Math.hypot(P[0] - hitAt[0], P[1] - hitAt[1]) - 190 && soft > 0.55) g.circle(M(add(hitAt, out, d * v)), 15 * K, { fill: look.ink, alpha: trail }); } }
  if (soft > 0.01 && soft < 1.99) molecule(g, look, PEROXIDE, { at: M(P), k: K, mid: true, turn: [["x", 180 + 40 * soft], ["z", -20 - 150 * phase(soft, 0.5, 1.4)]] });
  // the hard one
  const start = [5600, -5100], land = [0, -70], fly = q(0, 0.3), c = [lerp(start[0], land[0], s.hard < 0.3 ? s.hard / 0.3 : 1), lerp(start[1], land[1], s.hard < 0.3 ? s.hard / 0.3 : 1)];
  const E = ESTER, atoms = E.atoms.map((a) => ({ el: a.el, p: [a.p[0], a.p[1] + knock, 0] })), at = (i, p, k) => { atoms[i].p = [lerp(atoms[i].p[0], p[0], k), lerp(atoms[i].p[1], p[1], k), 0]; };
  const part = q(0.4, 0.92), A = [-215, -505], B = [215, 505], lean = rad(-14);
  for (const [h, v] of [[E.l, -1], [E.r, 1]]) for (const i of [h.o, ...h.ring, ...h.ring.slice(1).map((r) => E.bonds.find(([a, b]) => a === r && E.atoms[b].el === "H")[1])]) atoms[i].p = [atoms[i].p[0] + v * 330 * part, atoms[i].p[1] - v * 30 * part, 0];
  const ends = (C, v) => polar(CO2 * v, lean, C);
  at(E.l.c, A, q(0.36, 0.9)); at(E.r.c, B, q(0.36, 0.9)); at(E.l.d, ends(A, -1), q(0.36, 0.88)); at(E.r.d, ends(B, 1), q(0.36, 0.88));
  const bonds = [...E.bonds];
  if (s.hard > 0.001) {
    const go = q(0.34, 0.86), z = lerp(205, 0, q(0.5, 0.84)), spin = rad(-30 * (1 - fly)), O1 = add(c, polar(-OO / 2, spin)), O2 = add(c, polar(OO / 2, spin)), mixp = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const oL = atoms[E.l.o].p, oR = atoms[E.r.o].p, hv = polar(OH, rad(-72)), i1 = atoms.push({ el: "O", p: [...mixp(O1, ends(A, 1), go), z] }) - 1, i2 = atoms.push({ el: "O", p: [...mixp(O2, ends(B, -1), go), z + 4] }) - 1;
    const h1 = atoms.push({ el: "H", p: [...mixp(add(O1, [-OH * 0.72, -OH * 0.6]), add(oL, hv), go), z * 1.1] }) - 1, h2 = atoms.push({ el: "H", p: [...mixp(add(O2, [OH * 0.72, -OH * 0.6]), add(oR, hv, -1), go), z * 1.1] }) - 1;
    bonds.push([i1, i2], [i1, h1], [i2, h2], [E.l.o, h1], [E.r.o, h2], [E.l.c, i1], [E.r.c, i2]);
    const d = [start[0] - land[0], start[1] - land[1]], u = 1 / Math.hypot(...d), shown = q(0.24, 0.32); // its dots are as far apart as it is fast
    for (let i = 1; i < 9; i++) g.circle(M(add(c, d, i * 390 * u)), 30 * K, { fill: shade(look.oxygen, -0.3), alpha: shown * (1 - 0.0 * i) });
  }
  molecule(g, look, { atoms, bonds }, { at: M([0, 0]), k: K });
  // the energy left over: a spark between the pieces, which then jumps to the dye
  const spark = q(0.62, 0.96) * (1 - phase(s.lit, 0.52, 0.66)); if (spark > 0.01) { const j = phase(s.lit, 0.04, 0.6), p = [goal[0] * j, goal[1] * j + 620 * Math.sin(Math.PI * j)], e = spark * (0.93 + 0.07 * wobble(t * 3, 2)); g.glow(M(p), 900 * K, look.cream, 0.6 * e); burst(g, look, M(p), 190 * K * e, spark, 0.1 + j * 2); g.circle(M(p), 74 * K * spark, { fill: shade(look.cream, 0.6) }); }
}
