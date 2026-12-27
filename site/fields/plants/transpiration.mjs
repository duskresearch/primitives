// One thread of water, followed from the leaf it leaves by to the soil it comes from. The camera goes into a leaf, a cell wall, the stem and a root of the
// same sunflower, and ends at the foot of a redwood drawn to the same scale. 10 units are 1 mm; what is inside the leaf and the stem is drawn far larger.
import { add, along, arc, clamp, hash, lerp, mod, rad, range, smooth, spread, length } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { GOLDEN, dive, flow, holdLeaf, leaf, molecule, onLeaf, plant, plantAt, root, slice, sliceAt, soil, stem, sunlight, tropic, viewOf } from "./parts.mjs";
import { CELL, GAP, hop, person, pipes, redwood, wetCell } from "./_transpiration.mjs";

const PITCH = 14, COS = Math.cos(rad(PITCH)), FRONT = 2, CUT = 0.46, K = 0.3, TREE = 56000;
const DOWN = tropic({ from: [0, -8], heading: rad(90), target: (t) => rad(90 - 20 * Math.sin(t * 0.7)), start: 100, t: 12, rate: 92, zone: 130, sense: 0.02, calm: 0.7 }).pts, DEEP = length(DOWN);
const flat = () => space({ look: {} }, { yaw: 0, pitch: PITCH });
/** The shoot when water has climbed `rise` units above the ground. Leaves it hasn't reached hang, because it is water that holds them up. */
function shoot(rise) {
  const full = (s, i = 0) => smooth(clamp((rise - s + 60) / (430 + 30 * i))), limp = 1 - full(1450);
  const Q = plantAt({ age: 7.4, gap: 430, base: 720, thick: 1.3, from: -1.02 - FRONT * GOLDEN, lean: (s) => 46 * limp * smooth((s - 620) / 1100) });
  for (const n of Q.nodes) { const w = (n.wet = full(n.s, n.i)); n.up -= 0.85 * (1 - w); n.droop += 1.25 * (1 - w); }
  return Q;
}
const FULL = 9000, WHOLE = shoot(FULL), W0 = flat(), F0 = holdLeaf(W0, WHOLE.nodes[FRONT]), M0 = F0.map;
const vm = (() => { let v = 0.45; while (v > 0 && !onLeaf([CUT, v])) v -= 0.002; return v; })();
// the cut edge of the front leaf: its middle, its right and left end, and the spot the camera goes to
const mid = M0(CUT, 0), ends = [M0(CUT, vm), M0(CUT, -vm)], RIGHT = ends[0][0] > ends[1][0] ? 0 : 1, E = ends[RIGHT], tilt = Math.atan2(E[1] - mid[1], E[0] - mid[0]), WIDE = Math.hypot(E[0] - mid[0], E[1] - mid[1]);
const into = (o, a, k, [x, y]) => [o[0] + k * (x * Math.cos(a) - y * Math.sin(a)), o[1] + k * (x * Math.sin(a) + y * Math.cos(a))];
const HOME = into(add([lerp(mid[0], E[0], 0.5), lerp(mid[1], E[1], 0.5)], [0, 0]), tilt, 1, [0, 163 * K]), spot = (p) => into(HOME, tilt, K, p);
const S1 = spot([20, 20]), S2 = spot(add(GAP.p, GAP.n, 1.6)), S3 = spot(add(GAP.p, GAP.n, 0.1)), STEM = [0, -430 * COS], TIP = along(DOWN, 1 - 190 / DEEP).p, box = (c, x0, y0, w, h) => [c[0] + x0, c[1] + y0, w, h];
// the way the water goes in the last screen: up the root and the stem, along the stalk and the middle vein of the front leaf
const path = (Q, w, k = 3) => { const n = holdLeaf(w, Q.nodes[k]), i = Q.ss.findIndex((s) => s >= n.s); return { pts: [...[...DOWN].reverse(), ...Q.path.slice(0, i + 1).map(w.p), ...n.stalk3.map(w.p), ...range(16, (j) => n.map(((j + 1) / 16) * 0.96, 0))], stem: n.s }; };
const TOP = 2350, riseOf = (up) => lerp(-DEEP * 0.45, TOP, up), front = (s) => { const w = flat(), r = riseOf(s.up), Q = shoot(r), p = path(Q, w), L = length(p.pts), foot = length(p.pts.slice(0, DOWN.length + 1)), knee = foot + p.stem * COS, d = r <= p.stem ? foot + r * (r > 0 ? COS : 1) : lerp(knee, L, (r - p.stem) / (TOP - p.stem)); return along(p.pts, clamp(d / L, 0.002, 0.999)).p; };

const page = {
  live: true, still: 3, even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "What lifts water to the top of a plant that has no pump?",
  opening: { up: 1, cut: 0, dry: 0.15, fog: 0, open: 0, sun: 0, run: 0, air: 0, root: 0, tree: 0, thread: 1, ray: 0 },
  frame: [-1600, -2900, 3200, 3900], tall: [-1500, -2900, 3000, 3900],
  title: { set: { ray: 1, sun: 0.45, run: 1, air: 1 }, frame: [-2150, -2880, 4300, 4100], tall: [-1360, -2900, 2720, 3640], room: [0.38, 0.05, 1, 0.97] },
  beats: [
    { say: "Water leaves a plant at the top. Cut across a leaf and you find damp cells with air between them. Water drifts off them as vapor, drawn enormous here, and out through a pore.", set: { cut: 1, fog: 0.8, air: 1, sun: 0.5 }, frame: box(S1, -104, -62, 208, 140), tall: box(S1, -62, -92, 124, 170), at: "bl" },
    { say: "This is the wall of one of those cells, a mat of fibers soaked with water. As water leaves, its surface sinks between the fibers and curves. A curved surface pulls, like stretched skin.", set: { cut: 1, fog: 0.8, dry: 0.86 }, frame: box(S2, -0.3, -0.85, 2.1, 1.7), tall: box(S2, -0.6, -1, 1.4, 1.9), at: "l" },
    { say: "The pull reaches a long way, because water molecules cling to each other. When one leaves, the next is drawn up behind it, and the next behind that.", set: { cut: 1, fog: 0.8, dry: 0.86 }, frame: box(S3, -0.36, -0.27, 0.72, 0.54), tall: box(S3, -0.24, -0.33, 0.48, 0.66), at: "br" },
    { say: "So the pull runs down through the veins and into the stem, along pipes thinner than a hair. It could suck them flat, but stiff rings and coils hold them open.", set: { cut: 1, fog: 0.5, open: 1, run: 1 }, frame: box(STEM, -42, -33, 88, 66), tall: box(STEM, -33, -46, 66, 92), at: "r" },
    { say: "At the bottom, it draws new water in from the wet soil through hairs on the roots. From here to the leaf, the water is one unbroken thread.", set: { cut: 1, fog: 0.5, root: 1, run: 1 }, frame: box(TIP, -105, -80, 210, 160), tall: box(TIP, -70, -100, 140, 200), at: "l", on: "soil" },
    { say: "The sun dries a leaf, and the whole thread moves up.", size: "l", set: { sun: 0.8, run: 1, air: 1, ray: 0.75 }, frame: [-1600, -2900, 3200, 3500], tall: [-1560, -2900, 3120, 3700], at: "l" },
    { say: "The thread in the tallest trees climbs over 100 meters. A suction pump gives out at the line, 10 meters up, because only air pushes its water. In a tree, each drop hauls up the next.", set: { tree: 1, sun: 0.4, run: 1 }, frame: [TREE - 520000, -1140000, 760000, 1200000], tall: [TREE - 330000, -1140000, 600000, 1200000], at: "r" },
  ],
  play: { say: "This plant is dry. Draw the water up from the root until every leaf stands.", set: { up: 0.62, sun: 0.35 }, frame: [-1500, -2700, 3000, 3300], tall: [-1500, -2750, 3000, 3500], at: "l" },
  handles: [{ key: "up", from: 8, min: 0, max: 1, label: "How far the water has climbed", value: (s) => { const n = shoot(s.up > 0.9999 ? FULL : riseOf(s.up)).nodes; return `The water is ${s.up < 0.02 ? "still in the root" : `${Math.round(100 * s.up)} percent of the way up`}, and ${n.filter((q) => q.wet > 0.5).length} of ${n.length} leaves ${n.filter((q) => q.wet > 0.5).length === 1 ? "stands" : "stand"}`; }, at: front }],
  draw(g, s, env) { const from = Math.floor(env.pos ?? 0), h = from === 3 || from === 4 ? hop(page, env, from, 3300) : null; if (h) return g.with({ at: h.at, scale: h.scale }, () => scene(g, s, env)); const go = dive(page, env); g.with({ at: go.by }, () => scene(g, s, env)); },
  notes: {
    answer: "Water evaporating from the leaves does the lifting. As it leaves the damp cell walls, the surface left behind curves inward and pulls. Water molecules cling together, so the pull passes down an unbroken thread through the veins, stem and roots, and draws new water from the soil. The energy comes from the sun. The plant itself pumps almost nothing. This steady loss of water is called transpiration.",
    meet: [
      ["Celery in ink", "Stand a stalk in colored water and the color climbs its pipes into the leaves. A stalk without leaves takes up much less."],
      ["Shade under a tree", "Evaporating water carries heat away, so a leafy tree cools the air around it as well as blocking the sun."],
      ["Cut flowers", "Cutting a stem lets air into the pipes and breaks the thread. Trimming the end again, under water, can join it back up."],
      ["A weighed sunflower", "In the 1720s Stephen Hales sealed the soil of a potted sunflower and weighed it to find how much water its leaves gave off."],
    ],
    number: ["97%", "or more of the water a plant takes up goes back into the air. It keeps the little that is left."],
    wrong: ["Roots push water up to the leaves.", "Roots can push a little, mostly at night. By day the leaves pull, and the water in the stem is under tension, like a stretched rope."],
    about: { name: "Transpiration", wiki: "https://en.wikipedia.org/wiki/Transpiration" }, see: ["plants/stoma", "chemistry/hydrogen-bond", "water/lift-pump", "plants/leaf-veins"],
  },
};

function scene(g, s, env) {
  const { look, t } = env, V = viewOf(g), tallView = V[3] - V[1], w = space(g, { yaw: 0, pitch: PITCH });
  if (s.sun > 0 && tallView > 60) sunlight(g, look, { from: [V[0] - 0.05 * (V[2] - V[0]), V[1] - 0.1 * tallView], to: [lerp(V[0], V[2], 0.6), lerp(V[1], V[3], 0.75)], wide: tallView * 0.9, strength: s.sun, t });
  // from the seedling to the redwood is one long step back: the trees stand there all the time, and the seedling is lost at their feet
  const speck = 1 - smooth((tallView - 1.4e5) / 1.6e5), woods = tallView > 7000 && V[2] > TREE - 48500; if (woods) redwoodScene(g, look, V, t);
  if (tallView > 2600) soil(g, look, { top: 0, cell: 1, rough: 9 }); if (woods) roots(g, look, TREE); if (speck <= 0) return;
  g.with({ alpha: speck }, () => plantScene(g, s, env, V, tallView, w));
}
function plantScene(g, s, env, V, tallView, w) {
  const { look, t } = env, stony = 1 - smooth((g.px - 6) / 2.5);
  const rise = s.up > 0.9999 ? FULL : riseOf(s.up), Q = rise === FULL ? shoot(FULL) : shoot(rise), n = Q.nodes[FRONT], shown = tallView > 14;
  if (shown) {
    if (stony > 0) soil(g, look, { alpha: stony, top: 0, cell: 230, rough: 9, avoid: ([x, y], R) => (x < -300 && y > 120 && y < 1800) || DOWN.some((p) => Math.hypot(p[0] - x, p[1] - y) < R + 46) || (Math.abs(y - TIP[1]) < 110 && x > TIP[0] - 330 && x < TIP[0] - 40) });
    root(g, look, DOWN, { r: [30, 11], color: mix(look.root, look.water, 0.3), side: 18, gap: 52, reach: 620, hairs: 1, sideR: 7 });
    const climbed = clamp((DEEP + rise) / DEEP), wet = DOWN.slice(Math.floor((1 - climbed) * (DOWN.length - 1))); if (s.thread > 0 && wet.length > 2) g.line(wet, { stroke: look.edge, thick: 11, alpha: 0.45, cap: "round" }).line(wet, { stroke: look.water, thick: 8, cap: "round" }).line(wet.map((p) => add(p, [-1.8, 0])), { stroke: shade(look.water, 0.5), thick: 1.6, alpha: 0.8 });
    if (s.root > 0 && tallView < 2400) hairs(g, look, s, t);
    // ray: 0 to 1, the plant goes dark and the water in it shows
    const dark = Math.max(s.fog * 0.75, 0.66 * s.ray), style = (k) => ({ fog: Math.max(s.fog, 0.12 * s.ray), color: mix(look.leaf, look.ground, 0.62 * s.ray), gloss: 1 - 0.4 * s.ray, water: 1, wet: k.wet, old: 0.5 * (1 - k.wet) });
    plant(w, look, Q, { skip: [FRONT], leafStyle: style, tint: dark > 0 ? [look.ground, dark] : undefined });
    if (s.ray > 0) for (const k of Q.nodes) if (k.i !== FRONT && k.map) w.paint(k.stalk3[4], () => { const l = k.stalk3.map(w.p); g.line(l, { stroke: look.edge, thick: k.L * 0.017, alpha: 0.5 * s.ray, cap: "round" }).line(l, { stroke: look.water, thick: k.L * 0.011, alpha: s.ray, cap: "round" }); }, { nudge: k.out[1] > 0.1 ? k.r * 4 - 2 : -2 });
    // the thread of water in the stem, seen through its skin
    const pts = Q.path.filter((_, i) => Q.ss[i] <= rise + 1), step = 6; for (let i = 0; i < pts.length - 1; i += step) { const piece = pts.slice(i, i + step + 1).map(w.p), more = pts.slice(i, i + step + 2).map(w.p), lift = more.map((p) => add(p, [-6, 0])); w.paint(pts[i], () => g.line(piece, { stroke: look.edge, thick: 34, alpha: 0.4, cap: "butt" }).line(more, { stroke: look.water, thick: 27, cap: "butt" }).line(lift, { stroke: shade(look.water, 0.36), thick: 5, cap: "butt" }), { nudge: -160 }); }
    if (s.run > 0 && s.open < 0.4) flow(g, look, Q.path, { space: w, t, reach: clamp(rise / Q.ss.at(-1)), size: 17, gap: 190, speed: 170, color: shade(look.water, 0.45), alpha: s.run * (1 - s.open * 2.5) });
    w.done();
    if (s.run > 0) flow(g, look, [...DOWN].reverse(), { t, reach: clamp((DEEP + rise) / DEEP), size: 7, gap: 90, speed: 90, color: shade(look.water, 0.45), alpha: s.run });
    pipes(g, look, { at: STEM, wide: 35, high: 300, open: smooth(s.open), t, run: 1 });
    // the front leaf, whole or with its outer half cut away
    holdLeaf(w, n); const m = n.map, stalk = n.stalk3.map(w.p), k = s.cut > 0 ? 0.12 * s.cut : s.fog, side = (a, b, v) => range(13, (i) => m(lerp(a, b, i / 12), v)), rim = (u) => range(9, (i) => m(u, 0.52 - (i / 8) * 1.04)), part = (a, b) => [...side(a, b, 0.52), ...rim(b), ...side(a, b, -0.52).reverse(), ...rim(a).reverse()], look1 = { ...style(n), veins: 3, fog: Math.min(k, s.fog) };
    stem(g, look, stalk, { r: [n.L * 0.014, n.L * 0.0085], color: mix(mix(look.stem, look.leaf, 0.2), look.ground, Math.max(look1.fog, 0.6 * s.ray)), width: 1.1, hairs: 0.5 }); g.line(stalk.map((p) => add(p, [0, 0])), { stroke: look.water, thick: 11, alpha: 0.9 * n.wet });
    if (s.cut <= 0.001) leaf(g, look, m, look1);
    else {
      section(g, look, s, env, V, clamp(s.cut * 3));
      g.with({ clip: part(-0.3, CUT) }, () => leaf(g, look, m, look1));
      const fall = s.cut ** 1.6 * 5600; if (V[3] > m(CUT, 0)[1] + fall - 500) g.with({ at: [fall * 0.12, fall] }, () => g.with({ clip: part(CUT, 1.1) }, () => leaf(g, look, m, look1)));
      g.line([ends[1 - RIGHT], mid, E], { stroke: look.edge, width: 1.3 });
    }
    if (s.air > 0 && tallView > 1200) for (let i = 0; i < 70; i++) { const q = Q.nodes[i % Q.nodes.length]; if (!q.map) holdLeaf(w, q); const u = mod(t * (0.07 + 0.03 * hash(i, 2)) + hash(i, 3), 1), p = add(q.map(0.15 + 0.7 * hash(i, 4), 0.24 * spread(i, 5)), [120 * u + 50 * Math.sin(u * 5 + i), -520 * u]); g.circle(p, 17, { fill: look.water, stroke: look.edge, width: 0.8, alpha: s.air * smooth(Math.min(u * 5, (1 - u) * 2.5)) }); }
  } else section(g, look, s, env, V, 1);
}
/** The cut face of the front leaf. */
function section(g, look, s, env, V, grow) {
  const { t } = env, k = K, deep = 330 * K * smooth(grow);
  for (const j of [1 - RIGHT, RIGHT]) {
    const e = ends[j], right = j === RIGHT, a = Math.atan2(e[1] - mid[1], e[0] - mid[0]) + (right ? 0 : Math.PI), half = Math.hypot(e[0] - mid[0], e[1] - mid[1]) / 2, c = [(e[0] + mid[0]) / 2, (e[1] + mid[1]) / 2], X = half / k; if (deep < 1) continue; const at = into(c, a, 1, [0, 163 * k * smooth(grow)]);
    if (!right && V[2] - V[0] < 200) continue;
    g.with({ at, rot: a, scale: [k, k * smooth(grow)] }, () => {
      const out = [[-X, -164], [X - 40, -164], ...arc([X - 60, 0], 164, -Math.PI / 2, Math.PI / 2, 14).map(([x, y]) => [X - 60 + (x - X + 60) * 0.5, y]), [-X, 164]], shape = right ? out : out.map(([x, y]) => [-x, y]);
      g.poly(shape, { fill: mix(look.stem, look.root, 0.4), stroke: look.edge, width: 1.5 });
      g.with({ clip: shape }, () => slice(g, look, { open: 1, light: 0.7, reach: X }));
      if (!right) return;
      wetCell(g, look, { dry: s.dry, t });
      if (s.air > 0 && 1 / g.px > 1) { const A = sliceAt(); for (const T of [-640, 0, 640]) for (let i = 0; i < 16; i++) { const u = mod(t * (0.075 + 0.03 * hash(i, 3)) + hash(i, 4), 1), z = i % 2 ? 1 : -1, v = clamp(u / 0.45), p = u < 0.45 ? add(A.air(1 - v, z), [22 * z * (1 - v) * hash(i, 5), -26 * (1 - v) * hash(i, 9)]) : [z * 90 * ((u - 0.45) / 0.55) ** 1.3 * (0.2 + hash(i, 6)), 176 + 190 * (u - 0.45)]; molecule(g, look, "water", { at: add(p, [T, 0]), k: 0.5, rot: 6 * hash(i, 7) + t * spread(i, 8), alpha: s.air * smooth(Math.min(u * 8, (1 - u) * 4)) }); } }
    });
  }
  g.circle(add(mid, [0, deep * 0.45]), deep * 0.6, { fill: shade(look.stem, -0.1), stroke: look.edge, width: 1.4 }).circle(add(mid, [0, deep * 0.4]), deep * 0.3, { fill: shade(look.water, -0.2), stroke: look.root, thick: deep * 0.05 });
}
/** Root hairs, each one long cell reaching between the grains of soil, with a film of water on it. */
function hairs(g, look, s, t) {
  const L = DEEP - 100; for (let i = 0; i < 44; i++) {
    const q = along(DOWN, (L - i * 5.6 - 3 * hash(i, 40)) / DEEP), d = i % 2 ? 1 : -1, len = (30 + 62 * hash(i, 41) ** 1.3) * s.root * smooth((i + 1) / 11), v = [-q.dir[1] * d, q.dir[0] * d], p = range(16, (j) => { const u = j / 15; return add(add(q.p, v, 8 + len * u), q.dir, len * u * (0.13 * Math.sin(u * (4 + 4 * hash(i, 43)) + i * 1.7) + 0.4 * spread(i, 42))); }), a = Math.min(1, s.root * 2);
    g.line(p, { stroke: look.water, thick: 5.6, alpha: 0.3 * a, cap: "round" }).line(p, { stroke: look.edge, thick: 3.3, alpha: a, cap: "round" }).line(p, { stroke: look.root, thick: 2.5, alpha: a, cap: "round" }).line(p, { stroke: look.water, thick: 1, alpha: a, cap: "round" });
    flow(g, look, [...[...p].reverse(), q.p], { t: t + i, speed: 13, gap: 24, size: 1.1, color: shade(look.water, 0.5), alpha: a });
  }
}
function redwoodScene(g, look, V, t) { const near = (x, r) => x + r > V[0] && x - r < V[2]; if (!near(TREE, 2.1e5)) return; for (const [x, H, fog, seed] of [[-560000, 9.4e5, 0.9, 40], [-250000, 8.2e5, 0.84, 11], [330000, 9e5, 0.93, 70], [-420000, 1.01e6, 0.76, 23]]) if (near(TREE + x, 2.1e5)) redwood(g, look, { x: TREE + x, H, fog, seed, t }); redwood(g, look, { x: TREE, t }); const y = -100000; g.line([[TREE - 60000, y], [TREE + 190000, y]], { stroke: look.coral, width: 2.6 }); g.with({ at: [TREE + 190000, y], scale: 1000 }, () => g.label("10 m", [0, -13 * g.px], { size: 18, anchor: "end", color: look.coral, bold: true })); person(g, look, [TREE + 110000, 0]); }
/** The tree's roots, shallow and wide, as a redwood's are: they leave the foot of the trunk and run out just under the ground. */
const roots = (g, look, x) => {
  const N = 14, all = range(9, (i) => { const k = (i - 4) / 4, L = 30000 + 46000 * Math.abs(k) + 14000 * hash(i, 3), deep = 34000 * (1 - 0.62 * Math.abs(k)) + 5000 * hash(i, 4), s = Math.sign(k) || 0.12; return range(N, (j) => { const u = j / (N - 1); return [x + k * 34000 + s * L * u ** 1.5 * Math.min(1, Math.abs(k) + 0.25), -5000 + 5000 * Math.min(1, u * 5) + deep * smooth(Math.min(1, u * 1.25)) + 1500 * Math.sin(u * 9 + i) * u]; }); });
  g.with({ clip: [[x - 2e5, -60], [x + 2e5, -60], [x + 2e5, 9e4], [x - 2e5, 9e4]] }, () => { for (const [c, r, e] of [[look.edge, 1, 420], [mix(look.soil, look.coral, 0.3), 1, 0], [look.water, 0.3, 0]]) for (const l of all) { const wide = (j) => r * lerp(4300, 500, (j / (N - 1)) ** 0.7) + e, side = (z) => l.map((p, j) => { const a = l[Math.max(0, j - 1)], b = l[Math.min(N - 1, j + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (z * wide(j) * (b[1] - a[1])) / q, p[1] + (z * wide(j) * (b[0] - a[0])) / q]; }); g.poly([...side(1), ...side(-1).reverse()], { fill: c }); } });
};
void CELL;
export default page;
