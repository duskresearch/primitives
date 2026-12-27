// The Weather page: one parcel of air, followed from a field to the eye of a hurricane. Its string marks everywhere it has been.
import { clamp, dist, hash, lerp, mod, phase, rad, range, smooth, solve, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { KM, R0, bolt, cloud, cloudBase, crowd, cyclone, frontAt, heat, holds, house, ice, inflow, land, move, onLand, parcel, rain, rush, sea, shine, string, sun, swell, tag, thermometer, tower, tree, warm, wedge, wind } from "./parts.mjs";

// ---- The country it crosses, left to right: farmland, a bay, a hot shore, then open sea
const up = (x, a, b) => smooth((x - a) / (b - a));
const dry = (x) => (x < 1975 ? 1 - up(x, 1700, 1840) : up(x, 2115, 2250) * (1 - up(x, 3570, 3720))), hill = (x) => lerp(-52, 7 + 4 * Math.sin(x * 0.019 + 0.6) + 2.5 * Math.sin(x * 0.047 + 1), dry(x));
const BAY = [solve(hill, 1700, 1960), solve(hill, 1980, 2260)], OCEAN = solve(hill, 3570, 3760), on = (x, z) => onLand(x, z, { hill }); // where the ground dips under the water
const FARM = [[2, 7, "house"], [30, 7.5, "church"], [45, 6.5, "house"], [-40, 7, "barn"], [-78, 6.5, "house"], [262, 9, "house"], [352, 8, "barn"], [640, 8, "house"], [985, 9, "church"], [1005, 7, "house"], [1230, 8, "barn"], [1502, 9, "house"], [1524, 8, "barn"], [1668, 9, "church"], [2590, 8, "house"], [2860, 9, "church"], [2885, 7, "house"], [3290, 8, "barn"]];
const WOOD = range(230, (i) => ({ x: lerp(-330, 3560, (i + 0.8 * hash(i, 1)) / 230), z: [0.93, 0.12, 0.7, 0.4][i % 4] + 0.05 * spread(i, 2), h: 4.6 + 4.4 * hash(i, 3), kind: ["round", "poplar", "round", "pine", "round"][Math.floor(hash(i, 4) * 5)], seed: i })).filter((q) => dry(q.x) > 0.97 && !FARM.some((f) => Math.abs(f[0] + 4 - q.x) < 11 && q.z < 0.75) && !(q.x > 2190 && q.x < 2430)).sort((a, b) => b.z - a.z);

// ---- Where the parcel goes. d counts the scenes. At each d the knot of its string is at a place in the world
const EYE = [4560, -720], WIDE = 430, FLAT = 0.82, spiral = inflow({ at: EYE, r: WIDE, squash: FLAT, from: rad(138), eye: 0.1, out: 1.12, inn: 1.1, n: 90 });
const STOPS = [[-1, -520, -70], [-0.6, -210, -10], [-0.25, -62, -12], [0, 0, -21], [0.35, 105, -34], [0.7, 215, -46], [1, 306, -50], [1.35, 432, -56], [1.7, 575, -82], [2, 706, -122], [2.5, 840, -164], [3, 930, -176], [3.5, 1030, -205], [4, 1118, -234], [4.4, 1306, -198], [4.7, 1452, -132], [5, 1600, -104], [5.5, 1960, -54], [6, 2272, -56], [6.4, 2580, -84], [6.75, 2890, -240], [7, 3016, -470], [7.5, 3050, -640], [8, 3096, -742], [8.25, 3318, -806], [8.5, 3610, -760], [8.7, 3950, -610]];
const KNOTS = [...STOPS, ...range(24, (i) => [lerp(8.82, 9.8, i / 23), ...spiral[Math.round((i / 23) * 90)]]), [10, EYE[0], EYE[1] + 33]], N = 14, LINE = through(KNOTS.map(([, x, y]) => [x, y]), N);
const index = (d) => { let i = 0; while (i < KNOTS.length - 2 && KNOTS[i + 1][0] < d) i++; return (i + clamp((d - KNOTS[i][0]) / (KNOTS[i + 1][0] - KNOTS[i][0]))) * N; };
const spot = (d) => { const k = index(d), i = Math.min(LINE.length - 2, Math.floor(k)); return [lerp(LINE[i][0], LINE[i + 1][0], k - i), lerp(LINE[i][1], LINE[i + 1][1], k - i)]; };
const trail = (d) => { const k = index(d); return [...LINE.slice(0, Math.floor(k) + 1), spot(d)]; };

// ---- What happens inside it, worked out step by step: it cools as it climbs, warms as it sinks, and takes on heat and water near the ground
const height = (d) => (d > 8.5 ? 0 : Math.max(0, (-spot(d)[1] - 21) / KM)), LOG = (() => {
  let a = { km: 0, T: 20, water: holds(10), drops: 0 }; const out = [];
  for (let i = 0; i <= 1000; i++) {
    const d = i / 100, km = height(d);
    if (d <= 8.4) a = move(a, km - a.km, d > 6 || d < 4.2);
    if (d > 4.2 && d < 4.9) a = { ...a, drops: 0 }; // the drops have fallen as rain
    if (d > 5.1 && d < 6.6) a = { ...a, T: lerp(a.T, d < 5.6 ? 22 : 31, 0.045), water: lerp(a.water, holds(20), 0.05) };
    if (d > 8.4) a = { km: 0, T: d < 9 ? lerp(a.T, 27, 0.055) : lerp(a.T, 29, 0.05), water: a.water, drops: a.drops * 0.93 };
    out.push({ T: a.T, fog: clamp(a.drops / 1.5), r: R0 * swell(km, a.T, 20) });
  }
  return out;
})(), inside = (d) => LOG[clamp(Math.round(d * 100), 0, 1000)];
const CLOUD = -cloudBase(20, 10) * KM - 21, TOWER = { at: [3050, -cloudBase(30.5, 20) * KM - 21], w: 440, h: 1070, anvil: 700 };
// storms seen from above on the way out to sea: place, size. They crowd together toward the hurricane
const CELLS = [[3438, -905, 40], [3462, -600, 30], [3496, -430, 40], [3575, -880, 27], [3600, -505, 26], [3690, -345, 42], [3640, -610, 46], [3705, -1010, 40], [3770, -800, 34], [3830, -480, 40], [3880, -960, 52], [3925, -720, 30], [3985, -1120, 44], [4010, -400, 48], [4040, -860, 42]].map(([x, y, r], j) => ({ x, y, r, lobes: range(15, (i) => { const n = i * 2.39996 + j, q = Math.sqrt((i + 0.4) / 15), z = (0.62 - 0.3 * q) * (0.8 + 0.4 * hash(i + j * 20, 81)); return [q * Math.cos(n) * 1.05, q * Math.sin(n) * 0.82, z, q]; }).sort((a, b) => b[3] - a[3]) }));
/** One storm from straight above, white on the sea, with its shadow. */
function cell(g, look, { x, y, r, lobes }, sea) {
  const c = shade(look.cloud, 0.5), blue = mix(look.ground, look.storm, 0.45);
  for (const [a, b, z] of lobes) g.circle([x + a * r + r * 0.16, y + b * r + r * 0.24], z * r, { fill: shade(sea, -0.3) });
  for (const [a, b, z] of lobes) g.circle([x + a * r, y + b * r], z * r + 1.3 * g.px, { fill: mix(look.edge, look.storm, 0.2) });
  for (const [a, b, z, q] of lobes) { const o = [x + a * r, y + b * r], R = z * r; g.circle(o, R, { fill: g.radial([o[0] - R * 0.45, o[1] - R * 0.5], R * 1.7, [[0, shade(look.cloud, 0.9)], [0.45, mix(c, blue, 0.12 + 0.2 * q)], [1, mix(c, blue, 0.6 + 0.3 * q)]]), stroke: mix(blue, look.storm, 0.35), width: 0.8 }); }
}

export default {
  flow: true, live: true, still: 0.8,
  ask: "The Sun warms the ground, the ground warms the air, and the air rises. When it has cooled far enough, you see a cloud.",
  opening: { d: 0 },
  frame: [-60, -88, 120, 92], tall: [-31, -86, 62, 96],
  title: { at: "tl", room: [0.31, 0.03, 0.97, 1.0], tallRoom: [0.05, 0.235, 0.95, 0.9] },
  stops: [
    { stop: "Air", say: "Follow one parcel of air, marked here by a red skin. The air behind it presses harder than the air ahead, and that sets it moving. That is wind. (The difference is drawn far too big.)", go: 0, set: { d: 1 }, frame: [178, -180, 262, 178], tall: [226, -196, 160, 204], at: "r" },
    { say: "Cold air is packed tighter than warm air, so it is heavier. Where the two meet, the cold slides underneath and lifts the warm. That meeting line is called a front.", set: { d: 2 }, frame: [520, -196, 400, 200], tall: [628, -236, 180, 280], at: "tl", tallRoom: [0.05, 0.27, 0.95, 0.96] },
    { stop: "Water", say: "Higher up, less air presses on the parcel, so it swells, and swelling cools it. Now it is too cold to keep all its water hidden. Tiny drops form on specks of dust.", go: 1, set: { d: 3 }, frame: [889, -241, 84, 84], tall: [900, -243, 60, 88], at: "r" },
    { say: "A cloud is a crowd of those drops. It takes about a million of them, joined together, to make one drop of rain.", set: { d: 4 }, frame: [862, -384, 500, 380], tall: [960, -480, 320, 494], at: "l", tallRoom: [0.05, 0.08, 0.95, 0.8] },
    { stop: "Light and heat", say: "Its rain is gone, and the parcel sinks and warms again. Sunlight passes through it almost untouched and heats the ground. The ground then heats the air from below.", go: 2, set: { d: 5 }, frame: [1420, -266, 340, 274], tall: [1462, -270, 200, 280], at: "r" },
    { say: "Land heats up faster than water. Air over the hot sand rises, and cooler air slides in from the sea to take its place. That is a sea breeze.", set: { d: 6 }, frame: [2122, -168, 258, 178], tall: [2142, -262, 214, 288], at: "r", tallRoom: [0.04, 0.08, 0.96, 0.79] },
    { stop: "Storms", say: "On a hot, damp day the rising feeds itself. Every drop that forms gives heat back to the air, and the heat lifts it higher, here to 12 kilometers (7.5 miles).", go: 3, set: { d: 7 }, frame: [2590, -1262, 1010, 1300], tall: [2700, -1262, 700, 1300], at: "l" },
    { say: "Inside, lumps of soft hail knock against ice crystals and pull electric charge apart. When enough has built up, it jumps. That spark is lightning, about five times as hot as the surface of the Sun.", set: { d: 8 }, frame: [3000, -832, 230, 176], tall: [3042, -832, 150, 180], at: "l", flood: "night" },
    { say: "Over a warm sea, many storms can join into one. Air rushes toward the middle, but the Earth is turning, so its path bends and the whole storm spins. This is a hurricane.", set: { d: 9 }, frame: [EYE[0] - 470, EYE[1] - 370, 940, 740], tall: [EYE[0] - 330, EYE[1] - 400, 660, 800], at: "r", flood: "deep" },
    { say: "In the middle is the eye, where the air sinks, warms, and lets the sky clear. When the storm dies the parcel drifts on, to be heated, lifted and cooled again.", set: { d: 10 }, frame: [EYE[0] - 100, EYE[1] - 56, 200, 120], tall: [EYE[0] - 60, EYE[1] - 68, 120, 130], at: "bl", flood: "deep", on: "cloud" },
  ],
  draw(g, s, env) {
    const { look, view, t, px } = env, d = s.d, near = (a, b, y0 = -1e4, y1 = 1e4) => view[2] > a && view[0] < b && view[3] > y0 && view[1] < y1;
    const night = phase(d, 7.25, 7.8), deep = phase(d, 8.2, 8.8), away = 1 - phase(d, 8.3, 8.75), over = phase(d, 8.25, 8.7);
    if (night > 0) g.flood(mix(mix(look.ground, look.night, night), look.deep, deep));

    const beat = mod(t, 5.2) / 5.2, spark = Math.exp(-beat * 4); // one flash about every five seconds

    // ---- the side view: sky, clouds, country
    if (away > 0) g.with({ alpha: away }, () => {
      const day = 1 - phase(d, 6.15, 6.55), floor = (x) => -Math.max(0, hill(x)) - 13; // floor: the middle of the fields
      if (d > 3.2 && d < 5.9) sun(g, look, { at: [1500, -232], r: 19, t });
      if (d > 4.1 && d < 5.75) shine(g, look, { x0: 1512, x1: 1770, y0: -222, y1: floor, slant: 0.42, n: 7, t, alpha: phase(d, 4.2, 4.8) });
      if (d > 5.05) shine(g, look, { x0: 2070, x1: 2376, y0: -420, y1: floor, slant: 0.42, n: 8, t, alpha: 0.8 * day });
      cloud(g, look, { at: [43, -42], w: 25, h: 7, seed: 4, humps: 3 }); cloud(g, look, { at: [-66, -37], w: 17, h: 4.4, seed: 7, humps: 2 });
      if (near(880, 1380) && d > 3.05 && d < 6) cloud(g, look, { at: [1126, CLOUD], w: 430, h: 206, seed: 6, grow: phase(d, 3.05, 3.75), gloom: 0.9 * phase(d, 3.4, 4) });
      if (near(2200, 2500) && d > 5.4) cloud(g, look, { at: [2330, TOWER.at[1]], w: 84, h: 30, seed: 9, grow: phase(d, 5.4, 6) });
      if (near(2500, 3700) && d > 6) for (const [x, w, h, k] of [[2586, 160, 62, 5], [3500, 190, 80, 9]]) cloud(g, look, { at: [x, TOWER.at[1]], w, h, seed: k, dark: night, grow: phase(d, 6.1, 6.7) });

      land(g, look, { x0: -900, x1: 5000, hill, cut: 420, patch: 44, sand: [[1700, 2375], [3560, 5000]] });
      const pull = 0.1 * (1 - Math.abs(d - 1) * 0.8), lean = (q) => clamp(pull) * (1 + 0.3 * Math.sin(t * 1.6 + q.seed));
      const seen = (x) => x > view[0] - 20 && x < view[2] + 20, stand = [...(px * 5 < 4 ? WOOD : []).filter((q) => seen(q.x)).map((q) => ({ z: q.z, f: () => tree(g, look, { at: on(q.x, q.z), ...q, lean: lean(q) }) })), ...FARM.filter((f) => seen(f[0]) && f[1] / px > 7).map(([x, w, kind], i) => ({ z: 0.52, f: () => house(g, look, { at: on(x, 0.52 - 0.06 * (i % 3)), w, kind, flip: i % 4 === 3 }) }))];
      for (const q of stand.sort((a, b) => b.z - a.z)) q.f();
      if (near(2190, 2440) && px < 1) for (const [x, z, h] of [[2293, 0.86, 31], [2305, 0.55, 24]]) tree(g, look, { at: on(x, z), h, kind: "palm", lean: 0.05 + 0.03 * Math.sin(t + x) });
      if (near(...BAY)) sea(g, look, { x0: BAY[0], x1: BAY[1], hill, t });
      if (near(OCEAN, 5000)) sea(g, look, { x0: OCEAN, x1: 5000, hill, t });

      // wind: crowded air on the left, room on the right
      const blow = phase(d, 0.3, 0.8) * (1 - phase(d, 1.3, 1.75)); if (blow > 0) rush(g, look, { x0: -120, x1: 452, y0: -210, y1: -30, rows: 22, n: 110, k: 2.3, t, speed: 0.008, r: 1.15, alpha: 0.85 * blow });
      // the front
      const push = clamp((d - 1.1) / 0.9), nose = lerp(100, 806, 1 - (1 - push) ** 1.5) + 90 * phase(d, 2, 3), F = { nose, h: 150, len: 230 }; if (d > 1.1 && d < 3.4) { const a = 1 - phase(d, 2.35, 2.75); crowd(g, look, { x0: 380, x1: 1180, y0: -190, y1: -30, gap: 15, r: 1.6, color: warm(look), keep: (x, y) => (y < frontAt(F)(x) - 5 && y > -(x - 520) * 0.72 ? 0.9 : 0), drift: [t * 1.5, 0], alpha: 0.9 * a * phase(d, 1.15, 1.6) }); wedge(g, look, { ...F, x0: -500, hill, t, alpha: a, gap: 8 }); }
      if (near(900, 1400) && d > 3.3 && d < 6) rain(g, look, { x0: 1000, x1: 1290, y0: CLOUD, y1: -13, t, slant: 0.12, n: 230, alpha: phase(d, 3.4, 3.95) });

      // warm ground, then the shore: hot sand, cool water, and the loop of wind between them
      const fields = phase(d, 4.6, 5) * (1 - phase(d, 5.4, 5.8)), shore = phase(d, 5.5, 5.95) * (1 - phase(d, 6.3, 6.7)), posts = 1 - phase(d, 6.25, 6.6);
      if (fields > 0) heat(g, look, { x0: 1470, x1: 1760, y: floor, h: 70, n: 15, t, alpha: fields, thick: 2 });
      if (d > 5.05 && posts > 0) { if (shore > 0) heat(g, look, { x0: 2205, x1: 2372, y: floor, h: 58, n: 10, t, alpha: shore, thick: 2 }); if (shore > 0) wind(g, look, [[2092, -44], [2134, -22], [2214, -28], [2312, -40], [2362, -74], [2344, -120], [2270, -138], [2172, -136], [2106, -112], [2084, -72]], { t, n: 5, thick: 5, long: 0.16, speed: 0.07, alpha: 0.95 * shore });
        g.with({ alpha: posts }, () => { thermometer(g, look, { at: [2158, -6], h: 50, T: 19, lo: 0, hi: 50, stake: 19 }); thermometer(g, look, { at: on(2336, 0.1), h: 50, T: lerp(24, 43, phase(d, 5.4, 6)), lo: 0, hi: 50, stake: 9 }); }); }

      if (near(2500, 3700) && d > 5.9) {
        rain(g, look, { x0: 2910, x1: 3200, y0: TOWER.at[1], y1: -14, t, slant: 0.1, n: 200, alpha: phase(d, 6.5, 7) * (1 - 0.4 * night) });
        tower(g, look, { ...TOWER, rise: phase(d, 6, 6.85), spread: phase(d, 6.6, 7), dark: night, flash: [3172, -780, 240, night * (0.2 + 0.8 * spark)] });
      }
    });

    // ---- the view from above: a hurricane over open sea
    const drift = 420 * (1 - phase(d, 8.12, 8.55)); // they come in from off the page
    if (d > 8.12) for (const q of CELLS) if (near(q.x + drift - 90, q.x + drift + 90, q.y - 90, q.y + 90)) cell(g, look, { ...q, x: q.x + drift }, mix(look.night, look.deep, deep));
    if (over > 0) g.with({ alpha: over }, () => cyclone(g, look, { at: EYE, r: WIDE, squash: FLAT, turn: (d - 9) * 1.1 + t * 0.045 }));

    // ---- the parcel, its string and its tag, never smaller than you can follow
    const at = spot(d), q = inside(d), tallest = (view[3] - view[1]) * (env.tall ? 0.6 : 1), r = Math.max(q.r, tallest * 0.042), size = Math.max(r * lerp(0.84, 0.62, phase(d, 2.4, 3) * (1 - phase(d, 3, 3.6))), tallest * 0.085), sway = 0.035 * Math.sin(t * 1.1);
    const inCloud = phase(d, 7.5, 7.95) * (1 - phase(d, 8.05, 8.4));
    if (inCloud > 0) { // the words need a quiet side
      g.poly([[view[0], view[1]], [view[2], view[1]], [view[2], view[3]], [view[0], view[3]]], { fill: env.tall ? g.linear([0, view[1]], [0, view[3]], [[0, alpha(look.night, 0)], [0.55, alpha(look.night, 0)], [0.72, alpha(look.night, 0.95 * inCloud)], [1, alpha(look.night, inCloud)]]) : g.linear([view[0], 0], [view[2], 0], [[0, alpha(look.night, inCloud)], [0.3, alpha(look.night, 0.95 * inCloud)], [0.4, alpha(look.night, 0.72 * inCloud)], [0.54, alpha(look.night, 0.22 * inCloud)], [0.68, alpha(look.night, 0)], [1, alpha(look.night, 0)]]) });
      for (let i = 0; i < 22; i++) { const big = i % 2, v = mod(hash(i, 21) + t * (big ? 0.035 : -0.03), 1), x = 3022 + 218 * mod(i * 0.618 + 0.1, 1), y = lerp(-856, -640, v), k = Math.sin(v * Math.PI); if (dist([x, y], [at[0], at[1] - r * 1.3]) < r * 1.35 || (x < at[0] + 22 && x > at[0] - 22 && y > at[1])) continue; ice(g, look, { at: [x, y], r: (big ? 5 : 6.4) * (0.85 + 0.4 * hash(i, 23)), kind: big ? "pellet" : "crystal", rot: hash(i, 24) * 3 + t * 0.2 * spread(i, 25), charge: big ? -1 : 1, alpha: inCloud * clamp(k * 4) }); }
      bolt(g, look, { from: [3158, -838], to: [3190, -652], seed: 5, thick: 1.9, grow: clamp(beat * 30), alpha: inCloud * clamp(1.5 - beat * 1.7, 0.12, 1) });
    }
    string(g, look, trail(d), 3.2);
    const lean = 0.09 * Math.sin(t * 0.7) + 0.16 * phase(d, 0.3, 0.9) * (1 - phase(d, 1.6, 2.1));
    parcel(g, look, { at, r, fog: q.fog, dust: clamp(phase(d, 2.4, 2.9) - phase(d, 4.4, 5)), lean, t });
    tag(g, look, { at, size, T: q.T, swing: sway - lean * 0.6 });
  },
};
