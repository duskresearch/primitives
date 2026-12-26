import { add, arc, clamp, dist, hash, lerp, mod, polar, rad, range, smooth, spread, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cells, stem, sunlight, tropic } from "./parts.mjs";
import { crescent, pair } from "./_seedling.mjs";

// A windowsill. 10 units are 1 mm. On the left a sunflower seedling in a clay pot, on the right a tray of grass sprouts, as Charles and Francis Darwin tested them.
const UP = -Math.PI / 2, SUN = rad(-157), FOOT = [0, -392], R = 17, TRAY = 1800, GR = 10;
// a phone is narrow, so there the grass stands this much closer and the walk along the sill never crosses an empty wall
const CLOSER = 740;
const memo = new Map(), keep = (k, f) => { if (!memo.has(k)) { if (memo.size > 90) memo.clear(); memo.set(k, f()); } return memo.get(k); };
const shoot = (t, aim) => keep(`s${t.toFixed(3)} ${aim.toFixed(3)}`, () => tropic({ from: FOOT, heading: UP, target: aim, t, rate: 46, zone: 170, start: 360, sense: 0.017, calm: 0.85 }));
const sprout = (i, t) => keep(`g${i} ${t.toFixed(3)}`, () => tropic({ from: [TRAY - 276 + i * 142, -196], heading: UP + 0.03 * spread(i, 4), target: i % 2 ? UP : SUN, t, rate: 30, zone: 110, start: 190 + 34 * hash(i, 9), sense: i % 2 ? 0.01 : 0.024, calm: 0.9 }));
const T = 4.2, DONE = shoot(T, SUN), G2 = sprout(2, T).pts;
// the sharpest part of the bend, and ten cells on each side of it
const sharp = (P) => { let b = 20, m = 0; for (let i = 20; i < P.length - 12; i++) { const k = Math.abs(P[i].a - P[i - 1].a); if (k > m) { m = k; b = i; } } return b; };
const ANG = DONE.angles.map((a) => ({ a })), MID = sharp(ANG), CELL = 12, BEND = DONE.pts[MID];
const GB = G2[G2.length - 32], GT = G2.at(-1);
export default {
  ask: "How does a stem lean toward the light without any muscles?",
  live: true, still: 1, thumb: 0, strip: [2, 3, 6, 8],
  opening: { grow: 0, day: 1, lamp: 0, from: -67, cells: 0, peel: 0, sig: 0, past: 0, tips: 0 },
  frame: [-560, -1160, 1160, 1230], tall: [-480, -1180, 900, 1260],
  title: { set: { grow: T, past: 1 }, frame: [-510, -1140, 940, 890], tall: [-470, -1090, 730, 1090], room: [0, 0.09, 0.6, 1], tallRoom: [0, 0.27, 1, 1], at: "tr" },
  beats: [
    { say: "Light from a window falls on a seedling from one side. The stem is still straight.", set: {}, frame: [-460, -1080, 960, 1130], tall: [-310, -1090, 620, 1130], at: "r" },
    { say: "Over the next day it leans toward the light. Each pale outline is the same stem a little earlier.", set: { grow: T, past: 1 }, frame: [-445, -1080, 890, 900], tall: [-480, -1100, 700, 1060], at: "r" },
    { say: "Look inside the bend. The cells on the lit side have stayed short. The cells in the shade have stretched.", set: { grow: T, cells: 1 }, frame: [BEND[0] - 62, BEND[1] - 62, 112, 104], tall: [BEND[0] - 58, BEND[1] - 66, 100, 128], at: "l" },
    { say: "With one side longer than the other, the stem has to bend.", size: "l", set: { grow: T, cells: 1, peel: 1 }, frame: [BEND[0] - 76, BEND[1] - 86, 172, 156], tall: [BEND[0] - 46, BEND[1] - 88, 142, 170], at: "l" },
    { say: "Farther along the sill are sprouts of grass. Charles Darwin and his son Francis put tiny caps on some of them. Most of the capped ones stayed upright.", set: { grow: T }, frame: [TRAY - 430, -560, 900, 610], tall: [TRAY - CLOSER - 225, -580, 440, 620], at: "r" },
    { say: "In grass, the tip feels the light. It sends a growth signal down the stem, and more of it runs down the shaded side. Cells there stretch more.", set: { grow: T, tips: 1, sig: 1 }, frame: [GT[0] - 24, GT[1] - 22, 158, 122], tall: [GT[0] - CLOSER - 12, GT[1] - 34, 104, 150], at: "l" },
    { say: "A sunflower feels the light with the stem itself. The same thing happens: the shaded side grows longer, and that tips the plant toward the light.", set: { grow: T, past: 0 }, frame: [-560, -1130, 2800, 1200], tall: [-480, -1080, 700, 1120], at: "bl" },
  ],
  play: { say: "Carry the lamp around the plant. Find the one place where the stem grows straight.", at: "bl", set: { grow: T, day: 0, lamp: 1, from: 58, past: 1 }, frame: [-845, -1410, 1280, 1460], tall: [-535, -1390, 1070, 1450] },
  handles: [{ key: "from", min: -102, max: 102, label: "Where the lamp is, in degrees from straight up", from: 8, value: (s) => { const d = Math.round(s.from), side = d < 0 ? "left" : "right"; return Math.abs(d) < 3 ? "The lamp is straight overhead, and the stem grows straight up" : `The lamp is ${Math.abs(d)} degrees to the ${side}. The stem leans ${side}, and its ${d < 0 ? "right" : "left"} side is the longer one`; }, at: (s) => lampAt(s.from) }],
  draw(g, s, env) {
    // on the way along the sill the camera steps back, so both plants pass by
    const pos = env.pos ?? 0, f = env.tall && pos > 6 ? pos - 6 : pos - 4, V = env.view; if (env.thumb || !(f > 0 && f < 1)) return scene(g, s, env);
    const k = 1 - 0.6 * Math.sin(Math.PI * f) ** 2, c = [(V[0] + V[2]) / 2, (V[1] + V[3]) / 2]; g.with({ at: [c[0] * (1 - k), c[1] * (1 - k)], scale: k }, () => scene(g, s, { ...env, px: env.px / k, view: [c[0] - (c[0] - V[0]) / k, c[1] - (c[1] - V[1]) / k, c[0] + (V[2] - c[0]) / k, c[1] + (V[3] - c[1]) / k] }));
  },
  notes: {
    answer: "A stem bends by growing unevenly. When light comes from one side, the cells on the shaded side stretch longer than the cells on the lit side, and that tips the stem toward the light. In grass sprouts, more of a growth signal runs down the shaded side. Growing toward light is called phototropism.",
    meet: [["The plant on your windowsill", "Turn the pot around and within a day or two the new growth has swung back toward the glass."], ["Young sunflowers", "They swing from east to west each day and back overnight. The stem grows unevenly here too, but tests published in 2023 suggest that it uses another light sense."], ["Sprouts under a bowl", "Lift one edge to let in a line of light, and all of them lean toward the gap."], ["Vines on a wall", "Some climbers do the opposite at first and grow toward the dark, because that is where a trunk to climb is likely to be."]],
    number: ["1880", "The year Charles Darwin and his son Francis published their tests with capped grass sprouts. The signal was named auxin about fifty years later."],
    wrong: ["Light makes the bright side grow.", "The bright side grows less. The side in the shade grows more, and it pushes the tip toward the light."],
    about: { name: "Phototropism", wiki: "https://en.wikipedia.org/wiki/Phototropism" }, see: ["body/opposing-muscles", "plants/gravitropism", "plants/branching"],
  },
};
function scene(g, s, env) {
    const { look, view: V, t, px } = env, m = Math.min(V[2] - V[0], V[3] - V[1]), L = lampAt(s.from), D = unit([L[0], L[1] + 800]), want = unit([D[0], D[1] - 0.22]), aim = s.lamp > 0 ? Math.atan2(lerp(Math.sin(SUN), want[1], s.lamp), lerp(Math.cos(SUN), want[0], s.lamp)) : SUN, Q = shoot(s.grow, aim), P = Q.pts;
    const by = env.tall ? -CLOSER : 0, near = smooth(clamp(((V[0] + V[2]) / 2 - (env.tall ? 380 : 620)) / (env.tall ? 300 : 420))); if (m > 200) wall(g, look, s, P, clamp((m - 200) / 260), by); { sunlight(g, look, { from: [-1350, -1420], to: [420, -560], wide: 900, strength: 1.2 * s.day, t }); sunlight(g, look, { from: [TRAY + by - 1000, -1120], to: [TRAY + by + 300, -240], wide: 640, strength: 0.95 * s.day * near, t }); if (s.tips > 0) sunlight(g, look, { from: polar(150, SUN, add(GT, [by, 0])), to: add(GT, [by, 0]), wide: 60, strength: 0.9 * s.tips, shafts: 4, t }); }
    if (s.lamp > 0) lampLight(g, look, L, s.lamp);
    if (V[3] > -60) sill(g, look, V);
    // ---- the grass
    if (V[2] > TRAY + by - 440) g.with({ at: [by, 0] }, () => { tray(g, look, V); for (let i = 0; i < 5; i++) blade(g, look, sprout(i, s.grow), i, s, t, px); trayFront(g, look); });
    // ---- the sunflower
    if (V[0] < 620) {
      if (V[3] > -470) pot(g, look, false);
      if (s.past > 0) for (let i = 0; i < 5; i++) { const q = shoot((s.grow * i) / 5, aim), k = s.past * (0.34 + 0.1 * i) * smooth(s.grow); ghost(g, look, q.pts, k); }
      stem(g, look, P, { r: R, hairs: 0.9, fill: g.linear([0, FOOT[1]], [0, FOOT[1] - 200], [[0, look.root], [0.4, mix(look.root, look.stem, 0.6)], [1, look.stem]]) });
      if (s.cells < 1) crescent(g, look, P, R, { gain: 2.5 });
      if (s.cells > 0) { cells(g, look, P, { r: R * 0.95, files: 6, size: CELL, from: 70, to: P.length * 4 - 20, alpha: s.cells, grains: 3 }); shadeSide(g, look, P, s.cells); if (s.peel > 0) peel(g, look, P, s.peel); }
      const n = P.length, a = Math.atan2(P[n - 1][1] - P[n - 4][1], P[n - 1][0] - P[n - 4][0]) - UP; pair(g, look, { at: P[n - 1], rot: a, L: 262, fat: 52, open: 0.9, green: 1, angle: 1.3, tip: 1 });
      if (V[3] > -470) pot(g, look, true);
    }
    if (s.lamp > 0) lamp(g, look, L, s.lamp, s.from, V);
}
const lampAt = (d) => polar(505, rad(d - 90), [0, -770]);
/** Window light on the wall behind, with the shadow of the bars and of the plant itself. */
function wall(g, look, s, P, k, off) {
  const c = mix(look.petal, look.ink, 0.3); if (s.day <= 0) return;
  for (const X of [-120, 1610 + off]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = X + i * 330, y = -1010 + j * 350 + i * 330 * 0.42, w = 296, h = 318, q = [[x, y], [x + w, y + w * 0.42], [x + w, y + h + w * 0.42], [x, y + h]]; g.poly(q, { fill: g.linear([x, y], [x + w, y + h], [[0, alpha(c, 0.26 * s.day * k)], [1, alpha(c, 0.12 * s.day * k)]]) }); }
  const by = [250, 130], A = 0.5 * s.day * k, clip = [[-120, -1010], [506, -747], [506, -79], [-120, -342]];
  g.with({ clip }, () => { g.line(P.map((p) => add(p, by)), { stroke: look.ground, thick: 30, alpha: A, cap: "round" }); const n = P.length, a = Math.atan2(P[n - 1][1] - P[n - 4][1], P[n - 1][0] - P[n - 4][0]); for (const d of [-1.17, 1.17]) g.ellipse(polar(130, a + d, add(P[n - 1], by)), 130, 44, { fill: look.ground, alpha: A }, a + d); });
}
function sill(g, look, V) {
  const c = shade(look.soil, 0.06), [x0, , x1, y1] = V, low = Math.max(y1, 90);
  g.rect(x0 - 9, 74, x1 - x0 + 18, low, { fill: g.linear([0, 74], [0, 300], [[0, shade(look.ground, -0.45)], [0.35, shade(look.ground, -0.12)], [1, look.ground]]) }).rect(x0 - 9, -34, x1 - x0 + 18, 58, { fill: shade(c, 0.12) }).rect(x0 - 9, 24, x1 - x0 + 18, 50, { fill: shade(c, -0.24) });
  for (let i = 0; i < 6; i++) g.line(range(40, (j) => { const x = lerp(-900, 2700, j / 39); return [x, -30 + i * 9.6 + 2.6 * Math.sin(x / 190 + i * 2.2)]; }), { stroke: shade(c, i % 2 ? -0.22 : 0.3), width: 0.9, alpha: 0.55 });
  g.line([[x0, 24], [x1, 24]], { stroke: shade(c, 0.45), thick: 3, alpha: 0.6 }).line([[[x0, -34], [x1, -34]], [[x0, 74], [x1, 74]]], { stroke: look.edge, width: 1.4 });
}
const SIDE = [[128, 0], [132, 8], [182, 316], [184, 318]], RIM = [[204, 318], [212, 326], [214, 398], [206, 404]];
/** A clay pot. front: only the near side, painted over the foot of the stem. */
function pot(g, look, front) {
  const clay = mix(shade(look.soil, 0.22), look.petal, 0.2), y = (z) => -z - 2, sq = 0.13, turned = (prof) => { const [a, b] = [prof[0], prof.at(-1)]; return [...arc([0, 0], 1, 0, Math.PI, 30).map(([u, v]) => [u * a[0], y(a[1]) + v * a[0] * sq]), ...prof.map(([r, z]) => [-r, y(z)]), ...arc([0, 0], 1, Math.PI, 0, 30).map(([u, v]) => [u * b[0], y(b[1]) + v * b[0] * sq]), ...[...prof].reverse().map(([r, z]) => [r, y(z)])]; };
  const tone = (r) => g.linear([-r, 0], [r, 0], [[0, shade(clay, 0.02)], [0.2, shade(clay, 0.24)], [0.42, clay], [0.8, shade(clay, -0.36)], [1, shade(clay, -0.28)]]);
  if (!front) {
    g.shadow([34, -2], 190, 26, 0.6); const top = y(404); g.ellipse([0, top], 206, 206 * sq, { fill: shade(clay, -0.3), stroke: look.edge, width: 1.4 }).ellipse([0, top + 8], 184, 184 * sq - 3, { fill: shade(look.soil, -0.25), stroke: look.edge, width: 1 });
    for (let i = 0; i < 70; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 70), r = 3 + 6 * hash(i, 3); g.ellipse([Math.cos(a) * 170 * q, top + 5 + Math.sin(a) * 19 * q], r * 1.2, r * 0.8, { fill: shade(look.soil, 0.22 * spread(i, 4)), stroke: look.edge, width: 0.7 }); } return;
  }
  for (let i = 0; i < 7; i++) { const x = -44 + i * 14 + 5 * spread(i, 8), r = 5 + 5 * hash(i, 9); g.ellipse([x, y(404) + 13 + 4 * hash(i, 10)], r * 1.2, r * 0.8, { fill: shade(look.soil, 0.2 * spread(i, 4)), stroke: look.edge, width: 0.8 }); }
  g.poly(turned(SIDE), { fill: tone(184), stroke: look.edge, width: 1.5 }); g.poly([...arc([0, 0], 1, 0, Math.PI, 30).map(([u, v]) => [u * 184, y(318) + v * 184 * sq]), ...arc([0, 0], 1, Math.PI, 0, 30).map(([u, v]) => [u * 180, y(286) + v * 180 * sq])], { fill: look.edge, alpha: 0.4 });
  // the near half of the rim only, so the soil stays in view
  g.poly([...arc([0, 0], 1, 0, Math.PI, 40).map(([u, v]) => [u * 206, y(404) + v * 206 * sq]), [-213, y(398)], [-214, y(328)], ...arc([0, 0], 1, Math.PI, 0, 40).map(([u, v]) => [u * 208, y(318) + v * 208 * sq]), [214, y(328)], [213, y(398)]], { fill: tone(214), stroke: look.edge, width: 1.5 });
  g.line(arc([0, 0], 1, 0.06, Math.PI - 0.06, 40).map(([u, v]) => [u * 207, y(400) + v * 207 * sq]), { stroke: shade(clay, 0.5), thick: 4, alpha: 0.7 });
}
/** The low clay tray of the grass, back part. */
function tray(g, look, V) {
  const clay = mix(shade(look.soil, 0.22), look.petal, 0.2); g.shadow([TRAY + 26, -2], 380, 24, 0.6);
  g.poly([[TRAY - 372, -204], [TRAY + 372, -204], [TRAY + 354, -176], [TRAY - 354, -176]], { fill: shade(clay, -0.3), stroke: look.edge, width: 1.3 }).poly([[TRAY - 360, -198], [TRAY + 360, -198], [TRAY + 364, -170], [TRAY - 364, -170]], { fill: shade(look.soil, -0.25) });
  for (let i = 0; i < 74; i++) { const r = 3 + 5 * hash(i, 13); g.ellipse([TRAY + 350 * spread(i, 14), -196 + 18 * hash(i, 15)], r * 1.2, r * 0.8, { fill: shade(look.soil, 0.22 * spread(i, 16)), stroke: look.edge, width: 0.7 }); }
}
function trayFront(g, look) {
  const clay = mix(shade(look.soil, 0.22), look.petal, 0.2), f = [[TRAY - 380, -178], [TRAY + 380, -178], [TRAY + 380, -140], [TRAY + 364, -136], [TRAY + 340, 0], [TRAY - 340, 0], [TRAY - 364, -136], [TRAY - 380, -140]];
  g.poly(f, { fill: g.linear([0, -178], [0, 0], [[0, shade(clay, 0.14)], [0.5, clay], [1, shade(clay, -0.26)]]), stroke: look.edge, width: 1.5 }).poly([[TRAY - 364, -137], [TRAY + 364, -137], [TRAY + 362, -122], [TRAY - 362, -122]], { fill: look.edge, alpha: 0.36 }).line([[TRAY - 377, -175], [TRAY + 377, -175]], { stroke: shade(clay, 0.5), thick: 4, alpha: 0.7 });
}
/** One grass sprout: a rounded, closed sheath with the first leaf still inside it. */
function blade(g, look, Q, i, s, t, px) {
  const P = Q.pts, n = P.length, w = P.map((_, j) => GR * lerp(1.05, 0.9, j / n) * Math.sqrt(clamp((n - 1 - j) / 6 + 0.02))), L = (n - 1) * 4;
  stem(g, look, P, { r: w, color: mix(mix(look.stem, look.root, 0.3), look.ground, i === 2 ? 0 : 0.9 * s.tips) });
  if (s.tips > 0 && i === 2) { sheath(g, look, P, s.tips, px); if (s.sig > 0) sent(g, look, P, s.sig, t); }
  if (s.tips < 1) crescent(g, look, P.slice(0, -5), GR * 0.94, { gain: 3, alpha: 1 - s.tips });
  if (i % 2) { const a = P[n - 14], b = P[n - 1], d = unit([b[0] - a[0], b[1] - a[1]]), v = [-d[1], d[0]], c = shade(look.hull, 0.16), q = (u, k) => add(add(b, d, u), v, k), ring = [q(-54, -14.5), q(-54, 14.5), q(2, 13), q(9, 8), q(11, 0), q(9, -8), q(2, -13)]; g.poly(ring, { fill: c, stroke: look.edge, width: 1.3 }).poly([q(-51, -9), q(-51, -5), q(1, -4), q(1, -8.5)].map((p) => p), { fill: shade(c, 0.5), alpha: 0.75 }).line([q(-50, -14), q(-50, 14)], { stroke: shade(c, 0.35), width: 1.4 }); }
}
const beside = (P, j, o) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], d = unit([b[0] - a[0], b[1] - a[1]]); return [P[j][0] - d[1] * o, P[j][1] + d[0] * o]; };
/** The same sprout with its skin taken off: rows of cells that close up at the tip, small there and longer where they have stretched. u runs back from the tip, v across. */
function sheath(g, look, P, k, px) {
  const n = P.length - 1, end = 215, at = (u, v) => { const j = clamp(n - u / 4, 1, n - 0.001), e = Math.floor(j), a = P[e - 1], b = P[Math.min(n, e + 2)], d = unit([b[0] - a[0], b[1] - a[1]]), w = GR * (1 - (1 - clamp(u / 25)) ** 2.2) ** 0.5 * v; return [lerp(P[e][0], P[e + 1][0], j - e) - d[1] * w, lerp(P[e][1], P[e + 1][1], j - e) + d[0] * w]; };
  const skin = [...range(60, (i) => at(end * (1 - i / 60) ** 2, -1.06)), ...range(61, (i) => at(end * (i / 60) ** 2, 1.06))], wall = mix(look.stem, look.root, 0.5), F = 6;
  g.with({ alpha: k }, () => {
    g.poly(skin, { fill: wall }).line(skin, { stroke: look.edge, width: 1.6 });
    for (let f = 0; f < F; f++) { const v0 = -1 + (2 * f) / F, v1 = v0 + 2 / F, vm = (v0 + v1) / 2; for (let u = 0.4 + 2.2 * hash(f, 31), q = 0; u < end - 8; q++) {
      const L = lerp(2.8, 8, smooth(u / 60)) * (0.86 + 0.28 * hash(q * 7 + f, 32)), a = u, b = u + L; u = b; const pad = 0.42, e = range(5, (i) => i / 4), wd = 0.055, ring = [...e.map((i) => at(lerp(a + pad, b - pad, i), v0 + wd)), ...e.map((i) => at(lerp(b - pad, a + pad, i), v1 - wd))], m = at((a + b) / 2, vm);
      const mid = dist(at(a, 0), at(b, 0)), hot = clamp((dist(at(a, vm), at(b, vm)) / mid - 1) * 5), gold = clamp(1 - u / 26) * clamp(0.75 - vm * 0.9), c = mix(mix(mix(look.stem, look.leaf, 0.3 + 0.2 * hash(q * 5 + f, 33)), look.coral, hot * 0.9), look.petal, gold * 0.85);
      g.poly(ring, { fill: c }).poly(ring.map((p) => add([m[0] + (p[0] - m[0]) * 0.55, m[1] + (p[1] - m[1]) * 0.5], [-0.8, -0.6], 0.3)), { fill: shade(c, 0.22), alpha: 0.6 }); if (L > 4) g.circle(at(a + L * 0.62, vm + 0.03), 0.52, { fill: shade(c, -0.35) });
    } }
  });
}
/** The signal: it crosses over just below the tip and runs down the shaded side. One bead in three stays on the lit side. */
function sent(g, look, P, k, t) {
  const n = P.length; for (let i = 0; i < 21; i++) { const u = mod(i / 21 + t * 0.07, 1), j = lerp(n - 4, n - 44, u), e = Math.floor(j), f = j - e, lit = i % 3 === 1, o = lit ? -5.4 : lerp(-4, 5.6, smooth((u - 0.02) / 0.2)) + 0.9 * spread(i, 3), a = beside(P, e, o), b = beside(P, e + 1, o), r = 1.35 * k * clamp(Math.min(u * 12, (1 - u) * 6)); if (r > 0.1) g.circle([lerp(a[0], b[0], f), lerp(a[1], b[1], f)], r, { fill: look.ink, stroke: look.edge, width: 1 }); }
}
function ghost(g, look, P, k) {
  const n = P.length, a = Math.atan2(P[n - 1][1] - P[n - 4][1], P[n - 1][0] - P[n - 4][0]) - UP, side = (o) => P.filter((_, j) => j % 2 === 0).map((_, j) => beside(P, j * 2, o)); g.line([side(-R), side(R)], { stroke: look.stem, width: 1.1, alpha: k });
  for (const s of [-1, 1]) g.with({ at: P[n - 1], rot: a + s * 0.9 * 1.3 }, () => { const L = 262, W = (u) => L * 0.19 * Math.sin(Math.PI * u ** 0.86) ** 0.8, U = range(21, (i) => i / 20); g.poly([...U.map((u) => [W(u), -u * L]), ...U.map((u) => [-W(1 - u), -(1 - u) * L])], { fill: alpha(look.stem, 0.09), stroke: look.stem, width: 1.1, alpha: k }); });
}
/** The side away from the light lies in shadow. */
function shadeSide(g, look, P, k) { const id = range(P.length - 8, (i) => i + 2); g.poly([...id.map((i) => beside(P, i, R)), ...id.reverse().map((i) => beside(P, i, 3))], { fill: look.edge, alpha: 0.1 * k }); g.poly([...id.map((i) => beside(P, i, -R * 0.96)), ...id.reverse().map((i) => beside(P, i, -R * 0.62))], { fill: look.petal, alpha: 0.3 * k }); }
/** Ten cells from each edge, taken out and stood up straight. Their lengths are the true lengths along the bend. */
function peel(g, look, P, k) {
  const n = 10, o = R * 0.95 * (5 / 6), span = (n * CELL) / 4, j0 = MID - span / 2, at = (j, q) => { const e = Math.floor(j), a = beside(P, e, q), b = beside(P, e + 1, q); return [lerp(a[0], b[0], j - e), lerp(a[1], b[1], j - e)]; }, wide = R * 0.95 / 3;
  for (const side of [-1, 1]) {
    let y = BEND[1] + 62; const X = BEND[0] + (side < 0 ? 38 : 72), mine = range(n, (i) => { const a = at(j0 + (i * CELL) / 4, side * o), b = at(j0 + ((i + 1) * CELL) / 4, side * o); return { a, b, L: dist(a, b) }; });
    mine.forEach(({ a, b, L }, i) => {
      const f = smooth(clamp(k * 1.7 - 0.7 * (side < 0 ? i / n : 1 - i / n) * 0.6 - (side < 0 ? 0 : 0.28))), c0 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], a0 = Math.atan2(b[1] - a[1], b[0] - a[0]), c1 = [X, y - L / 2], big = lerp(1, 1, f), c = [lerp(c0[0], c1[0], f), lerp(c0[1], c1[1], f) - 16 * Math.sin(f * Math.PI)], w = wide * lerp(1, 2, f); y -= L;
      if (k <= 0.001) return; const hot = clamp((L / CELL - 1) * 5), col = mix(mix(mix(look.stem, look.leaf, 0.3), look.petal, side < 0 ? 0.42 : 0), look.coral, hot * 0.95);
      g.with({ at: c, rot: lerp(a0, UP, f), alpha: clamp(f * 14) }, () => g.rect(-L / 2, -w / 2, L, w, { r: 1.6, fill: shade(col, -0.2), stroke: look.edge, width: 1 }).rect(-L / 2 + 0.9, -w / 2 + 0.9, L - 1.8, w - 1.8, { r: 1.4, fill: col }).rect(-L / 2 + 1.6, side < 0 ? -w / 2 + 1.5 : -w / 2 + 1.5, L - 3.2, w * 0.24, { r: 1, fill: shade(col, 0.28), alpha: 0.6 }).circle([L * 0.16, w * 0.12], 1.25, { fill: shade(col, -0.4) }));
    });
  }
  const f = smooth((k - 0.8) / 0.2), base = BEND[1] + 62.6; if (f > 0) g.line([[BEND[0] + 26, base], [BEND[0] + 26 + 60 * f, base]], { stroke: look.ink, width: 1.4, alpha: 0.8 });
}
function lampLight(g, look, L, k) { const c = mix(look.petal, look.ink, 0.35); g.with({ blend: "screen" }, () => g.circle(L, 1150, { fill: g.radial(L, 1150, [[0, alpha(c, 0.42 * k)], [0.25, alpha(c, 0.2 * k)], [0.6, alpha(c, 0.07 * k)], [1, alpha(c, 0)]]) })); }
/** A small lamp on a cord, its shade turned to the plant. It comes in along its own cord from off the page. */
function lamp(g, look, L, k, from, V) {
  const out = rad(from - 90), away = (1 - smooth(k)) * 900, p = add(L, [Math.cos(out), Math.sin(out)], away), c = mix(look.hull, look.root, 0.16);
  // the cord leaves the back of the lamp and turns up toward the ceiling it hangs from
  let h = out, q = add(p, [Math.cos(h), Math.sin(h)], 112); const cord = [q]; for (let i = 0; i < 90; i++) { h += (UP - h) * 0.055; q = add(q, [Math.cos(h), Math.sin(h)], 22); cord.push(q); }
  g.line(cord, { stroke: look.edge, thick: 13, join: "round" }).line(cord, { stroke: shade(look.root, -0.35), thick: 8, join: "round" });
  g.with({ at: p, rot: out + Math.PI / 2 }, () => {
    g.glow([0, 40], 190, look.petal, 0.8 * k); g.circle([0, 24], 40, { fill: mix(look.petal, look.ink, 0.6), stroke: shade(look.petal, -0.3), width: 1 });
    const sh = through([[-24, -122], [-30, -84], [-70, -34], [-98, 18]], 8), all = [...sh, ...[...sh].reverse().map(([x, y]) => [-x, y])]; g.poly(all, { fill: g.linear([-98, 0], [98, 0], [[0, shade(c, 0.1)], [0.26, shade(c, 0.42)], [0.5, c], [1, shade(c, -0.35)]]), stroke: look.edge, width: 1.5 }).ellipse([0, 18], 98, 13, { fill: mix(look.petal, look.ink, 0.45), stroke: look.edge, width: 1.3 }).rect(-25, -134, 50, 18, { r: 5, fill: look.petal, stroke: look.edge, width: 1.2 });
  });
}
