// A bridge pier in a river, the stones inside it, and the grains of cement between the stones as they grow needles.
// Strength by the day: 0 at 6 hours, then 8, 15, 23, 35 and 41 MPa at 1, 3, 7, 28 and 90 days, straight lines between them on a scale of doubling time.
import { TAU, add, clamp, dist, hash, lerp, phase, polar, range, smooth, spread, through, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { crackPath, gash, stone, stones } from "./parts.mjs";

const AGE = [[0.25, 0], [1, 8], [3, 15], [7, 23], [28, 35], [90, 41]];
const strength = (day) => { const i = Math.max(1, AGE.findIndex((a) => a[0] >= day)), a = AGE[i - 1], b = AGE[i]; return day <= 0.25 ? 0 : day >= 90 ? 41 : lerp(a[1], b[1], Math.log(day / a[0]) / Math.log(b[0] / a[0])); };
const ageFor = (mpa) => { const i = Math.max(1, AGE.findIndex((a) => a[1] >= mpa)), a = AGE[i - 1], b = AGE[i]; return a[0] * (b[0] / a[0]) ** clamp((mpa - a[1]) / (b[1] - a[1])); };
const grown = (day) => Math.sqrt(strength(day) / 41);                                       // how much of their full length the needles have

// ---- Inside the pier, in units of its own: four big stones around a gap, and in the gap the powder, drawn far too large
const K = 0.1, BIG = [{ p: [-64, -42], r: 45, i: 3 }, { p: [60, -46], r: 42, i: 8 }, { p: [-52, 56], r: 41, i: 12 }, { p: [66, 46], r: 45, i: 6 }];
const GRAVEL = [...BIG, ...stones({ box: [-640, -420, 1280, 840], seed: 5, big: 46, small: 5, n: 330, avoid: [[-112, -92, 226, 200]] })];
const GRAINS = (() => { const out = [{ p: [-1.5, 1], r: 3.7, i: 0 }, { p: [8.3, -2.2], r: 3.3, i: 1 }]; for (let i = 2; i < 9000 && out.length < 190; i++) { const p = [spread(i, 1) * 72, spread(i, 2) * 62], r = (1.6 + 2.2 * hash(i, 3)) * (i < 2500 ? 1 : 0.7); if (out.some((o) => dist(o.p, p) < o.r + r + 2.9) || BIG.some((b) => dist(b.p, p) < b.r + r + 0.8)) continue; out.push({ p, r, i }); } return out; })();
function grain(g, look, { p, r, i }, k) { // a grain of cement and its needles. It is used up from the outside as they grow
  const n = Math.round(30 + r * 9), core = r * (1 - 0.34 * k), pale = mix(look.concrete, look.cream, 0.62), L = range(n, (j) => { const a = ((j + 0.7 * hash(i * 40 + j, 5)) / n) * TAU, late = 0.45 * hash(i * 40 + j, 6), len = (2.4 + 3 * hash(i * 40 + j, 7)) * smooth(clamp((k * 1.45 - late) / 1)); return { a, len, w: 0.17 + 0.16 * hash(i * 40 + j, 8), j }; });
  const needles = (odd) => { for (const q of L) if ((q.j % 2 === 1) === odd && q.len > 0.05) { const d = [Math.cos(q.a), Math.sin(q.a)], m = [-d[1], d[0]], b = add(p, d, core * 0.8), e = add(p, d, core * 0.92 + q.len); g.poly([add(b, m, q.w), add(add(e, d, -q.len * 0.3), m, q.w * 0.75), e, add(add(e, d, -q.len * 0.3), m, -q.w * 0.75), add(b, m, -q.w)], { fill: odd ? shade(pale, -0.12) : pale, stroke: mix(look.edge, look.concrete, 0.25), width: 0.8 }); } };
  needles(true); needles(false); const s = range(9, (j) => polar(core * (0.86 + 0.24 * hash(i * 9 + j, 9)), ((j + 0.5 * hash(i * 9 + j, 10)) / 9) * TAU, p)), c = mix(look.carbon, look.concrete, 0.34 + 0.14 * hash(i, 11));
  g.poly(s, { fill: c, stroke: look.edge, width: 1.3, join: "round" }).poly(s.map((v) => add(p, [v[0] - p[0], v[1] - p[1]], 0.6)).map((v) => add(v, [-core * 0.12, -core * 0.14])), { fill: shade(c, 0.24), alpha: 0.8 });
}
function gap(g, look, k, box) { g.rect(...box, { fill: mix(mix(look.water, look.glass, 0.24), look.concrete, 0.94 * k) }); for (const q of GRAINS) if (q.p[0] > box[0] - 9 && q.p[0] < box[0] + box[2] + 9 && q.p[1] > box[1] - 9 && q.p[1] < box[1] + box[3] + 9) grain(g, look, q, k); }
const HOLE = range(26, (i) => polar(66 * (0.88 + 0.2 * hash(i, 41)), (i / 26) * TAU));

// ---- The bridge. 160 units are a meter
const WL = 130, BED = 420, W = 320;
function river(g, look, front, view, from = WL) { const a = view[0] - 40, b = view[2] + 40, wave = (y, s) => range(70, (i) => { const x = lerp(a, b, i / 69); return [x, y + 3.4 * Math.sin(x / 46 + s) + 2 * Math.sin(x / 19 + s * 2)]; });
  if (!front) { g.poly([...wave(from - 12, 2), [b, BED + 6], [a, BED + 6]], { fill: g.linear([0, from], [0, BED], [[0, shade(look.water, 0.1)], [1, shade(look.water, -0.24)]]) }); return; }
  g.poly([...wave(from, 0), [b, BED + 14], [a, BED + 14]], { fill: g.linear([0, from], [0, BED], [[0, alpha(shade(look.water, 0.3), 0.55)], [1, alpha(shade(look.water, -0.1), 0.72)]]) }).line(wave(from, 0), { stroke: look.spark, width: 2.2, alpha: 0.85 });
  g.line(range(26, (i) => { const x = lerp(a, b, hash(i, 51)), y = from + 14 + 90 * hash(i, 52) ** 2, l = 40 + 90 * hash(i, 53); return range(9, (j) => [x + (j / 8) * l, y + 2.4 * Math.sin(j * 0.9 + i)]); }), { stroke: shade(look.water, 0.62), width: 1.4, alpha: 0.6 }); }
function pier(g, look, view, cut, day) {
  const c = look.concrete, S = 74, a = view[0] - 40, b = view[2] + 40, pen = { stroke: look.edge, width: 1.9, join: "round" };
  river(g, look, false, view); g.poly([[a, BED + 900], ...range(50, (i) => [lerp(a, b, i / 49), BED + 7 * wobble(i / 3, 6)]), [b, BED + 900]], { fill: g.linear([0, BED], [0, BED + 120], [[0, mix(look.wood, look.concrete, 0.3)], [1, shade(look.wood, -0.35)]]), stroke: look.edge, width: 1.4 }); for (let i = 0; i < 170; i++) { const x = lerp(-1300, 1300, hash(i, 81)), r = 5 + 13 * hash(i, 82) ** 2, q = shade(mix(look.concrete, look.wood, hash(i, 83)), -0.12 + 0.2 * spread(i, 84)); if (x > a - 30 && x < b + 30) g.ellipse([x, BED + 16 + 330 * hash(i, 85) ** 1.5], r * 1.5, r, { fill: q, stroke: look.edge, width: 0.9 }); }
  g.poly([[W, -380], [W + S, -400], [W + S, BED - 14], [W, BED + 10]], { fill: g.linear([W, 0], [W + S, 0], [[0, shade(c, -0.34)], [1, shade(c, -0.5)]]), ...pen });
  const body = [[-W, -380], [W, -380], [W, BED + 10], [-W, BED + 10]]; g.poly(body, { fill: g.linear([-W, -380], [W, BED], [[0, shade(c, 0.26)], [0.45, shade(c, 0.1)], [1, shade(c, -0.1)]]), ...pen });
  g.with({ clip: body }, () => { for (let i = 0; i < 15; i++) { const y = -380 + i * 56; g.rect(-W, y, 2 * W, 56, { fill: i % 3 ? shade(c, 0.05 * spread(i, 9)) : shade(c, -0.09), alpha: 0.22 }).line([[-W, y], [W, y]], { stroke: shade(c, -0.36), width: 1.1, alpha: 0.6 }).line([[-W, y + 2.4], [W, y + 2.4]], { stroke: shade(c, 0.5), width: 1, alpha: 0.5 }); g.line(range(4, (j) => range(16, (k) => [-W + k * 43, y + 9 + j * 12 + 2.4 * wobble(k / 2 + i * 3 + j, 12)])), { stroke: shade(c, -0.22), width: 0.8, alpha: 0.24 }); }
    for (const y of [-296, -128, 40, 208]) for (const x of [-214, 214]) g.circle([x, y], 9, { fill: shade(c, -0.56), stroke: look.edge, width: 1.1 }).arc([x, y], 9.5, 0.2, 2.4, { stroke: shade(c, 0.55), width: 1.2 }); // where rods held the wooden form together
    for (let i = 0; i < 150; i++) g.circle([spread(i, 21) * W, lerp(-380, BED, hash(i, 22))], 0.9 + 2.3 * hash(i, 23) ** 3, { fill: shade(c, -0.45), alpha: 0.5 }); // air bubbles
    g.rect(-292, -300, 34, 720, { fill: look.cream, alpha: 0.86 }); for (let i = 0; i < 45; i++) g.rect(i % 5 ? -276 : -292, -300 + i * 16, i % 5 ? 18 : 34, 5, { fill: look.ink, alpha: 0.85 }); for (const [n, y] of [[5, -188], [4, -28], [3, 132], [2, 292]]) g.type(String(n), [-246, y], 46, { fill: look.ink, base: "middle", weight: 600, alpha: 0.85 }); // the height of the water, in meters
    g.poly([...range(40, (i) => [lerp(-W, W, i / 39), WL - 26 + 9 * wobble(i / 2.4, 14)]), [W, BED + 20], [-W, BED + 20]], { fill: mix(look.bottle, c, 0.45), alpha: 0.4 }); });
  const cap = [[-W, -380], [-W - 190, -468], [-W - 190, -500], [W + 190, -500], [W + 190, -468], [W, -380]]; g.poly(cap, { fill: g.linear([0, -500], [0, -380], [[0, shade(c, 0.16)], [1, shade(c, -0.22)]]), ...pen }); g.rect(a, -560, b - a, 60, { fill: g.linear([0, -560], [0, -500], [[0, shade(c, 0.34)], [0.25, shade(c, 0.12)], [1, shade(c, -0.24)]]), stroke: look.edge, width: 1.9 }).line([[a, -548], [b, -548]], { stroke: shade(c, -0.4), width: 1 });
  if (cut > 0) { const h = HOLE.map(([x, y]) => [x * cut, y * cut]); g.poly(h.map((p) => add(p, [-1.6, -2])), { fill: shade(c, -0.5) }); g.with({ clip: h }, () => g.with({ scale: K }, () => { const v = view.map((q) => q / K), k = grown(day); g.rect(-700, -700, 1400, 1400, { fill: mix(mix(look.water, look.concrete, 0.62), look.concrete, clamp(0.35 + k)) });
      const fine = view[2] - view[0] < 30; for (let i = 0; i < 900; i++) { const p = [spread(i, 61) * 640, spread(i, 62) * 460]; if (Math.abs(p[0]) < 118 && Math.abs(p[1]) < 100) continue; if (p[0] > v[0] && p[0] < v[2] && p[1] > v[1] && p[1] < v[3]) g.circle(p, 0.9 + 2 * hash(i, 63), { fill: mix(look.concrete, hash(i, 64) < 0.5 ? look.carbon : look.cream, 0.5), alpha: 0.8 }); }
      const t = 1 - phase(view[2] - view[0], 22, 46); if (t > 0) g.with({ alpha: t }, () => gap(g, look, k, [-130, -112, 260, 224])); for (const q of GRAVEL) if (q.p[0] + q.r > v[0] && q.p[0] - q.r < v[2] && q.p[1] + q.r > v[1] && q.p[1] - q.r < v[3]) stone(g, look, q, {}); })); g.poly(h, { stroke: look.edge, width: 1.8, join: "round" }); }
  river(g, look, true, view);
}

// ---- A cube as wide as a hand, in a tank, and the cars that it can carry: one small car weighs about a tonne, and 1 MPa on 10 by 10 cm is one tonne
const CAR = [78, 31], TOP = 4, PAINT = ["clay", "tin", "steel", "bottle", "chain", "wood"], cap = (s) => (s.water > 0.5 ? 41 : 15);
function car(g, look, x, y, i) { const c = look[PAINT[(i * 5 + Math.floor(i / 6) * 2) % 6]]; g.poly([[x + 3, y - 6], [x + 4, y - 15], [x + 17, y - 18], [x + 26, y - 28], [x + 50, y - 28], [x + 61, y - 18], [x + 74, y - 15], [x + 75, y - 6]], { fill: g.linear([0, y - 28], [0, y - 5], [[0, shade(c, 0.3)], [1, shade(c, -0.2)]]), stroke: look.edge, width: 1.2, join: "round" }).poly([[x + 22, y - 18], [x + 28, y - 25.5], [x + 37, y - 25.5], [x + 37, y - 18]], { fill: shade(look.glass, -0.15) }).poly([[x + 40, y - 18], [x + 40, y - 25.5], [x + 49, y - 25.5], [x + 56, y - 18]], { fill: shade(look.glass, -0.15) });
  for (const w of [18, 60]) g.circle([x + w, y - 6], 6, { fill: look.carbon, stroke: look.edge, width: 1 }).circle([x + w, y - 6], 2.6, { fill: shade(look.steel, 0.4) }); }
const lastCar = (load) => { const i = Math.max(0, Math.round(load) - 1); return [-195 + (i % 6) * CAR[0], TOP - 30 - Math.floor(i / 6) * CAR[1] + (load < 0.5 ? 8 : 0)]; };
function cube(g, look, s) {
  const most = cap(s), over = clamp((s.load - most) / 3), wet = s.water > 0.5, day = Math.min(wet ? 90 : 3, ageFor(Math.min(s.load, 41))), k = grown(Math.max(0.3, day)), c = look.concrete, n = Math.floor(s.load + 0.001), part = s.load - n, sink = 26 * over, tilt = 0.075 * over, lev = lerp(236, 36, s.water);
  g.shadow([0, 268], 330, 16, 0.5); g.poly([[-270, -50], [270, -50], [270, 254], [-270, 254]], { fill: look.glass, alpha: 0.25 });
  g.poly([[-118, TOP + sink], [118, TOP + sink], [118 + 14 * over, 130], [118, 246], [-118, 246], [-118 - 14 * over, 130]], { fill: mix(mix(look.water, c, 0.55), c, clamp(0.4 + k)), stroke: look.edge, width: 1.9, join: "round" });
  g.with({ clip: [[-117, TOP + sink], [117, TOP + sink], [117, 245], [-117, 245]] }, () => g.with({ at: [-10, 128 + sink / 2], scale: [8.6, 8.6 * (1 - over * 0.1)] }, () => gap(g, look, k, [-14, -16, 32, 32])));
  if (over > 0.02) for (const [a, b, sd] of [[[-96, TOP + sink], [-30, 132], 3], [[96, TOP + sink], [26, 138], 5], [[-92, 246], [-24, 140], 8], [[94, 246], [22, 142], 9]]) { const p = crackPath(a, b, { seed: sd, rough: 13, step: 12 }), m = Math.max(2, Math.ceil(p.length * over)); gash(g, look, p.slice(0, m), { open: 13 * over, taper: 34 }); }
  g.poly([[-270, lev], ...range(40, (i) => [lerp(-270, 270, i / 39), lev + 1.6 * Math.sin(i * 0.9)]), [270, lev], [270, 252], [-270, 252]], { fill: alpha(shade(look.water, 0.3), 0.3) }).line(range(40, (i) => [lerp(-270, 270, i / 39), lev + 1.6 * Math.sin(i * 0.9)]), { stroke: look.spark, width: 2, alpha: 0.85 });
  g.line([[-270, -50], [-270, 254], [270, 254], [270, -50]], { stroke: look.edge, thick: 11, join: "round", cap: "round" }).line([[-270, -50], [-270, 254], [270, 254], [270, -50]], { stroke: mix(look.glass, look.bottle, 0.35), thick: 7, join: "round", cap: "round" }).line([[-272, -44], [-272, 246]], { stroke: look.spark, width: 1.4 });
  g.with({ at: [0, TOP + sink], rot: tilt }, () => { g.rect(-244, -16, 488, 16, { r: 3, fill: g.linear([0, -16], [0, 0], [[0, shade(look.steel, 0.5)], [0.4, look.steel], [1, shade(look.steel, -0.4)]]), stroke: look.edge, width: 1.6 }); for (let i = 0; i <= n && i < 41.5; i++) { const x = -234 + (i % 6) * CAR[0], y = -16 - Math.floor(i / 6) * CAR[1], down = i === n ? 1 - part : 0; if (i === n && part < 0.02) continue; car(g, look, x, y - 500 * smooth(down) ** 2, i); } });
  return { day, over };
}

export default {
  ask: "How does concrete get hard under water?",
  opening: { day: 0.02, cut: 0, play: 0, load: 8, water: 1 },
  frame: [-760, -720, 1520, 1190], tall: [-520, -720, 1040, 1280],
  title: { set: { day: 90 }, room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [-450, -330, 900, 562], tall: [-210, -500, 420, 900], at: "c", on: "concrete" },
  beats: [
    { say: "A pier of concrete holds up a bridge. It was poured into the river as gray mud, and it got hard down there in the water.", set: { day: 90 }, frame: [-590, -720, 1180, 1190], tall: [-430, -640, 880, 1040], at: "l" },
    { say: "Go back to the day it was poured and look inside. Stones and sand lie in a soup of cement powder and water.", set: { cut: 1 }, frame: [-40, -26, 80, 50], tall: [-25, -32, 50, 66], at: "bl" },
    { say: "Between two stones, the grains of powder float free. (They are drawn far too large.) Nothing holds them yet.", set: { cut: 1, day: 0.02 }, frame: [-3.4, -2.3, 6.8, 4.25], tall: [-2, -2.6, 4, 5.6], at: "br" },
    { say: "Concrete doesn't harden\nby drying. It grows.", size: "l", set: { cut: 1, day: 0.62 }, frame: [-6.2, -4.55, 9.4, 5.9], tall: [-3.4, -4, 4.6, 6], room: [0, 0, 1, 1], at: "tl", on: "concrete" },
    { say: "The powder joins with the water, and the two of them grow into needles. After a day, the needles of one grain reach in between the needles of the next.", set: { cut: 1, day: 1.4 }, frame: [-0.85, -0.85, 2.4, 1.6], tall: [-0.5, -1.1, 1.7, 2.3], at: "bl" },
    { say: "After four weeks they have filled most of the gaps, and stones, sand and needles are one solid piece.", set: { cut: 1, day: 28 }, frame: [-3.1, -7, 11.6, 7.25], tall: [-2.6, -3.4, 5.2, 7.2], room: [0, 0, 1, 1], at: "tr", on: "concrete" },
    { say: "The water becomes part of the needles, so a river around them helps. While there is water, they keep growing, and the pier keeps getting stronger.", set: { day: 90, cut: 0 }, frame: [-370, -420, 800, 560], tall: [-370, -480, 780, 920], at: "r" },
  ],
  play: { say: "Pile cars on a cube as wide as your hand. (The cars are drawn small.) Then drain the tank on day 3, and pile on more.", set: { play: 1, load: 14 }, frame: [-310, -275, 620, 610], tall: [-292, -290, 584, 640], at: "l" },
  handles: [
    { key: "load", min: 0, max: 41, step: 1, glide: true, label: "Cars on the cube", value: (s) => (s.load > cap(s) ? "Too many cars. The needles stopped growing on day 3, and the cube breaks" : `${Math.floor(s.load)} cars. The cube can carry them from day ${Math.max(1, Math.round(ageFor(s.load)))}`), from: 8, at: (s) => { const [x, y] = lastCar(s.load); return [x, y + 26 * clamp((s.load - cap(s)) / 3)]; }, drag: ([x, y]) => (y > TOP - 19 ? 0 : clamp(Math.floor((TOP - 14 - y) / CAR[1]) * 6 + clamp(Math.floor((x + 234) / CAR[0]), 0, 5) + 1, 0, 41)) },
    { keys: ["water", "load"], ranges: [[0, 1], [0, 41]], label: ["Water in the tank", null], drag: (p, s) => { const water = clamp((236 - p[1]) / 200); return { water, load: water > 0.5 ? s.load : Math.min(15, s.load) }; }, value: (s) => (s.water > 0.5 ? "The cube is under water and keeps getting harder" : "The tank was drained on day 3. The cube dries from the outside in, and slowly stops getting harder"), from: 8, at: (s) => [206, lerp(236, 36, s.water)] },
  ],
  draw(g, s, env) {
    const { look, view } = env, tall = view[3] - view[1], up = phase(s.play, 0.05, 0.75), come = 1 - phase(s.play, 0.1, 0.75);
    if (up < 1) g.with({ at: [0, 1.5 * tall * up] }, () => pier(g, look, [view[0], view[1] - 1.5 * tall * up, view[2], view[3] - 1.5 * tall * up], clamp(s.cut * 1.6), s.day));
    if (s.play > 0) g.with({ at: [0, -1.4 * tall * come] }, () => { const r = cube(g, look, s), d = r.day; g.label(r.over > 0 ? "crushed" : d < 0.95 ? `${Math.max(6, Math.round(d * 24))} hours` : `day ${Math.round(d)}`, [-270, 300], { size: 28, serif: true, anchor: "start" }).label(`${Math.floor(s.load)} car${Math.floor(s.load) === 1 ? "" : "s"}`, [270, 300], { size: 28, serif: true, anchor: "end" }); });
  },
  notes: {
    answer: "Concrete doesn't harden by drying. Cement powder joins with water and grows tiny needles and crumpled sheets of new mineral, which reach from grain to grain and lock the sand and stones together. The water becomes part of them, so being under water helps. Keeping concrete wet while it hardens is called curing.",
    meet: [
      ["A new sidewalk", "Workers cover it with wet cloth or plastic. If it dries out in the first days, it stops getting stronger."],
      ["Rome", "The dome of the Pantheon was finished around the year 128. It is still the largest in the world made of concrete with no steel in it."],
      ["A warm wall", "Fresh concrete heats up as the needles grow. In a big dam the heat can take years to leave."],
    ],
    number: ["35 MPa", "What ordinary concrete can bear after four weeks. That is 35 small cars on a square as wide as your hand."],
    wrong: ["Cement and concrete are the same thing.", "Cement is the gray powder. Concrete is cement, water, sand and stones."],
    about: { name: "Concrete", wiki: "https://en.wikipedia.org/wiki/Concrete" }, see: ["materials/reinforced-concrete", "architecture/dome", "chemistry/crystallization", "geology/sedimentary-rock"],
  },
};
