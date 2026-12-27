// People built from turned wooden rings. A coin picks each ring, thick or thin. Sorted by height they make a hill, because there are more ways to be in the middle.
import { TAU, clamp, hash, lerp, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { counter, dot, levels, normal } from "./parts.mjs";

const N = 48, RINGS = 8, WIDE = 13, COL = 64, sizes = (n) => ({ thick: 76 / n, thin: 38 / n });
/** One person: a list of coin tosses, 1 for a thick red ring. */
const toss = (i, seed, n = RINGS) => range(n, (k) => (hash(i * 13 + k * 101, seed) < 0.5 ? 1 : 0));
const crowdOf = (seed) => { const people = range(N, (i) => toss(i, seed)), reds = people.map((p) => p.reduce((a, b) => a + b, 0)), row = levels(reds), many = range(RINGS + 1, (k) => reds.filter((r) => r === k).length);
  // each height is a column two people wide. One left over stands in the middle of the last row
  return people.map((rings, i) => ({ rings, tall: 38 + reds[i] * 4.75, x: (reds[i] - RINGS / 2) * COL + (row[i] === many[reds[i]] - 1 && row[i] % 2 === 0 ? 0 : (row[i] % 2 ? 14.5 : -14.5)), row: Math.floor(row[i] / 2), from: [((i % 12) - 5.5) * 36 + (hash(i, 7) - 0.5) * 22 + (Math.floor(i / 12) % 2) * 16, Math.floor(i / 12) * 74 + (hash(i, 8) - 0.5) * 30] })); };
const FIRST = crowdOf(208), HERO = 5;
// every person that four rings can make: 16 of them, in lines of 1, 4, 6, 4 and 1
const FOUR = range(16, (m) => range(4, (k) => (m >> k) & 1)), FCOL = FOUR.map((r) => r.reduce((a, b) => a + b, 0)), FROW = levels(FCOL), WAYS = [1, 4, 6, 4, 1], BX = 520;
const MANY = range(9, (i) => toss(i, 31, 40)), CX = 960;

/** A person of rings standing at p. v: { S, C } is how the view is tilted. apart: 0 to 1 lifts the rings off each other. */
function figure(g, look, [x, y], rings, v, { apart = 0, unit = 1, a = 1, w = WIDE, shadow = 1 } = {}) {
  const { S, C } = v, n = rings.length, { thick, thin } = sizes(n), q = (w * unit) / g.px, W = w * unit;
  g.with({ alpha: a }, () => {
    if (shadow && q > 4) g.shadow([x + 4 * unit, y + 1], W * 1.45, W * 1.45 * Math.max(0.36, S), 0.5 * shadow);
    let z = 0; const arc = (r, h, a0, a1, m) => range(m + 1, (i) => { const t = lerp(a0, a1, i / m); return [x + r * Math.cos(t), y - h * C + r * S * Math.sin(t)]; }), m = q > 26 ? 24 : 10, tops = [];
    rings.forEach((red, k) => {
      const h = (red ? thick : thin) * unit, z0 = lerp(z, k * 25 * unit + 4, apart), z1 = z0 + h, c = red ? look.red : look.blue, R = W * (red ? 1 : 0.93); z += h; tops.push(z1);
      if (apart > 0.02) g.line([[x, y - z0 * C], [x, y - (k ? tops[k - 1] : 0) * C]], { stroke: look.edge, thick: 5 * unit + 2 * g.px, cap: "butt" }).line([[x, y - z0 * C], [x, y - (k ? tops[k - 1] : 0) * C]], { stroke: look.wood, thick: 5 * unit, cap: "butt" });
      const shape = [...arc(R, z0, Math.PI, 0, m), ...arc(R, z1, 0, Math.PI, m)];
      g.poly(shape, { fill: q > 9 ? g.linear([x - R, 0], [x + R, 0], [[0, shade(c, -0.12)], [0.22, shade(c, 0.3)], [0.45, c], [1, shade(c, -0.42)]]) : c, stroke: look.edge, width: q > 14 ? 1.1 : 0.7 });
      if (S > 0.6 || k === n - 1 || !rings[k + 1] !== !red || apart > 0.02) g.ellipse([x, y - z1 * C], R, R * S, { fill: shade(c, 0.22), stroke: look.edge, width: q > 14 ? 1 : 0.6 });
    });
    const top = lerp(z, tops.at(-1) + 16 * unit * apart, apart > 0 ? 1 : 0);
    if (apart > 0.02) g.line([[x, y - tops.at(-1) * C], [x, y - top * C - 4]], { stroke: look.wood, thick: 5 * unit, cap: "butt" });
    dot(g, look, [x, y - (top + 8.6 * unit) * C], { r: 10 * unit, color: look.wood });
  });
}
/** Long shadows on the floor, all in one stroke so they never double up. list: [foot, height] */
const cast = (g, look, v, list, w = WIDE, a = 0.17) => g.line(list.map(([[x, y], h]) => [[x + 3, y], [x + 4 + h * 0.62, y + h * 0.14 * v.S]]), { stroke: look.shadow, thick: 2 * w * Math.max(0.42, v.S) * 0.86, alpha: a });
/** The painted floor: n lanes, each one a height, from y = far at the back to y = near at the front. */
function floor(g, look, v, { x: mid = 0, n = RINGS + 1, col = COL, near, far, a }) {
  const x = (n / 2) * col, deep = 16 * v.C + 5, rim = 9, y = near + rim * v.S;
  if (a > 0) g.with({ alpha: a }, () => {
    g.shadow([mid + 6, y + deep], x * 1.08, 26 + 20 * v.S, 0.5);
    g.rect(mid - x - rim, y - 1, 2 * (x + rim), deep, { fill: shade(look.wood, -0.24), stroke: look.edge, width: 1 });
    g.rect(mid - x - rim, far - rim * v.S, 2 * (x + rim), y - far + rim * v.S, { fill: look.wood, stroke: look.edge, width: 1 });
    for (let k = 0; k < n; k++) g.rect(mid - x + k * col, far, col, near - far, { fill: k % 2 ? look.cream : shade(look.cream, -0.075) });
    g.rect(mid - x, far, 2 * x, near - far, { stroke: look.edge, width: 0.8 });
  });
}
const viewAt = (deg) => ({ S: Math.sin(rad(deg)), C: Math.cos(rad(deg)) });
/** Where person i of a crowd stands, between the loose crowd (0) and the columns (1). */
const stand = (p, v, lined, gap) => [lerp(p.from[0], p.x, lined), -lerp(p.from[1], p.row * gap, lined) * v.S];

export default {
  ask: "Why are most people close to average height, and so few very tall or very short?",
  opening: { pitch: 24, lined: 0, crowd: 0, apart: 0, gap: 52, wire: 0, rest: 0, here: 1 },
  frame: [-250, -170, 500, 210], tall: [-150, -200, 300, 330],
  title: { set: { crowd: 1, lined: 1, pitch: 50, gap: 68 }, frame: [-300, -392, 600, 442], tall: [-226, -468, 452, 510], room: [0.39, 0.115, 0.975, 0.715] },
  beats: [
    { say: "Think of a person as a stack of eight rings. A coin decides each one. Red side up means a thick ring, blue side up a thin one.", at: "r", set: { apart: 1 }, frame: [-100, -236, 150, 256], tall: [-100, -250, 150, 270] },
    { say: "Toss the coins for 48 people. Some come out tall and some short, and nobody planned it.", set: { crowd: 1 }, frame: [-250, -190, 500, 210], tall: [-140, -230, 280, 330] },
    { say: "Sort them from short to tall, and the crowd makes a hill.", at: "r", set: { crowd: 1, lined: 1, pitch: 50, gap: 78 }, frame: [-300, -450, 600, 496], tall: [-226, -512, 452, 554] },
    { say: "Use only four rings. The tallest person needs red every time, and only one run of tosses gives that. The same goes for the shortest.", at: "l", set: { crowd: 1, lined: 1, here: 0 }, frame: [438, -98, 164, 150], tall: [437, -116, 166, 180] },
    { say: "There are six ways to stack an average person, and only one to stack the tallest.", size: "l", at: "l", set: { crowd: 1, lined: 1, rest: 1, here: 0 }, frame: [328, -366, 384, 440], tall: [330, -366, 380, 440] },
    { say: "Real height adds up thousands of small pushes, mostly from genes. Nearly every mix comes out close to the middle, so most people do too.", at: "tl", set: { crowd: 1, lined: 1, rest: 1, here: 0 }, frame: [880, -86, 160, 54], tall: [904, -112, 112, 130] },
    { say: "From above, the crowd fills a curve with a high middle and thin ends. This is the normal distribution, or bell curve. You find it wherever many small, separate chances add up.", at: "r", set: { crowd: 1, lined: 1, pitch: 80, gap: 50, wire: 1, rest: 1 }, frame: [-300, -374, 600, 418], tall: [-232, -430, 464, 480] },
  ],
  play: { say: "Toss the coins until somebody comes out red from top to bottom. It happens in about one crowd out of six.", at: "r", set: { crowd: 1, lined: 1, pitch: 62, gap: 56, wire: 1 }, frame: [-300, -374, 600, 422], tall: [-282, -426, 564, 476] },
  buttons: [{ name: "toss", label: "Toss again", from: 8, lasts: 3.4, says: "A new crowd stands in line, and most of it stands near the middle" }],
  draw(g, s, env) {
    const { look, view } = env, v = viewAt(s.pitch), near = (x0, x1) => view[0] < x1 && view[2] > x0;
    // a new crowd for every press: the moment of the press picks the coins
    const since = env.since.toss ?? Infinity, fresh = since < 1e6, people = fresh ? crowdOf(1000 + (Math.round((env.t - since) * 20) % 99991)) : FIRST, lined = fresh ? 1 : s.lined;
    // a crowd with a very long middle stands closer together, and the curve is drawn with the same gap
    const wide = s.gap * (env.tall ? 1.15 : 1), gap = wide * Math.min(1, 7 / (1 + Math.max(...people.map((p) => p.row))));
    if (near(-360, 360) && s.here > 0) g.with({ alpha: phase(s.here, 0.2, 0.4) }, () => {
      floor(g, look, v, { near: 26 * v.S, far: -(6.9 * wide + 20) * v.S, a: phase(s.lined, 0.05, 0.35) });
      if (s.wire > 0) { const pts = range(97, (i) => { const c = -4.5 + (i / 96) * 9; return [c * COL, -((N / 2) * gap * normal(c, 0, Math.sqrt(RINGS) / 2) - 0.4 * gap) * v.S]; }); g.with({ alpha: s.wire }, () => g.line(pts.map(([x, y]) => [x + 2, y + 4]), { stroke: look.shadow, thick: 5, alpha: 0.25 }).cord(pts, 5, look.brass, { light: 0.6, cap: "round" })); }
      const stood = people.map((p, i) => {
        const q = stand(p, v, fresh ? smooth((since - 0.7 - 0.012 * i) / 1.6) : lined, gap), hero = i === HERO, h = 0.2 + 0.5 * hash(i, 9), a = hero ? 1 : phase(s.crowd, h, h + 0.25), drop = 1 - (fresh ? smooth((since - hash(i, 9) * 0.25) / 0.35) : a);
        return { p, hero, a, drop, q: hero ? [q[0] * s.crowd, q[1] * s.crowd] : q };
      }).filter((m) => m.a > 0).sort((a, b) => a.q[1] - b.q[1]);
      cast(g, look, v, stood.map((m) => [m.q, m.p.tall * clamp(1 - m.drop) * (m.hero ? 1 - s.apart : 1)]));
      for (const m of stood) figure(g, look, [m.q[0], m.q[1] - m.drop * 30], m.p.rings, v, { apart: m.hero ? s.apart : 0, a: clamp((1 - m.drop) * 2.5) });
      if (s.apart > 0) FIRST[HERO].rings.forEach((red, k) => { const u = smooth((s.apart - 0.25 - k * 0.05) / 0.4); counter(g, look, [-52, -(k * 25 + 4 + 4) * v.C], { r: 10, turn: (red ? 0 : 1) + 4 * (1 - u), alpha: clamp(u * 3) }); });
    });
    if (near(BX - 200, BX + 200) && s.here < 0.68) g.with({ alpha: 1 - phase(s.here, 0.5, 0.68) }, () => {
      const w = viewAt(50), out = 73 * lerp(0.36, 1, phase(s.rest, 0, 0.5)), at = (m) => [BX + (FCOL[m] - 2) * out, -FROW[m] * 74 * w.S], shown = (m) => (end(m) ? 1 : clamp(s.rest * 6 - 2.4 - FROW[m] * 0.5)), end = (m) => FCOL[m] === 0 || FCOL[m] === 4;
      floor(g, look, w, { x: BX, n: 5, col: out, near: 50, far: -346, a: phase(s.rest, 0.25, 0.5) });
      WAYS.forEach((n, c) => g.type(String(n), [BX + (c - 2) * out, 36], 19, { fill: look.edge, weight: 600, alpha: phase(s.rest, 0.5, 0.8) }));
      cast(g, look, w, FOUR.map((r, m) => [at(m), (38 + 9.5 * FCOL[m]) * shown(m)]).filter((_, m) => shown(m) > 0), 17);
      FOUR.map((r, m) => m).sort((a, b) => FROW[b] - FROW[a]).forEach((m) => { const a = shown(m); if (a > 0) figure(g, look, at(m), FOUR[m], w, { a, w: 17 }); });
      if (s.rest < 1) for (const c of [0, 4]) for (let k = 0; k < 4; k++) counter(g, look, [BX + (c - 2) * out + (k - 1.5) * 14.5, 36], { r: 6.4, turn: c ? 0 : 1, alpha: clamp(1 - s.rest * 4) });
    });
    if (near(CX - 260, CX + 260)) MANY.forEach((r, i) => figure(g, look, [CX + (i - 4) * 34, 0], r, viewAt(24)));
  },
  notes: {
    answer: "Height is the sum of thousands of small pushes, some up and some down. To be very tall, more of them than usual must go up, and only a small share of all the mixes do that. Most mixes come out close to even. So most people land near the middle, and the numbers thin out the same way toward both ends.",
    meet: [
      ["A photograph from 1914", "Students at a college in Connecticut stood in lines by height for a camera. The lines of people made the curve."],
      ["Factories", "Filled bottles and cut bolts miss their target by tiny amounts that add up, so engineers expect the misses to follow this curve."],
      ["Stars", "Measure the same star twice and you get two slightly different answers. In 1809 Gauss used this curve to handle those small errors."],
    ],
    number: ["95%", "The share of people within two standard deviations of the average, whenever the crowd follows this curve."],
    wrong: ["Everything follows the bell curve.", "Expect it from sums of many small, separate pushes. Incomes, city sizes and book sales do not follow it. A few giants sit far out on one side."],
    about: { name: "Normal distribution", wiki: "https://en.wikipedia.org/wiki/Normal_distribution" }, see: ["mathematics/galton-board", "statistics/central-limit-theorem", "statistics/standard-deviation", "mathematics/pascals-triangle"],
  },
};
