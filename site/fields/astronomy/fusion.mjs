import { TAU, add, clamp, hash, lerp, mod, phase, polar, rad, range, spread, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { SUN, earth, star, sun } from "./parts.mjs";
import { calm, hush } from "./_calm.mjs";

// The Sun is a ball of radius 200 around 0,0, and its core has radius 50. The specks live inside the core and are drawn enormously too big: radius 1.1.
const CORE = 50, S = 1.1;

// ---- What squeezing does. Squeeze a gas and it heats up: its heat goes as 1 over the square of its width.
// Light from joining hydrogen: density × T^(-2/3) × e^(-33.8 / T^(1/3)), with T in millions of degrees (Kippenhahn and Weigert). The Sun is 1.
const heat = (c) => 15 * (CORE / c) ** 2, make = (T) => T ** (1.5 - 2 / 3) * Math.exp(-33.8 / T ** (1 / 3)), shine = (c) => make(heat(c)) / make(15);
// ---- What the scales read: four atoms of hydrogen against one of helium, in atomic mass units. This balance turns 8 degrees for that gap.
const H4 = 4 * 1.00783, HE = 4.0026, LOST = (H4 - HE) / H4, LEAN = (d) => rad(clamp(d * 1127, -15, 15));

// ---- Specks that push each other away: the exact path past one that repels with a force of 1 over distance squared.
// a: half the closest a head-on speck can get (it shrinks as the heat grows). b: how far off center it was aimed. d: how far along it is.
const pass = (a, b, d) => { const e = Math.hypot(1, b / a), M = d / a; let F = Math.asinh(M / e); for (let i = 0; i < 6; i++) F -= (e * Math.sinh(F) + F - M) / (e * Math.cosh(F) + 1); const w = Math.PI + Math.atan(b / a), x = a * (e + Math.cosh(F)), y = b * Math.sinh(F); return [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)]; };
const AIMS = range(44, (i) => 0.9 + i * 0.4 + 0.003 * i * i), FAR = 32;
// ---- Helium: four balls that touch
const TETRA = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map(([x, y, z]) => { const k = 1.2247 / Math.sqrt(3), c = Math.cos(0.5), s = Math.sin(0.5), X = x * c - z * s, Z = x * s + z * c, q = 0.42; return [X * k, (y * Math.cos(q) - Z * Math.sin(q)) * k, (y * Math.sin(q) + Z * Math.cos(q)) * k]; });
const KIND = [0, 1, 1, 0];

// ---- The cut face of the Sun: rings that hold equal shares of its weight, fine needles of light on its way, and rolling gas under the skin
const SHELLS = [0.3, 0.343, 0.38, 0.415, 0.462, 0.53, 0.62], GAS = 0.713, CELLS = 26;
const ROLLS = range(CELLS, (i) => [1, 0.78, 0.56, 0.34].map((m) => range(27, (j) => { const h = (j / 26) * TAU, c = Math.cos(h), n = Math.sin(h), p = lerp(0.55, 1, 1 - m); return polar(SUN * ((1 + GAS) / 2 + 0.118 * m * Math.sign(n) * Math.abs(n) ** p), ((i + 0.5 + 0.47 * m * Math.sign(c) * Math.abs(c) ** p) / CELLS) * TAU); }))).flat();
const NEEDLES = range(300, (i) => { const a = ((i + 0.4 * hash(i, 93)) / 300) * TAU, r = SUN * (GAS - 0.08 * hash(i, 94) ** 2); return [polar(r, a - 0.0048), polar(SUN * (0.33 + 0.22 * hash(i, 91) ** 1.5), a), polar(r, a + 0.0048)]; });
const WAYS = range(15, (i) => { const n = i ? 96 : 150, a = i ? ((i + 0.5 * hash(i, 41)) / 15) * TAU : -2.9, q = [0, 0], W = range(n + 1, (j) => { if (j) { const l = -Math.log(1 - 0.96 * hash(i * 211 + j, 43)) * 5.4, d = hash(i * 211 + j, 44) * TAU; q[0] += l * Math.cos(d); q[1] += l * Math.sin(d); } return [...q]; }), Z = W[n]; return W.map((v, j) => { const s = j / n, b = polar(lerp(CORE + 1, SUN * 0.985, s), a), p = [b[0] + v[0] - Z[0] * s, b[1] + v[1] - Z[1] * s], r = Math.hypot(...p), f = r < CORE + 1 ? 2 * (CORE + 1) - r : r > SUN * 0.985 ? 2 * SUN * 0.985 - r : r; return p.map((c) => (c * f) / r); }); });
const RAYS = range(168, (i) => ({ a: ((i + 0.3 * spread(i, 51)) / 168) * TAU, l: i % 2 ? 0.7 + 0.3 * hash(i, 52) : 0.45 + 0.3 * hash(i, 52), o: hash(i, 53) }));
const TIP = rad(-14), WIDE = 0.68; // the Sun is cut in half, and the cut faces us at an angle, so it looks 0.68 as wide as it is tall

const quiet = { bal: 0, poster: 0, gap: 3.6, press: 1, core: CORE, crowd: 1, fan: 1, hole: 1, a: 0.5, one: 1, hit: 1, join: 1, night: 0, gold: 50, cube: 0, rise: 0, burst: 0, out: 0 };
const GOLD = { night: 0, gold: 50 };

const study = {
  ask: "What is the Sun burning?",
  live: true, still: 0.6,
  opening: { ...quiet, gap: 0, press: 0, crowd: -1, fan: 0, hole: 0, a: 1.7, one: 0, hit: 0, join: 0 },
  frame: [-236, -225, 640, 450], tall: [-215, -260, 430, 540],
  title: { at: "tl", set: { bal: 1, poster: 1 }, room: [0, 0, 1, 1], tallRoom: [0, 0.25, 1, 1], frame: [-545, -292, 935, 584], tall: [-368, -240, 736, 1160] },
  beats: [
    { say: "The Sun splits open, and there is no fire inside. Nearly all its light is made in the core, the small ball in the middle.", at: "l", set: { poster: 1, gap: 1.42 }, frame: [-232, -232, 620, 464], tall: [-222, -262, 560, 520] },
    { say: "The weight of the whole Sun leans on that core. It squeezes the hydrogen in there until it is 15 million degrees hot.", at: "r", set: { gap: 3.6, press: 1 }, frame: [-140, -108, 285, 216], tall: [-88, -122, 176, 236] },
    { say: "Each speck of hydrogen in there is the bare middle of an atom, drawn far too big. They fly around at about 600 kilometers a second.", at: "bl", flood: "sun", set: { gap: 3.6, press: 1, crowd: 0 }, frame: [-15, -9, 30, 14.5], tall: [-7.5, -11, 15, 21] },
    { say: "They push each other away. Ride along with one, and all the others swerve around it.", at: "r", flood: "sun", set: { gap: 3.6, press: 1, crowd: 1, fan: 1, one: 1 }, room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [-16, -10, 32, 20], tall: [-8.6, -19, 17.2, 37] },
    { say: "The hotter they are, the closer they get. Most that touch fly apart again. A speck waits billions of years for the one that stays, held by a far stronger pull.", at: "r", flood: "sun", set: { gap: 3.6, press: 1, crowd: 1, fan: 1, one: 1, a: 0.5, hit: 1 }, room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [-10.5, -7.5, 24, 15], tall: [-7, -11, 14, 29.6] },
    { say: "Four specks joined this way make one speck of helium. The real path takes several steps, left out here, and two of the four change on the way.", at: "l", flood: "sun", set: { ...quiet }, frame: [-5.3, -5.3, 10.6, 10.6], tall: [-4.7, -5.6, 9.4, 11.2] },
    { say: "Four go in, one comes out,\nand it weighs less.", size: "l", at: "l", set: { ...quiet, night: 1, gold: 10, bal: 1 }, frame: [-18.4, -11.6, 37, 23.6], tall: [-18.2, -17, 36.4, 34] },
    { say: "Start with 1,000 grams of hydrogen, and you end with 993 grams of helium. Nearly all of the missing 7 grams has turned into light.", at: "r", set: { ...quiet, night: 1, gold: 0, cube: 1, rise: 1 }, room: [0, 0, 0.66, 1], frame: [-8, -13.2, 16, 17.5], tall: [-8.6, -14, 17.2, 24] },
    { say: "By one estimate, that energy takes about 170,000 years to wander out of the Sun. From there, sunlight reaches Earth in eight minutes. Sunshine is the weight that hydrogen loses when the Sun squeezes it into helium.", at: "l", set: { ...quiet, burst: 1, out: 1, press: 0 }, room: [0.42, 0, 1.1, 1], frame: [-212, -240, 450, 480], tall: [-262, -330, 524, 640] },
  ],
  play: { say: "The core has gone slack, and the Sun is almost out. Squeeze it back to 15 million degrees, then a little past.", at: "r", set: { ...quiet, burst: 1, core: 80, press: 1 }, frame: [-150, -112, 300, 224], tall: [-112, -130, 224, 260] },
  handles: [{ key: "core", min: 38.7, max: 97, label: "Size of the core", from: 10, value: (s) => { const T = heat(s.core), L = shine(s.core); return `The core is at ${Math.round(T)} million degrees, and the Sun ${L < 0.02 ? "is almost dark" : L < 0.95 ? `gives ${Math.max(2, Math.round(L * 100))} percent of its real light` : L < 1.06 ? "shines as it really does" : `is ${L.toFixed(L < 3 ? 1 : 0)} times as bright as it really is`}`; }, at: (s) => polar(s.core, rad(-38)) }],
  draw(g, s, env) {
    const { look } = env, [x0, y0, x1, y1] = env.view, reach = Math.max(...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map((p) => Math.hypot(...p)));
    const flash = s.burst > 0 && s.burst < 0.18, dark = s.burst > 0 ? flash : s.night > 0;
    g.flood(look.ground);
    if (!dark && reach < CORE) g.flood(look.sun); else if (reach >= CORE || dark) calm(g, look, study, { t: env.t, n: 170 });
    if (dark) { if (!flash && s.gold > 0) { const r = s.gold, k = 1 - phase(r, 14, 44), c = (v) => mix(look.sun, v, k); g.glow([0, 0], r * 2.6, look.sun, 0.42 * k).glow([0, 0], r * 1.5, look.light, 0.35 * k).circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, c(shade(look.light, 0.45))], [0.42, c(look.light)], [0.82, c(mix(look.light, look.sun, 0.7))], [1, c(mix(look.sun, look.rust, 0.22))]]) }); } }
    else if (reach >= CORE) theSun(g, look, s, env, reach);
    const thick = phase(reach, CORE, 27) * (1 - phase(s.night, 0.08, 0.42)) * (s.burst > 0 ? 0 : 1); if (thick > 0) crowd(g, look, env, thick, reach);
    if (s.poster > 0 && s.bal > 0) scales(g, look, { S: 20, bal: s.bal, t: env.t, helium: 1 });
    if (s.poster > 0) return;
    if (s.night > 0 && s.bal > 0) scales(g, look, { S: 1, bal: s.bal, t: env.t, helium: 0 });
    if (reach < CORE * 7 && s.burst <= 0 && s.cube < 0.7) specks(g, look, s, env, dark);
    if (s.cube > 0 && s.burst < 0.18) kilogram(g, look, s, env.t);
    if (flash) { const k = phase(s.burst, 0, 0.18); g.circle([0, -4 * (1 - k)], CORE * 1.06 * k, { fill: look.sun }); }
    if (s.burst > 0 && s.burst < 0.62) { // the light of the seven grams, on its way out
      const k = phase(s.burst, 0.03, 0.2), out = 1 - phase(s.burst, 0.3, 0.6), q = Math.min(reach, CORE) * k; g.glow([0, 0], q * 0.7, look.cream, 0.9 * k * out).line(range(110, (i) => { const a = ((i + 0.4 * spread(i, 57)) / 110) * TAU, h = hash(i, 58); return [polar(q * (0.1 + 0.12 * h), a), polar(q * (0.35 + 0.63 * hash(i, 59)), a)]; }), { stroke: shade(look.light, 0.6), width: 1.5, alpha: 0.9 * k * out }); }
  },
  notes: {
    answer: "The Sun isn't burning anything. Its own weight squeezes the hydrogen in its core until it is so hot that the bare middles of atoms collide and join. Four of hydrogen become one of helium, which weighs 0.7 percent less, and the missing weight leaves as light and heat. This is nuclear fusion.",
    meet: [
      ["A compost heap", "Bucket for bucket, the Sun's core makes about as much heat as a compost heap. It is so bright because there is so much of it."],
      ["Balloons", "Helium was found in the Sun before anyone found it on Earth. It is named after helios, the Greek word for the Sun."],
      ["Fusion power", "Most machines on Earth hold the gas with magnets. They can't squeeze as hard as the Sun does, so they make up for it with heat, 100 million degrees and more."],
      ["Every second", "The Sun turns about 600 million metric tons of hydrogen into helium, and more than 4 million metric tons of that leave as light and other energy."],
    ],
    number: ["0.7%", "The share of the hydrogen's weight that turns into light and other energy. The other 99.3 percent becomes helium."],
    wrong: ["The Sun is a ball of fire.", "Ordinary fire needs oxygen, and it only rearranges atoms. In the Sun the middles of the atoms join, which gives millions of times as much energy from the same weight."],
    about: { name: "Nuclear fusion", wiki: "https://en.wikipedia.org/wiki/Nuclear_fusion" }, see: ["astronomy/life-of-a-star", "chemistry/combustion", "spacetime/speed-of-light"],
  },
};
export default study;

const pace = { t: 0, a: 0 }; // time that runs faster when the specks are hotter, added up from frame to frame
function speck(g, look, p, r, k = 0, a = 1) {
  const c = mix(look.rust, look.moon, k);
  g.circle(p, r, { fill: g.radial(p, r * 1.25, [[0, shade(c, 0.5)], [0.3, shade(c, 0.12)], [0.62, shade(c, -0.16)], [1, shade(c, -0.6)]], add(p, [-r * 0.36, -r * 0.42])), stroke: look.edge, width: r / g.px > 9 ? 1.5 : 1, alpha: a });
  if (r / g.px > 12) g.arc(p, r * 0.78, rad(195), rad(262), { stroke: shade(look.cream, 0.4), thick: r * 0.09, alpha: 0.6 * a });
}
const wake = (g, p, d, r, l, color, a = 0.6) => { const n = [-d[1], d[0]], q = add(p, d, -l); g.poly([add(p, n, r * 0.92), q, add(p, n, -r * 0.92)], { fill: g.linear(p, q, [[0, alpha(color, a)], [1, alpha(color, 0)]]) }); };

/** The inside of the core, seen from in there: light with no edge, and hydrogen all the way back. */
const MIST = range(230, (i) => ({ c: [44 * (hash(i, 21) - 0.5), 44 * (hash(i, 22) - 0.5)], a: hash(i, 23) * TAU, z: hash(i, 24), h: hash(i, 25) }));
function crowd(g, look, env, k, reach) {
  const calmly = hush(env, study), deep = mix(look.sun, look.rust, 0.5);
  g.flood(g.radial([0, -1], reach * 1.05, [[0, alpha(shade(look.light, 0.25), 0.85 * k)], [0.22, alpha(look.light, 0.5 * k)], [0.52, alpha(look.light, 0)], [0.7, alpha(deep, 0)], [1, alpha(deep, 0.5 * k)]]));
  for (const q of MIST) {
    const d = [Math.cos(q.a), Math.sin(q.a)], go = mod(env.t * (0.8 + 1.8 * q.z) + q.h * 44, 44) - 22, p = add(q.c, d, go), v = calmly(p) * k; if (v < 0.02) continue;
    const l = (20 + 58 * q.z) * g.px, r = (1.3 + 3.1 * q.z ** 2) * g.px, c = q.h * 97 % 1 < 0.36 ? shade(look.light, 0.35) : mix(look.rust, look.sun, 0.42 - 0.3 * q.z), e = add(p, d, -l), n = [-d[1] * r, d[0] * r];
    g.poly([add(p, n), e, add(p, n, -1)], { fill: g.linear(p, e, [[0, alpha(c, 0.6 * v)], [1, alpha(c, 0)]]) }).circle(p, r, { fill: c, alpha: 0.8 * v });
  }
}

/** The specks inside the core: a crowd, then one that the others swerve around, one that touches, and four that join. */
function specks(g, look, s, env, dark) {
  const { t, tall } = env, T = (p) => (tall ? turn(p, Math.PI / 2) : p), dim = shade(look.rust, -0.5), small = tall ? 0.72 : 1;
  if (Math.abs(s.crowd) < 1) { // they fly straight, at different depths, and never cross the words
    const L = tall ? { x: 12, top: -17, low: 8.4 } : { x: 24, top: -15, low: 4.4 }, seen = clamp((1 - Math.abs(s.crowd)) * 6);
    const BIG = tall ? 6 : 7, MID = 8, list = range(tall ? 24 : 30, (i) => { // five near ones, each on its own height, and the rest farther back
      const kind = i < BIG ? 0 : i < BIG + MID ? 1 : 2, near = [1, 0.5, 0.12][kind] + 0.12 * spread(i, 61), side = i % 2 ? -1 : 1, up = kind && i % 4 === 1, hi = tall ? -10 : -6.9, y = kind === 0 ? lerp(hi, L.low - 1.1, ((i * (tall ? 5 : 3)) % BIG + 0.5) / BIG) : lerp(hi, L.low - 0.4, mod(i * 0.618 + 0.2, 1));
      const A = up ? [L.x * 0.8 * spread(i, 64), L.top] : [-side * L.x, y - 1.3 * spread(i, 65)], B = up ? [L.x * side, L.low] : [side * L.x, Math.min(L.low, y + 1.3 * spread(i, 65))], D = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / D, (B[1] - A[1]) / D], go = mod(t * (3 + 2.6 * near) * small + mod(i * 0.382 + (kind ? 0.27 : 0.19), 1) * D, D); return { near, p: add(add(A, d, go), d, s.crowd * 48), d, r: S * lerp(0.36, 1.2, near) * small }; }).sort((a, b) => a.near - b.near);
    for (const q of list) { const far = mix(look.sun, look.rust, 0.4 + 0.6 * clamp(q.near)); wake(g, q.p, q.d, q.r, q.r * 9, mix(far, look.rust, 0.5), 0.5 * seen); q.far = far; }
    for (const q of list) speck(g, { ...look, rust: q.far }, q.p, q.r, 0, seen);
  }
  const four = s.join, stuck = s.hit, big = dark || four > 0 ? 1 : 1;
  const spark = (p, r0, len, n, k, seed) => { if (k <= 0) return; g.glow(p, (r0 + len) * 1.25, look.cream, 0.8 * k); g.line(range(n, (i) => { const a = ((i + 0.3 * spread(i, seed)) / n) * TAU, l = len * (0.35 + 0.65 * hash(i, seed + 1)) * k * (0.94 + 0.06 * Math.sin(t * 3 + i)); return [polar(r0, a, p), polar(r0 + l, a, p)]; }), { stroke: shade(look.light, 0.75), width: 1.7, alpha: 0.95 }); };
  // how hard a speck pushes at each distance: from one ring to the next the push on a passing speck's energy drops by the same step
  const shove = phase(s.one, 0.75, 1) * (1 - phase(s.hit, 0.35, 0.8)); if (shove > 0) { g.glow([0, 0], S * 4.6, look.cream, 0.5 * shove); for (let i = 0; i < 11; i++) { const v = 0.86 - 0.06 * i; g.circle([0, 0], (S / v) * lerp(0.8, 1, shove), { stroke: dim, width: 1.1, alpha: 0.75 * v * shove }); } }
  const riders = [];
  if (s.fan > 0 && s.hole < 1) { // the paths, and specks riding on them. When the paths open up, the riders are swept out with them
    const hole = s.hole * 30, quick = phase(s.a, 1.7, 0.5);
    AIMS.forEach((b, i) => { const a = s.a, end = lerp(-FAR - 16 * hash(i, 69), FAR, s.fan), near = a + Math.hypot(a, b), on = phase(near, 2.5, 3.1) * phase(b / a, 1.05, 1.4); if (on <= 0) return;
      for (const m of [1, -1]) { const at = (d) => { const p = pass(a, b, d); return T([p[0], p[1] * m]); }, pts = range(61, (j) => { const v = (j / 30 - 1); return Math.sign(v) * Math.abs(v) ** 1.7 * FAR; }).filter((d) => d <= end).map(at).filter((p) => Math.hypot(...p) >= hole); if (pts.length > 1) g.line(pts, { stroke: dim, width: i % 4 ? 0.9 : 1.6, alpha: (i % 4 ? 0.55 : 0.9) * on });
        if (i % 4 === 0 && i > 3 && i < 41) for (const half of [0, 1]) { const d = mod(t * lerp(5, 9, quick) + (i * 0.1545 + (m > 0 ? 0 : 0.27) + half * 0.5) * 2 * FAR, 2 * FAR) - FAR; if (d < end) { const p0 = at(d), far = Math.max(1, (hole + 1) / Math.hypot(...p0)), sweep = (p) => [p[0] * far, p[1] * far]; riders.push({ p: sweep(p0), back: [p0, ...range(8, (j) => at(d - (j + 1) * 0.5 * lerp(1, 1.8, quick)))].map(sweep), show: phase(on, 0.95, 1) }); } } } });
  }
  spark(T([-S, 0]), S * 2.3, 3.4, 48, phase(s.hit, 0.93, 1) * (1 - phase(four, 0, 0.3)), 31); spark([0, 0], S * 2.6, 4.2, 72, phase(four, 0.86, 1) * (1 - phase(s.night, 0, 0.34)), 33);
  for (const { p, back, show } of riders) { const r = S * 0.62, n = back.length, off = back.map((c, j) => { const a = back[Math.max(0, j - 1)], b = back[Math.min(n - 1, j + 1)], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, w = r * 0.9 * (1 - j / (n - 1)); return [(-(a[1] - b[1]) / l) * w, ((a[0] - b[0]) / l) * w]; }); g.poly([...back.map((c, j) => add(c, off[j])), ...back.map((c, j) => add(c, off[j], -1)).reverse()], { fill: g.linear(p, back[n - 1], [[0, alpha(look.rust, 0.62 * show)], [1, alpha(look.rust, 0)]]) }); speck(g, look, p, r, 0, show); }
  if (s.one <= 0) return;
  // one speck comes in and waits, one runs straight at it, two more join them
  const c = (k, from, to) => [lerp(from[0], to[0], k), lerp(from[1], to[1], k)], e1 = phase(s.one, 0.1, 1), e2 = phase(s.hit, 0, 1), jn = phase(four, 0.1, 0.8), pull = phase(four, 0.45, 0.92);
  const at = [c(e1, [6, -26], [0, 0]), c(e2, [-34, 0], [-2 * S, 0]), c(jn, [22, -20], [1.6, -2.4]), c(phase(four, 0.18, 0.84), [20, 24], [1.6, 2.4])].map((p, i) => c(pull, T(p), TETRA[i].slice(0, 2).map((v) => v * S)));
  const shift = s.cube > 0 ? 1 : s.bal > 0 ? phase(s.bal, 0.3, 1) : 0, home = s.bal > 0 ? panAt(1, { S: 1, bal: s.bal, t }) : [0, 0], gone = add([home[0] * shift, home[1] * shift], [0, 0]), away = s.cube > 0 ? 1 : 0;
  if (away && s.bal <= 0) return;
  if (s.hit > 0 && s.hit < 1) wake(g, at[1], T([1, 0]), S, 7, look.rust, 0.6);
  if (four > 0 && four < 0.9) for (const i of [2, 3]) { const v = [-at[i][0], -at[i][1]], k = Math.hypot(...v) || 1; wake(g, at[i], [v[0] / k, v[1] / k], S, 6 * (1 - phase(four, 0.6, 0.9)), look.rust, 0.6); }
  at.map((p, i) => ({ p: add(p, gone), z: lerp(0, TETRA[i][2], pull), k: KIND[i] * phase(four, 0.8, 1), i })).filter((q) => (q.i !== 1 || stuck > 0) && (q.i < 2 || four > 0)).sort((a, b) => a.z - b.z).forEach((q) => speck(g, look, q.p, S * big, q.k));
}

// ---- The scales. Lengths in units of S: the beam is 26 wide, and turns by the real gap in weight.
const lean = (o) => -LEAN(o.helium || o.bal > 0.999 ? LOST : lerp(1, LOST, phase(o.bal, 0.72, 1))) * 1 + rad(0.22 * Math.sin((o.t ?? 0) * 1.3));
const place = (o) => [0, (-3.7 + (1 - o.bal) * 44) * o.S], ARM = 13, DROP = 9.8, PAN = 4.7;
function panAt(side, o) { const h = turn([side * ARM, 0], lean(o)), c = place(o), low = Math.max(...TETRA.map((v) => v[1])) * S + S; return [c[0] + h[0] * o.S, c[1] + (h[1] + DROP + 0.5 - low) * o.S]; }
function scales(g, look, o) {
  const { S: k } = o, c = place(o), L = (p) => [c[0] + p[0] * k, c[1] + p[1] * k], a = lean(o), R = (p) => L(turn(p, a)), B = look.brass, dk = shade(B, -0.55), hi = shade(B, 0.5), px = g.px;
  const brass = (y0, y1) => g.linear(L([0, y0]), L([0, y1]), [[0, shade(B, 0.38)], [0.3, B], [0.75, shade(B, -0.32)], [1, shade(B, -0.1)]]), round = (w) => g.linear(L([-w, 0]), L([w, 0]), [[0, shade(B, -0.35)], [0.28, shade(B, 0.42)], [0.5, B], [0.85, shade(B, -0.48)], [1, shade(B, -0.2)]]);
  // the column
  g.poly([[-0.62, 0], [0.62, 0], [0.95, 60], [-0.95, 60]].map(L), { fill: round(0.8), stroke: look.edge, width: 1.3 });
  for (const [y, w, h] of [[1.9, 1.15, 0.5], [2.5, 0.92, 0.3], [11.6, 1.3, 0.55], [12.3, 1.05, 0.35]]) g.rect(...L([-w, y]), 2 * w * k, h * k, { r: h * k * 0.45, fill: round(w), stroke: look.edge, width: 1.1 });
  // an ivory scale on the column, and the pointer that reads it
  const arc = (r) => range(21, (i) => polar(r, Math.PI / 2 + lerp(-0.33, 0.33, i / 20)));
  g.poly([...arc(9.7), ...arc(8.0).reverse()].map(L), { fill: look.cream, stroke: look.edge, width: 1.2 });
  g.line(range(17, (i) => { const f = Math.PI / 2 + ((i - 8) * 2 * Math.PI) / 180; return [L(polar(9.5, f)), L(polar(i % 4 ? 9.05 : 8.6, f))]; }), { stroke: look.edge, width: 1, cap: "butt" });
  g.poly([[-0.2, 0], [0.2, 0], [0.05, 9.2], [-0.05, 9.2]].map(R), { fill: look.rust, stroke: look.edge, width: 0.8 });
  // the pans
  for (const side of [-1, 1]) {
    const h = turn([side * ARM, 0.15], a), P = [h[0], h[1] + DROP], q = 0.25, rim = (f, r = PAN) => L([P[0] + r * Math.cos(f), P[1] + r * q * Math.sin(f)]), cord = (f) => g.line([L([h[0], h[1] + 0.7]), rim(f)], { stroke: look.edge, thick: 0.17 * k + 1.4 * px }).line([L([h[0], h[1] + 0.7]), rim(f)], { stroke: shade(look.cream, -0.12), thick: 0.13 * k });
    cord(-Math.PI / 2 + 0.25 * side);
    g.poly(range(41, (i) => rim((i / 40) * TAU)), { fill: g.linear(rim(Math.PI), rim(0), [[0, shade(B, -0.62)], [0.6, shade(B, -0.35)], [1, shade(B, -0.1)]]), stroke: look.edge, width: 1.3 });
    if (side < 0) [-3.15, 1.05, -1.05, 3.15].forEach((x, i) => speck(g, look, L([P[0] + x * 1.02, P[1] + (i % 2 ? 0.16 : -0.02) - S * 0.62]), S * k)); else if (o.helium) { const m = panAt(1, o); TETRA.map((v, i) => ({ v, i })).sort((x, y) => x.v[2] - y.v[2]).forEach(({ v, i }) => speck(g, look, add(m, [v[0] * S * k, v[1] * S * k]), S * k, KIND[i])); }
    o.after = [...(o.after ?? []), () => { const front = range(25, (i) => (i / 24) * Math.PI), bowl = range(25, (i) => { const f = Math.PI - (i / 24) * Math.PI; return L([P[0] + PAN * Math.cos(f) * 0.985, P[1] + (PAN * q + 1.05) * Math.sin(f) ** 0.8]); }); g.poly([...front.map((f) => rim(f)), ...bowl], { fill: g.linear(rim(Math.PI), rim(0), [[0, shade(B, -0.3)], [0.2, shade(B, 0.45)], [0.34, shade(B, 0.08)], [0.75, shade(B, -0.35)], [1, shade(B, -0.55)]]), stroke: look.edge, width: 1.3 }).line(front.map((f) => rim(f)), { stroke: shade(B, 0.62), width: 1.4 }); cord(Math.PI * (side < 0 ? 0.2 : 0.24)); cord(Math.PI * (side < 0 ? 0.76 : 0.8)); }];
    if (side < 0 || o.helium) { o.after.pop()(); }
    else { const f = o.after.pop(); o.front = f; }
  }
  // the beam
  const xs = range(41, (i) => lerp(-ARM - 0.7, ARM + 0.7, i / 40)), w = (x) => (1 - Math.abs(x) / (ARM + 0.8)) ** 0.8, up = (x) => -0.34 - 0.95 * w(x), low = (x) => 0.34 + 0.55 * w(x), slot = (m) => { const q = range(13, (i) => lerp(1.9, ARM - 2.4, i / 12)); return [...q.map((x) => [m * x, up(x) + 0.42]), ...[...q].reverse().map((x) => [m * x, low(x) - 0.4])].map(R); };
  g.poly([[...xs.map((x) => [x, up(x)]), ...[...xs].reverse().map((x) => [x, low(x)])].map(R), slot(1), slot(-1)], { fill: brass(-1.3, 1), rule: "evenodd", stroke: look.edge, width: 1.5 }).line(xs.map((x) => R([x, up(x) + 0.14])), { stroke: hi, thick: 0.1 * k, alpha: 0.9 });
  for (const m of [-1, 1]) { const h = R([m * ARM, 0.15]); g.circle(h, 0.55 * k, { fill: B, stroke: look.edge, width: 1.2 }).circle(h, 0.2 * k, { fill: dk }); g.circle(add(h, [0, 0.72 * k]), 0.28 * k, { stroke: look.edge, thick: 0.16 * k + 1.4 * px }).circle(add(h, [0, 0.72 * k]), 0.28 * k, { stroke: hi, thick: 0.13 * k }); }
  g.circle(L([0, 0]), 1.0 * k, { fill: g.radial(L([0, 0]), 1.1 * k, [[0, shade(B, 0.6)], [0.5, B], [1, shade(B, -0.45)]], L([-0.35, -0.4])), stroke: look.edge, width: 1.3 }).circle(L([0, 0]), 0.36 * k, { fill: dk, stroke: look.edge, width: 0.8 });
  if (o.front) o.front();
}

/** A kilogram of helium cut into grams, and the seven grams of hydrogen that are missing from it. */
const GRAMS = [[1, 0, 2.4], [0, 4, 7], [3, 3, 4.2], [2, 8, 6.4], [6, 5, 8.2], [9, 3, 4.4], [8, 8, 7]];
function kilogram(g, look, s, t) {
  const come = phase(s.cube, 0.3, 1), w = space(g, { yaw: -33, pitch: 27, at: [0, 4.3 - (1 - come) * 66] }), P = (x, y, z) => w.p([x - 5, y - 5, z]), M = look.moon, up = phase(s.rise, 0.55, 1);
  const side = w.faces([1, 0, 0]) ? 10 : 0, quad = (a, o) => g.poly(a.map((p) => P(...p)), o), grid = (f) => range(9, (i) => f(i + 1)).flat();
  g.glow(P(5, 5, 14), 17, look.sun, 0.34 * up);
  quad([[0, 0, 0], [10, 0, 0], [10, 0, 10], [0, 0, 10]], { fill: g.linear(P(0, 0, 10), P(10, 0, 0), [[0, shade(M, -0.05)], [0.5, shade(M, -0.3)], [1, mix(shade(M, -0.5), look.ground, 0.35)]]), stroke: look.edge, width: 1.5 });
  quad([[side, 0, 0], [side, 10, 0], [side, 10, 10], [side, 0, 10]], { fill: g.linear(P(side, 5, 10), P(side, 5, 0), [[0, mix(shade(M, -0.35), look.ground, 0.35)], [1, mix(shade(M, -0.55), look.ground, 0.72)]]), stroke: look.edge, width: 1.5 });
  quad([[0, 0, 10], [10, 0, 10], [10, 10, 10], [0, 10, 10]], { fill: g.linear(P(0, 0, 10), P(10, 10, 10), [[0, mix(shade(M, 0.35), look.light, 0.4 * up)], [1, mix(shade(M, 0.02), look.sun, 0.2 * up)]]), stroke: look.edge, width: 1.5 });
  // no two grams quite alike, a groove between them with one lit lip, and the light of the rising ones lying on the rest
  const FACES = [(i, j) => [[i, 0, j], [i + 1, 0, j], [i + 1, 0, j + 1], [i, 0, j + 1]], (i, j) => [[side, i, j], [side, i + 1, j], [side, i + 1, j + 1], [side, i, j + 1]], (i, j) => [[i, j, 10], [i + 1, j, 10], [i + 1, j + 1, 10], [i, j + 1, 10]]];
  for (const [lo, hi2, c, al] of [[0, 0.16, look.edge, 0.11], [0.16, 0.34, look.edge, 0.05], [0.7, 0.88, look.cream, 0.05], [0.88, 1, look.cream, 0.1]]) for (const [n, f] of FACES.entries()) g.poly([f].flatMap((f) => range(100, (i) => i).filter((i) => { const h = hash(i, 301 + n); return h >= lo && h < hi2; }).map((i) => f(i % 10, Math.floor(i / 10)).map((p) => P(...p)))), { fill: c, alpha: al * [1, 0.45, 1.1][n] });
  g.with({ clip: FACES[2](0, 0).map(([x, y, z]) => P(x * 10, y * 10, z)) }, () => { for (const [i, j, h] of GRAMS) g.glow(P(i + 0.5, j + 0.5, 10), 3.4, look.light, (0.95 * up) / (1 + 0.12 * h)); });
  g.line(grid((i) => [[P(i + 0.06, 0, 0), P(i + 0.06, 0, 10)], [P(0, 0, i - 0.06), P(10, 0, i - 0.06)], [P(i + 0.06, 0, 10), P(i + 0.06, 10, 10)], [P(0, i - 0.06, 10), P(10, i - 0.06, 10)]]), { stroke: shade(look.cream, 0.4), width: 0.9, alpha: 0.28, cap: "butt" });
  g.line(grid((i) => [[P(i, 0, 0), P(i, 0, 10)], [P(0, 0, i), P(10, 0, i)], [P(side, i, 0), P(side, i, 10)], [P(side, 0, i), P(side, 10, i)], [P(i, 0, 10), P(i, 10, 10)], [P(0, i, 10), P(10, i, 10)]]), { stroke: look.edge, width: 1.1, alpha: 0.72, cap: "butt" });
  g.line([[P(0, 0, 10), P(10, 0, 10)], [P(side, 0, 10), P(side, 10, 10)], [P(side, 0, 0), P(side, 0, 10)]].slice(0, 2), { stroke: shade(look.cream, 0.4), width: 1.3, alpha: 0.75 });
  const cells = GRAMS.map(([i, j, h]) => ({ i, j, h: h * up * (1 + 0.012 * Math.sin(t * 1.4 + i)), d: w.depth([i - 5, j - 5, 10]) })).sort((a, b) => b.d - a.d || 0);
  for (const { i, j, h } of cells) { if (h <= 0) continue; const top = [[i, j, 10], [i + 1, j, 10], [i + 1, j + 1, 10], [i, j + 1, 10]], X = side ? i : i + 1; g.with({ clip: top.map((p) => P(...p)) }, () => { quad([[i, j, 9], [i + 1, j, 9], [i + 1, j + 1, 9], [i, j + 1, 9]], { fill: shade(look.sun, -0.55) }); quad([[i, j + 1, 9], [i + 1, j + 1, 9], [i + 1, j + 1, 10], [i, j + 1, 10]], { fill: shade(look.sun, -0.12) }); quad([[X, j, 9], [X, j + 1, 9], [X, j + 1, 10], [X, j, 10]], { fill: shade(look.sun, -0.35) }); }); g.poly(top.map((p) => P(...p)), { stroke: look.edge, width: 1.2 }); }
  for (const { i, j, h } of [...cells].sort((a, b) => P(a.i, a.j, 10)[1] - P(b.i, b.j, 10)[1])) {
    const z = 9 + h, lit = clamp(h / 0.8), c = (k) => mix(M, k, lit); if (h > 1) { const m = P(i + 0.5, j + 0.5, 10), n = P(i + 0.5, j + 0.5, z); g.poly([P(i, j + 0.4, 10), P(i + 1, j + 0.6, 10), P(i + 0.9, j + 0.5, z), P(i + 0.1, j + 0.5, z)], { fill: g.linear(m, n, [[0, alpha(look.light, 0.2)], [1, alpha(look.light, 0.6)]]), blend: "screen" }); }
    g.glow(P(i + 0.5, j + 0.5, z + 0.5), 2.6, look.light, 0.8 * lit);
    quad([[i, j, z], [i + 1, j, z], [i + 1, j, z + 1], [i, j, z + 1]], { fill: c(mix(look.light, look.sun, 0.45)), stroke: look.edge, width: 1 }); quad([[side ? i + 1 : i, j, z], [side ? i + 1 : i, j + 1, z], [side ? i + 1 : i, j + 1, z + 1], [side ? i + 1 : i, j, z + 1]], { fill: c(side ? look.sun : look.light), stroke: look.edge, width: 1 }); quad([[i, j, z + 1], [i + 1, j, z + 1], [i + 1, j + 1, z + 1], [i, j + 1, z + 1]], { fill: c(shade(look.light, 0.6)), stroke: look.edge, width: 1 });
  }
}

/** The Sun, whole or cut in half like a peach, with its core as the stone. How bright it is follows from the squeeze on the core. */
function theSun(g, look, s, env, reach) {
  const R = SUN, t = env.t, L = shine(s.core), b = L ** 0.3, lit = clamp(b), extra = clamp((b - 1) / 1.2), rust = look.rust, night = shade(rust, -0.86), on = (c) => mix(night, c, 0.1 + 0.9 * lit), T = heat(s.core), x = s.gap * R, open = clamp(s.gap * 3);
  g.glow([0, 0], R * 2.4, look.sun, 0.38 * lit).glow([0, 0], R * 1.5, look.light, 0.3 * lit);
    const coal = (v) => (lit < 0.45 ? mix(shade(rust, -0.62), mix(rust, look.sun, 0.35), lit / 0.45) : mix(mix(rust, look.sun, 0.35), v, (lit - 0.45) / 0.55));
  if (s.out > 0) { // straight out in every direction, fading as it spreads, and never across the words
    const edge = (a) => { const f = a - TIP, c = Math.cos(f); return c > 0 ? R / Math.hypot(c / WIDE, Math.sin(f)) : R; }, most = (a) => (env.tall || Math.cos(a) > -0.3 ? 9 : Math.max(1.03, (1.32 / -Math.cos(a)) * (0.8 + 0.2 * hash(Math.round(a * 500), 56))));
    const far = lerp(1, 2.15, phase(s.out, 0.55, 1)), fade = g.radial([0, 0], R * 2.15, [[0, alpha(look.light, 0.95)], [0.45, alpha(look.light, 0.75)], [1, alpha(look.light, 0)]]);
    if (far > 1) { g.line(RAYS.map((q) => [polar(edge(q.a) + 5, q.a), polar(R * Math.min(most(q.a), 1 + (far - 1) * q.l), q.a)]), { stroke: fade, width: 1.2 }); RAYS.forEach((q, i) => { const e = edge(q.a) + 5, z = R * Math.min(most(q.a), 1 + (far - 1) * q.l) - e; if (i % 3 || z < 30) return; const r = e + mod(q.o + t * 0.16, 1) * z; g.line([polar(r, q.a), polar(Math.min(r + 9, e + z), q.a)], { stroke: fade, width: 2.2 }); }); }
  }
  const skin = () => { const w = space(g, { pitch: 90 }); sun(w, look, { shine: 0.001 }); w.done(); };
  if (s.gap <= 0) { skin(); g.circle([0, 0], R, { stroke: look.edge, width: 1.4 }); return; }
  g.with({ rot: TIP }, () => {
    const oval = (cx, a0, a1, n = 49) => range(n, (i) => { const f = lerp(a0, a1, i / (n - 1)); return [cx + WIDE * R * Math.cos(f), R * Math.sin(f)]; }), Q = Math.PI / 2, dim = (shape) => lit < 1 && g.poly(shape, { fill: shade(rust, -0.82), alpha: 0.95 * (1 - lit) });
    g.with({ clip: [[-1.5 * R, -1.5 * R], [2, -1.5 * R], [2, 1.5 * R], [-1.5 * R, 1.5 * R]] }, () => { if (reach > R * 0.62) skin(); });
    const dome = [...range(49, (i) => polar(R, Q + (i / 48) * Math.PI)), ...oval(0, -Q, -3 * Q)]; dim(dome); g.line(dome.slice(0, 49), { stroke: look.edge, width: 1.4 });
    // the cut face
    g.with({ scale: [WIDE, 1] }, () => {
      g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, on(look.light)], [s.core / R, on(mix(look.sun, look.light, 0.35))], [Math.min(0.6, s.core / R + 0.13), on(mix(look.sun, rust, 0.35))], [0.7, on(shade(rust, -0.2))], [0.73, on(shade(rust, -0.4))], [1, on(shade(rust, -0.55))]]) });
      g.poly(NEEDLES, { fill: on(shade(rust, -0.5)), alpha: 0.55 }).line(SHELLS.map((r) => range(73, (i) => polar(R * r, (i / 72) * TAU))), { stroke: on(shade(rust, -0.55)), width: 0.9, alpha: 0.5 });
      g.line(ROLLS, { stroke: on(mix(rust, look.sun, 0.45)), width: 0.9, alpha: 0.55 });
      if (s.press > 0) { const k = phase(s.press, 0.1, 1), N = 20; g.poly(range(N, (i) => { const a = ((i + 0.5) / N) * TAU, r0 = lerp(R * 0.99, s.core + 4, k), r1 = Math.min(R * 0.985, r0 + 98), m = 0.056; return [polar(r0, a), ...range(5, (j) => polar(r1 + (j % 4 ? 2 : 0), a + m * (j / 2 - 1)))]; }), { fill: on(shade(rust, -0.8)), alpha: 0.9 * clamp(k * 4) }); }
      if (s.out > 0) { const k = phase(s.out, 0.15, 0.7); WAYS.forEach((P, i) => { const n = Math.max(2, Math.round(P.length * k)); if (k > 0) { if (!i) g.line(P.slice(0, n), { stroke: look.edge, width: 4.2, join: "round", alpha: 0.7 }); g.line(P.slice(0, n), { stroke: i ? look.light : shade(look.cream, 0.5), width: i ? 1.1 : 2, alpha: i ? 0.8 : 1, join: "round" }); } }); }
    });
    g.poly(oval(0, 0, 4 * Q, 97), { stroke: look.edge, thick: 4.4, alpha: 0.8 }).poly(oval(0, 0, 4 * Q, 97), { stroke: on(mix(look.sun, look.light, 0.7)), thick: 2.2 });
    // the core
    const c = s.core, flat = clamp((190 - reach) / 110), k = (v) => mix(coal(v), look.sun, flat), hot = shade(look.cream, 0.7);
    g.glow([0, 0], c * 2.1, look.light, 0.55 * lit * open);
    g.circle([0, 0], c, { fill: g.radial([0, 0], c, [[0, k(mix(hot, shade(look.cream, 1), extra))], [0.4 + 0.3 * extra, k(mix(look.light, hot, 0.5 + 0.5 * extra))], [0.8, k(mix(look.light, look.sun, 0.35))], [1, k(mix(look.sun, rust, 0.15))]]), stroke: on(shade(rust, -0.5)), width: 1.3 });
    if (s.burst >= 0.999 && s.out <= 0 || env.hands) {
      const dt = t - pace.t; if (dt > 0 && dt < 0.25) pace.a += dt * Math.sqrt(T / 15); else if (dt) pace.a = t; pace.t = t;
      g.with({ clip: range(61, (i) => polar(c, (i / 60) * TAU)) }, () => { for (let i = 0; i < 64; i++) { const f = hash(i, 81) * TAU, off = 0.9 * spread(i, 82), h = Math.sqrt(1 - off * off), go = mod(pace.a * (0.34 + 0.3 * hash(i, 83)) + hash(i, 84), 1.5) - 0.75, d = [Math.cos(f), Math.sin(f)], n = [-d[1], d[0]], p = [c * (n[0] * off + d[0] * go * h * 1.5), c * (n[1] * off + d[1] * go * h * 1.5)], r = 2.5; wake(g, p, d, r, 5 + 26 * Math.sqrt(T / 15), mix(look.sun, shade(rust, -0.3), phase(lit, 0.55, 0.85)), 0.7); speck(g, look, p, r); }
        const N = 46 * clamp(b * 0.75 - 0.1); for (let i = 0; i < 46; i++) { const q = polar(c * 0.86 * hash(i, 95) ** 0.7, hash(i, 96) * TAU), m = clamp(N - i) * Math.max(0, Math.sin(t * (0.9 + 0.6 * hash(i, 97)) + hash(i, 98) * TAU)) ** 2; if (m > 0.02) star(g, look, q, { size: 2.6 * m, rays: (24 - 9 * extra) * m, color: shade(look.cream, 0.9), glow: m, alpha: m }); } });
    }
    // the other half, sliding away
    if (x < R * 3.4) { const X = x, edge = oval(X, Q, 3 * Q); g.with({ clip: [[X, -1.5 * R], [X + 1.5 * R, -1.5 * R], [X + 1.5 * R, 1.5 * R], [X, 1.5 * R], ...edge] }, () => g.with({ at: [X, 0] }, skin)); g.line([...range(49, (i) => polar(R, Q - (i / 48) * Math.PI, [X, 0]))], { stroke: look.edge, width: 1.4 }).line(edge, { stroke: look.edge, thick: 3.4, alpha: 0.85 * open }).line(edge, { stroke: mix(look.sun, look.light, 0.75), thick: 1.6, alpha: open }); }
  });
  if (s.out > 0) { const k = phase(s.out, 0.7, 1), p = env.tall ? [-170, -290] : [-424, -172], z = WAYS[0].at(-1), from = turn([z[0] * WIDE, z[1]], TIP), D = Math.hypot(p[0] - from[0], p[1] - from[1]), u = (k * (D - 14)) / D; if (k > 0) g.line([from, [lerp(from[0], p[0], u), lerp(from[1], p[1], u)]], { stroke: shade(look.cream, 0.5), width: 2 }); const w = space(g, { pitch: 20, at: add(p, [-260 * (1 - phase(s.out, 0.35, 0.8)), 0]) }); earth(w, look, { r: 10, sun: [1e5, 0, -4e4], spin: 40, night: 0.75 }); w.done(); }
  if (env.hands && !env.thumb) { const q = polar(c0(s), rad(-38)); g.label(`${Math.round(T)} million °C`, add(q, env.tall ? [-6 * g.px, -28 * g.px] : [20 * g.px, -18 * g.px]), { size: 18, anchor: env.tall ? "middle" : "start", color: look.cream, halo: true }); }
}
const c0 = (s) => s.core;
