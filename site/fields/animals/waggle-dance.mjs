import { TAU, clamp, deg, hash, lerp, mod, phase, polar, rad, range, smooth, spread, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bee, cellAt, hexagon, skin } from "./parts.mjs";

// The comb is in millimeters, with its middle at [0, 0]. The land around it is a map: 110 units to a kilometer, the hive in the middle.
// Up on the comb means toward the sun. The camera rises (tilt), the land opens under the comb, and the comb is laid flat on it (flat).
const R = 3.118, KM = 140, HALF = 5, SHAKES = 13, SPEED = 24, SUN = 235;
const seconds = (km) => 0.17 + 1.38 * km; // Schürch and others, 2019: how long bees shake for each kilometer
const lean = (s) => mod(s.az - s.sun + 180, 360) - 180, far = (x, y) => (Math.abs(x) / 81) ** 3.4 + (Math.abs(y) / 62) ** 3.4;
const CELLS = range(33 * 29, (i) => ({ c: cellAt((i % 33) - 16, Math.floor(i / 33) - 14, R), i })).filter(({ c: [x, y] }) => far(x, y) < (y > 0 ? 0.95 + 0.14 * Math.sin(x * 0.11) : 1.1) && y > -62);
const ALL = CELLS.map(({ c }) => hexagon(c, R * 1.02)), CAPPED = CELLS.filter(({ c, i }) => Math.hypot(c[0] / 80, c[1] / 62) < 0.66 + 0.3 * hash(i, 2) && hash(i, 7) < 0.93), OPEN = CELLS.filter((q) => !CAPPED.includes(q));
const RIVER = through([[-720, 330], [-520, 370], [-360, 290], [-250, 330], [-190, 440], [-60, 520], [120, 500], [260, 560], [460, 520], [700, 600]], 10);
const CLEAR = ([x, y]) => (x > 130 && y > 10 && y < 210) || (x < -110 && y > -50 && y < 150) || (Math.hypot(x, y) > 192 && Math.hypot(x, y) < 280 && y > -90) || (Math.abs(x - y * 0.84) < 44 && y > 0); // room for the words, the sun and the flowers
const TUFTS = range(300, (i) => polar(118 + 520 * hash(i, 21) ** 0.8, i * 2.4 + 1 + spread(i, 22) * 0.6)).filter((q) => RIVER.every((r) => Math.hypot(r[0] - q[0], r[1] - q[1]) > 24) && !CLEAR(q) && !(q[0] > 0 && q[0] < 130 && q[1] > 90 && q[1] < 250));
const TREES = range(70, (i) => polar(128 + 470 * hash(i, 1) ** 0.75, i * 2.4 + spread(i, 2) * 0.5)).filter((q) => RIVER.every((r) => Math.hypot(r[0] - q[0], r[1] - q[1]) > 30) && !CLEAR(q)).sort((a, b) => b[1] - a[1]);

// where the dancer is: a straight run, a loop back on the right, the same run, a loop back on the left
function dance(t, D, L, w) {
  const u = mod(t, 2 * HALF), side = u < HALF ? 1 : -1, v = u % HALF, q = 8;
  if (v < D) return { p: [0, L / 2 - L * (v / D)], rot: -90, wag: Math.sin(TAU * SHAKES * v) * Math.min(1, v * 8, (D - v) * 8), y: L / 2 - L * (v / D), walk: v * 1.4 };
  const r = (v - D) / (HALF - D), dx = w * Math.PI * Math.cos(Math.PI * r), dy = (L / 2) * Math.PI * Math.sin(Math.PI * r) - TAU * q * Math.cos(TAU * r);
  const a = mod(deg(Math.atan2(dy, dx)) + 120, 360) - 120, h = lerp(lerp(-90, a, smooth(r / 0.14)), 270, smooth((r - 0.86) / 0.14));
  return { p: loop(r, side, L, w), rot: side > 0 ? h : 180 - h, wag: 0, y: lerp(-L / 2, L / 2, smooth(r)), walk: r * 6 };
}
const loop = (r, side, L, w) => [side * w * Math.sin(Math.PI * r), (-L / 2) * Math.cos(Math.PI * r) - 8 * Math.sin(TAU * r)];

// the wooden frame the comb was built in, as in a beekeeper's hive. Its long bar is the top
function wood(g, look, s, tone = 0) { const c = shade(mix(look.tawny, look.night, 0.72 * s.dark), tone), O = { fill: c, stroke: look.edge, width: 1.4 }; g.rect(-88, -64, 6, 134, O).rect(82, -64, 6, 134, O).rect(-88, 64, 176, 6, O).rect(-99, -72, 198, 10, { ...O, r: 1 }); if (!tone) g.line([[-97, -69.8], [97, -69.8]], { stroke: shade(c, 0.25), thick: 1.4 }).line([[[-96, -66], [-20, -65.4], [40, -66.4], [96, -65.8]], [[-85, -58], [-85.4, 0], [-84.6, 60]], [[85, -58], [84.6, 10], [85.4, 60]]], { stroke: shade(c, -0.3), thick: 0.5, alpha: 0.7 }); }
function comb(g, look, s) {
  const N = s.dark, wax = mix(look.honey, look.bone, 0.5), cap = mix(wax, look.tawny, 0.42), c = (k) => mix(k, look.night, N * 0.12);
  g.poly(ALL, { fill: c(wax) });
  g.poly(CAPPED.map((q) => hexagon(q.c, R * 0.9)), { fill: c(shade(cap, -0.14)) }).poly(CAPPED.map(({ c: q }) => hexagon([q[0] - 0.18, q[1] - 0.2], R * 0.76)), { fill: c(cap) });
  g.poly(CAPPED.map(({ c: q }) => hexagon([q[0] - 0.55, q[1] - 0.6], R * 0.4)), { fill: c(shade(cap, 0.13)) });
  g.poly(OPEN.map((q) => hexagon(q.c, R * 0.88)), { fill: c(shade(look.honey, -0.3)) }).poly(OPEN.map(({ c: q }) => hexagon([q[0] + 0.1, q[1] + 0.3], R * 0.62)), { fill: c(shade(look.honey, -0.52)) });
  g.poly(OPEN.map(({ c: q }) => { const a = hexagon(q, R * 0.88), b = hexagon([q[0] + 0.1, q[1] + 0.3], R * 0.62); return [a[0], a[1], a[2], b[2], b[1], b[0]]; }), { fill: c(shade(look.honey, 0.04)) });
  [[-50, -22, 0.4], [50, 30, 3.6], [-36, 40, -0.9], [55, -20, 2.4], [6, -50, 1.7], [-60, 12, -0.2], [30, 42, 4.4]].forEach(([x, y, a], i) => sit(g, look, [x + Math.sin(s.t * 0.5 + i) * 0.8, y], a + 0.12 * Math.sin(s.t * 0.7 + i * 2), {}));
  if (N > 0) g.rect(-101, -75, 202, 150, { fill: g.radial([0, 0], 62, [[0, alpha(look.night, 0)], [0.34, alpha(look.night, 0.06 * N)], [0.6, alpha(look.night, 0.62 * N)], [0.8, alpha(look.night, 0.92 * N)], [1, alpha(look.night, 0.96 * N)]]) });
}
function sit(g, look, at, rot, o) { g.ellipse([at[0] + 0.9, at[1] + 1.3], 7.4, 3.6, { fill: look.shadow, alpha: 0.42 }, rot); bee(g, look, { at, rot, ...o }); }

function dancers(g, look, s) {
  const D = seconds(s.dist), L = SPEED * D, w = 21, d = dance(s.t, D, L, w), wax = look.bone, n = Math.round(D * SHAKES * 8);
  const run = range(n + 1, (i) => [2.6 * Math.sin((i / n) * TAU * SHAKES * D) * Math.min(1, i / 6, (n - i) / 6), L / 2 - (L * i) / n]);
  for (const side of [1, -1]) { // the way back, drawn on as she walks it
    const k = side > 0 ? phase(s.eight, 0, 0.55) : phase(s.eight, 0.45, 1); if (k <= 0) continue;
    const pts = range(Math.max(2, Math.round(40 * k)) + 1, (i, _) => loop((i / Math.max(2, Math.round(40 * k))) * k, side, L, w));
    g.line(pts, { stroke: wax, thick: 1.25, alpha: 0.85, cap: "round" }).line(pts, { stroke: look.carmine, thick: 0.62, cap: "round" });
    const m = loop(0.5, side, L, w); if (k > 0.55) g.with({ at: m, alpha: phase(k, 0.55, 0.8) }, () => g.poly([[-2, -1.4], [0, 2.2], [2, -1.4], [0, -0.5]], { fill: look.carmine, stroke: wax, width: 1 }));
  }
  g.line(run, { stroke: wax, thick: 1.25, cap: "round", join: "round" }).line(run, { stroke: look.carmine, thick: 0.66, cap: "round", join: "round" });
  // sisters keep their feelers on her and step along with the run
  const y = d.y; [[-15.6, 1.5, 1], [15.2, -2, 2], [13.6, 14, 3], [-10.5, 19, 4]].forEach(([x, dy, i]) => { const p = [x + Math.sin(s.t * 1.3 + i) * 0.4, y + dy + Math.sin(s.t * 1.1 + i * 2) * 0.5], a = Math.atan2(y + (i < 3 ? 1.5 : 6) - p[1], -p[0]); sit(g, look, p, a, { walk: s.t * 0.8 + i * 0.3 }); });
  if (d.wag) for (const k of [-1, 1]) g.with({ at: d.p, rot: rad(-90), alpha: 0.28 }, () => bee(g, look, { wag: k, wings: 0.3 })); // the shake is too fast to see, so it blurs
  sit(g, look, d.p, rad(d.rot), { wag: d.wag, wings: d.wag ? 0.3 : 0.12, walk: d.walk, pollen: 1 });
}

const size = (s) => lerp(1, 0.8, s.land) + 0.32 * s.big, stand = (s) => 71 * size(s) * Math.cos(rad(90 * s.flat)); // the comb is drawn a little smaller once it is outdoors
const land = ({ tilt, land: up }) => { const S = Math.sin(rad(tilt)), C = Math.cos(rad(tilt)); return { S, C, down: (1 - phase(up, 0, 0.75)) * 760 }; };
const ground = (s, X, Y, Z = 0) => { const { S, C, down } = land(s); return [X, (stand(s) - Z) * C - Y * S + down]; };
const where = (s) => [Math.sin(rad(s.az)) * s.dist * KM, Math.cos(rad(s.az)) * s.dist * KM], sunAt = (s) => { const [x, y] = ground(s, Math.sin(rad(s.sun)) * SUN, Math.cos(rad(s.sun)) * SUN); return [x, y - 2 * land(s).down]; };

const told = (s) => { const a = Math.round(lean(s)), side = a > 0 ? "right" : "left"; return `The flowers are ${Math.abs(a)} degrees to the ${side} of the sun and ${s.dist.toFixed(1)} kilometers away. She dances ${Math.abs(a) > 172 ? "straight down" : Math.abs(a) < 8 ? "straight up" : `${Math.abs(a)} degrees to the ${side} of straight up`} and shakes for ${seconds(s.dist).toFixed(1)} seconds.`; };

// a patch of flowers standing on the land, drawn from any height. The size is not to scale: a real patch would be a speck
function flowers(g, look, G, [X, Y], S, C) {
  const all = range(24, (i) => { const [x, y] = polar(21 * Math.sqrt((i + 0.4) / 24), i * 2.4), z = 8 + 5 * hash(i, 6); return { a: G(X + x, Y + y), b: G(X + x, Y + y, z), r: 4.4 + 1.6 * hash(i, 8), i, y }; }).sort((p, q) => q.y - p.y), k = lerp(0.62, 1, S);
  g.ellipse(G(X, Y), 25, 25 * S, { fill: mix(look.river, look.honey, 0.42), alpha: 0.55 });
  g.line(all.map(({ a, b }) => [a, b]), { stroke: mix(look.river, look.edge, 0.4), thick: 1 });
  for (const { b, r, i } of all) g.poly(range(40, (n) => { const h = (n / 40) * TAU, q = r * (0.72 + 0.28 * Math.cos(5 * h + i)); return [b[0] + q * Math.cos(h), b[1] + q * Math.sin(h) * k]; }), { fill: i % 4 ? look.bone : mix(look.bone, look.honey, 0.3), stroke: look.edge, width: 0.9 }).ellipse(b, r * 0.32, r * 0.32 * k, { fill: look.honey, stroke: shade(look.honey, -0.4), width: 0.8 });
}

export default {
  ask: "How can a dance tell a bee where to fly?",
  live: true, still: 0.95,
  opening: { az: 40, dist: 1, sun: 0, eight: 1, ang: 0, dark: 1, tilt: 0, flat: 0, land: 0, ray: 0, far: 0, big: 0 },
  frame: [-58, -40, 100, 74], tall: [-34, -46, 68, 96],
  title: { set: {}, frame: [-62, -34, 98, 72], tall: [-32, -42, 64, 88], flood: "night" },
  beats: [
    { say: "In the dark hive, a bee has come back from good flowers. She walks a straight line and shakes her body, 13 times a second.", at: "l", flood: "night", set: { eight: 0 }, frame: [-40, -24, 74, 48], tall: [-23, -32, 46, 60] },
    { say: "She circles back and walks the same line again, turning right one time and left the next.", at: "r", flood: "night", set: {}, frame: [-36, -36, 82, 72], tall: [-33, -40, 66, 80] },
    { say: "Her line leans 40 degrees to the right of straight up. The other bees feel it in the dark with their antennae.", at: "l", flood: "night", set: { ang: 1 }, frame: [-44, -62, 100, 102], tall: [-42, -64, 88, 110] },
    { say: "On the comb, straight up stands for the sun.", at: "l", size: "l", set: { dist: 1.3, ang: 1, dark: 0, tilt: 42, land: 1, ray: 1 }, frame: [-92, -150, 250, 240], tall: [-90, -156, 240, 270] },
    { say: "Outside, the flowers are 40 degrees to the right of the sun. Lay the comb on the land with its top toward the sun, and her line runs straight to them.", at: "r", set: { dist: 1.3, ang: 1, dark: 0, tilt: 90, flat: 1, land: 1, ray: 1 }, frame: [-130, -274, 300, 346], tall: [-104, -282, 232, 370] },
    { say: "When the flowers are farther away she shakes for longer. A second and a half means about a kilometer.", at: "bl", set: { az: 40, dist: 1.8, ang: 1, dark: 0, tilt: 90, flat: 1, land: 1, ray: 1, far: 1 }, frame: [-140, -232, 340, 308], tall: [-164, -252, 376, 350] },
    { say: "Hours later the sun has moved and the flowers have not. She turns her line to match, because the angle from the sun is what the others will use.", at: "l", set: { sun: 85, dist: 1.45, ang: 1, dark: 0, tilt: 90, flat: 1, land: 1, ray: 1 }, frame: [-100, -200, 375, 290], tall: [-96, -215, 366, 380] },
  ],
  play: { say: "Drag the flowers or the sun. Find the place for them that makes her dance straight down.", at: "bl", set: { az: 62, dist: 1.45, sun: -24, ang: 1, dark: 0, tilt: 52, flat: 0, land: 1, ray: 1, far: 1, big: 1 }, frame: [-275, -190, 550, 425], tall: [-250, -215, 500, 520] },
  handles: [
    { keys: ["az", "dist"], ranges: [[-180, 180], [1.2, 1.6]], label: ["Direction of the flowers, in degrees", "Distance to the flowers, in kilometers"], value: (s) => told(s), from: 8, at: (s) => ground(s, ...where(s)), drag: (p, s) => { const o = ground(s, 0, 0), Y = (o[1] - p[1]) / land(s).S; return { az: deg(Math.atan2(p[0], Y)), dist: Math.hypot(p[0], Y) / KM }; } },
    { key: "sun", min: -100, max: 100, label: "Direction of the sun, in degrees", value: (s) => told(s), from: 8, at: (s) => sunAt(s) },
  ],
  draw(g, s0, { look, t, tall }) {
    const s = { ...s0, t }, { S, C, down } = land(s), k = Math.cos(rad(s.tilt - 90 * s.flat)), a = lean(s), F = where(s), toF = Math.hypot(...F), sd = [Math.sin(rad(s.sun)), Math.cos(rad(s.sun))], G = (X, Y, Z) => ground(s, X, Y, Z);
    const open = s.land > 0.001 && S > 0.004, onLand = (f) => g.with({ at: G(0, 0), scale: [1, S] }, f), standing = [];
    if (open) {
      onLand(() => {
        // plowed fields, a river, and the long shadows that point away from the sun
        for (const [x, y, w, h, r, c] of [[-330, 236, 120, 80, 0.3, look.honey], [330, 310, 190, 110, -0.2, look.tawny], [-270, -190, 170, 100, -0.16, look.tawny], [270, -210, 190, 110, 0.18, look.honey], [20, -330, 170, 90, 0.05, look.tawny], [-480, 90, 150, 120, -0.1, look.tawny]]) g.with({ at: [x, -y], rot: r }, () => { g.rect(-w / 2, -h / 2, w, h, { fill: mix(look.ground, c, 0.42), r: 3 }); g.line(range(12, (i) => [[-w / 2 + 4, -h / 2 + (h * (i + 0.5)) / 12], [w / 2 - 4, -h / 2 + (h * (i + 0.5)) / 12]]), { stroke: mix(look.ground, look.shadow, 0.35), thick: 1.4, alpha: 0.55 }); });
        const riv = skin(RIVER.map(([x, y]) => [x, -y]), (u) => 11 + 3 * Math.sin(u * 17)).outline; g.poly(riv, { fill: look.river, stroke: mix(look.edge, look.river, 0.4), width: 1.2 }); g.line(RIVER.map(([x, y]) => [x - 2, -y - 5]), { stroke: mix(look.river, look.bone, 0.45), thick: 1.6, alpha: 0.55 });
        const cast = [...TREES.map(([x, y], i) => range(18, (n) => polar(11.5 + 4 * hash(i, 4), (n / 18) * TAU, [x - sd[0] * 22, -y + sd[1] * 22]))), ...TREES.map(([x, y]) => [[x - sd[1] * 1.6, -y - sd[0] * 1.6], [x + sd[1] * 1.6, -y + sd[0] * 1.6], [x - sd[0] * 14 + sd[1] * 1.6, -y + sd[1] * 14 + sd[0] * 1.6], [x - sd[0] * 14 - sd[1] * 1.6, -y + sd[1] * 14 - sd[0] * 1.6]])]; g.with({ alpha: 0.32 }, () => cast.forEach((q) => g.poly(q, { fill: look.shadow })));
      });
      g.line(TUFTS.flatMap(([x, y], i) => [-1, 0, 1].map((n) => [G(x + n * 1.6, y), G(x + n * 4 + 1.5 * spread(i, 23), y + 3, 7 + 3 * hash(i, 24 + n))])), { stroke: mix(look.ground, look.shadow, 0.5), width: 1.3, cap: "round" }); // dry grass
      // the sun, and the line toward it
      const Q = sunAt(s); g.glow(Q, 74, look.ember, 0.3).circle(Q, 24, { fill: look.ember, stroke: shade(look.ember, -0.25), width: 1.2 }).circle([Q[0] - 3, Q[1] - 3], 18, { fill: shade(look.ember, 0.14) });
      const tree = ([x, y], i) => { const b = G(x, y), c = G(x, y, 21), ry = lerp(8, 12, S), r = 9 + 4 * hash(i, 4), leafy = mix(look.river, look.honey, 0.46), lump = (d, col, o = {}) => g.poly(range(40, (n) => { const h = (n / 40) * TAU, q = 1 + 0.09 * Math.sin(6 * h + i * 2) - d / r; return [c[0] - d * 0.45 + r * q * Math.cos(h), c[1] - d * 0.55 + ry * (r / 12) * q * Math.sin(h)]; }), { fill: col, ...o }); g.line([b, c], { stroke: look.edge, thick: 2.6 }); lump(0, shade(leafy, -0.26), { stroke: look.edge, width: 1.1 }); lump(2.4, leafy); lump(6, shade(leafy, 0.16)); };
      TREES.forEach((q, i) => standing.push([q[1], () => tree(q, i)]));
      standing.push([F[1], () => flowers(g, look, G, F, S, C)]);
    }
    const wide = 97 + 43 * (1 - s.flat); // the arc on the land stays clear of the comb, standing or lying
    const lines = () => { if (!open || !s.ray) return;
      onLand(() => {
        const e = SUN * Math.min(1, s.ray) - 28; if (e > 0) g.line([[0, 0], [sd[0] * e, -sd[1] * e]], { stroke: look.ember, thick: 3 });
        g.line([[0, 0], [(F[0] * s.ray), -F[1] * s.ray]], { stroke: look.carmine, thick: 2.6, dash: [9, 5], cap: "butt" });
        const r0 = rad(s.sun - 90), r1 = r0 + rad(a) * s.ray; g.arc([0, 0], wide, Math.min(r0, r1), Math.max(r0, r1), { stroke: look.carmine, thick: 2.6 });
      });
      // two bees that learned the way, going out and back
      for (const i of [0, 1]) { const w = mod(t / 9 + i * 0.52, 1), out = w < 0.5, u = smooth(out ? w * 2 : 2 - w * 2) * s.ray, side = (out ? 1 : -1) * 5, n = [F[1] / toF, -F[0] / toF], X = F[0] * u + n[0] * side, Y = F[1] * u + n[1] * side, p = G(X, Y, 13), q = G(X, Y), h = Math.atan2(-F[1] * S, F[0]) + (out ? 0 : Math.PI); g.ellipse(q, 5, 5 * S, { fill: look.shadow, alpha: 0.35 }); bee(g, look, { at: p, size: 0.85, rot: h, wings: 0.8 + 0.2 * Math.sin(t * 60) }); }
      const mid = rad(s.sun + a / 2), lp = G(Math.sin(mid) * (wide + 20), Math.cos(mid) * (wide + 20)); g.label(`${Math.abs(Math.round(a))}°`, lp, { size: 18, bold: true, alpha: s.ray * smooth((Math.abs(a) - 5) / 5), halo: true });
      if (s.far) { const f = G(F[0], F[1]); g.label(`${s.dist.toFixed(1)} km`, tall ? [f[0], f[1] + (f[1] < G(0, 0)[1] ? -26 * g.px : 34 * g.px)] : [f[0] + 31, f[1] + 2], { size: 16, bold: true, alpha: s.far, halo: true, anchor: tall ? "middle" : "start" }); }
    };
    // what stands behind the comb, the comb, what stands in front
    standing.sort((p, q) => q[0] - p[0]); const back = s.flat < 0.98 ? standing.filter((q) => q[0] >= 0) : standing, front = standing.filter((q) => !back.includes(q));
    if (open) { const h = rad(90 * s.flat), z = size(s); g.poly([[-99, -72], [99, -72], [99, -62], [88, -62], [88, 70], [-88, 70], [-88, -62], [-99, -62]].map(([u, v]) => { const w = turn([u, v], rad(s.sun) * s.flat), Z = stand(s) - w[1] * z * Math.cos(h) + 9 * s.flat, len = Z * 0.9; return G(w[0] * z - sd[0] * len, -w[1] * z * Math.sin(h) - sd[1] * len); }), { fill: look.shadow, alpha: 0.4 * s.land }); }
    lines(); back.forEach((q) => q[1]());
    const turnBy = rad(s.sun) * s.flat, thick = 5 * (1 - s.dark), z = size(s), plane = (y, f) => g.with({ at: [0, y], scale: [z, z * k] }, () => g.with({ rot: turnBy }, f));
    if (thick > 0.05) plane(thick, () => { g.poly(ALL, { fill: shade(look.tawny, -0.42), stroke: look.edge, width: 1.6 }); wood(g, look, s, -0.4); });
    plane(0, () => {
      if (s.dark < 1) g.poly(ALL, { stroke: look.edge, width: 1.6, alpha: 1 - s.dark });
      wood(g, look, s); comb(g, look, s);
      const th = rad(a), dir = [Math.sin(th), -Math.cos(th)], q = s.ang, sunny = shade(look.ember, 0.08);
      if (q > 0) { const reach = 53, f = 1 + 1.1 * (1 - s.dark); g.line([[0, 0], [0, -reach * q]], { stroke: look.bone, thick: 2.2 * f }).line([[0, 0], [0, -reach * q]], { stroke: sunny, thick: 1.3 * f }).poly([[0, -reach * q - 4.4 * f], [-2.8 * f, -reach * q + 1], [2.8 * f, -reach * q + 1]], { fill: sunny, stroke: look.bone, width: 1 });
        g.line([[0, 0], [dir[0] * reach * q, dir[1] * reach * q]], { stroke: look.bone, thick: 1.7 * f }).line([[0, 0], [dir[0] * reach * q, dir[1] * reach * q]], { stroke: look.carmine, thick: 0.95 * f });
        const r1 = -Math.PI / 2 + th * q, r0 = -Math.PI / 2; g.arc([0, 0], 41, Math.min(r0, r1), Math.max(r0, r1), { stroke: look.bone, thick: 2.1 * f }).arc([0, 0], 41, Math.min(r0, r1), Math.max(r0, r1), { stroke: look.carmine, thick: 1.2 * f }); }
      g.with({ rot: th }, () => dancers(g, look, s));
    });
    if (s.ang > 0 && s.dark > 0.4) { const m = rad(a / 2); g.label(`${Math.abs(Math.round(a))}°`, [Math.sin(m) * 48 * z, -Math.cos(m) * 48 * z * k], { size: 19, bold: true, color: look.bone, alpha: s.ang * phase(s.dark, 0.6, 1) }); }
    if (s.far) g.label(`She shakes\n${seconds(s.dist).toFixed(1)} seconds`, [tall ? -104 * z : -lerp(147, 83, s.flat), tall ? 0 : -14 * (1 - s.flat)], { size: 16, bold: true, alpha: s.far, halo: true, anchor: "end" });
    front.forEach((q) => q[1]());
  },
  notes: {
    answer: "A honeybee dances on the upright comb inside the dark hive. The angle between her line and straight up is the angle between the flowers and the sun. How long she shakes tells the distance, about a second and a half for each kilometer. Bees that follow her with their antennae then fly that way, for that far.",
    meet: [["A beekeeper's hive", "When a beekeeper lifts out a comb on a warm day, you may see one. Look for a small ring of bees all facing the same dancer."], ["A new home", "A swarm that needs a nest uses the same dance. Scouts dance for the holes they have found until most of them dance for one place."], ["Reading the dance", "Karl von Frisch worked out what the dance means and shared a Nobel Prize for his work in 1973. Scientists now film dances to map where bees find food."]],
    number: ["1.5 s", "About how long a bee shakes for flowers one kilometer away. Different landscapes and kinds of bee change it somewhat."],
    wrong: ["The dance points at the flowers.", "On the upright comb it points nowhere outside. The others have to turn an angle from up into an angle from the sun."],
    about: { name: "Waggle dance", wiki: "https://en.wikipedia.org/wiki/Waggle_dance" }, see: ["animals/ant-trail", "animals/honeycomb"],
  },
};
