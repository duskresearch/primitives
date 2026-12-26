// A limestone lintel on two columns, with ten tons on its middle. Units: 100 to a meter, forces in kilonewtons, stress in kilopascals.
// The bend is that of a beam resting freely on the inner edges of the two capitals. It carries the weight and itself.
import { add, clamp, hash, lerp, phase, range, solve, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { block, column, earth, force, near, page, person, stone, wall, weight, yard } from "./parts.mjs";

const TONS = 10, P = TONS * 9.81, H = 0.6, B = 1.08, OWN = 25.5 * B * H, E = 2e7, I = (B * H ** 3) / 12, S = (B * H * H) / 6;
const BREAKS = 2000, SHOW = 500, TOP = 600, STEP = 260, COLS = 6, FAR = 2100;   // a soft limestone tears at about 2 megapascals. The sag is drawn 500 times too big
const moment = (x, G) => (P * Math.min(x, G - x)) / 2 + (OWN * x * (G - x)) / 2;
const sag = (x, G) => { const q = Math.min(x, G - x); return (P * q * (3 * G * G - 4 * q * q)) / (48 * E * I) + (OWN * x * (G ** 3 - 2 * G * x * x + x ** 3)) / (24 * E * I); };
const tilt = (x, G) => { const q = Math.min(x, G - x), k = x < G / 2 ? 1 : -1; return (k * P * (G * G - 4 * q * q)) / (16 * E * I) + (OWN * (G ** 3 - 6 * G * x * x + 4 * x ** 3)) / (24 * E * I); };
const LIMIT = solve((G) => moment(G / 2, G) / S - BREAKS, 1, 9);    // the gap, in meters, at which the underside tears
const ABOVE = 2.6 * 1.65 * B * STEP / 100;                            // tons of stone over each gap of the temple, without the roof
const A = 58, C = 84, gapOf = (L) => (L - A - C) / 100;              // inner edges of the capitals, measured from the middle of each column
const JAG = [0, -5, 3, -3, 6, 1, 7, -2, 4, 0], half = H * 50;
/** What the grip has done, for somebody who can't see the drawing. */
const told = (G) => (G > LIMIT ? `The gap is ${G.toFixed(1)} meters, and the stone has torn in two` : `The gap is ${G.toFixed(1)} meters. The stone holds, at ${Math.round((moment(G / 2, G) / S / BREAKS) * 100)} percent of the pull it can take`);

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "Why do Greek temples need so many columns?",
  live: true, still: 0.6,
  opening: { L: 442, temple: 0, load: 1, sag: 1, tint: 1, push: 0, rule: 0, flaws: 0, size: 0, who: 200 },
  frame: [-190, -800, 830, 840], tall: [-120, -800, 660, 900],
  title: { set: { L: STEP, temple: 1, load: 0, sag: 0, tint: 0, who: 392 }, frame: [-98, -830, 640, 866], tall: [-130, -850, 560, 900], room: [0.53, 0, 1.03, 1], tallRoom: [0.06, 0.08, 1, 0.66] },
  beats: [
    { say: "Take two columns and lay one stone across the gap. That stone is called a lintel.", at: "r", set: { load: 0, sag: 0, tint: 0 } },
    { say: "Put ten tons on the middle. There is nothing under it, so the lintel has to carry the weight sideways. Half goes down each column.", at: "r", set: { push: 1, tint: 0, sag: 0 } },
    { say: "To do that, the stone bends. Here the bend is drawn 500 times too big. The real one is a fraction of a millimeter.", at: "l", set: { tint: 0, rule: 1 }, frame: [-80, -790, 590, 360], tall: [-20, -800, 460, 420] },
    { say: "The ruled lines lean together along the top and fan apart along the underside. The top is squeezed, shown in red. The underside is stretched, shown in blue.", at: "bl", set: { rule: 1 }, frame: [90, -676, 236, 118], tall: [138, -802, 140, 226] },
    { say: "Move the columns apart and the bend gets deeper. The underside is stretched harder.", at: "r", set: { L: 536, rule: 0.4, size: 1, who: 230 }, frame: [-190, -800, 830, 840], tall: [-120, -800, 780, 900] },
    { say: "Stone is full of tiny cracks. Squeeze it and they close. Stretch it and they open. Stone can take about ten times more push than pull.", at: "br", set: { L: 536, flaws: 1, who: 900 }, frame: [200, -642, 110, 72], tall: [208, -692, 76, 122] },
    { say: "Four meters apart, and the stone tears in two.", size: "l", at: "bl", set: { L: 566, who: 900 }, frame: [34, -712, 343, 214], room: [0, 0, 1, 1], tall: [160, -770, 220, 340] },
    { say: "A short gap hardly stretches the stone, so it holds. The shorter the gaps, the more columns it takes to cross a temple.", at: "tl", set: { L: STEP, temple: 1, push: 1, load: 0, sag: 0, tint: 0, who: 392 }, frame: [-200, -1130, 1800, 1230], tall: [-190, -1330, 930, 1500], room: [0.12, 0.2, 1, 1] },
  ],
  play: { say: "Drag the right column and find the widest gap this stone can bear.", at: "r", set: { L: 400, temple: 0, push: 0, load: 1, sag: 1, tint: 1, rule: 0.5, size: 1, who: 900 }, frame: [-190, -800, 880, 840], tall: [-120, -800, 780, 900] },
  handles: [{ key: "L", min: 300, max: 600, label: "Distance between the two columns, in centimeters", from: 9, value: (s) => told(gapOf(s.L)), at: (s) => [s.L, -400] }],
  draw(g, s, env) {
    const { look, t } = env, up = s.temple; s = { ...s, L: lerp(s.L, STEP, phase(up, 0, 0.36)) }; const G = gapOf(s.L), broken = clamp((G - LIMIT) / 0.32) * s.load, mid = (A + s.L - C) / 2, see = (...b) => near(env, ...b);
    const cols = range(COLS, (i) => (i < 2 ? i * s.L : i * STEP));
    // ---- the ground and three steps
    if (see(-3000, 60, 4000, 900)) earth(g, look, [[-3000, 92], [-500, 90], [1900, 90], [4000, 94]], 420);
    // the temple is let down from above, piece by piece: columns, lintels, the band over them, the gable
    const high = (a) => FAR * (1 - phase(up, a, a + 0.3)), crane = (a, fn) => { const h = high(a); if (h < FAR - 1) g.with({ at: [0, -h] }, fn); };
    { const w = yard(g); for (const k of [2, 1, 0]) wall(w, look, { foot: [-120 - k * 34, STEP * (COLS - 1) + 96 + k * 34], z: [-30 * (k + 1), -30 * k], y: [-36 - k * 34, 560], course: 30, long: 130, seed: 4 + k, depth: 1e5 - k }); w.done(); g.line(range(12, (i) => [page([-90 + i * 130, -36, 0]), page([-90 + i * 130, 560, 0])]), { stroke: shade(look.stone, -0.45), width: 0.8, alpha: 0.45 }); }
    // ---- the columns
    for (const i of range(COLS)) { const h = high(0.06 + i * 0.03); if (h < FAR - 1 && see(i * STEP, -700 - h, i * STEP + 260, 20 - h)) g.with({ at: [0, -h] }, () => { const w = yard(g); column(w, look, { at: [i * STEP - 13, 440, 0], h: TOP, drums: 5, color: mix(look.stone, look.ground, 0.62), seed: 20 + i }); w.done(); }); }
    if (see(s.who - 60, -200, s.who + 60, 20)) person(g, look, [s.who, 2], { face: s.who < 390 ? 1 : -1, step: ((s.who / 108) % 1 + 1) % 1 });
    const put = (i) => { const w = yard(g); column(w, look, { at: [cols[i] - 13, 54, 0], h: TOP, drums: 5, seed: i * 3 }); w.done(); };
    for (const i of range(COLS)) { const h = i < 2 ? 0 : high(0.16 + i * 0.03); if (!see(cols[i] - 100, -TOP - 10 - h, cols[i] + 130, 20)) continue; g.shadow([cols[i] + 22, 1], 92, 13, 0.4 * phase(h, 500, 0)); if (h < FAR - 1) g.with({ at: [0, -h] }, () => put(i)); }
    const share = lerp(TONS / 2, ABOVE, up); if (s.push > 0) for (const i of range(up > 0.01 ? COLS : 2)) force(g, look, [[cols[i], -TOP], [cols[i], 0]], { tons: share, to: phase(s.push, 0.6, 1) * (i < 2 ? 1 : phase(up, 0.62 + i * 0.03, 0.85 + i * 0.03)), t });
    // ---- the lintel
    const piece = lintel(g, look, s, { G, broken, mid });
    if (up > 0) temple(g, look, crane);
    if (s.size > 0) g.dim([A + 3, -TOP + 66], [s.L - C - 3, -TOP + 66], `${G.toFixed(1)} m`, { alpha: s.size, stroke: look.edge, size: 15 });
    // ---- the weight
    if (s.load > 0.2) { const drop = lerp(560, FAR, phase(up, 0, 0.3)) * phase(s.load, 0.8, 0.2), w = yard(g); weight(w, look, { at: [mid, 62, piece.rest + drop], tons: TONS, shadow: drop > 4 ? 0 : 1 }); w.done(); }
  },
  notes: {
    answer: "Because stone is strong when it is squeezed and weak when it is stretched. A beam across two columns bends, and bending stretches its underside. The wider the gap, the harder the pull, until the stone cracks from below. Greek builders kept every gap short, so they needed many columns.",
    meet: [
      ["Karnak, Egypt", "The Great Hypostyle Hall held up its stone roof on 134 columns. Walking through it is like walking through a forest."],
      ["Stonehenge", "Its tallest stones stand in pairs, each pair with one lintel across the top."],
      ["Above a doorway", "Most doorways in a brick wall have a lintel over them, often hidden behind plaster. Today it is usually steel, or concrete with steel inside."],
      ["A long bookshelf", "It sags for the same reason. Wood can take a pull, so it bends a long way before it breaks."],
    ],
    number: ["4×", "Double the gap, and the stretch that a stone beam's own weight puts on its underside is four times as great."],
    wrong: ["A stone beam breaks because the weight crushes it.", "It is pulled apart. The crack starts at the underside, where the bend stretches the stone, and runs upward."],
    about: { name: "Post and lintel", wiki: "https://en.wikipedia.org/wiki/Post_and_lintel" }, see: ["architecture/i-beam", "architecture/arch", "architecture/corbelling"],
  },
};

/** The lintel between the first two columns: bent by its load, tinted by stress, and in two pieces once it has torn. Returns where the weight rests. */
function lintel(g, look, s, { G, broken, mid }) {
  const open = phase(broken, 0.12, 1), whole = s.sag * (1 - phase(broken, 0.05, 0.5)), a = A, b = s.L - C, W = b - a, end = [-75, s.L + lerp(62, 0, phase(s.temple, 0.1, 0.4))], dip = open * 34, lean = dip / (W / 2);
  // middle line of the beam, and how much it leans, at a page x
  const at = (x) => {
    const q = clamp((x - a) / W) * G, k = SHOW * whole, out = x < a ? x - a : x > b ? x - b : 0, slope = (SHOW * whole * tilt(q, G)) + (x < mid ? lean : -lean);
    return { z: TOP + half - (k * sag(q, G) * 100 + (x < mid ? Math.max(0, x - a) : Math.max(0, b - x)) * lean) - out * slope, slope };
  };
  const pt = (x, u, side = 0) => { const p = at(x + side * 0.01), n = p.slope; return [x + n * u * half + side * lean * half, p.z + u * half]; };       // u: -1 underside, 1 top
  const stress = (x) => (x <= a || x >= b ? 0 : moment(((x - a) / W) * G, G) / S / BREAKS) * s.tint * s.load * (1 - phase(broken, 0, 0.35)), nick = (j) => JAG[j] * phase(broken, 0, 0.2);
  // the face is divided into blocks 18 cm wide, so that each one can be seen to change
  const M = 9, w = yard(g), halves = broken > 0 ? [[end[0], mid, -1], [mid, end[1], 1]] : [[end[0], end[1], 0]], rules = range(41, (i) => mid + (i - 20) * 18), xs = (h) => [h[0], ...rules.filter((x) => x > h[0] + 1 && x < h[1] - 1), h[1]], jag = (h, i, j) => (h[2] < 0 && i === xs(h).length - 1 ? nick(j) : h[2] > 0 && i === 0 ? nick(j) : 0);
  for (const h of halves) { const X = xs(h), N = X.length - 1, cut = range(M + 1, (j) => j), right = cut.map((j) => add(pt(X[N], (j / M) * 2 - 1, h[2]), [jag(h, N, j), 0])), left = cut.map((j) => add(pt(X[0], (j / M) * 2 - 1, h[2]), [jag(h, 0, j), 0])).reverse(); stone(w, look, { shape: [...X.slice(1, N).map((x) => pt(x, -1, h[2])), ...right, ...X.slice(1, N).reverse().map((x) => pt(x, 1, h[2])), ...left], y: [0, 108], plain: true, tint: false, depth: h[2] }); }
  w.done();
  const base = shade(look.stone, -0.02);
  for (const h of halves) {
    const X = xs(h), N = X.length - 1, P2 = (i, j) => { const p = add(pt(X[i], (j / M) * 2 - 1, h[2]), [jag(h, i, j), 0]); return [p[0], -p[1]]; };
    for (let i = 0; i < N; i++) { const q = stress((X[i] + X[i + 1]) / 2); for (let j = 0; j < M; j++) { const u = ((j + 0.5) / M) * 2 - 1, c = mix(base, u > 0 ? look.load : look.pull, clamp(Math.abs(u) * q * 1.05)); g.poly([P2(i, j), P2(i + 1, j), P2(i + 1, j + 1), P2(i, j + 1)], { fill: c, stroke: c, width: 0.7 }); } }
    // chisel marks, and lines ruled across the face that show how it bends
    const pecks = range(150, (i) => { const x = lerp(h[0] + 8, h[1] - 8, hash(i, 2)), p = pt(x, spread(i, 3) * 0.9, h[2]), l = 0.6 + 1.8 * hash(i, 4); return [[p[0], -p[1]], [p[0] + l * 0.6, -p[1] - l]]; });
    g.line(pecks.filter((_, i) => i % 3), { stroke: shade(look.stone, -0.5), width: 1, alpha: 0.4 }).line(pecks.filter((_, i) => i % 3 === 0), { stroke: look.linen, width: 1.3, alpha: 0.8 });
    if (s.rule > 0) g.line(X.slice(1, -1).map((x) => [-1, 1].map((u) => { const p = pt(x, u, h[2]); return [p[0], -p[1]]; })), { stroke: look.edge, width: 1.1, alpha: s.rule * 0.6 });
    if (s.flaws > 0) for (const i of range(26 * 7)) {
      const c0 = i % 26, x = mid + (c0 - 12.5 + spread(i, 21) * 0.42) * 10, u = clamp((Math.floor(i / 26) - 3 + spread(i, 22) * 0.45) / 3.4, -0.86, 0.86); if (x < h[0] || x > h[1] || hash(i, 25) < 0.22) continue;
      const c = pt(x, u, h[2]), l = 1.6 + 3 * hash(i, 23) ** 1.5, k = Math.max(0, -u) * stress(x) * 0.62, n = 6, side = (d) => range(n + 1, (j) => { const v = (j / n) * 2 - 1; return [c[0] + spread(i * 9 + j, 24) * 0.55 * (1 - v * v) + v * spread(i, 26) * 0.8 + d * k * (1 - v * v) ** 0.7, -c[1] + v * l]; });
      g.poly([...side(1), ...side(-1).reverse()], { fill: look.edge, stroke: look.edge, width: 1, alpha: s.flaws * 0.85 });
    }
    const rim = [...range(N + 1, (i) => P2(i, 0)), ...range(M + 1, (j) => P2(N, j)), ...range(N + 1, (i) => P2(N - i, M)), ...range(M + 1, (j) => P2(0, M - j))]; g.poly(rim, { stroke: look.edge, width: 1.2 });
  }
  // crumbs under the tear
  if (broken > 0.1) for (const i of range(9)) { const r = 1.5 + 4 * hash(i, 7), p = [mid + spread(i, 8) * 16, -TOP + dip + 6 + hash(i, 9) * 150 * broken]; g.poly(range(5, (k) => [p[0] + r * Math.cos(k * 1.26 + i) * (0.7 + 0.5 * hash(k, i)), p[1] + r * Math.sin(k * 1.26 + i)]), { fill: shade(look.stone, -0.08), stroke: look.edge, width: 0.9 }); }
  return { rest: lerp(pt(mid, 1)[1], pt(mid - 55, 1, broken > 0 ? -1 : 0)[1], phase(broken, 0, 0.6)) };
}
/** Everything else that makes it a temple: the other lintels, the frieze, the cornice and the gable. */
function temple(g, look, crane) {
  const x0 = -75, x1 = STEP * (COLS - 1) + 49, z = TOP + H * 100, slate = look.slate, D = 500, n = (COLS - 1) * 2 + 1, spot = (i) => lerp(x0 + 24, x1 - 24, i / (n - 1));
  crane(0.5, () => { const w = yard(g); w.box({ at: [x1 - 54, 108 + (D - 108) / 2, TOP], size: [108, D - 108, H * 100], color: shade(look.stone, -0.04), depth: 9.5 }); w.done(); });
  for (const i of range(COLS - 2, (k) => k + 1)) crane(0.36 + i * 0.035, () => { const w = yard(g); block(w, look, { at: [(i + 0.5) * STEP + (i === COLS - 2 ? 24 : 0), 0, TOP], size: [STEP + (i === COLS - 2 ? 49 : 0), 108, H * 100], seed: 30 + i, depth: 9 }); w.done(); });
  crane(0.6, () => {
  const w = yard(g); w.box({ at: [(x0 + x1) / 2, D / 2, z], size: [x1 - x0 + 10, D + 10, 9], color: look.stone, depth: 8 });
  block(w, look, { at: [(x0 + x1) / 2, 4, z + 9], size: [x1 - x0, D - 4, 72], color: shade(look.stone, -0.06), plain: true, tint: false, depth: 7 });
  for (const i of range(n)) { const x = spot(i); w.extrude({ shape: [[-24, 0], [24, 0], [24, -72], [-24, -72]].map(([a, b]) => [x + a, b - z - 9]), at: [0, -4, 0], h: 8, axis: "y", color: slate, depth: 6 }); }
  w.done(); const cuts = []; for (const i of range(n)) { const x = spot(i) - 1; for (const d of [-8, 8]) cuts.push([[x + d, -z - 12], [x + d, -z - 74]]); } g.line(cuts, { stroke: shade(slate, -0.5), thick: 3.4, cap: "butt" });
  });
  crane(0.7, () => {
  const w = yard(g); w.box({ at: [(x0 + x1) / 2, D / 2, z + 81], size: [x1 - x0 + 56, D + 80, 24], color: look.stone, depth: 5 });
  // the gable
  const a = [x0 - 28, z + 105], b = [x1 + 28, z + 105], top = [(a[0] + b[0]) / 2, z + 105 + 245], inn = [[a[0] + 120, a[1]], [b[0] - 120, b[1]], [top[0], top[1] - 38]];
  stone(w, look, { shape: [a, b, top], y: [-40, D + 40], plain: true, tint: false, depth: 4 }); w.done();
  const roof = (q, y) => page([lerp(top[0], b[0], q), y, lerp(top[1], b[1], q)]); g.line([...range(9, (i) => [roof((i + 1) / 10, -40), roof((i + 1) / 10, D + 40)]), ...range(130, (i) => { const j = i % 10, y = -40 + ((Math.floor(i / 10) + (j % 2 ? 0.5 : 0)) / 13) * (D + 80); return [roof(j / 10, y), roof((j + 1) / 10, y)]; })], { stroke: shade(look.stone, -0.45), width: 0.8, alpha: 0.5 });
  g.poly(inn.map(([x, q]) => [x - 7, -q + 4]), { fill: shade(look.stone, -0.16), stroke: look.edge, width: 1 });
  });
}
