import { TAU, clamp, hash, lerp, noise2, phase, polar, range, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

// One unit is a quarter of an arcminute: the Moon is 31 arcminutes wide, 120 units. The church is 30 m tall and 3.5 km away, so it covers almost as much sky.
const R = 60, LOW = [0, -84], REACH = 1560, SLOPE = (50 * Math.PI) / 180; // seen from 40 degrees north, the rising Moon climbs at 50 degrees
const path = (t) => [LOW[0] + REACH * t * Math.cos(SLOPE), LOW[1] - REACH * t * Math.sin(SLOPE)];
const HIGH = path(1), UP = HIGH[1] - LOW[1], over = (c, [x, y, w, h]) => [c[0] + x, c[1] + y, w, h];
const MOST = 0.32, along = (p, from) => clamp(((p[0] - from[0]) * Math.cos(SLOPE) + (from[1] - p[1]) * Math.sin(SLOPE)) / REACH, 0, MOST); // how far up its path a grip has been carried
const flood = "night", beside = [HIGH[0] - LOW[0], UP];
const VIEW = [-300, -178, 600, 400], TALL = [-150, -330, 300, 480];

// The village can follow the Moon up its path. It never passes the Moon: it takes the Moon along.
const moonAt = (s) => Math.max(s.hi, s.rise), apartBy = (s) => ((moonAt(s) - s.rise) * REACH) / (2 * R), homeOf = (s) => { const p = path(s.rise); return [s.landX + p[0] - LOW[0], s.land + p[1] - LOW[1]]; };

export default {
  ask: "Why does the Moon look so big when it rises?",
  opening: { hi: 0, lo: 0, copy: 0, keep: 0, half: 0, trail: 0, apart: 0, landX: 0, land: 0, rise: 0 },
  frame: over(LOW, VIEW), tall: over(LOW, TALL),
  title: { flood, set: {}, frame: over(LOW, [-128, -84, 256, 178]), tall: over(LOW, [-88, -84, 176, 270]), room: [0.36, 0.1, 1.02, 1], tallRoom: [0, 0.27, 1, 1], at: "tl" },
  beats: [
    { flood, say: "The full Moon comes up behind a village, and it looks enormous.", at: "bl", set: {}, frame: over(LOW, VIEW), tall: over(LOW, TALL), room: [0, 0, 1, 1] },
    { flood, say: "Later that night it hangs alone, high in the sky. Now it looks small.", at: "bl", set: { hi: 1 }, frame: over(HIGH, VIEW), tall: over(HIGH, TALL), room: [0, 0, 1, 1] },
    { flood, say: "Photograph it the whole way up and lay the pictures on top of each other. Every Moon comes out nearly the same size.", at: "tl", set: { hi: 1, lo: 0, copy: 1, trail: 1 }, frame: [-420, -1440, 1560, 1560], tall: [-150, -1400, 1290, 1540], room: [0, 0.1, 1, 1] },
    { flood, size: "l", say: "Half the low Moon and half the high Moon make one circle.", at: "l", set: { hi: 1, lo: 1, copy: 1, keep: 1, half: 1 }, frame: over(HIGH, [-66, -58, 132, 116]), tall: over(HIGH, [-52, -68, 104, 136]), room: [0.36, -0.08, 1.08, 1.08] },
    { flood, say: "So the Moon never changed. Its neighbors did. Lift the village up to one of two equal Moons, and that one looks bigger.", at: "bl", set: { hi: 1, lo: 1, copy: 1, apart: 1, landX: beside[0], land: beside[1] }, frame: over(HIGH, [-420, -190, 660, 420]), tall: over(HIGH, [-222, -260, 306, 440]) },
    { flood, say: "The brain seems to judge size by what sits nearby. Next to this Moon it finds a whole church and a street of houses, and all of them are tiny.", at: "r", set: { hi: 1, lo: 1, copy: 1, apart: 1, landX: beside[0], land: beside[1] }, frame: over(HIGH, [-95, -69, 156, 146]), tall: over(HIGH, [-78, -62, 112, 150]), room: [-0.06, 0, 0.62, 1.02] },
    { flood, say: "Beside a church it dwarfs, the Moon looks huge. High in the dark there is nothing near it to be bigger than, so it looks small.", at: "tl", set: { hi: 0.3, lo: 0, copy: 1 }, frame: [-250, -580, 670, 670], tall: [-125, -600, 520, 700], room: [0, 0.08, 1, 1] },
  ],
  play: { flood, say: "Carry the Moon up the sky until it looks small. Then make it look big again without touching it.", at: "tl", set: { hi: 0, lo: 0, copy: 0 }, frame: [-250, -580, 670, 670], tall: [-125, -600, 520, 700], room: [0, 0.08, 1, 1] },
  handles: [
    { key: "hi", min: 0, max: MOST, label: "How high the Moon stands", from: 8, value: (s) => { const k = apartBy(s); return k < 0.15 ? "The Moon sits right behind the church" : `The Moon is ${k.toFixed(1)} times its own width from the village`; }, keeps: true, at: (s) => path(moonAt(s)), drag: (p, s) => Math.max(s.rise, along(p, LOW)) },
    { key: "rise", min: 0, max: MOST, label: "How high the village stands", from: 8, value: (s) => { const k = apartBy(s); return k < 0.15 ? "The church stands in front of the Moon" : `The village is ${k.toFixed(1)} Moon widths short of the Moon`; }, keeps: true, at: (s) => { const p = homeOf(s); return [p[0] + 10, p[1] + 40]; }, drag: (p) => along(p, [10, 40]) },
  ],
  thumb: 0, strip: [1, 3, 4, 6],
  draw(g, s, env) {
    const { look } = env, [x0, y0, x1, y1] = env.view, home = homeOf(s), top = moonAt(s), haze = mix(look.night, look.petrol, 0.66);
    g.rect(x0, y0, x1 - x0, y1 - y0, { fill: g.linear([0, home[1] + 30], [0, home[1] - 760], [[0, haze], [0.3, mix(look.night, look.petrol, 0.36)], [1, look.night]]) });
    for (let i = 0; i < 130; i++) { const p = [-1000 + 3000 * hash(i, 1), -1800 + 1720 * hash(i, 2)]; if (p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1) g.dot(p, 0.5 + 0.9 * hash(i, 3) ** 3, look.enamel, { alpha: 0.25 + 0.5 * hash(i, 4) }); }

    const main = path(top), t0 = s.lo, low = path(t0), twin = env.tall ? [-128, -178] : [-330, -34], lo = [low[0] + twin[0] * s.apart, low[1] + twin[1] * s.apart], cutting = phase(s.half, 0.55, 1), all = [];
    if (s.trail > 0) for (let i = 1; i < 7; i++) { const t = 1 - s.trail * (1 - i / 7); all.push([path(t), t]); }
    all.push([main, top]);
    // pictures lying on top of each other share one glow, and each brings its own as it moves clear
    for (const [c] of [...all, ...(s.copy > 0.001 ? [[lo]] : [])]) g.glow(c, R * 2.7, look.lamp, c === main ? 0.2 : 0.2 * clamp(Math.hypot(c[0] - main[0], c[1] - main[1]) / (R * 3)));
    for (const [c, t] of all) moon(g, look, c, tint(look, t), silt(look, t), c === main);
    if (s.copy > 0.001 && !(s.apart === 0 && s.half === 0 && t0 === top)) {
      const cut = lo[0] + (R + 2) * (1 - cutting), all = () => moon(g, look, lo, mix(tint(look, t0), tint(look, 0), s.keep), mix(silt(look, t0), silt(look, 0), s.keep), true);
      if (cutting > 0) { g.with({ clip: [[lo[0] - 80, lo[1] - 80], [cut, lo[1] - 80], [cut, lo[1] + 80], [lo[0] - 80, lo[1] + 80]] }, all); if (cutting > 0.02) g.line([[cut, lo[1] - Math.sqrt(Math.max(0, R * R - (cut - lo[0]) ** 2))], [cut, lo[1] + Math.sqrt(Math.max(0, R * R - (cut - lo[0]) ** 2))]], { stroke: look.edge, width: 1.1 }); } else all();
    }
    if (y1 > home[1] - 130) g.with({ at: home }, () => village(g, look, [x0 - home[0], y0 - home[1], x1 - home[0], y1 - home[1]]));
  },
  notes: {
    answer: "The brain seems to judge size by what sits nearby. A rising Moon stands beside houses and trees that look tiny, so it seems huge. High up, in empty sky, it seems small. Its measured width stays nearly the same all night. Others say the land makes the horizon seem farther away, so the brain takes the Moon there to be bigger. Nobody has settled the Moon illusion yet.",
    meet: [
      ["At arm's length", "One pea held out at arm's length covers the whole Moon. It covers the rising Moon and the high one equally well."],
      ["Through a paper tube", "Look at a rising Moon through a rolled sheet of paper. With the houses and trees hidden, most people see it shrink."],
      ["On your phone", "The huge Moon you tried to photograph comes out as a small dot. The camera measures. It doesn't compare."],
      ["In famous photographs", "A giant Moon behind a tower can be real. The photographer stood kilometers away, where the tower looked small, and zoomed in on both. In some pictures the Moon is pasted in."],
    ],
    number: ["1.7%", "The low Moon is a little farther away than a Moon straight overhead, by the radius of the Earth. So it measures up to 1.7 percent smaller."],
    wrong: ["The air near the horizon magnifies the Moon like a lens.", "The air turns it orange and can squash it a little from top to bottom. It never makes it wider. Measured or photographed, the rising Moon is no wider than the high one."],
    about: { name: "Moon illusion", wiki: "https://en.wikipedia.org/wiki/Moon_illusion" }, see: ["perception/ebbinghaus-illusion", "perception/ponzo-illusion", "photography/perspective-compression"],
  },
};

// Low down, the light crosses more air and loses its blue. By a quarter of the way up most of the color has gone.
const tint = (look, t) => mix(mix(look.lamp, look.iris, 0.42), look.enamel, clamp(1 - Math.exp(-3.4 * t)) / 0.967);
const silt = (look, t) => mix(mix(look.iris, look.wood, 0.72), mix(look.gray, look.petrol, 0.12), clamp(1 - Math.exp(-3.4 * t)) / 0.967); // the dark lava of the seas, in the same light

// ---- The face of the Moon. Seas at their real places, as seen with north up: [x, y, half width, half height, turn].
const SEAS = [[-0.24, -0.53, 0.31, 0.27, 0], [0.26, -0.46, 0.19, 0.18, 0], [0.48, -0.14, 0.24, 0.19, 0.3], [0.81, -0.29, 0.085, 0.13, 0.2], [0.75, 0.12, 0.12, 0.21, -0.2], [0.54, 0.27, 0.1, 0.1, 0], [-0.7, -0.24, 0.19, 0.42, 0.25], [-0.52, 0.02, 0.24, 0.24, 0], [-0.57, 0.41, 0.12, 0.13, 0], [-0.27, 0.34, 0.2, 0.15, 0.2], [-0.33, 0.13, 0.19, 0.13, 0], [0.05, -0.22, 0.09, 0.08, 0], [-0.42, -0.74, 0.16, 0.045, -0.5], [-0.17, -0.83, 0.18, 0.05, -0.2], [0.12, -0.84, 0.17, 0.045, 0.15], [0.34, -0.77, 0.11, 0.045, 0.45], [-0.5, -0.4, 0.2, 0.2, 0], [0.38, -0.3, 0.12, 0.12, 0], [0.02, -0.03, 0.12, 0.06, 0.1], [-0.92, 0.09, 0.025, 0.06, 0]];
const shore = (k, seed) => SEAS.map(([x, y, a, b, r], i) => range(64, (j) => { const q = (j / 64) * TAU, n = 1 + 0.34 * (noise2(Math.cos(q) * 1.5 + i * 7, Math.sin(q) * 1.5 + seed, 5) - 0.5) + 0.08 * (noise2(Math.cos(q) * 3 + i * 3, Math.sin(q) * 3, 9) - 0.5), u = Math.max(a * n + k, a * n * 0.4) * Math.cos(q), v = Math.max(b * n + k, b * n * 0.4) * Math.sin(q); return [(x + u * Math.cos(r) - v * Math.sin(r)) * R, (y + u * Math.sin(r) + v * Math.cos(r)) * R]; }));
const COASTS = range(13, (i) => shore(0.036 - 0.0055 * i, 1)); // from the pale shore inward, in steps too small to see
const BRIGHT = [[-0.14, 0.68, 0.036, 1.05], [-0.33, -0.17, 0.034, 0.3], [-0.61, -0.14, 0.02, 0.17], [-0.67, -0.4, 0.022, 0.12], [0.5, -0.27, 0.012, 0.08], [0.83, 0.02, 0.018, 0.14]]; // Tycho, Copernicus, Kepler, Aristarchus
const RAYS = BRIGHT.map(([x, y, r, far], i) => range(i ? 13 : 15, (j) => { const a = ((j + 0.7 * hash(j, i + 20)) / (i ? 13 : 15)) * TAU, L = far * (0.35 + 0.65 * hash(j, i + 40)), w = r * (0.3 + 0.5 * hash(j, i + 60)); return [polar(r, a - w / r, [x, y]), polar(L, a, [x, y]), polar(r, a + w / r, [x, y])].map((p) => [p[0] * R, p[1] * R]); }));
const PITS = range(150, (i) => { const a = hash(i, 11) * TAU, d = Math.sqrt(hash(i, 12)) * 0.95, r = 0.006 + 0.022 * hash(i, 13) ** 4; return [d * Math.cos(a), d * Math.sin(a), r]; }).filter(([, y], i) => y > 0.1 || hash(i, 14) > 0.6);

function moon(g, look, c, color, dark, fine) {
  const disc = range(120, (i) => polar(R, (i / 120) * TAU)), sea = mix(color, dark, 0.72), px = R / g.px, big = fine && px > 70;
  g.with({ at: c, rot: -0.62 }, () => {
    g.circle([0, 0], R, { fill: color });
    g.with({ clip: disc }, () => {
      COASTS.forEach((v, i) => { if (big || i % 4 === 0) g.poly(v, { fill: mix(color, sea, (i + 1) / 13) }); });
      if (big) for (const [x, y, r] of PITS) { const p = [x * R, y * R], q = r * R; g.circle([p[0] + q * 0.15, p[1] + q * 0.15], q, { fill: shade(color, 0.3), alpha: 0.5 }).circle(p, q * 0.72, { fill: sea, alpha: 0.45 }); }
      RAYS.forEach((v, i) => g.poly(v, { fill: shade(color, 0.42), alpha: i ? 0.4 : 0.26 }));
      for (const [x, y, r] of BRIGHT) g.circle([x * R, y * R], r * R, { fill: shade(color, 0.45) }).circle([x * R, y * R], r * R * 0.45, { fill: sea, alpha: 0.5 });
      g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, mix(color, "#ffffff", 0)], [1, mix(color, look.iris, 0.5)]]), alpha: 0.12, blend: "multiply" });
    });
    g.circle([0, 0], R, { stroke: shade(color, -0.18), width: 0.9 });
  });
}

// ---- The village on its hill. The base of the church stands at [0, 0].
const hill = (x) => 74 * (1 - Math.exp(-((x / 330) ** 2))) + 3.2 * Math.sin(x / 47) + 1.4 * Math.sin(x / 17 + 1);
const HOUSES = [[-206, 17, 13, 9, 24], [-168, 15, 15, 9, 20], [-131, 18, 14, 10, 26], [-96, 15, 17, 10, 17], [-6, 14, 13, 9, 22], [31, 17, 15, 10, 20], [96, 16, 15, 9, 27], [142, 14, 12, 8, 21], [176, 17, 14, 10, 18]]; // x of the gable, its width, wall, roof, length
// a bare winter tree, grown once: [level][branch]
const TREE = (() => { const out = range(8, () => []); const grow = (p, a, L, k, id) => { const q = [p[0] + L * Math.cos(a), p[1] + L * Math.sin(a)], m = [lerp(p[0], q[0], 0.5) + spread(id, 3) * L * 0.09, lerp(p[1], q[1], 0.5) + spread(id, 4) * L * 0.09]; out[k].push([p, m, q]); if (k === 7) return; const n = k && hash(id, 8) > 0.6 ? 3 : 2; for (let i = 0; i < n; i++) { const turn = (n === 2 ? (i ? 1 : -1) : i - 1) * (0.36 + 0.24 * hash(id * 3 + i, 5)) + spread(id * 3 + i, 6) * 0.14; grow(q, lerp(a + turn, -Math.PI / 2, 0.06), L * (0.72 + 0.16 * hash(id * 3 + i, 7)), k + 1, id * 3 + i + 1); } }; grow([0, 0], -Math.PI / 2, 0.24, 0, 1); return out; })();
const WOODS = [[63, 62, 1], [-232, 44, -1], [-74, 38, 1], [122, 40, -1], [226, 52, 1], [262, 40, -1], [-268, 50, 1], [-322, 42, 1], [312, 46, 1], [360, 36, -1], [-372, 38, -1], [420, 44, 1], [-430, 44, 1], [486, 40, -1], [-500, 40, -1], [560, 44, 1], [-580, 44, 1], [640, 38, 1], [-660, 40, -1]];

function village(g, look, [x0, y0, x1, y1]) {
  const ground = look.night, far = mix(look.night, look.petrol, 0.4), wall = mix(look.night, look.petrol, 0.16), roof = mix(look.night, look.petrol, 0.3), rim = mix(roof, look.lamp, 0.42), xs = range(141, (i) => lerp(x0 - 5, x1 + 5, i / 140)), fine = g.px < 0.55;
  const window = (x, y, w, h, on = 1) => { g.rect(x, y, w, h, { fill: on ? look.lamp : shade(wall, -0.4) }); if (fine) g.line([[[x + w / 2, y], [x + w / 2, y + h]], [[x, y + h / 2], [x + w, y + h / 2]]], { stroke: wall, thick: 0.35, cap: "butt" }); };
  g.poly([...xs.map((x) => [x, 56 + 15 * Math.sin(x / 190 + 2) + 7 * Math.sin(x / 71) + 2.4 * noise2(x / 9, 1, 3)]), [x1 + 5, y1 + 5], [x0 - 5, y1 + 5]], { fill: far });
  const tree = ([x, h, f], k) => { if (x + h < x0 || x - h > x1) return; g.with({ at: [x, hill(x) + 2], scale: [h * f * 0.92, h] }, () => TREE.forEach((v, i) => { if (i > 5 && g.px * 60 / h > 2.6) return; g.line(v, { stroke: ground, thick: Math.max(0.034 * 0.66 ** i, (0.55 * g.px) / h) }); })); };
  WOODS.slice(1).forEach(tree);
  for (const [i, [x, w, h, r, L]] of HOUSES.entries()) {
    if (x + L + w < x0 || x > x1) continue; const y = hill(x + w) + 3, t = y - h - 3, m = x + w / 2;
    g.rect(x + w * 0.74 + L * 0.5, t - r - 4, 3.4, 9, { fill: wall }).rect(x + w * 0.74 + L * 0.5 - 0.5, t - r - 4.8, 4.4, 1.3, { fill: roof });
    g.rect(x + w, t, L, h + 5, { fill: shade(wall, -0.14) }).poly([[x, y + 3], [x, t], [m, t - r], [x + w, t], [x + w, y + 3]], { fill: wall });
    g.poly([[m, t - r], [m + L, t - r], [x + w + L + 1.4, t + 1.2], [x + w + 0.8, t + 1.2]], { fill: roof }).line([[x - 1.2, t + 1.2], [m, t - r], [m + L, t - r]], { stroke: rim, width: 1 });
    if (fine) g.line(range(3, (k) => { const q = (k + 1) / 4; return [[lerp(m, x + w + 0.8, q), lerp(t - r, t, q)], [lerp(m + L, x + w + L + 1, q), lerp(t - r, t, q)]]; }), { stroke: shade(roof, -0.2), width: 0.7 });
    window(m - 1.7, t - 1.5, 3.4, 4, hash(i, 2) > 0.45); for (let k = 0; k < 2; k++) window(x + w + 3.2 + (k * (L - 8)) / 1.2, t + 3.6, 3.4, 4.4, hash(i * 2 + k, 5) > 0.35);
  }
  church(g, look, { wall, roof, rim, window, fine });
  tree(WOODS[0]);
  g.poly([...xs.map((x) => [x, hill(x)]), [x1 + 5, y1 + 5], [x0 - 5, y1 + 5]], { fill: ground });
  // field walls running over the hill, and a fence along the crest
  if (g.px < 1.2) { g.line(range(46, (i) => { const x = 74 + i * 5.2; return [[x, hill(x) + 1], [x, hill(x) - 4]]; }), { stroke: ground, thick: 0.8, cap: "butt" }); for (const h of [2.2, 3.8]) g.line(range(46, (i) => [74 + i * 5.2, hill(74 + i * 5.2) - h]), { stroke: ground, thick: 0.45 }); }
}

// 30 m from the ground to the weathercock. The bell openings go right through the tower, so the sky shows in them.
function church(g, look, { wall, roof, rim, window, fine }) {
  const x = -58, w = 20, T = -66, arch = (cx, y, a, h) => [[cx - a, y], ...range(9, (i) => polar(a, Math.PI + (i / 8) * Math.PI, [cx, y - h])), [cx + a, y]], m = x + w / 2;
  g.poly([[x + w - 2, 4], [x + w - 2, -24], [x + w + 40, -24], [x + w + 40, 4]], { fill: shade(wall, -0.14) }).poly([[x + w - 2, -43], [x + w + 37, -43], [x + w + 42, -23], [x + w - 2, -23]], { fill: roof }).line([[x + w, -43], [x + w + 37, -43], [x + w + 42, -23]], { stroke: rim, width: 1 });
  for (let i = 0; i < 3; i++) g.poly(arch(x + w + 8 + i * 12, -6, 2.1, 8), { fill: look.lamp });
  g.poly([[[x, 4], [x, T], [x + w, T], [x + w, 4]], arch(m - 3.9, -50, 2.2, 7.5), arch(m + 3.9, -50, 2.2, 7.5)], { fill: wall, rule: "evenodd" }).line([[x, 0], [x, T]], { stroke: rim, width: 1 });
  g.poly([[x - 1.6, T], [m, -108], [x + w + 1.6, T]], { fill: roof }).poly([[m, -108], [x + w + 1.6, T], [m + 3, T]], { fill: shade(roof, -0.22) }).line([[x - 1.6, T], [m, -108], [x + w + 1.6, T]], { stroke: rim, width: 1 }).rect(x - 1.6, T - 0.6, w + 3.2, 2, { fill: roof });
  g.circle([m, -37], 5, { fill: look.enamel }).circle([m, -37], 5, { stroke: shade(wall, -0.4), thick: 0.8 }).line([[[m, -37], [m + 2.4, -35.2]], [[m, -37], [m + 0.4, -40.8]]], { stroke: look.night, thick: 0.6 });
  if (fine) g.line(range(12, (i) => polar(3.7, (i / 12) * TAU, [m, -37])).map((p) => [p, [p[0] + (m - p[0]) * 0.14, p[1] + (-37 - p[1]) * 0.14]]), { stroke: look.night, thick: 0.35 }).poly(arch(m, 4, 3.4, 9), { fill: shade(wall, -0.45) });
  g.line([[[m, -107], [m, -115]], [[m - 2.6, -111], [m + 2.6, -111]]], { stroke: look.night, thick: 0.6 }).poly([[-0.6, 0], [-2.2, -0.8], [-3.1, -2.4], [-3.5, -4.2], [-4.9, -3.9], [-3.9, -5.3], [-3.5, -6.3], [-2.9, -5.6], [-2.3, -6.1], [-2, -5], [-1.4, -3.5], [0.4, -3], [1.7, -4.2], [2.3, -6.4], [3.8, -7.2], [5, -5.9], [5, -3.9], [4.2, -4.9], [3.9, -2.6], [2.8, -0.9], [1, 0]].map(([a, b]) => [m + a * 0.8, -114.4 + b * 0.8]), { fill: look.night });
}
