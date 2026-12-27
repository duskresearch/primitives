// An iron bar with one end in the fire. Heat runs down along it, so every color of glowing metal lies side by side, and the waves that rise from it show why.
import { clamp, hash, lerp, phase, polar, rad, range, smooth, spread, TAU, through, turn, unlerp } from "../../engine/math.mjs";
import { mix, shade, alpha, wavelength } from "../../engine/color.mjs";
import { STRANDS, glowOn, grain, heat } from "./parts.mjs";

// ---- The bar lies along x with its hot end at 0. It loses heat all the way back, so its temperature falls off like this. Kelvin.
const FALL = 520, along = (x, tip) => 300 + (tip + 273 - 300) * Math.exp(Math.min(0, x) / FALL);
/** Planck's law, and the height of a wave: how many times stronger the light is than red light at 525 °C, where a dark-adapted eye first sees it, counted in tens. */
const planck = (nm, T) => 1 / (nm ** 5 * (Math.exp(1.4388e7 / (nm * T)) - 1)), FIRST = planck(650, 798), TALL = 230;
const rises = (nm, T) => TALL * Math.max(0, Math.log10(planck(nm, T) / FIRST) / 6.5);
const PLACES = [-26, -138, -256, -384, -520], DULL = [-82, -197, -320, -452, -592, -740], U = 0.02; // where visible waves are drawn, where the invisible ones are, and world units to a nanometer
const half = (x) => 31 * (1 - 0.36 * smooth((x + 170) / 170)) + 0.7 * Math.sin(x / 19) + 0.5 * Math.sin(x / 7.3); // half its thickness, with hammer marks
const lit = (T) => smooth((T - 745) / 150); // how far the glow has taken over from daylight colors
const metal = (look, T, side = 0) => mix(shade(look.steel, side < 0 ? -0.74 : -0.62 + side * 0.34), shade(heat(T), side > 0 ? 0.12 * side : 0.1 * side), lit(T));

// ---- On a phone the bar hangs down into the fire, on a wide page it lies across. Everything on the bar is drawn in its own space and turned.
const turnOf = (s, tall) => rad(s.rot + (tall ? 80 : 0));
const tipOf = (s) => lerp(s.x, lerp(-215, 45, unlerp(100, 1500, s.tip)), s.hand);
const page = (s, tall, p) => turn([p[0] + tipOf(s), p[1]], turnOf(s, tall));
/** A frame around a point of the bar. */
const around = (tall, p, w, h, x = 31) => { const c = turn([p[0] + x, p[1]], rad(tall ? 80 : 0)); return [c[0] - w / 2, c[1] - h / 2, w, h]; };

/** One wave leaving the metal, true to its length. It is soft at its free end. */
function ripple(g, x, y, h, nm, amp, thick, color, t, a = 1) {
  if (h < 0.8) return; const L = nm * U, n = Math.max(6, Math.ceil(h / Math.min(L / 16, 2.4)));
  g.line(range(n + 1, (i) => { const d = (i / n) * h; return [x + amp * Math.min(1, h / L) * smooth((h - d) / Math.min(h, L * 0.8)) * Math.sin(TAU * (d / L - t)), y - d]; }), { stroke: color, thick, cap: "round", alpha: a });
}
const COALS = range(74, (i) => ({ x: spread(i, 11) * 300, k: hash(i, 12), r: 24 + 17 * hash(i, 13), i })).map((c) => ({ ...c, y: -34 + (c.x / 23) ** 2 + 26 + c.k * 250 })).sort((a, b) => a.y - b.y);
function coals(g, look, s, env, front) {
  if (s.fire >= 1) return;
  g.with({ at: [env.tall ? 0 : 74, s.fire * 640] }, () => {
    if (!front) glowOn(g, [0, 40], 330, heat(1150), 0.75);
    COALS.forEach((c) => { if ((c.y > 34) !== front) return;
      const beat = 0.5 + 0.5 * Math.sin(env.t * (0.7 + 0.8 * hash(c.i, 14)) + c.i * 2.3), T = 880 + 430 * hash(c.i, 15) + 110 * beat - Math.abs(c.x) * 0.7, hot = heat(T), ash = mix(look.night, look.steel, 0.12);
      // each coal burns brightest at its edges, where the air gets in, under a dark crust
      const lump = (k, q) => range(11, (j) => polar(c.r * k * (0.84 + 0.26 * hash(j, c.i + q)), ((j + 0.4 * hash(j, c.i + 70)) / 11) * TAU + c.i, [c.x, c.y])), fire = heat(T + 330);
      glowOn(g, [c.x, c.y], c.r * 2.1, hot, 0.4);
      g.poly(lump(1.2, 40), { fill: g.radial([c.x, c.y], c.r * 1.3, [[0, fire], [0.72, fire], [1, hot]]) });
      grain(g, look, { at: [c.x, c.y - 1.5], r: c.r * 0.96, color: mix(ash, hot, (0.1 + 0.2 * beat) * (hash(c.i, 16) > 0.75 ? 2.6 : 1)), seed: c.i, rot: c.i, width: 0.9 });
    });
  });
}
/** Burning flecks of iron. They start to fly near 1,400 °C. */
function sparks(g, look, s, env, z) {
  const k = smooth((s.tip - 1370) / 90) * (1 - z); if (k <= 0) return; const o = page(s, env.tall, [-16, -4]);
  range(26, (i) => {
    const life = 0.9 + 0.9 * hash(i, 21), u = ((env.t + 9 * hash(i, 22)) / life) % 1, a = rad(-90 + 78 * spread(i, 23)), v = (190 + 230 * hash(i, 24)) * (0.4 + 0.6 * k), at = (w) => { const q = Math.max(0, w) * life, d = (1 - Math.exp(-2.2 * q)) / 2.2; return [o[0] + Math.cos(a) * v * d + 6 * spread(i, 25), o[1] + Math.sin(a) * v * d + 62 * q * q]; }, bright = k * smooth(u * 12) * smooth((1 - u) * 5), c = mix(heat(1900 - 700 * u), look.cream, 0.2);
    g.line(range(6, (j) => at(u - 0.075 + j * 0.015)), { stroke: c, width: 1.7, alpha: bright, cap: "round" });
    const b = smooth((u - 0.6) / 0.15) * smooth((1 - u) * 5); if (b > 0 && i % 2) { const p = at(u); g.line(range(5, (j) => [p, polar(9 * smooth((u - 0.6) / 0.3), a + (j - 2) * 0.62, p)]), { stroke: c, width: 1, alpha: k * b }); }
  });
}
// Flakes of gray scale, and the dents the hammer left. Light comes from the upper left, so a dent is dark on that side and bright on the other.
const FLAKES = range(190, (i) => { const x = -8 - 1010 * hash(i, 31), r = 1.2 + 4.4 * hash(i, 33) ** 2.4, y = spread(i, 32) * 0.8 * half(x); return { x, l: through(range(7, (j) => polar(r * (0.55 + 0.75 * hash(j, i + 60)), (j / 7) * TAU, [0, 0])).map(([a, b]) => [x + a * 1.8, y + b * 0.9]), 4, true) }; });
const DENTS = range(96, (i) => { const row = i % 3, x = -30 - 32 * Math.floor(i / 3) - [0, 9, 23][row] - 8 * hash(i, 41), h = half(x), y = h * [-0.68, 0.03, 0.57][row] + [0.05, 0.13, 0.15][row] * h * spread(i, 42), a = 7 + 10 * hash(i, 43), b = h * [0.13, 0.2, 0.19][row] * (0.6 + 0.5 * hash(i, 44)); return { x, top: !row, y, a, b, l: through(range(8, (j) => polar(0.86 + 0.24 * hash(j, i + 300), ((j + 0.4 * hash(j, i + 500)) / 8) * TAU, [0, 0])).map(([p, q]) => [x + p * a, y + q * b]), 5, true) }; });
const SEAT = 4.9; // one cell of the iron crystal, drawn enormously too big
/** The metal close up: atoms in rows, each with another behind and between, and loose electrons darting about. */
function atoms(g, look, x, T, t, z) {
  const top = -half(x) - 0.4, glow = metal(look, T), body = mix(shade(glow, -0.72), look.night, 0.45), sway = 4.4 * Math.sqrt(T / 1700) * 0.17, fast = 9 * Math.sqrt(T / 900);
  const reach = 100 * z - 16, soft = Math.min(0.5, 13 / Math.max(1, reach)); if (reach <= 0) return; // the closer you come, the farther along the bar you see them
  g.with({ alpha: 1 }, () => {
    g.rect(x - reach, top, 2 * reach, 90, { fill: g.linear([x - reach, 0], [x + reach, 0], [[0, alpha(body, 0)], [soft, body], [1 - soft, body], [1, alpha(body, 0)]]), alpha: smooth(reach / 20) });
    for (const back of [1, 0]) for (let r = 0; r < 9; r++) for (let c = -17; c <= 17; c++) {
      const i = r * 41 + c * 3 + back * 777, j = [Math.sin(t * fast + i * 2.4) + 0.6 * Math.sin(t * fast * 1.61 + i), Math.cos(t * fast * 1.13 + i * 1.7) + 0.6 * Math.cos(t * fast * 1.47 + i * 3)], p = [x + (c + back / 2) * SEAT + j[0] * sway, top + (r + 0.5 + back / 2) * SEAT + j[1] * sway], q = back ? 1.3 : 1.72, col = back ? mix(glow, body, 0.55) : glow;
      const seen = smooth((reach - Math.abs(p[0] - x)) / 26); if (seen > 0.01) g.circle(p, q, { alpha: seen, fill: g.radial([p[0] - q * 0.35, p[1] - q * 0.4], q * 1.55, [[0, mix(col, look.cream, 0.4)], [0.4, col], [1, shade(col, -0.5)]]), stroke: look.edge, width: back ? 0.8 : 1.2 });
    }
    range(64, (i) => { const lit = smooth((reach - Math.abs(156 * hash(i, 51) - 78)) / 26); if (lit <= 0.01) return; const f = 0.35 * fast, p = (w) => [x - 78 + 156 * hash(i, 51) + 5.2 * Math.sin(w * f * (0.6 + hash(i, 52)) + i) + 2 * Math.sin(w * f * 1.9 + i * 2), top + 1.2 + 40 * hash(i, 53) + 3.4 * Math.sin(w * f * (0.7 + hash(i, 54)) + i * 3) * Math.min(1, 40 * hash(i, 53) / 4)]; g.line(range(5, (k) => p(t - 0.05 + k * 0.0125)), { stroke: look.cream, thick: 0.3, alpha: 0.5 * lit, cap: "round" }).circle(p(t), 0.5, { fill: look.cream, stroke: look.edge, width: 0.8, alpha: lit }); });
  });
}

const COLORS = ["red", "orange", "yellow", "green", "blue", "violet"];
const WIDE = [-590, -345, 690, 470];
export default {
  ask: "Why does hot iron glow red first, and white only when it is much hotter?",
  live: true, still: 1.15,
  opening: { tip: 1450, x: 31, rot: 0, hand: 0, fire: 0, dull: 0, waves: 0, knock: 0, row: 0, marks: 0 },
  frame: WIDE, tall: [-150, -560, 420, 640],
  title: { set: { rot: 21, fire: 1 }, flood: "night", frame: [-560, -250, 660, 350], tall: [-210, -440, 340, 500], room: [0, 0, 1, 0.9] },
  beats: [
    { say: "A smith pushes an iron bar into the coals. The end has already reached 400 °C (750 °F), and it looks as dark as before.", at: "tl", flood: "night", set: { tip: 400, x: 78 }, frame: [-390, -118, 600, 310], tall: [-160, -470, 330, 590] },
    { say: "It is giving off light all the same. Every warm thing does. These waves are too long for your eyes, but your face feels them as warmth.", at: "bl", flood: "night", set: { tip: 400, dull: 1, fire: 1 }, frame: [-478, -212, 545, 252], tall: [-150, -520, 400, 560] },
    { say: "Near 525\u00a0°C (980\u00a0°F) the iron starts to glow red.", size: "l", at: "br", flood: "night", set: { tip: 608, dull: 1, waves: 1, fire: 1 }, frame: around(false, [-42, -8], 176, 118), room: [0, 0, 0.8, 0.86], tall: around(true, [-62, -40], 190, 260) },
    { say: "Inside hot iron, atoms and electrons, drawn far too big, shake and knock together and send out light. A weak knock makes a long wave, and red is the longest you can see.", at: "l", flood: "night", set: { tip: 770, waves: 1, knock: 1, fire: 1 }, frame: around(false, [-132.5, -41], 62, 50), tall: around(true, [-138, -31], 50, 62) },
    { say: "Make the iron hotter and the knocks get harder. A harder knock can send out a shorter wave, so orange, yellow, green and blue join the red.", at: "l", flood: "night", set: { tip: 1450, waves: 1, knock: 1, fire: 1 } },
    { say: "At the hot end all the colors pour out together, and together they look nearly white. Farther back the short waves run out first, and the iron is yellow, then orange, then red.", at: "tl", flood: "night", set: { tip: 1450, waves: 1, knock: 1, row: 1, marks: 1, fire: 1 }, frame: [-590, -245, 690, 330], tall: [-188, -560, 458, 620], room: [0, 0.06, 1, 1] },
  ],
  play: { say: "Push the bar deeper into the coals until its end turns white. How far a wave reaches counts in tens, so a little farther is many times brighter.", at: "bl", flood: "night", set: { tip: 900, hand: 1, waves: 1, knock: 1, row: 1, dull: 1, fire: 0, marks: 0 }, frame: [-560, -262, 800, 480], tall: [-170, -560, 430, 620], room: [0, 0.04, 1, 1] },
  handles: [{ key: "tip", min: 100, max: 1500, label: "Heat of the bar's end, in degrees Celsius", from: 7, value: (s) => { const on = COLORS.filter((_, j) => rises(STRANDS[j], along(PLACES[0] + (j - 2.5) * 7.4, s.tip)) > 5); return `${Math.round(s.tip / 10) * 10} degrees Celsius. ${on.length ? `It glows with ${on.length > 1 ? on.slice(0, -1).join(", ") + " and " + on.at(-1) : on[0]} light` : "It gives off warmth but no light you can see"}`; }, at: (s, env) => page(s, env.tall, [-330, 0]), drag: (p, s, env) => { const q = turn(p, -turnOf(s, env.tall)); return clamp(lerp(100, 1500, (q[0] + 330 + 215) / 260), 100, 1500); } }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look, t, tall } = env, high = env.view[3] - env.view[1], z = 1 - smooth((high - (tall ? 114 : 84)) / (tall ? 80 : 46)), T = (x) => along(x, s.tip), R = turnOf(s, tall), back = -1250;
    g.flood(look.night);
    coals(g, look, s, env, false);
    g.with({ rot: R }, () => g.with({ at: [tipOf(s), 0] }, () => {
      // light on the air around it
      if (z < 1) range(12, (i) => { const x = -10 - i * 62, k = lit(T(x)); if (k > 0) glowOn(g, [x, 0], 120 + 60 * k, heat(T(x)), (1 - z) * k * lerp(0.12, 0.4, clamp((T(x) - 800) / 800))); });
      // the waves, drawn first so that they come out from behind the edge of the metal
      const foot = (x) => -half(x) + 3;
      if (s.dull > 0) DULL.forEach((x, i) => { const nm = 2.898e6 / T(x), k = phase(s.dull, 0.34 + i * 0.05, 0.75 + i * 0.05), h = rises(nm, T(x)) * k, warm = mix(look.wood, look.steel, 0.34); for (const [w, a] of [[24, 0.022], [21, 0.022], [18, 0.025], [15, 0.028], [12.5, 0.03], [10, 0.035], [8, 0.04], [6.2, 0.05], [4, 0.85]]) ripple(g, x, foot(x), h, nm, 9 + 0.05 * nm * U, w, warm, t * 0.32, a); });
      if (s.waves > 0) PLACES.forEach((x, i) => STRANDS.forEach((nm, j) => { const k = phase(s.waves, i * 0.09, 0.62 + i * 0.09) * (i === 0 ? 1 : i === 1 ? phase(s.knock, 0.66, 1) : phase(s.row, 0.32 + i * 0.07, 0.72 + i * 0.07)), X = x + (j - 2.5) * 7.4; ripple(g, X, foot(X), rises(nm, T(X)) * k, nm, 1.75, 2.5, wavelength(nm), t * 0.8); }));
      // the bar: front face, top face, and the thin bright line where they meet
      const xs = range(126, (i) => lerp(back, 0, 1 - (1 - i / 125) ** 1.5)), topAt = (x) => -half(x), ridge = (x) => -half(x) * 0.36, stops = (side) => range(40, (i) => { const u = i / 39; return [u, metal(look, T(lerp(-1000, 0, u)), side)]; });
      const front = [...xs.map((x) => [x, ridge(x)]), ...[...xs].reverse().map((x) => [x, half(x)])], upper = [...xs.map((x) => [x, topAt(x)]), [7, topAt(0) + 3], [7, ridge(0) + 1], ...[...xs].reverse().map((x) => [x, ridge(x)])], end = [[0, ridge(0)], [7, ridge(0) + 1], [7, half(0) - 4], [0, half(0)]];
      g.poly(front, { fill: g.linear([-1000, 0], [0, 0], stops(-1)) }).poly(upper, { fill: g.linear([-1000, 0], [0, 0], stops(1)) }).poly(end, { fill: metal(look, T(0), 0.5) });
      DENTS.forEach((d) => { const c = metal(look, T(d.x), d.top ? 1 : -1), k = 1 - 0.6 * lit(T(d.x)); const p = d.b * 0.4, q = d.b * 1.05; g.poly(d.l, { fill: g.linear([d.x - p, d.y - q], [d.x + p, d.y + q], [[0, alpha(shade(c, -0.45), 0.6 * k)], [0.3, alpha(shade(c, -0.3), 0.24 * k)], [0.62, alpha(c, 0)], [1, alpha(shade(c, 0.34), 0.4 * k)]]) }); });
      FLAKES.forEach((f) => { const k = lit(T(f.x)); g.poly(f.l, { fill: mix(shade(look.steel, -0.78), shade(heat(T(f.x) - 190), -0.1), k), alpha: lerp(0.3, 0.36, k) }); });
      g.line(xs.map((x) => [x, ridge(x)]), { stroke: g.linear([-1000, 0], [0, 0], range(20, (i) => { const u = i / 19, c = T(lerp(-1000, 0, u)); return [u, mix(shade(look.steel, -0.12), mix(heat(c + 120), look.cream, 0.15), lit(c))]; })), width: 1.3 });
      g.line(xs.map((x) => [x, topAt(x)]), { stroke: look.edge, width: 1.2, alpha: 0.7 }).line(xs.map((x) => [x, half(x)]), { stroke: look.edge, width: 1.6, alpha: 0.7 });
      const white = clamp((T(0) - 1450) / 280); if (white > 0) g.with({ clip: [...front, [7, 0]] , alpha: 1 - z }, () => g.ellipse([0, 0], 150, 60, { fill: g.radial([0, 0], 150, [[0, alpha(look.cream, 0.85 * white)], [0.5, alpha(look.cream, 0.4 * white)], [1, alpha(look.cream, 0)]]) }));
      if (z > 0) atoms(g, look, PLACES[1], T(PLACES[1]), t, z);
      if (s.marks > 0) PLACES.forEach((x, i) => { const a = phase(s.marks, 0.3 + i * 0.1, 0.6 + i * 0.1); g.line([[x, 38], [x, 38 + 10 * a]], { stroke: look.steel, width: 1.2, alpha: a }); });
    }));
    coals(g, look, s, env, true);
    sparks(g, look, s, env, z);
    if (s.marks > 0) PLACES.forEach((x, i) => g.label((Math.round((T(x) - 273) / 10) * 10).toLocaleString("en-US") + (env.low && i ? "" : " °C"), page(s, tall, [x, tall ? 54 : 66]), { size: tall || env.low ? 13 : 15, anchor: tall ? "end" : "middle", color: look.ground, alpha: phase(s.marks, 0.35 + i * 0.1, 0.6 + i * 0.1) }));
    if (env.hands) { const p = page(s, tall, [tall ? -190 : -205, tall ? 48 : 60]); g.label(Math.round(s.tip / 10) * 10 >= 1000 ? (Math.round(s.tip / 10) * 10).toLocaleString("en-US") + " °C" : Math.round(s.tip / 10) * 10 + " °C", p, { size: 18, anchor: tall ? "end" : "middle", color: look.ground }); }
  },
  notes: {
    answer: "In anything hot, atoms and electrons knock together and send out light. The hotter it is, the harder the knocks and the shorter the waves they can send. At about 525 °C only the longest waves we can see, the red ones, are strong enough to notice. Hotter iron adds orange, yellow, green and blue. All of them together look white. Glowing from heat is called incandescence.",
    meet: [
      ["A light bulb", "The wire in an old-style bulb is tungsten at about 2,500 °C. Iron would have melted a thousand degrees earlier. Even so, most of what it gives off is warmth you can't see."],
      ["You", "Skin at 33 °C gives off waves about 9,500 nanometers long, some 15 times as long as red. A thermal camera turns them into a picture."],
      ["Stars", "A star's color is a thermometer too. Red Betelgeuse is about 3,300 °C at its surface, the Sun 5,500 °C, and blue-white Rigel about 12,000 °C."],
      ["The forge", "Smiths work in dim light so they can judge the iron by its color. In full sun, red-hot iron can look black."],
    ],
    number: ["525 °C", "The heat at which almost any solid starts to glow red. John William Draper measured it in 1847."],
    wrong: ["Red hot is as hot as it gets.", "Red is the coolest glow there is. Orange, yellow and white are each hotter, and the hottest stars are blue."],
    about: { name: "Incandescence", wiki: "https://en.wikipedia.org/wiki/Incandescence" }, see: ["chemistry/combustion", "optics/dispersion", "color/fluorescence", "weather/greenhouse-effect"],
  },
};
