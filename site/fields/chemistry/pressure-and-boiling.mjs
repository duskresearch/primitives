// Everest at its true height, in air that thins as it really does. The same pot on the beach and on the summit: water boils when steam can push as hard as the air pushes on it.
import { TAU, add, clamp, cubic, hash, lerp, phase, range, smooth, solve, through, wobble } from "../../engine/math.mjs";
import { alpha, contrast, mix, shade } from "../../engine/color.mjs";
import { beaker, flame, glass, liquid, molecule, thermometer, tumble } from "./parts.mjs";

// ---- Air, by the standard atmosphere: pressure as a share of the pressure at the sea, h in meters. One unit on the page is 10 meters.
const airAt = (h) => (h < 11000 ? (1 - 2.25577e-5 * h) ** 5.25588 : 0.22336 * Math.exp(-(h - 11000) / 6341.6)), kelvin = (h) => Math.max(216.65, 288.15 - 0.0065 * h);
// ---- Steam: how hard it pushes at T degrees (Antoine's formula for water), as a share of the same pressure
const steamAt = (T) => 10 ** (8.07131 - 1730.63 / (233.426 + T)) / 760, boilsAt = (h) => solve((T) => steamAt(T) - airAt(h), 1, 120);
const TOP = 8849, HIGH = 20500, START = 12000, SIXTY = boilsAt(TOP), HUNDRED = boilsAt(0);
const heightOf = (share) => solve((h) => airAt(h) - share, 0, 60000);

// ---- The mountain. Left skyline is the way up; on the right are the South Col at 7,906 meters and Lhotse at 8,516.
const wayX = (h) => -38 * clamp((TOP - h) / 700) - 790 * clamp(1 - h / TOP) ** 1.15, BEACH = -905;
const LEFT = range(64, (i) => { const u = i / 63, x = -828 + u * 790, h = 1 - ((-x - 38) / 790) ** 0.87; return [x, -884.9 * h + (10 + 26 * Math.abs(wobble(i * 0.55, 7))) * Math.min(1, 4 * h * (1 - h)) + (i % 2) * 5 * (1 - u)]; });
const RIGHT = [[112, -884], [128, -862], [142, -815], [160, -791], [188, -794], [214, -822], [236, -826], [262, -846], [290, -851.6], [306, -838], [326, -790], [352, -772], [376, -716], [420, -690], [448, -640], [505, -612], [540, -566], [600, -548], [660, -500], [742, -488], [820, -446], [940, -436], [1060, -410], [1300, -402], [1700, -380], [2600, -372], [7000, -350]];
const SPUR = [[60, -885], [74, -842], [52, -800], [84, -742], [64, -690], [104, -612], [82, -548], [130, -462], [112, -390], [168, -300], [150, -210], [214, -110], [200, 30]], SPUR2 = [[290, -851.6], [300, -806], [284, -764], [318, -706], [306, -650], [352, -580], [344, -510], [404, -420], [396, -330], [470, -220], [462, -120], [540, 30]];
const RIBS = range(64, (i) => { const j = Math.floor(4 + 58 * hash(i, 11)), p = LEFT[j], dx = 14 + 190 * hash(i, 12) * (1 - j / 84), at = [p[0] + dx, p[1] + 26 + dx * 0.4], L = 34 + 84 * hash(i, 13), b = 0.1 + 0.32 * hash(i, 14), w = 3 + 5 * hash(i, 15); return [at, add(at, [L * b * 0.4 + w, L * 0.42]), add(at, [L * b * 0.7 + w * 0.5, L * 0.6]), add(at, [L * b + w * 1.5, L]), add(at, [L * b * 0.6 - w * 0.6, L * 0.66]), add(at, [L * b * 0.3 - w * 0.2, L * 0.36])]; });
const AIR = range(330, (i) => ({ x: -2300 + 4700 * ((i * 0.6180339) % 1), y: -heightOf((((i * 0.7548777) % 1) * 0.985 + 0.015)) / 10, o2: hash(i, 17) < 0.21 })).filter(({ x, y }) => !(x < -110 && x > -900 && y < -760) && !(x < -950 && y > -230) && !(x > 100 && x < 330 && y < -890 && y > -1010)); // none where the words stand
const PILLAR = range(100, (i) => ({ x: (((i * 0.6180339 + 0.3) % 1) - 0.5) * 96, y: -heightOf((i + 0.5) / 100) / 10, o2: hash(i, 18) < 0.21 })); // a hundred molecules above the beach, each at its own height

/** An arrow with a body: a push, drawn as long as it is strong. */
function push(g, look, a, b, w, color) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.4) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], h = Math.min(L * 0.62, w * 1.7), q = (k, s) => add(add(a, u, k), n, s); g.poly([q(0, -w / 2), q(L - h, -w / 2), q(L - h, -w * 1.05), b, q(L - h, w * 1.05), q(L - h, w / 2), q(0, w / 2)], { fill: color, stroke: look.edge, width: 1.2, join: "round" }); }
/** A thunderhead over the sea. It climbs until the air stops getting colder with height, at 11 kilometers, and there it spreads out flat. */
const STORM = [...range(26, (i) => { const x = ((i * 0.618034 + 0.2) % 1) * 2 - 1; return { c: [-2230 + 700 * x, -1062 + 44 * Math.abs(x) + 20 * hash(i, 63)], r: 84 * (1 - 0.55 * Math.abs(x)) + 26 * hash(i, 62), high: 1 }; }), ...range(38, (i) => { const u = 1 - i / 37, w = 120 + 300 * (1 - u) ** 1.6 + 40 * Math.sin(u * 11), r = (92 + 70 * (1 - u)) * (0.7 + 0.6 * hash(i, 61)); return { c: [-2400 + 90 * u + (((i * 0.618034) % 1) * 2 - 1) * w, -250 - 730 * u], r, high: u }; }), { c: [-2470, -270], r: 150, high: 0.1 }, { c: [-2330, -255], r: 130, high: 0.05 }];
function storm(g, look) {
  const lit = mix(look.cream, look.glass, 0.25), dim = mix(look.ground, look.nitrogen, 0.5), a = 1.4 * g.px, box = (d) => [[-3300, -1120 + d], [-1300, -1120 + d], [-1300, -170 - d], [-3300, -170 - d]];
  g.with({ clip: box(0) }, () => { for (const { c, r } of STORM) g.circle(c, r + a, { fill: look.edge }); });
  g.with({ clip: box(a) }, () => { for (const { c, r, high } of STORM) { const top = mix(mix(lit, dim, 0.45), lit, clamp(high * 1.5)); g.circle(c, r, { fill: g.linear([c[0] - r * 0.5, c[1] - r * 0.8], [c[0] + r * 0.5, c[1] + r * 0.7], [[0, top], [0.45, mix(top, dim, 0.1)], [1, mix(top, dim, 0.75)]]) }); } });
}
const lit = (g, c, a, b) => g.linear([a, 0], [b, 0], [[0, shade(c, 0.05)], [0.24, shade(c, 0.5)], [0.5, c], [1, shade(c, -0.4)]]);

/** The pot, cut open, on a camping stove. at: where it stands. h: meters above the sea, T: degrees, show: 0-1 the pushes on its bubble. */
const HEART = [-14, -92];
function pot(g, look, { at, k = 1, h, T, show = 0, t = 0, wind = 1, rise = 92, fire = 1, rests = 1 }) {
  const air = airAt(h), steam = steamAt(T), ratio = steam / air, boiling = smooth(clamp((ratio - 0.9) / 0.09)), big = Math.max(0, fire - 1), r = lerp(9.5, 19, smooth(clamp((ratio - 0.3) / 0.68)));
  g.with({ at, scale: k }, () => {
    if (rests > 0.01) g.shadow([10, 0], 62, 7, 0.45 * rests);
    // stove: a squat can of gas, a brass burner, three arms
    g.poly([[-27, -3], [-27, -15], ...cubic([-27, -15], [-25, -24], [-12, -25], [-6, -26], 8), [6, -26], ...cubic([6, -26], [12, -25], [25, -24], [27, -15], 8), [27, -3], ...cubic([27, -3], [20, 1.5], [-20, 1.5], [-27, -3], 8)], { fill: g.linear([-27, 0], [27, 0], [[0, shade(look.leaf, -0.05)], [0.26, shade(look.leaf, 0.42)], [0.52, look.leaf], [1, shade(look.leaf, -0.4)]]), stroke: look.edge, width: 1.3 }).rect(-5, -33, 10, 8, { fill: lit(g, look.brass, -5, 5), stroke: look.edge, width: 1.1 }).rect(-13, -38, 26, 5.5, { r: 2, fill: lit(g, look.brass, -13, 13), stroke: look.edge, width: 1.1 });
    for (const x of [-27, 27, -18, 18, -9, 0, 9]) { const out = Math.abs(x) > 10, H = out ? 21 * clamp(big * (Math.abs(x) > 20 ? 1.25 : 1.6)) : 15 * (1 + 0.4 * big); if (H > 0.5) g.with({ at: [clamp(x, -12, 12), out ? -36.5 : -38], rot: out ? x * 0.036 : 0 }, () => flame(g, look, [0, 0], H, { t: t + x, wide: 1.2 + 0.3 * big })); }
    for (const x of [-1, 1]) g.line([[x * 6, -30], [x * 26, -35], [x * 30, -47]], { stroke: look.edge, thick: 3.6 }).line([[x * 6, -30], [x * 26, -35], [x * 30, -47]], { stroke: look.iron, thick: 2.2 });
    // back wall, water
    const wall = [[-53, -152], [-53, -58], ...cubic([-53, -58], [-53, -51], [-50, -50], [-46, -50], 6), [46, -50], ...cubic([46, -50], [50, -50], [53, -51], [53, -58], 6), [53, -152]], V = { at: [0, -50], thick: 1, wall };
    g.poly(wall, { fill: g.linear([-53, 0], [53, 0], [[0, shade(look.brass, -0.3)], [0.5, shade(look.brass, 0.28)], [1, shade(look.brass, 0.05)]]) }).ellipse([0, -152], 53, 5, { fill: shade(look.brass, -0.25) });
    g.poly([[-53, -136], [53, -136], ...[...wall].reverse().slice(1, -1)], { fill: mix(look.ground, look.water, 0.72) }); liquid(g, look, V, { level: -136, strength: 0.34, t: t * 2, calm: 1 - boiling * 0.85 });
    // small bubbles along the sides, once it boils
    if (boiling > 0.02) range(big > 0 ? 26 : 9, (i) => { const u = (((t * (0.42 + 0.2 * hash(i, 41)) + hash(i, 42)) % 1) + 1) % 1, v = hash(i, 43), x = i % 2 ? -46 + 9 * v : v < 0.6 ? 8 + 18 * v : 45 + 12 * (v - 0.6), q = (1.3 + 2.8 * u) * (i < 9 ? 1 : clamp(big * 1.3)) * (i % 2 || v < 0.6 ? 1 - show : 1) * boiling * smooth(clamp(u * 6)) * smooth(clamp((1 - u) * 12)); if (q > 0.15) g.circle([x + 1.5 * Math.sin(u * 12 + i), -52 - u * 83], q, { fill: mix(look.ground, look.glass, 0.75), stroke: look.edge, width: Math.min(0.9, (0.3 * q) / g.px) }); });
    // the bubble. Whether it stands or is crushed comes from the two pushes.
    const dent = smooth(clamp((0.97 - ratio) / 0.5)), ring = range(60, (i) => { const a = (i / 60) * TAU; return add(HEART, [Math.cos(a), Math.sin(a)], r * (1 - dent * (0.14 + 0.14 * Math.cos(6 * a) + 0.05 * wobble(t * 3 + i / 10, 44) * Math.sin(a * 0.5)))); });
    g.poly(ring, { fill: mix(look.ground, look.glass, 0.78), stroke: look.edge, width: 1.5 }); if (show < 0.99) g.line(range(12, (i) => add(HEART, [r * 0.78 * Math.cos(3.5 + i * 0.09), r * 0.78 * Math.sin(3.5 + i * 0.09)])), { stroke: look.cream, thick: r * 0.1, cap: "round", alpha: 1 - show });
    // blue comes in from outside, red goes out from inside, one between the other two, so each can be measured against its neighbor
    if (show > 0.01) range(6, (i) => { const a = (i / 6) * TAU, u = [Math.cos(a), Math.sin(a)], v = [Math.cos(a + TAU / 12), Math.sin(a + TAU / 12)], rim = r * (1 - dent * 0.28) + 0.8, s1 = phase(show, 0, 0.6), s2 = phase(show, 0.4, 1), L = 15 * air, M = 15 * steam; push(g, look, add(HEART, u, rim + L), add(HEART, u, rim + L * (1 - s1)), 3.4, look.nitrogen); push(g, look, add(HEART, v, r - 2.4), add(HEART, v, r - 2.4 + M * s2), 3.4, look.oxygen); });
    thermometer(g, look, { at: [38, -86], h: 82, w: 4.6, T, lo: 0, hi: 120, step: 20 });
    // the cut wall in front
    const outer = [[-57, -154], [-57, -57], ...cubic([-57, -57], [-57, -47], [-51, -46], [-46, -46], 6), [46, -46], ...cubic([46, -46], [51, -46], [57, -47], [57, -57], 6), [57, -154]], cut = [...outer, ...[...wall].reverse()]; g.poly(cut, { fill: look.brass, stroke: look.edge, width: 1.4 }); g.hatch(cut, { gap: 2.6, stroke: shade(look.brass, -0.5), width: 0.8, alpha: 0.7 });
    g.line([[-56, -143], ...cubic([-56, -143], [-84, -146], [-92, -138], [-112, -139], 10)], { stroke: look.edge, thick: 7 }).line([[-56, -143], ...cubic([-56, -143], [-84, -146], [-92, -138], [-112, -139], 10)], { stroke: look.wood, thick: 5.2 }).line([[-70, -145.3], ...cubic([-72, -145.4], [-86, -145], [-92, -139.6], [-110, -140.4], 8)], { stroke: shade(look.wood, 0.4), thick: 1.2 });
    // steam, turned to cloud a little above the water and carried off by the wind
    if (boiling > 0.02) { const puffs = range(18, (i) => { const u = (((t * 0.13 + i / 18) % 1) + 1) % 1; return { r: (6 + 25 * u) * (1 + 0.4 * big) * smooth(clamp(u * 10)) * smooth(clamp((1 - u) / 0.35)) * boiling, c: [-14 + 12 * Math.sin(i * 2.4) * (1 - u) + wind * 330 * u ** 1.5, -164 - lerp(190, rise, wind) * u ** 0.8 + 8 * Math.sin(u * 8 + i * 1.7)] }; }).filter((p) => p.r > 0.2); for (const { c, r } of puffs) g.circle(c, r + (1.1 * g.px) / 1, { fill: look.edge }); for (const { c, r } of puffs) g.circle(c, r, { fill: mix(look.cream, look.glass, 0.8) }); for (const { c, r } of puffs) g.circle(add(c, [-r * 0.14, -r * 0.17]), r * 0.8, { fill: look.cream }); }
  });
}

/** Tea: a glass, a bag on a string. How dark it gets depends on how hot the water was. */
function tea(g, look, at, T) { g.with({ at }, () => { const C = beaker({ at: [94, -1], w: 16, h: 36, round: 4, flare: 1.5, thick: 1.9 }), strong = clamp((T - 62) / 36); g.shadow([97, 0], 22, 3, 0.4); glass(g, look, C, { part: "back" }); const deep = mix(mix(look.wax, look.brass, 0.24), mix(look.wood, look.oxygen, 0.4), smooth(strong)); liquid(g, look, C, { level: -30, color: shade(deep, -0.34 * strong), strength: 0.93 }); g.rect(88, -19, 10, 12, { r: 1, fill: mix(look.cream, deep, 0.35 + 0.3 * strong), stroke: look.edge, width: 0.9 }).line(through([[93, -19], [92, -30], [97, -38], [106, -39], [113.4, -30]], 6), { stroke: look.edge, width: 1 }).rect(110, -30, 7, 8, { fill: look.cream, stroke: look.edge, width: 0.9 }).line([[111.6, -27.4], [115.4, -27.4]], { stroke: look.leaf, width: 1.4 }).line([[111.6, -25], [115.4, -25]], { stroke: look.leaf, width: 1.4 }); glass(g, look, C, { part: "front" }); }); }

export default {
  ask: "Water boils on top of Mount Everest, so why is the tea so weak?",
  live: true, still: 1.6, thumb: 6,
  opening: { h: TOP, T: SIXTY, k: 1, beach: 1, hot: HUNDRED, show: 0, up: 0, lift: 0, fire: 1, air: 0 },
  frame: [-440, -1120, 900, 560], tall: [-190, -1130, 420, 640],
  title: { set: {}, frame: [-631, -1191, 900, 562.5], tall: [-150, -1152, 300, 450], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.3, 1, 1] },
  beats: [
    { say: "At the beach, water boils at 100 °C, or 212 °F. That is hot enough to make strong black tea.", at: "l", set: { air: 1 }, frame: [BEACH - 128, -196, 262, 216], tall: [BEACH - 118, -230, 242, 260] },
    { say: "To boil, water has to blow bubbles of steam. The air above presses on the water and squeezes each one (blue). At 70 degrees steam (red) pushes back only a third as hard, and the bubble is crushed.", at: "l", set: { hot: 70, show: 1, air: 1 }, frame: [BEACH - 47, -172, 118, 127], tall: [BEACH - 60, -160, 120, 134] },
    { say: "At 100 degrees steam pushes exactly as hard as the air. Now the bubble can hold itself open and rise. The water boils.", at: "l", set: { show: 1, air: 1 }, frame: [BEACH - 116, -190, 178, 160], tall: [BEACH - 72, -190, 134, 176] },
    { say: "The push comes from the weight of the air overhead. On the beach that is all of it. On the summit most of the air is below you, and only a third still presses down.", hint: "Heights are true. Distances are squeezed.", at: "r", set: { up: 1, air: 1 }, frame: [-1060, -1960, 1300, 2020], tall: [-1010, -1900, 1140, 1960] },
    { say: "On the summit the air pushes a third as hard, so weaker steam is enough. The water boils at 70 degrees.", at: "l", set: { show: 1 }, frame: [-47, -1058, 118, 127], tall: [-60, -1050, 120, 138] },
    { say: "And there it stays.", size: "l", at: "r", set: { fire: 1.8 }, frame: [-80, -1115, 160, 232], tall: [-76, -1125, 152, 245] },
    { say: "A bigger flame makes more steam, but none of the water gets hotter. At 70 degrees it pulls much less out of black tea in the same time.", at: "r", set: { fire: 1.8 }, frame: [12, -1042, 112, 156], tall: [4, -1044, 122, 172] },
  ],
  play: { say: "Carry the pot up by balloon. Find the height where water boils at the temperature of your own body, 37 °C.", at: "tl", on: "night", room: [0, 0, 1, 1], set: { h: START, T: boilsAt(START), k: 3.6, lift: 1, beach: 0, fire: 1 }, frame: [-3472, -3500, 5600, 3560], tall: [-1290, -3460, 1990, 3520] },
  handles: [{ key: "h", min: 0, max: HIGH, label: "Height above the sea, in meters", from: 8, value: (s) => `${(s.h / 1000).toFixed(1)} kilometers up, water boils at ${Math.round(boilsAt(s.h))} degrees`, at: (s) => [wayX(s.h) - 14 * s.k, -s.h / 10 - 92 * s.k - 20 * s.lift] }],
  draw(g, s, env) {
    const { look, t } = env, [x0, y0, x1, y1] = env.view, up = s.lift, h = up > 0 && up < 1 ? TOP + ((s.h - TOP) / up) * phase(up, 0.3, 1) : s.h, T = up > 0 ? boilsAt(h) : s.T, wide = y1 - y0 > 420;
    // ---- the sky gets deeper as the air gets thinner. From 19 kilometers up it is nearly black at noon.
    const sky = (m) => { const a = airAt(m) ** 0.45; return mix(mix(mix(look.ground, look.nitrogen, 0.15), look.ground, a), mix(look.night, look.nitrogen, 0.3), up * smooth(clamp((0.75 - a) / 0.5))); };
    g.flood(g.linear([0, 0], [0, -3600], range(20, (i) => [i / 19, sky((i / 19) * 36000)])));
    if (up > 0 && x0 < -1500) storm(g, look);
    const gas = (p, x, quiet, i, k, a) => molecule(g, look, p.o2 ? "oxygen" : "nitrogen", { at: [x + p.x + 9 * wobble(t * 0.6 + i, 51), p.y + 9 * wobble(t * 0.6 + i, 52)], k, turn: tumble(i, t, 0.7), quiet, mid: true, alpha: a });
    const near = 0.062 * clamp((1500 - (y1 - y0)) / 500); if (near > 0.004 && s.air > 0.01) AIR.forEach((p, i) => gas(p, 0, 0.75, i, near, s.air < 1 ? s.air : undefined));

    // ---- the mountain: lit snow, shaded rock, grass below
    const bands = (k) => g.linear([0, -885], [0, 0], [[0, shade(look.cream, k)], [0.42, shade(mix(look.cream, look.ground, 0.3), k)], [0.56, shade(mix(look.iron, look.wax, 0.7), k)], [0.76, shade(mix(look.leaf, look.wax, 0.4), k)], [1, shade(mix(look.leaf, look.wax, 0.2), k)]]), body = [...LEFT, [-38, -885], ...RIGHT, [7000, 40], [-828, 40]];
    if (x1 > -840) {
      g.poly(body, { fill: bands(0) }); const dark = mix(look.nitrogen, look.iron, 0.5);
      g.with({ clip: body }, () => {
        for (const r of RIBS) g.poly(r, { fill: mix(look.iron, look.ground, 0.32) });
        const side = (S, end) => { g.poly([...S, ...end], { fill: g.linear([0, -885], [0, 0], [[0, mix(dark, look.cream, 0.18)], [0.5, mix(dark, look.ground, 0.25)], [0.8, mix(look.leaf, dark, 0.45)], [1, shade(look.leaf, -0.12)]]) }); };
        side(SPUR, [[520, 40], [420, -300], [330, -560], [250, -700], [214, -822], [160, -791], [142, -815], [112, -884]]);
        g.poly([[214, -822], [262, -846], [290, -851.6], ...SPUR2.slice(1), [420, 40], [330, -300], [250, -560], [232, -700]], { fill: bands(-0.03) }); side(SPUR2, [[7000, 40], [7000, -350], [2600, -372], [1700, -380], [1060, -410], [820, -446], [660, -500], [540, -566], [448, -640], [376, -716], [326, -790], [306, -838]]);
        // the Yellow Band: old sea floor, limestone, between about 8,200 and 8,600 meters
        g.poly([[-160, -806], [-40, -842], [58, -838], [126, -852], [150, -826], [70, -806], [-30, -812], [-180, -770]], { fill: mix(look.wax, look.brass, 0.5), alpha: 0.88 }); for (const d of [0, 11, 22]) g.line([[-175, -798 + d], [-40, -834 + d], [58, -830 + d], [150, -845 + d]], { stroke: shade(look.brass, -0.3), width: 0.9, alpha: 0.7 });
        // snow gullies in the shade, and the creases of the lower slopes
        range(30, (i) => { const u = hash(i, 21), x = 110 + 1100 * u * u, y = -760 + 380 * Math.min(1, u * 1.6) + 160 * hash(i, 22), L = 40 + 90 * hash(i, 23); g.poly([[x, y], [x + 9, y + L * 0.5], [x + 26, y + L], [x + 4, y + L * 0.6]], { fill: look.cream, alpha: 0.8 }); });
        range(46, (i) => { const x = -780 + 2300 * hash(i, 24), y = -230 + 190 * hash(i, 25), L = 40 + 70 * hash(i, 26); g.line([[x, y], [x + L * 0.4, y + L * 0.36], [x + L * 0.7, y + L]], { stroke: shade(look.leaf, -0.42), width: 1, alpha: 0.45 }); });
        for (const S of [SPUR, SPUR2]) g.line(S, { stroke: look.edge, width: 1.2 });
      });
      g.line([...LEFT, [-38, -885], ...RIGHT], { stroke: look.edge, width: 1.7, join: "round" });
      g.poly([[-58, -862], ...cubic([-58, -862], [-53, -884], [-46, -887], [-34, -887], 8), [110, -887], ...cubic([110, -887], [122, -884], [126, -872], [131, -856], 8), ...through([[131, -856], [118, -866], [96, -870], [74, -861], [52, -858], [30, -868], [4, -870], [-20, -860], [-40, -861], [-58, -862]], 6)], { fill: look.cream, stroke: look.edge, width: 1.4 });
    }
    // ---- the sea and the beach
    if (y1 > -60) {
      const shore = BEACH - 104; g.rect(x0 - 5, -7, shore - x0 + 90, 260, { fill: g.linear([0, -7], [0, 60], [[0, shade(look.water, 0.18)], [1, shade(look.water, -0.18)]]) }).line([[x0 - 5, -7], [shore + 40, -7]], { stroke: look.edge, width: 1.2 }); range(80, (i) => { const x = shore - 30 - (i < 30 ? 900 : 2700) * hash(i, 31), y = -2 + 50 * hash(i, 32), L = 14 + 40 * hash(i, 33); g.line(range(9, (n) => [x + (L * n) / 8, y - 1.6 * Math.sin((n / 8) * Math.PI) + 0.8 * Math.sin(t * 1.2 + i)]), { stroke: look.cream, width: 1.3, alpha: 0.75 }); });
      const edge = through([[shore - 26, 260], [shore - 20, 60], [shore - 6, 18], [shore + 20, 2], [shore + 60, -3], [-760, -2], [-640, -6], [0, -4], [1400, -10], [2700, -8], [7000, -8]], 10); g.line(edge.slice(4, 36).map((p) => add(p, [-6 - 2 * Math.sin(t * 0.9), 0])), { stroke: look.cream, thick: 5 }); g.poly([...edge, [7000, 260]], { fill: g.linear([0, 0], [0, 70], [[0, shade(look.wax, -0.03)], [1, shade(look.wood, 0.25)]]), stroke: look.edge, width: 1.3 }); range(90, (i) => { const x = shore + 30 + 420 * hash(i, 34), y = 3 + 40 * hash(i, 35); g.ellipse([x, y], 1.1, 0.6, { fill: shade(look.wood, 0.1), alpha: 0.7 }); });
    }

    // ---- two pillars of air, as wide as the pots, all the way up. The same hundred molecules: a third of them are above the summit.
    if (s.up > 0.01) for (const [x, from, seed] of [[BEACH, 0, 0], [0, TOP / 10, 40]]) { const foot = -from - 158, roof = Math.min(y0 - 60, -2400), y = lerp(roof, foot, smooth(s.up)), w = 57; g.rect(x - w, roof, w * 2, y - roof, { fill: look.cream, alpha: 0.5 }).line([[x - w, roof], [x - w, y], [x + w, y], [x + w, roof]], { stroke: look.edge, width: 1.3 }); g.with({ clip: [[x - w, roof], [x + w, roof], [x + w, y], [x - w, y]] }, () => PILLAR.forEach((p, i) => { if (p.y < foot + 0) gas(p, x, 0, i + seed, 0.1); })); }

    // an airliner, 11 kilometers up, to measure the sky by
    if (s.lift > 0.01) { const X = 980 + 900 * (1 - s.lift), Y = -1100, c = look.cream, o = { stroke: look.edge, width: 1.1 }; g.line([[X + 70, Y + 2], [X + 1500, Y + 2]], { stroke: c, thick: 11, alpha: 0.75 }).poly([[X + 44, Y - 6], [X + 74, Y - 40], [X + 88, Y - 40], [X + 80, Y - 4]], { fill: look.oxygen, ...o }).poly([[X - 84, Y + 2], ...cubic([X - 84, Y + 2], [X - 78, Y - 11], [X - 60, Y - 13], [X - 40, Y - 13], 6), [X + 50, Y - 12], [X + 92, Y - 5], ...cubic([X + 92, Y - 5], [X + 50, Y + 13], [X + 10, Y + 13], [X - 50, Y + 13], 6), ...cubic([X - 50, Y + 13], [X - 74, Y + 13], [X - 82, Y + 8], [X - 84, Y + 2], 5)], { fill: g.linear([0, Y - 13], [0, Y + 13], [[0, shade(c, 0.4)], [0.6, c], [1, shade(c, -0.3)]]), ...o }).poly([[X - 22, Y + 4], [X + 6, Y + 4], [X + 46, Y + 36], [X + 34, Y + 36]], { fill: shade(look.iron, 0.35), ...o }); }

    // ---- the pots
    const gone = (1 - s.beach) * 5200; if (x0 < BEACH + 200 - gone) { tea(g, look, [BEACH - gone, 1], 100); pot(g, look, { at: [BEACH - gone, 1], h: 0, T: s.hot, show: s.show, t: t + 2, wind: 0.2 }); }
    if (y0 < -860) tea(g, look, [0, -TOP / 10 - 1], SIXTY);
    const at = [wayX(h), -h / 10 - 1 - 20 * s.lift], n = s.k;
    if (s.lift > 0) { // a weather balloon, which swells as the air outside thins
      const R = 128 * Math.cbrt(kelvin(h) / 288.15 / airAt(h)), rim = at[1] - 152 * n, y = rim - 170 - R * 1.13 - (1 - smooth(s.lift)) * 2600, x = at[0] + 5 * Math.sin(t * 0.7), knot = [x, y + R * 1.13];
      for (const u of [-54, 54]) g.line([[at[0] + u * n, lerp(knot[1] + 70, rim, smooth(s.lift))], knot], { stroke: look.edge, width: 1.3 });
      const skin = [...range(41, (i) => { const a = Math.PI * 0.86 + (i / 40) * Math.PI * 1.28; return [x + R * Math.cos(a), y + R * Math.sin(a)]; }), ...cubic([x + R * 0.905, y + R * 0.426], [x + R * 0.66, y + R * 0.86], [x + R * 0.1, y + R], [x + R * 0.05, y + R * 1.12], 10), ...cubic([x - R * 0.05, y + R * 1.12], [x - R * 0.1, y + R], [x - R * 0.66, y + R * 0.86], [x - R * 0.905, y + R * 0.426], 10)];
      g.poly(skin, { fill: g.radial([x, y], R * 1.15, [[0, look.cream], [0.6, mix(look.cream, look.wax, 0.6)], [1, shade(look.wax, -0.22)]], [x - R * 0.35, y - R * 0.4]), stroke: look.edge, width: 1.6 }).ellipse([x - R * 0.52, y - R * 0.56], R * 0.2, R * 0.09, { fill: look.cream, alpha: 0.95 }, -0.8); g.poly([[knot[0] - 6, knot[1] + 7], [knot[0], knot[1] - 7], [knot[0] + 6, knot[1] + 7]], { fill: look.wax, stroke: look.edge, width: 1.1 });
      g.type(Math.round(T) + "°", [x + R * 0.06, y + R * 0.02], R * 0.76, { fill: look.ink, weight: 600 });
    }
    pot(g, look, { at, k: n, h, T, show: s.show, t, rise: lerp(92, 26, s.lift), fire: s.fire, rests: 1 - clamp(s.lift * 6) });
    if (s.lift > 0.5 && wide) g.label(h < 1000 ? Math.round(h) + " m" : (h / 1000).toFixed(1) + " km", [at[0] - 72 * n, at[1] - 60 * n], { size: 17, bold: true, anchor: "end", color: contrast(look.cream, sky(h + 600)) > contrast(look.ink, sky(h + 600)) ? look.cream : look.ink, alpha: phase(s.lift, 0.6, 1) });
  },
  notes: {
    answer: "Because the water is not hot enough. Air presses on water and squeezes shut any bubble of steam that is weaker. At the summit there is only a third as much air pressing, so steam wins at about 70 °C. The water boils there and gets no hotter, so in the same time the tea comes out weaker.",
    meet: [
      ["Cake mix", "Some boxes carry extra directions for kitchens high in the mountains. In Denver water boils at about 95 degrees, and pasta takes longer."],
      ["A pressure cooker", "Its sealed lid traps steam until it presses about twice as hard as ordinary air. The water then boils at about 120 degrees, and beans cook much faster."],
      ["A warm bottle of soda", "The same squeeze keeps the fizz in. Open the cap, the push drops, and bubbles can form."],
      ["Pilots", "Above about 19 kilometers, water boils at body temperature. Crews who fly that high wear pressure suits."],
    ],
    number: ["70 °C", "Where water boils on the summit of Mount Everest, 30 degrees cooler than at the beach."],
    wrong: ["Boiling water is always 100 °C.", "Only where the air presses as it does near the sea. Water boils at any temperature where its steam can push as hard as whatever presses on it."],
    about: { name: "Boiling point", wiki: "https://en.wikipedia.org/wiki/Boiling_point" }, see: ["weather/pressure", "chemistry/boiling", "chemistry/refrigerator", "weather/cloud"],
  },
};
