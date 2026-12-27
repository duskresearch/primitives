import { clamp, hash, lerp, phase, range, smooth, spread, solve, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { brass, cloud, cold, pressure, rain, tree, wind } from "./parts.mjs";
import { car, pushed, you } from "./_pressure.mjs";

// Heights are true: 100 units are 1 km and y = 0 is the sea. The scale stands close to us, on a table in front of the view.
// The shaft is 1 cm wide and the brass weight 5 cm, drawn to the same scale as each other. When the car stands on the scale (ton: 1) everything
// on it has grown: the shaft is now 56 cm wide and 18 cm deep, room for a head and shoulders, and its air weighs 1,040 kg.
const P0 = pressure(0), TOP = 8.849, SX = 230, BX = -230, KG = 1.033;
const altOf = (f) => (f > 0.22336 ? (1 - f ** (1 / 5.25588)) / 0.0225577 : 11 + 6.3416 * Math.log(226.32 / (P0 * Math.max(f, 1e-6)))); // the height with a share f of the air still above it
const warmth = (km) => 288.15 - 6.5 * km;
const TRAIL = [[0, 590], [0.9, 640], [1.8, 730], [2.7, 780], [3.6, 742], [4.6, 790], [5.6, 838], [6.6, 806], [7.7, 838], [TOP, 862]];
const trail = (km) => { let i = 1; while (i < TRAIL.length - 1 && TRAIL[i][0] < km) i++; const [a, b] = [TRAIL[i - 1], TRAIL[i]]; return lerp(a[1], b[1], smooth(clamp((km - a[0]) / (b[0] - a[0])))); };

export default {
  ask: "How much does the sky above you weigh?",
  live: true, still: 0.4,
  opening: { cut: 0, lo: 0, b: 0, away: 1, seal: 0, open: 0, push: 0, tie: 0, storm: 0, ton: 0, bare: 0 },
  frame: [-420, -560, 900, 840], tall: [-400, -900, 800, 1190],
  title: { at: "tl", frame: [-400, -460, 830, 760], tall: [-390, -1740, 780, 1380] },
  beats: [
    { say: "This square glass shaft is one centimeter on each side, about the width of a fingernail. The air in it weighs as much as the brass: one kilogram (2.2 pounds).", at: "tl", frame: [-400, -356, 830, 660], tall: [-395, -960, 790, 1270] },
    { say: "It weighs that much\nbecause it keeps going up.", at: "l", frame: [-60, -1310, 1100, 1300], tall: [100, -1300, 860, 1440] },
    { say: "Cut the shaft into ten slices that all weigh the same. The bottom one is less than a kilometer tall. The top one has no end. It thins out into space.", at: "l", set: { cut: 1 }, frame: [-60, -1820, 760, 1830], tall: [-120, -1790, 760, 1830] },
    { say: "Every slice is squeezed by the ones on top of it. The bottom slice carries the other nine, so its air is packed tightest. That squeeze is air pressure.", at: "l", set: { cut: 1 }, frame: [135, -262, 270, 292], tall: [95, -290, 270, 400], low: { frame: [-126, -287, 270, 342] } },
    { say: "Some days the air above you weighs a few percent less. Then air from heavier places slides in along the ground. That is wind, and it often brings rain.", at: "tl", set: { storm: 1 }, frame: [-400, -370, 830, 676], tall: [-395, -960, 790, 1270] },
    { say: "Climb, and there is less air left above you. On top of Everest two thirds of it is below. Leave that part out, and the brass is far too heavy.", at: "l", set: { lo: TOP, b: TOP, away: 0 }, frame: [-120, -1140, 1130, 1420], tall: [5, -1360, 1000, 1700] },
    { say: "Screw the cap on an empty bottle at the summit and carry it down. The air outside gets thicker and thicker, and it pushes in from every side.", at: "r", set: { b: 0, away: 0, seal: 1, push: 1 }, frame: [455, -232, 270, 262], tall: [470, -236, 240, 268] },
    { say: "Open the cap and air gets in, until it pushes out as hard as the air outside pushes in.", at: "r", set: { b: 0, away: 0, seal: 1, push: 1, open: 1 } },
    { say: "Fit the shaft around you, and its air weighs as much as a small car.", size: "l", at: "tl", set: { ton: 1 }, frame: [-400, -356, 830, 660], tall: [-400, -900, 800, 1190] },
    { say: "You never feel that weight, because the air and water inside you push back with the same force.", at: "l", set: { ton: 1, bare: 1 }, frame: [128, -196, 204, 214], tall: [130, -222, 200, 250] },
  ],
  play: { say: "Take the sealed bottle up Everest and down again. Find the height where half of the air is below you.", at: "l", set: { b: 3.4, away: 0, seal: 1, tie: 1, storm: 0, open: 0, push: 0, cut: 0, lo: 0, ton: 0, bare: 0 }, frame: [-130, -1140, 1140, 1420], tall: [5, -1360, 1000, 1700] },
  handles: [{ key: "b", min: 0, max: TOP, label: "Height of the bottle, in kilometers", value: (s) => `${s.b.toFixed(1)} kilometers up. ${(KG * pressure(s.b) / P0).toFixed(2)} kilograms of air are above the bottle, and ${s.b > 8 ? "it is round again" : s.b > 4 ? "it is dented" : "it is crushed"}`, from: 11, at: (s) => [trail(s.b), -100 * s.b - 100] }],
  draw(g, s, env) {
    const { look, view, px } = env, lo = lerp(s.lo, s.b, s.tie), above = (pressure(lo) / P0) * (1 - 0.034 * s.storm);
    const T = Math.max(0, s.ton - 1.1 * phase(s.tie, 0, 0.7)), bare = s.bare * (1 - phase(s.tie, 0, 0.55)); // on the way to the last screen the weights change places early
    // the brass is lifted away, a car and a person are let down, and the scale answers to what stands on it
    const load = 1 - phase(T, 0.02, 0.3) + phase(T, 0.74, 0.98), lean = 0.12 * Math.tanh((load - above) * 11), dy = 230 * Math.sin(lean), sky = -view[1];
    country(g, look, s, env);
    if (s.storm > 0) weatherIn(g, look, s, env);
    if (s.away < 1) carried(g, look, s, env);
    table(g, look); scale(g, look, lean, dy); // the light side rises, and both trays stay level
    const lift = 420 * phase(bare, 0, 0.9), down = (a, b) => (1 - phase(T, a, b)) * (sky + 60);
    if (bare < 1) shaft(g, look, { ...s, lo, dy: -dy - lift, up: lift, t: env.t ?? 0 }, env);
    if (T > 0) {
      const at = [SX - 2, -dy - 3 - down(0.42, 0.96)];
      if (bare > 0) pushed(g, look, { at, h: 158, k: bare, t: env.t ?? 0, air: cold(look), under: true });
      you(g, look, at, 158);
      if (bare > 0) pushed(g, look, { at, h: 158, k: bare, t: env.t ?? 0, air: cold(look) });
      if (bare < 1) glass(g, look, -dy - lift, view);
      car(g, look, [BX, dy + 3 - down(0.34, 0.9)]);
    }
    if (T < 1) kilogram(g, look, [BX, dy - phase(T, 0.04, 0.6) * (sky + 340)]);
    if (lo > 0.05 && !env.thumb) g.label(`${lo.toFixed(1)} km up\n${(KG * above).toFixed(2)} kg\nof air above`, [SX - 44, -100 * lo - dy - 24], { size: 14, anchor: "end", bold: true, alpha: clamp(lo * 2) * (s.tie || 1) * (1 - phase(bare, 0, 0.1)), halo: look.ground });
  },
  notes: {
    answer: "A square column of air, one centimeter on each side, weighs about one kilogram from the sea to the top of the sky. That weight squeezes the air at the bottom and makes it push in every direction, which is air pressure. The air above your head and shoulders weighs about a ton. You don't feel it, because your body pushes back with the same force.",
    meet: [
      ["A bag of chips on a plane", "The cabin is kept at the pressure of a mountain about 2,000 meters (6,600 feet) high, so a bag sealed near the sea puffs up tight."],
      ["Your ears", "They pop on a hill or in a fast elevator when the air behind the eardrum catches up with the air outside."],
      ["A drinking straw", "You don't pull the drink up. You take away some air inside, and the air outside pushes the drink up the straw."],
      ["Water that boils too soon", "On top of Everest water boils at about 70 °C (158 °F), because so little air is pressing on it."],
    ],
    number: ["10 tons", "The weight, in metric tons, of the air above one square meter of ground. That is about a US ton on every square foot."],
    wrong: ["Air weighs nothing.", "The air in a small bedroom weighs about 35 kilograms (77 pounds). It seems weightless because the air around it holds it up, the way water holds up water."],
    about: { name: "Atmospheric pressure", wiki: "https://en.wikipedia.org/wiki/Atmospheric_pressure" }, see: ["water/siphon", "water/buoyancy", "weather/front", "weather/cloud"],
  },
  strip: [1, 3, 7, 9],
};

function country(g, look, s, env) {
  const v = env.view, high = mix(look.ground, look.cold, 0.42), haze = (c, k) => mix(c, look.ground, k);
  g.flood(g.linear([0, -800], [0, -2500], [[0, look.ground], [0.55, high], [1, mix(look.cold, look.night, 0.35)]]));
  g.glow([SX + 200, 30], 900, look.paper, 0.28);
  mountain(g, look);
  // a plane at its usual height, with its trail
  const y = -1085, x = 640; g.poly([[x - 1300, y - 5], [x - 60, y - 2], [x - 60, y + 1], [x - 1300, y + 5]], { fill: g.linear([x - 900, 0], [x - 60, 0], [[0, alpha(look.cloud, 0)], [1, alpha(look.cloud, 0.95)]]) });
  g.poly([[x - 50, y - 3], [x - 42, y - 6], [x + 22, y - 6], [x + 36, y], [x + 22, y + 4], [x - 30, y + 4]], { fill: look.cloud, stroke: look.edge, width: 1 }).poly([[x - 48, y - 5], [x - 56, y - 22], [x - 46, y - 22], [x - 34, y - 6]], { fill: look.cold, stroke: look.edge, width: 1 }).poly([[x + 4, y], [x - 18, y + 14], [x - 26, y + 14], [x - 12, y]], { fill: shade(look.cloud, -0.22), stroke: look.edge, width: 1 });
  cloud(g, look, { at: [380, -330], w: 400, h: 125, seed: 4, humps: 3 });
  cloud(g, look, { at: [1010, -215], w: 330, h: 100, seed: 7, humps: 3 });
  // the plain, paler the farther it is
  const X = range(61, (i) => lerp(v[0] - 20, v[2] + 20, i / 60)), rows = [[-16, 0.66], [16, 0.5], [54, 0.36], [106, 0.22], [160, 0.12]], tone = [look.grass, mix(look.sun, look.paper, 0.55), shade(look.grass, -0.12), mix(look.grass, look.sun, 0.35), shade(look.grass, 0.1)];
  rows.forEach(([y0, k], i) => { const top = X.map((x) => [x, y0 + (4 + i * 2.4) * Math.sin(x / (120 + i * 36) + i * 2)]); g.poly([...top, [v[2] + 20, 420], [v[0] - 20, 420]], { fill: haze(tone[i], k) }).line(top, { stroke: haze(shade(tone[i], -0.5), k), width: 0.9 }); });
  for (let i = -14; i < 34; i++) { const r = i & 1, px = i * 66 + 40 * spread(i, 3), py = [12, 46][r] + 5 * hash(i, 4), h = [15, 25][r] * (0.8 + 0.5 * hash(i, 5)); if (Math.abs(px - trail(0)) < 80 || px < v[0] - 30 || px > v[2] + 30) continue; g.with({ alpha: r ? 1 : 0.8 }, () => tree(g, look, { at: [px, py], h: h * 1.5, kind: hash(i, 9) > 0.6 ? "poplar" : "round", seed: i + 30 })); }
}
function mountain(g, look) {
  const L = [[430, 0], [500, -95], [552, -150], [600, -262], [648, -322], [676, -430], [722, -512], [748, -618], [786, -684], [812, -790], [838, -826], [862, -885]], R = [[884, -842], [902, -766], [948, -700], [972, -598], [1030, -520], [1064, -410], [1124, -330], [1172, -210], [1254, -130], [1330, 0]];
  const spine = [[862, -885], [872, -800], [850, -716], [886, -610], [862, -500], [904, -380], [880, -250], [930, -120], [915, 0]], rock = mix(look.storm, look.ground, 0.4), snow = shade(look.cloud, 0.3), rim = mix(look.edge, look.ground, 0.28);
  const mist = (c) => g.linear([0, -885], [0, 10], [[0, c], [0.5, c], [0.96, mix(c, look.ground, 0.86)], [1, mix(c, look.ground, 0.92)]]);
  g.poly([...L, ...R], { fill: mist(rock) }).poly([...spine, ...[...R].reverse()], { fill: mist(shade(rock, -0.3)) });
  // snow: solid near the top, then in tongues that run down between the ribs of rock
  const lit = [[862, -885], ...[...L].reverse().slice(1, 8), [672, -408], [690, -452], [704, -366], [726, -470], [742, -330], [764, -462], [788, -376], [806, -498], [828, -400], [846, -520], [862, -500], [886, -610], [850, -716], [872, -800]];
  const dim = [[862, -885], ...R.slice(0, 5), [1036, -470], [1010, -520], [1000, -410], [972, -528], [950, -420], [930, -540], [904, -380], [862, -500], [886, -610], [850, -716], [872, -800]];
  g.poly(lit, { fill: mix(snow, look.ground, 0.08), stroke: rim, width: 0.8 }).poly(dim, { fill: mix(look.storm, look.cloud, 0.46), stroke: rim, width: 0.8 });
  // ribs of rock showing through
  for (const [x, y, h, k] of [[820, -760, 74, 0], [792, -650, 90, 0], [832, -622, 60, 0], [752, -560, 84, 0], [806, -548, 62, 0], [716, -470, 60, 0], [914, -720, 80, 1], [936, -628, 92, 1], [902, -590, 60, 1], [984, -545, 66, 1]]) g.poly([[x, y], [x + 9, y + h * 0.42], [x + 3, y + h * 0.6], [x + 12, y + h], [x - 9, y + h * 0.72], [x - 5, y + h * 0.4]], { fill: shade(rock, k ? -0.42 : -0.14), alpha: 0.85 });
  g.line([[[700, -300], [724, -180], [706, -70]], [[620, -230], [640, -130], [622, -50]], [[980, -330], [1010, -210], [996, -100]], [[1080, -330], [1094, -200], [1130, -90]]], { stroke: shade(rock, -0.35), width: 1, alpha: 0.45 });
  g.line(spine.slice(0, 6), { stroke: rim, width: 1 }).line([...L.slice(2), ...R.slice(0, 8)], { stroke: rim, width: 1.5 });
  g.line(range(100, (i) => { const k = (i / 99) * (TOP - 0.4); return [trail(k), -100 * k]; }), { stroke: look.edge, width: 1.5, dash: [3, 6], alpha: 0.6 });
}
function weatherIn(g, look, s, env) {
  const k = smooth(s.storm), x = SX + 270 + 1300 * (1 - k), t = env.t ?? 0;
  cloud(g, look, { at: [x, -168], w: 820, h: 330, seed: 5, humps: 4, gloom: 1, dark: 0.35 });
  rain(g, look, { x0: x - 280, x1: x + 330, y0: -168, y1: 60, t, n: 170, slant: 0.18, alpha: phase(s.storm, 0.6, 1) * 0.85 });
  // wind along the ground, from the heavier air on the left to the lighter air under the cloud
  for (const [i, y] of [[0, 30], [1, 58], [2, 6], [3, 86], [4, -18], [5, 118], [6, 150]]) wind(g, look, range(40, (j) => [lerp(-900, 370 + 38 * ((i * 3) % 7), j / 39), y + 9 * Math.sin(j / 5 + i * 2) - 34 * smooth(clamp((j - 27) / 12))]), { t: t + i * 2.3, n: 4, long: 0.2, speed: 0.13, thick: 6.5, seed: i, color: shade(look.cloud, 0.4), alpha: 0.9 * phase(s.storm, 0.4 + 0.05 * i, 0.9 + 0.01 * i) });
}

// ---- The shaft of air
function shaft(g, look, s, env) {
  // cut into slices and seen from far off, the shaft is drawn wider so the slices can be told apart
  const v = env.view, W = 26 * (1 + 0.75 * s.cut * clamp((env.px - 0.9) / 0.9)), y0 = s.dy - 6, up = Math.min(v[1] - 30, -300), yOf = (km) => y0 - 100 * km, c = cold(look), rim = look.edge, d = 13;
  const slip = (k) => (k % 2 ? 1 : -1) * 0.34 * W * phase(s.cut, k * 0.05, 0.5 + k * 0.05), many = phase(s.cut, 0.1, 0.9);
  const wall = (x0, x1, ya, yb, o) => g.poly([[x0, ya], [x1, ya], [x1, yb], [x0, yb]], o);
  if (!(s.up > 40)) g.shadow([SX + 8, y0 + 3 + (s.up || 0)], 46, 8, 0.5 * (1 - (s.up || 0) / 40));
  g.poly([[SX + W, y0], [SX + W + d, y0 - 6], [SX + W + d, up], [SX + W, up]], { fill: alpha(shade(c, 0.3), 0.26) });
  wall(SX - W, SX + W, y0, up, { fill: alpha(look.cloud, 0.24) });
  let last = 1e4;
  for (let k = 0; k < 10; k++) {
    const a = Math.max(altOf(1 - k / 10), s.lo), b = k === 9 ? -(up - y0) / 100 : altOf(1 - (k + 1) / 10); if (a >= b || yOf(a) < v[1] - 60) continue;
    const x = SX + slip(k), hue = mix(c, look.cloud, 0.1 + (k % 2 ? 0.2 * many : 0)), q = (km) => alpha(hue, 0.86 * (pressure(km) / P0) ** 0.8), ya = yOf(a), yb = Math.max(yOf(b), up);
    wall(x - W, x + W, ya, yb, { fill: g.linear([0, ya], [0, yb], [[0, q(a)], [1, q(b)]]) });
    g.poly([[x + W, ya], [x + W + d, ya - 6], [x + W + d, yb - 6], [x + W, yb]], { fill: g.linear([0, ya], [0, yb], [[0, alpha(shade(c, -0.35), 0.8 * pressure(a) / P0)], [1, alpha(shade(c, -0.35), 0.8 * pressure(b) / P0)]]) });
    if (k < 9 && many > 0) g.with({ alpha: phase(s.cut, k * 0.05, 0.3 + k * 0.05) }, () => {
      g.poly([[x - W - 3, yb], [x + W + 3, yb], [x + W + d + 3, yb - 6], [x - W + d - 3, yb - 6]], { fill: shade(look.cloud, 0.5), stroke: rim, width: 1.1 });
      if (!env.thumb && env.px > 0.4 && (last - yb) / env.px > 17) last = yb, g.label(`${b.toFixed(1)} km`, [SX - W * 1.34 - 12, yb], { size: 12, anchor: "end", color: look.soft });
    });
  }
  // equal shares of the air: every speck stands for the same weight
  const n = 900, far = env.px > 1.2, dots = []; for (let i = 0; i < n; i++) { const f = 1 - (i + 0.5) / n, km = altOf(f); if (km < s.lo) continue; const y = yOf(km) + 2 * Math.sin(s.t * 1.3 + i * 2.1), k = Math.floor(10 - f * 10); if (y > v[3] + 5 || y < v[1] - 5) continue; dots.push([SX + slip(k) + (W - 4) * clamp(spread(i, 8) + 0.07 * Math.sin(s.t * 1.1 + i), -1, 1), Math.min(y, y0 - 3)]); }
  for (const p of dots) g.circle(p, far ? 0.9 * env.px : 1.25, { fill: shade(c, -0.55), alpha: 0.85 });
  const edge = clamp(1 - s.cut * 1.3) * 0.75 + 0.25;
  g.line([[SX - W, y0], [SX - W, up]], { stroke: rim, width: 1.4, alpha: edge }).line([[SX + W, y0], [SX + W, up]], { stroke: rim, width: 1, alpha: edge }).line([[SX + W + d, y0 - 6], [SX + W + d, up]], { stroke: rim, width: 1.3, alpha: edge });
  g.line([[SX - W + 5, y0 - 6], [SX - W + 5, up]], { stroke: shade(look.cloud, 0.9), thick: Math.max(2.4, env.px), alpha: 0.75 * edge });
  g.line([[SX - W, y0], [SX + W, y0], [SX + W + d, y0 - 6]], { stroke: rim, width: 1.5 });
  if (s.lo > 0.01) { const y = yOf(s.lo); g.with({ alpha: clamp(s.lo * 4) }, () => { g.poly([[SX - W - 7, y], [SX + W + 6, y], [SX + W + d + 7, y - 7], [SX - W + d - 7, y - 7]], { fill: shade(brass(look), 0.25), stroke: rim, width: 1.2 }).poly([[SX - W - 7, y], [SX + W + 6, y], [SX + W + 6, y + 6], [SX - W - 7, y + 6]], { fill: shade(brass(look), -0.15), stroke: rim, width: 1.2 }); }); }
}

/** The near side of the shaft, over whoever stands in it. */
function glass(g, look, y0, v) {
  const W = 26, d = 13, up = v[1] - 30, c = cold(look); y0 -= 6; if (y0 < up) return;
  g.poly([[SX - W, y0], [SX + W, y0], [SX + W, up], [SX - W, up]], { fill: g.linear([0, y0], [0, y0 - 260], [[0, alpha(c, 0.2)], [1, alpha(c, 0)]]) });
  for (let i = 0; i < 34; i++) g.circle([SX + (W - 4) * spread(i, 171), y0 - 6 - 165 * hash(i, 172)], 1.25, { fill: shade(c, -0.55), alpha: 0.8 });
  g.line([[SX - W, y0], [SX - W, up]], { stroke: look.edge, width: 1.4 }).line([[SX + W, y0], [SX + W, up]], { stroke: look.edge, width: 1 }).line([[SX - W + 5, y0 - 6], [SX - W + 5, up]], { stroke: shade(look.cloud, 0.9), thick: 2.4, alpha: 0.7 }).line([[SX - W, y0], [SX + W, y0], [SX + W + d, y0 - 6]], { stroke: look.edge, width: 1.5 });
}

// ---- The scale: two parallel beams, so the trays stay level as they rise and fall
function scale(g, look, a, dy) {
  const rim = look.edge, iron = mix(look.storm, look.night, 0.5), B = brass(look), o = { stroke: rim, width: 1.3 }, metal = (x0, x1, c) => g.linear([x0, 0], [x1, 0], [[0, shade(c, 0.1)], [0.22, shade(c, 0.42)], [0.5, c], [1, shade(c, -0.35)]]);
  g.shadow([14, 236], 330, 24, 0.55);
  g.poly("M-262 236 L-262 218 Q-262 206 -246 204 L-150 192 Q-96 180 -84 120 L-66 34 Q-60 10 -34 10 L34 10 Q60 10 66 34 L84 120 Q96 180 150 192 L246 204 Q262 206 262 218 L262 236 Z", { fill: g.linear([-200, 0], [200, 240], [[0, shade(iron, 0.28)], [0.45, iron], [1, shade(iron, -0.35)]]), ...o });
  g.line("M-236 222 L-142 208 Q-82 196 -68 124 L-51 42 Q-47 26 -30 26 L30 26 Q47 26 51 42 L68 124 Q82 196 142 208 L236 222 Z", { stroke: shade(B, 0.25), width: 1.4 });
  const end = (x, y) => [x * Math.cos(a), y + x * Math.sin(a) * -1];
  for (const [side, y] of [[-1, dy], [1, -dy]]) { const x = 230 * side; g.rect(x - 9, y + 14, 18, 142, { r: 4, fill: metal(x - 9, x + 9, B), ...o }); }
  for (const y of [78, 142]) { const p = end(-230, y), q = end(230, y); g.line([p, [0, y], q], { stroke: rim, thick: 20, cap: "round" }).line([p, [0, y], q], { stroke: shade(B, -0.08), thick: 17, cap: "round" }).line([[p[0], p[1] - 4], [0, y - 4], [q[0], q[1] - 4]], { stroke: shade(B, 0.5), thick: 3, cap: "round" }); for (const c of [p, [0, y], q]) g.circle(c, 9.5, { fill: shade(B, 0.2), ...o }).circle(c, 3, { fill: shade(B, -0.5) }); }
  // the pointer and its ivory scale
  g.poly("M-46 14 A62 62 0 0 1 46 14 L36 30 A44 44 0 0 0 -36 30 Z", { fill: look.paper, ...o }); for (let i = -4; i <= 4; i++) { const w = i * 0.15 - Math.PI / 2; g.line([[Math.cos(w) * 56, 60 + Math.sin(w) * 64], [Math.cos(w) * 50, 60 + Math.sin(w) * (i ? 58 : 52)]], { stroke: rim, width: i ? 0.9 : 1.5 }); }
  const w = -Math.PI / 2 - a * 4; g.poly([[-4, 78], [Math.cos(w) * 58, 60 + Math.sin(w) * 60], [4, 78]], { fill: look.night, stroke: rim, width: 1 }).circle([0, 78], 6, { fill: shade(B, 0.3), ...o });
  for (const [x, y] of [[BX, dy], [SX, -dy]]) { g.poly(range(41, (i) => { const q = (i / 40) * Math.PI; return [x + 172 * Math.cos(q), y + 3 + 30 * Math.sin(q)]; }), { fill: metal(x - 172, x + 172, shade(B, -0.14)), ...o }).ellipse([x, y], 174, 19, { fill: metal(x - 174, x + 174, B), ...o }).ellipse([x, y + 1], 156, 14.5, { fill: g.linear([x - 150, 0], [x + 150, 0], [[0, shade(B, -0.28)], [0.6, shade(B, 0.12)], [1, shade(B, 0.42)]]), stroke: shade(B, -0.5), width: 0.9 }); }
}
function kilogram(g, look, [x, y0]) {
  const r = 128, h = 218, y = y0 + 1, e = 15, B = brass(look), rim = look.edge, o = { stroke: rim, width: 1.4 }, half = (yy, rr, k) => range(41, (i) => { const q = (i / 40) * Math.PI; return [x + rr * Math.cos(q), yy + k * Math.sin(q)]; });
  const metal = (rr) => g.linear([x - rr, 0], [x + rr, 0], [[0, shade(B, -0.12)], [0.06, shade(B, 0.3)], [0.2, shade(B, 0.72)], [0.3, shade(B, 0.22)], [0.62, B], [0.88, shade(B, -0.45)], [0.95, shade(B, -0.3)], [1, shade(B, -0.1)]]);
  g.shadow([x + 14, y + 4], r * 1.12, 15, 0.6);
  g.poly([...half(y - 3, r, e), [x - r, y - h], [x + r, y - h]], { fill: metal(r), ...o }).ellipse([x, y - h], r, e, { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(B, 0.6)], [1, shade(B, 0.05)]]), ...o }).ellipse([x, y - h], r - 9, e - 2.4, { stroke: shade(B, -0.3), width: 0.9 });
  for (const d of [22, 28]) g.line(half(y - h + d, r, e), { stroke: shade(B, -0.45), width: 1.1 }).line(half(y - h + d + 2, r, e), { stroke: shade(B, 0.65), width: 0.8, alpha: 0.8 });
  // the knob
  g.poly([...half(y - h + 1, 25, 4), [x - 21, y - h - 24], [x + 21, y - h - 24]], { fill: metal(25), ...o }); g.poly(`M${x - 21} ${y - h - 22} C${x - 60} ${y - h - 26} ${x - 60} ${y - h - 72} ${x - 14} ${y - h - 76} L${x + 14} ${y - h - 76} C${x + 60} ${y - h - 72} ${x + 60} ${y - h - 26} ${x + 21} ${y - h - 22} Z`, { fill: metal(52), ...o });
  for (const [k, c] of [[1.4, shade(B, 0.75)], [0, shade(B, -0.62)]]) g.type("1 kg", [x + k, y - 92 + k], 62, { fill: c, anchor: "middle", weight: 600 });
}
function table(g, look) {
  const v = g.env.view, a = v[0] - 10, b = v[2] + 10, T = mix(look.soil, look.paper, 0.18), low = Math.max(v[3] + 10, 340); if (v[3] < 190) return;
  g.rect(a, 206, b - a, 74, { fill: g.linear([0, 206], [0, 280], [[0, shade(T, 0.05)], [1, shade(T, 0.26)]]), stroke: look.edge, width: 1.4 });
  for (const [i, y] of [[0, 224], [1, 249]]) g.line([[a, y], [b, y]], { stroke: shade(T, -0.42), width: 1, alpha: 0.7 });
  for (let i = Math.floor(a / 90); i < b / 90; i++) for (let r = 0; r < 3; r++) { const x = (i + hash(i, r + 2)) * 90, y = [213, 236, 265][r] + 4 * spread(i, r + 5); g.line([[x, y], [x + 30, y - 1.4], [x + 70 + 40 * hash(i, r + 9), y]], { stroke: shade(T, -0.3), width: 0.8, alpha: 0.5 }); }
  g.rect(a, 280, b - a, 26, { fill: g.linear([0, 280], [0, 306], [[0, shade(T, -0.08)], [1, shade(T, -0.36)]]), stroke: look.edge, width: 1.4 }).rect(a, 306, b - a, low - 306, { fill: shade(T, -0.62) });
}

// ---- The bottle: sealed at the summit, it buckles until its air is squeezed as hard as the air outside
const HB = 178, HW = 0.17, bump = (z, m, w) => Math.exp(-(((z - m) / w) ** 2));
const full = (z) => (z < 0.03 ? lerp(0.145, HW, z / 0.03) : z < 0.62 ? HW - 0.005 * (z < 0.24 ? (0.5 + 0.5 * Math.cos(z * 90)) : 0) : z < 0.84 ? lerp(HW, 0.056, smooth((z - 0.62) / 0.22)) : 0.056);
const walls = (z, m) => { const f = full(z), l = -f + m * (0.15 * bump(z, 0.44, 0.15) + 0.07 * bump(z, 0.18, 0.07)), r = f - m * (0.13 * bump(z, 0.27, 0.11) + 0.12 * bump(z, 0.57, 0.12)); const mid = (l + r) / 2; return r - l < 0.08 ? [mid - 0.04, mid + 0.04] : [l, r]; };
const ZS = range(71, (i) => (i / 70) * 0.9), room = (m) => ZS.reduce((n, z) => { const [l, r] = walls(z, m); return n + (r - l) * full(z); }, 0), ROOM = room(0), dents = new Map(); // it caves in from the front as well as the sides, so the outline takes about half of the loss
const dent = (v) => { const k = v.toFixed(3); if (!dents.has(k)) dents.set(k, v > 0.995 ? 0 : solve((m) => room(m) / ROOM - (+k) ** 0.48, 0, 1.5)); return dents.get(k); };
function carried(g, look, s, env) {
  const x = trail(s.b) + 900 * smooth(s.away), at = [x, -100 * s.b], near = clamp((0.95 - env.px) * 4), h = HB * lerp(1.35, 1, near), k = pressure(s.b) / P0, c = cold(look), rim = look.edge;
  const popped = phase(s.open, 0.45, 1), v = lerp(1, lerp((pressure(TOP) / pressure(s.b)) * (warmth(s.b) / warmth(TOP)), 1, popped), clamp(s.seal * 4)), m = dent(clamp(v, 0.3, 1)), pos = (z, q) => { const [l, r] = walls(z, m); return [at[0] + lerp(l, r, q) * h, at[1] - z * h]; };
  g.shadow([at[0] + 8, at[1]], h * 0.27, h * 0.05, 0.6);
  const inside = (X, Y) => { const z = (at[1] - Y) / h; if (z < -0.02 || z > 1.0) return false; const [l, r] = walls(clamp(z, 0, 0.9), m), u = (X - at[0]) / h; return u > l - 0.012 && u < r + 0.012; };
  if (near > 0) for (let i = 0; i < 620; i++) { const X = at[0] + spread(i, 21) * 205, Y = at[1] - 95 + spread(i, 22) * 185, q = Math.hypot(X - at[0], Y - at[1] + 90) / 205; if (hash(i, 23) > k * 1.02 || q > 1 || X - at[0] > 150 || Y > at[1] - 2 || inside(X, Y)) continue; g.circle([X + Math.sin((env.t ?? 0) * 1.4 + i) * 1.2, Y + Math.cos((env.t ?? 0) * 1.2 + i * 2) * 1.2], 1.25, { fill: shade(c, -0.4), alpha: near * clamp((1 - q) * 3) * 0.75 }); }
  const L = ZS.map((z) => pos(z, 0)), R = ZS.map((z) => pos(z, 1)), body = [...L, ...[...R].reverse()], [bl, br] = [-HW * h + at[0], HW * h + at[0]];
  g.poly(body, { fill: g.linear([bl, 0], [br, 0], [[0, alpha(shade(look.cloud, 0.6), 0.78)], [0.35, alpha(mix(look.cloud, look.ground, 0.35), 0.62)], [1, alpha(mix(look.cold, look.ground, 0.35), 0.72)]]) });
  // folds run inward from each dent, one side of a fold lit and the other in shade
  const deep = clamp(m * 1.5);
  if (deep > 0) for (const [z, q, dz, to] of [[0.44, 0, 0.15, 0.62], [0.29, 1, 0.12, 0.35], [0.6, 1, 0.11, 0.3], [0.2, 0, 0.08, 0.5]]) { const A = pos(z, q), T = pos(z + dz, q), B = pos(z - dz, q), M = pos(z + dz * 0.25, lerp(q, to, deep)); g.poly([A, T, M], { fill: shade(look.cold, q ? -0.25 : 0.05), alpha: 0.34 * deep }).poly([A, B, M], { fill: shade(look.cloud, 0.8), alpha: 0.6 * deep }).line([T, M, B], { stroke: rim, width: 1, alpha: 0.6 * deep }).line([A, M], { stroke: rim, width: 0.9, alpha: 0.75 * deep }); }
  for (const z of [0.07, 0.14, 0.21]) g.line([pos(z, 0), pos(z - 0.014, 0.5), pos(z, 1)], { stroke: rim, width: 0.8, alpha: 0.45 });
  // its air: as many specks as were shut in, wherever they are carried
  const shut = 40, all = Math.round(shut * lerp(1, v / Math.max(0.3, (pressure(TOP) / P0) * (warmth(0) / warmth(TOP))), popped));
  if (near > 0) for (let i = 0; i < all; i++) { const p = pos(0.03 + 0.76 * hash(i, 31), 0.1 + 0.8 * hash(i, 32)); if (Math.abs((at[1] - p[1]) / h - 0.54) < 0.085) continue; g.circle([p[0] + Math.sin((env.t ?? 0) * 1.5 + i * 3) * 1.1, p[1] + Math.cos((env.t ?? 0) * 1.3 + i) * 1.1], 1.25, { fill: shade(c, -0.55), alpha: near }); }
  // a paper label, creased with the bottle
  const band = ZS.filter((z) => z > 0.47 && z < 0.61); g.poly([...band.map((z) => pos(z, 0)), ...[...band].reverse().map((z) => pos(z, 1))], { fill: g.linear([bl, 0], [br, 0], [[0, shade(look.sun, 0.25)], [0.4, look.sun], [1, shade(look.sun, -0.28)]]), stroke: rim, width: 1 }); for (const z of [0.49, 0.59]) g.line([pos(z, 0), pos(z, 1)], { stroke: look.cold, width: 1.6 }); if (deep > 0) g.line([[pos(0.6, 1), pos(0.55, 0.45), pos(0.48, 0.7)], [pos(0.48, 0), pos(0.54, 0.35)]], { stroke: rim, width: 1, alpha: 0.6 * deep });
  g.line(L, { stroke: rim, width: 1.6 }).line(R, { stroke: rim, width: 1.6 }).line([pos(0, 0), pos(0, 1)], { stroke: rim, width: 1.8 }).line(ZS.slice(3, 48).map((z) => { const p = pos(z, 0); return [p[0] + 5, p[1]]; }), { stroke: shade(look.cloud, 0.95), thick: 2.4, alpha: 0.9 });
  // the cap, ribbed, and the ring it leaves on the neck
  const u = phase(s.open, 0, 0.5), cap = [lerp(at[0], at[0] + 66, u), lerp(at[1] - 0.885 * h, at[1] - 13, u) - 60 * 4 * u * (1 - u) * 0.6], cw = 0.076 * h; g.rect(at[0] - cw * 0.92, at[1] - 0.878 * h, cw * 1.84, 0.02 * h, { fill: shade(look.cold, 0.1), stroke: rim, width: 1 });
  g.with({ at: cap, rot: u * Math.PI }, () => { const H = 0.078 * h, y = lerp(-H, -H / 2, u); g.rect(-cw, y, cw * 2, H, { r: 2, fill: g.linear([-cw, 0], [cw, 0], [[0, shade(look.cold, 0.35)], [0.5, look.cold], [1, shade(look.cold, -0.35)]]), stroke: rim, width: 1.3 }).line(range(7, (i) => { const X = lerp(-cw, cw, (i + 1) / 8); return [[X, y + 2], [X, y + H - 2]]; }), { stroke: shade(look.cold, -0.5), width: 0.8 }); });
  // pushes: every length is the pressure there
  if (s.push > 0 && near > 0) { const len = 25 * k * s.push, o = { stroke: shade(c, -0.2), width: 3.4, head: 11 }; g.with({ alpha: near * clamp(s.push * 3) }, () => { for (const z of [0.1, 0.3, 0.44, 0.68]) { const l = pos(z, 0), r = pos(z, 1); g.arrow([l[0] - 4 - len, l[1]], [l[0] - 4, l[1]], o).arrow([r[0] + 4 + len, r[1]], [r[0] + 4, r[1]], o); if (popped > 0.02) { const q = len * popped, w = { stroke: shade(c, -0.45), width: 3.4, head: 11 }; g.arrow([l[0] + 2 + q, l[1]], [l[0] + 2, l[1]], w).arrow([r[0] - 2 - q, r[1]], [r[0] - 2, r[1]], w); } } }); }
}
