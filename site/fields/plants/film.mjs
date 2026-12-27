// The Plants page: one sunflower shoot, from the bent neck of a seedling to the seeds in its own flower. The camera climbs with it, goes into its stem
// and into one leaf, tips over until it looks straight down on it, and stays there while the tip opens. The plant itself never moves from its spot.
// 10 units are 1 mm. Cells and molecules are drawn far larger than that, so they can be seen.
import { space } from "../../engine/solid.mjs";
import { TAU, add, along, arc, clamp, deg, hash, length, lerp, polar, rad, range, smooth, spread, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { GOLDEN, bud, cells, floretAt, flow, folded, head, holdLeaf, leaf, molecule, plant, plantAt, root, seed, skin, soil, stem, sunlight, tropic, viewOf } from "./parts.mjs";
import { pairs } from "./_branching.mjs";

// ---- How the shoot bends. Light comes from the left while the stem below the seed leaves grows, then from overhead. What has hardened stays bent.
const SIDE = rad(-154), UPRIGHT = -Math.PI / 2, BENT = tropic({ heading: UPRIGHT, target: (t) => (t < 4.6 || t > 9.4 ? UPRIGHT : SIDE), t: 26, rate: 100, zone: 104, start: 60, sense: 0.045, calm: 1.5 });
const lean = (s) => { const i = clamp(s / 4, 0, BENT.angles.length - 1), k = Math.min(BENT.angles.length - 2, Math.floor(i)); return deg(lerp(BENT.angles[k], BENT.angles[k + 1], i - k)) + 90; };
// ---- The shoot at any moment. a: 0 breaking out of the soil, 1 a seedling, 2 a young plant, 3 full height. Between two of them it waits until the camera has left the close-up.
const wait = (a) => { const i = Math.floor(a), f = a - i; return i === 1 ? 1 + smooth((f - 0.42) / 0.58) : i === 2 ? 2 + smooth((f - 0.6) / 0.4) : a; };
const FOOT = -64, LEVEL = 14, OVER = 46, shootAt = (a) => pairs(plantAt({ age: a < 1 ? 0.6 * smooth((a - 0.6) / 0.4) : a < 2 ? lerp(0.6, 5.6, a - 1) : lerp(5.6, 14.5, a - 2), gap: 430, base: lerp(580, 830, smooth(a)), hook: 1 - smooth((a - 0.08) / 0.8), lean: (s) => lean(s) * smooth((a - 0.2) / 0.8), at: [0, 0, FOOT], thick: 1.4, from: rad(-26) - 2 * GOLDEN, count: 21 }), rad(-116));
// The view: nearly level, higher for the leaf, and over: 1 looks straight down. It turns about the tip, so the tip stays where it is on the page.
const seenFrom = (Q, a, over) => { const pitch = lerp(LEVEL + OVER * clamp(1 - Math.abs(a - 2)), 89.9, over), H = Q.tip[2]; return { yaw: 0, pitch, at: [0, H * (Math.cos(rad(pitch)) - Math.cos(rad(LEVEL)))], x: Q.tip[0], y: -H * Math.cos(rad(LEVEL)) }; };
const flat = (o) => space({ look: {} }, o);
const DOWN = tropic({ from: [0, -FOOT * 0.97 - 6], heading: rad(90), target: (t) => rad(90 - 17 * Math.sin(t * 0.85)), start: 90, t: 30, rate: 92, zone: 130, sense: 0.02, calm: 0.7 }).pts;

// ---- Places the camera goes
const LEAF = 2, SPOT = [0.4, 0.14], Q1 = shootAt(1), Q2 = shootAt(2), Q3 = shootAt(3), W1 = flat(seenFrom(Q1, 1, 0)), W2 = flat(seenFrom(Q2, 2, 0)), TOP = seenFrom(Q3, 3, 0);
const stalk1 = Q1.path.map(W1.p), LEAF2 = holdLeaf(W2, Q2.nodes[LEAF]).map, PORE = LEAF2(...SPOT), T3 = [TOP.x, TOP.y], FLOWER = 1300;
const BEND = (() => { let b = 0, m = 0; for (let s = 200; s < 760; s += 10) { const c = Math.abs(lean(s + 40) - lean(s - 40)); if (c > m) { m = c; b = s; } } return along(stalk1, b / length(stalk1)).p; })();

const film = {
  flow: true, live: true, still: 2, cover: 0, thumb: 7, strip: [2, 4, 6, 8],
  ask: "A plant can't walk to what it needs, so it grows there.",
  opening: { a: 0, over: 0, bloom: 0, ripe: 0 },
  frame: [-300, -400, 700, 560], tall: [-200, -400, 420, 620],
  title: { set: { a: 0 }, frame: [-167, -375, 600, 392], tall: [-120, -400, 360, 500] },
  stops: [
    { stop: "Growing", say: "Light comes from one side. The shaded side of the stem grows faster, so the shoot leans toward the light.", go: 0, set: { a: 1 }, frame: [-760, -960, 1010, 1010], tall: [-650, -950, 890, 1060], at: "r" },
    { say: "These are its cells, drawn large. Both sides of the bend have the same number, but the ones in shade have stretched longer. That tips the stem over.", set: { a: 1 }, frame: [BEND[0] - 95, BEND[1] - 80, 190, 160], tall: [BEND[0] - 75, BEND[1] - 95, 150, 190], at: "l" },
    { stop: "Feeding", say: "Water climbs from the roots and runs out along the veins. There the leaf uses light to turn water and air into sugar, and sends it back to feed the rest.", go: 1, set: { a: 2 }, frame: [PORE[0] - 560, PORE[1] - 480, 1120, 960], tall: [-235, -1480, 780, 1090], at: "l" },
    { say: "Air comes in through pores too small to see. For every molecule of carbon dioxide that drifts in, hundreds of molecules of water drift out. They are drawn enormous here.", set: { a: 2 }, frame: [PORE[0] - 12, PORE[1] - 9, 24, 18], tall: [PORE[0] - 8, PORE[1] - 10, 16, 20], at: "r" },
    { stop: "Shape", say: "Every leaf has a bud at its foot. The growing tip sends down a signal that tells the buds to wait. The lowest are far enough away to start growing.", go: 2, set: { a: 3 }, frame: [T3[0] - 2800, T3[1] - 1560, 5600, -T3[1] + 2360], tall: [T3[0] - 2500, T3[1] - 1300, 5000, -T3[1] + 2100], at: "l" },
    { say: "From above you can see how the leaves share the light. After the first few pairs, each new one stands 137.5 degrees around from the last, so it falls in a gap.", set: { a: 3, over: 1 }, frame: [T3[0] - 3085, T3[1] - 3140, 6170, 5908], tall: [T3[0] - 2150, T3[1] - 2850, 4300, 5700], tallRoom: [0.02, 0.08, 0.98, 0.85], at: "l" },
    { say: "Then the tip stops making leaves and opens into hundreds of tiny flowers, packed into one head. The same turn sets the place of each, and spirals appear.", set: { a: 3, over: 1, bloom: 1 }, frame: [T3[0] - 1320, T3[1] - 1430, 2640, 2640], tall: [T3[0] - 1190, T3[1] - 1500, 2380, 3000], tallRoom: [0.02, 0.08, 0.98, 0.85], at: "r" },
    { say: "Weeks later nearly every tiny flower has left a seed like the first one. The plant never took a step, but a bird can carry its seeds somewhere new.", set: { a: 3, over: 1, bloom: 1, ripe: 1 }, frame: [T3[0] - 760, T3[1] - 330, 620, 520], tall: [T3[0] - 830, T3[1] - 330, 500, 700], tallRoom: [0.02, 0.08, 0.98, 0.85], at: "l" },
  ],
  draw(g, s, env) { scene(g, s, env); },
};
export default film;

function scene(g, s, env) {
  const { look, t } = env, V = viewOf(g), m = Math.min(V[2] - V[0], V[3] - V[1]), a = wait(s.a), Q = shootAt(a), C = seenFrom(Q, a, s.over), above = smooth(s.over * 1.6), near = smooth((a - 1.45) / 0.5) * (1 - smooth((a - 2.05) / 0.6)), quiet = smooth((a - 1.1) / 0.35) * (1 - smooth((a - 2.35) / 0.5));
  const w = space(g, C), y = (z) => w.p([0, 0, z])[1], squash = Math.cos(rad(C.pitch)) / Math.cos(rad(LEVEL)), inside = near > 0.9 && m < 130;
  // ---- light: from the left on the seedling, from above on the leaf and on the grown plant
  const early = 1 - smooth((a - 1.3) / 0.6);
  if (early > 0) sunlight(g, look, { from: [-1300, -1050], to: [380, -190], wide: 900, strength: lerp(1.25, 1.1, clamp(a)) * early, t });
  if (near > 0 && m > 260) sunlight(g, look, { from: [PORE[0] - 1300, PORE[1] - 1700], to: [PORE[0] + 300, PORE[1] + 700], wide: 2000, strength: near * smooth((m - 260) / 200), t });
  if (a > 2 && above < 1) sunlight(g, look, { from: [T3[0] - 3600, T3[1] - 3600], to: [T3[0] + 2400, -600], wide: 4600, strength: 0.8 * smooth((a - 2.2) / 0.8) * (1 - above), t });
  // ---- earth and root
  // It is a cut face, so it closes up like a shutter as the camera rises, and the shoot never leaves its root
  const earth = 1 - smooth((s.over - 0.3) / 0.4);
  if (earth > 0 && V[3] > y(0) - 60) g.with({ at: [0, y(0)], scale: [1, squash], alpha: earth }, () => {
    soil(g, look, { top: 0, avoid: ([x, y], r) => (Math.abs(x) < 70 + r && y < 900) || (a < 0.5 && x < -40 && y > 40 && y < 260) });
    const n = Math.round(lerp(lerp(100, 190, clamp(a)), DOWN.length - 1, smooth((a - 1) / 2)));
    root(g, look, DOWN.slice(0, n), { r: [Q.radii[0], 11], side: 60, gap: 44, reach: lerp(260, 1500, smooth((a - 1) / 2)), hairs: 1 - smooth((a - 0.3) / 0.6), sideR: lerp(6.5, 20, smooth((a - 1) / 2)) });
    if (s.over > 0) { const B = viewOf(g), low = lerp(2600, 1000, smooth(s.over * 2.5)); g.rect(B[0], low - 800, B[2] - B[0], Math.max(900, B[3] - low + 900), { fill: g.linear([0, low - 800], [0, low], [[0, alpha(look.ground, 0)], [1, look.ground]]), alpha: smooth(s.over / 0.14) }); }
  });
  if (a >= 1 && !inside && s.over < 0.3) coat(g, look, w, Q, a);
  // ---- the shoot
  const old = smooth((a - 1.3) / 0.9), sunk = (c) => mix(c, look.ground, 0.62 * above), foot = s.over < 0.8 ? g.linear([0, y(FOOT)], [0, y(lerp(260, 130, old))], [[0, look.root], [0.3, mix(look.root, look.coral, 0.36 * (1 - old))], [0.62, mix(look.stem, look.coral, 0.26 * (1 - old))], [1, look.stem]].map(([k, c]) => [k, sunk(c)])) : undefined;
  const open = smooth((a - 0.35) / 0.65), waking = smooth((a - 2.3) / 0.7) * (1 - above), fogOf = (n) => clamp(0.62 * smooth((Q.tip[2] - n.at[2]) / (Q.tip[2] * 1.02)) + 0.66 * smooth(s.bloom) + 0.1 * s.ripe), under = s.bloom > 0 ? Q.nodes.filter((n) => fogOf(n) > 0.97 || (s.bloom > 0.4 && (n.L + n.stalk) * Math.cos(n.up) < 900)).map((n) => n.i) : [];
  if (waking > 0) branches(w, look, Q, waking);
  if (inside) leaf(g, look, holdLeaf(w, Q.nodes[LEAF]).map, { water: 1, wet: 0.8, fog: 0.62 * smooth((330 - m) / 200) });
  else plant(w, look, Q, {
    foot, fog: 0.62 * above, tip: s.bloom > 0.3 ? 0 : a < 2 ? 1.25 : lerp(1.25, 2.4, a - 2) + 2.2 * above, hairs: a < 0.5 ? 0.8 : 1, skip: under,
    water: near > 0 ? smooth((a - 1.5) / 0.5) : 0, leafStyle: quiet > 0 ? (n) => (n.i === LEAF ? { wet: 0.8, fog: near * 0.62 * smooth((330 - m) / 200) } : { fog: 0.78 * quiet, water: 0, veins: 2 }) : s.bloom > 0 ? (n) => ({ veins: s.bloom > 0.8 ? 2 : 3, fog: fogOf(n) }) : undefined,
    seedLeaves: { open: 76 * open, L: seedLeafLong(a), green: smooth((a - 0.2) / 0.7), az: 0.2, face: 38 * open * early, deep: 13, alpha: smooth((a - 0.2) / 0.14) * (1 - smooth((a - 2.3) / 0.4)) },
  });
  if (waking > 0) for (const n of Q.nodes) if (n.i > 1 && n.age > 1.5) { const h = holdLeaf(w, n), r = Math.min(n.r * 0.95, 60) * smooth((n.age - 1.5) / 3) * 1.9 * waking; w.paint(n.at, () => bud(g, look, h.axil, r, { rot: -Math.PI / 2 + Math.sign(h.out[0]) * 0.45, awake: clamp(3.6 - n.i) }), { nudge: -n.r * 3 }); }
  if (waking > 0) signal(g, look, Q, w, t, waking);
  w.done();
  if (a < 1) coat(g, look, w, Q, a);
  if (a > 0.7 && a <= 1.6 && m < 300) bend(g, look, Q, w, smooth((300 - m) / 105));
  // ---- water out along the veins, sugar back
  if (near > 0 && m > 620 && !env.tall && !env.thumb) g.rect(V[0], V[1], (V[2] - V[0]) * 0.4, V[3] - V[1], { fill: g.linear([V[0], 0], [V[0] + (V[2] - V[0]) * 0.4, 0], [[0, look.ground], [0.6, alpha(look.ground, 0.95)], [0.78, alpha(look.ground, 0.8)], [0.87, alpha(look.ground, 0.16)], [1, alpha(look.ground, 0)]]), alpha: near * smooth((m - 620) / 160) });
  if (near > 0) juice(g, look, Q.nodes[LEAF], Q, w, t, near, m);
  if (m < 280 && near > 0) pore(g, look, env, t, V, m);
  // ---- the turn, then the flower
  if (s.over > 0.6 && s.bloom < 0.6) turnMarks(g, look, Q, w, smooth((s.over - 0.75) / 0.25) * (1 - smooth(s.bloom / 0.3)));
  if (s.bloom > 0.02) {
    if (!env.tall && !env.thumb && s.bloom > 0.34 && s.ripe < 0.33) g.rect((V[0] + V[2]) / 2, V[1], (V[2] - V[0]) / 2, V[3] - V[1], { fill: g.linear([V[0], 0], [V[2], 0], [[0.5, alpha(look.ground, 0)], [0.68, alpha(look.ground, 0.9)], [1, look.ground]]), alpha: smooth(s.bloom * 1.5 - 0.5) * (1 - smooth(s.ripe * 3)) });
    bloom(g, look, s, C, t);
  }
}

const seedLeafLong = (a) => (a < 1 ? lerp(140, 350, smooth(a)) : lerp(350, 430, clamp(a - 1)));
/** The seed coat rides up on the folded seed leaves, slides off as they part, and lies on the ground. */
function coat(g, look, w, Q, a) {
  const n = w.p(Q.neck.at), e = w.p([0, 1, 2].map((i) => Q.neck.at[i] + Q.neck.dir[i] * 74)), d = unit([e[0] - n[0], e[1] - n[1]]), turned = Math.atan2(d[1], d[0]) + Math.PI / 2, K = 1.12, L = seedLeafLong(a), far = L - 44, loose = smooth(a / 0.42), f = clamp((a - 0.42) / 0.36);
  const on = add(n, d, far), lie = w.p([150, 0, 27]); if (f >= 1) g.shadow([lie[0], lie[1] + 24], 84, 14, 0.5);
  seed(g, look, { at: [lerp(on[0], lie[0], f), lerp(on[1], lie[1], f * f)], rot: lerp(turned, 1.72, smooth(f)), k: K, gape: lerp(0.62, 0.9, loose) * (1 - 0.5 * f), empty: true, inside: a < 0.4 ? () => folded(g, look, { at: [0, far / K], L: L / K, fat: 52, neck: 42, green: smooth(a / 0.4), part: loose * 0.35, alpha: 1 - smooth((a - 0.26) / 0.12) }) : undefined });
}
/** Inside the bend: the same cells on both sides, stretched by the true curve of the stem. */
function bend(g, look, Q, w, k) {
  const pts = Q.path.map(w.p), r = Q.radii[10];
  stem(g, look, pts.slice(8, -4), { r, color: shade(mix(look.stem, look.leaf, 0.3), -0.1), alpha: k }); cells(g, look, pts, { r: r * 0.93, files: 6, size: 13, from: 90, to: length(pts) - 60, alpha: k, grains: 3 });
}
/** Blue beads go up the stem and out along the middle vein. Gold ones, the sugar, come back. */
function juice(g, look, n, Q, w, t, k, m) {
  if (m < 620) return; const a = k * smooth((m - 620) / 160);
  const up = Q.path.filter((_, i) => Q.ss[i] <= n.s + 1 && Q.ss[i] > 500).map(w.p), stalk = n.stalk3.map(w.p), main = (v) => range(20, (i) => n.map((i / 19) * 0.94, v));
  flow(g, look, [...up, ...stalk, ...main(0.008)], { t, speed: 150, gap: 105, size: 12, color: look.water, alpha: a });
  flow(g, look, [...up, ...stalk, ...main(-0.03)], { t, speed: 80, gap: 170, size: 11, color: look.petal, alpha: a, back: true });
}
/** One pore of the leaf. Molecules are drawn thousands of times too large so they can be told apart. */
function pore(g, look, env, t, V, m) {
  skin(g, look, { at: PORE, k: 0.088, reach: 2700, open: 0.92 + 0.08 * Math.sin(t * 0.5), lit: 0.42, alpha: smooth((280 - m) / 110) });
  if (m < 100) g.with({ alpha: smooth((100 - m) / 50) }, () => {
    if (!env.tall) g.rect(V[0], V[1], V[2] - V[0], V[3] - V[1], { fill: g.linear([V[0], 0], [V[2], 0], [[0, alpha(look.ground, 0)], [0.5, alpha(look.ground, 0)], [0.7, alpha(look.ground, 0.95)], [1, look.ground]]) });
    for (let i = 0; i < 15; i++) { // out of the dark, toward us and away
      const u = (((t * 0.11 + hash(i, 1)) % 1) + 1) % 1, dir = (i / 15) * TAU + 0.5 * spread(i, 2), q = polar(0.3 + 9.4 * u ** 1.25, dir + 0.5 * u, PORE); molecule(g, look, "water", { at: q, k: 0.013 + 0.026 * u, rot: t * 0.5 * spread(i, 3) + i, alpha: smooth(u / 0.12) * smooth((1 - u) / 0.25) });
    }
    for (let i = 0; i < 3; i++) { const u = (((t * 0.085 + i / 3 + 0.12) % 1) + 1) % 1, dir = 2.5 + i * 1.9, q = polar(9 * (1 - u) ** 1.2, dir - 0.7 * u, PORE); molecule(g, look, "carbon", { at: q, k: 0.036 - 0.02 * u, rot: dir + t * 0.4, alpha: smooth(u / 0.2) * smooth((1 - u) / 0.1) }); }
  });
}
/** The signal runs down the stem from the growing tip and thins out on the way. */
function signal(g, look, Q, w, t, k) {
  const line = Q.path.filter((_, i) => Q.ss[i] > 900).reverse(); if (line.length < 4) return;
  w.paint(Q.tip, () => g.glow(w.p(Q.tip), 700, look.coral, 0.5 * k), { layer: 1 }); flow(g, look, line, { space: w, t, speed: 620, gap: 300, size: 48, color: look.ink, reach: 0.8, taper: 0.55, alpha: k });
}
/** The two lowest buds are far from the tip, so they have begun: each is a whole small shoot, following the same program. */
function branches(w, look, Q, k) {
  for (const i of [0, 1]) { const n = Q.nodes[i]; if (!n) continue; const x = Math.cos(n.az) > 0 ? 1 : -1, B = plantAt({ age: lerp(1, 5.2, k), base: (i ? 330 : 270) * k + 20, leafMax: 1150, gap: 340, lean: (s) => x * lerp(58, 16, smooth(s / 1000)), at: [n.at[0] + x * n.r * 0.3, n.r * 1.8, n.at[2] + 40], thick: 1.1, from: 0.6 + i * 2 }); plant(w, look, B, { hairs: 0, tint: [look.coral, 0.12] }); }
}
/** From leaf to leaf: always the same turn. */
function turnMarks(g, look, Q, w, k) {
  if (k <= 0) return; const c = w.p(Q.tip), big = Q.nodes.filter((n) => n.L > 700 && n.age < 9.2 && n.age > 4).slice(-4), r = 760;
  big.forEach((n, j) => { const p = n.map(0.42, 0); g.label(String(j + 1), p, { size: 26, serif: true, color: look.ink, alpha: k, halo: shade(look.leaf, -0.35) }); });
  if (big.length > 1) { const [p] = big.slice(-2), a0 = -p.az, a1 = a0 - GOLDEN; const at = lerp(a0, a1, k), end = polar(r, at + 0.12, c), out = polar(1, at), on = polar(1, at - Math.PI / 2);
    g.poly([c, ...arc(c, r, a0, at, 40)], { fill: look.petal, alpha: 0.24 * k }).line([[c, polar(r * 1.1, a0, c)], [c, polar(r * 1.1, at, c)]], { stroke: look.petal, width: 1.6, alpha: k }).line(arc(c, r, a0, at + 0.1, 40), { stroke: look.petal, width: 3.2, alpha: k });
    g.poly([add(end, on, 105), add(end, out, 52), add(end, out, -52)], { fill: look.petal, alpha: k }); if (r > 56 * g.px) g.label("137.5°", polar(r * 0.76, (a0 + a1) / 2, c), { size: 21, serif: true, color: look.petal, alpha: smooth(k * 2 - 1), halo: shade(mix(look.ground, look.petal, 0.12), -0.3) }); }
}
/** The tip becomes a flower, seen from straight above, on the same center and by the same turn. */
const FALL = range(80, (i) => 529 + i).reduce((b, i) => (length([floretAt(i, 610, 1), [-0.9, 0.12]]) < length([floretAt(b, 610, 1), [-0.9, 0.12]]) ? i : b));
function bloom(g, look, s, C, t) {
  const b = s.bloom, r = FLOWER * (0.12 + 0.88 * smooth(b * 1.15)), at = [C.x, C.y];
  g.shadow([at[0] + 90, at[1] + 130], r * 1.25, r * 1.25, 0.75 * smooth(b * 2));
  const H = head(g, look, { at, r, bloom: b, ripe: s.ripe, wilt: smooth(s.ripe * 1.3), sink: 0.8 * smooth(s.ripe * 1.4), gone: s.ripe > 0.7 ? [FALL] : [], rot: 0 });
  if (s.ripe > 0.7) { const u = smooth((s.ripe - 0.7) / 0.3), p = H.spot(FALL), q = add(p, [-186, -22], u), a = Math.atan2(p[1] - at[1], p[0] - at[0]); // it starts exactly as it lay, end on, then tips over to show its length
    g.shadow(add(q, [46, 52], u), 96 * u + 1, 84 * u + 1, 0.55 * u); g.with({ at: q, rot: lerp(a - 1.5 * Math.PI, 0.42, u) + 0.04 * u * Math.sin(t), scale: [1, lerp(0.67, 1, u)] }, () => seed(g, look, { k: lerp(H.cell * 0.0138, 1.42, u) })); }
}
