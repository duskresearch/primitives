import { add, along, clamp, dist, hash, length, lerp, mod, phase, rad, range, smooth, spread, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { root, seed, soil, stem, sunlight, tropic } from "./parts.mjs";
import { pair } from "./_seedling.mjs";

// One sunflower seed, followed for about ten days. 10 units are 1 mm. The surface of the soil is y = 0 and the seed lies `deep` below it.
// a is the clock: 0 dry, 1 full of water, 1.5 the root comes out, 3 the stem starts to push, 6 the leaves are out of the soil, 7 the neck is straight, 8 the leaves are open.
const LIE = rad(-72), TURN = rad(72), R0 = 62, R1 = 78, LET = 140, up = -Math.PI / 2;
// F is where stem and root meet, seen from the middle of the seed. It never moves again once the root has hold.
const F = [100, 78], BOW = [R0 * TURN, Math.PI * R1], MOST = BOW[1] + 605; // in the dark the stem can reach 85 mm before the food is gone
const DOWN = tropic({ from: [0, 0], heading: rad(90), target: (t) => rad(90 - 20 * Math.sin(t * 0.8 + 0.3)), start: 20, t: 24, rate: 60, zone: 120, sense: 0.02, calm: 0.7 }).pts;
const GRIT = range(760, (i) => ({ p: [lerp(-215, 460, hash(i, 1)), lerp(-190, 520, hash(i, 2))], r: 5 + 13 * hash(i, 3) ** 1.7, i })).filter((q, i, all) => DOWN.every((d) => dist(d, q.p) > q.r + 17) && dist(q.p, [-104, -78]) > 96 && !(q.p[0] > 36 && q.p[0] < 285 && q.p[1] > -105 && q.p[1] < -10) && !(q.p[0] < -68 && q.p[1] > 84 && q.p[1] < 172) && dist(q.p, [-50, -60]) > 60 && !(q.p[1] < 0 && q.p[0] > -70 && q.p[0] < 30) && hash(i, 4) < Math.min(1, (q.p[0] + 215) / 130, (460 - q.p[0]) / 120, (q.p[1] + 190) / 120, (520 - q.p[1]) / 120) && all.slice(0, i).every((o) => dist(o.p, q.p) > o.r + q.r + 7));

/** Everything about the seedling at time a, planted `deep` below the surface. */
function grown(a, deep) {
  const out = smooth((622 - deep) / 62), hat = smooth((128 - deep) / 26), top = lerp(605, deep + 215, out), f = [F[0], F[1] + deep];
  const pull = smooth(a - 3), h = a < 4 ? LET * smooth(a - 3) ** 1.3 : lerp(LET, Math.max(LET + 1, top), smooth((a - 4) / 2)), un = smooth(a - 6) * out;
  const w = lerp(lerp(TURN, Math.PI, pull), rad(7), un), B = lerp(BOW[0], BOW[1], pull), n = 30, pts = range(Math.ceil(h / 12) + 1, (i) => [f[0], f[1] - Math.min(h, i * 12)]); if (pts.length > 1 && dist(pts.at(-1), pts.at(-2)) < 2) pts.splice(-2, 1);
  let p = [f[0], f[1] - h]; for (let i = 0; i < n; i++) { const q = up - w * smooth((i + 0.5) / n) * 1; p = add(p, [Math.cos(q), Math.sin(q)], B / n); pts.push(p); }
  const long = a < 3 ? 420 * clamp((a - 1.5) / 1.5) ** 1.15 : lerp(420, 1010, (a - 3) / 5);
  return { f, pts, neck: p, rot: -w, h, out, hat, un, open: smooth(a - 7) * out * (1 - 0.86 * hat), long, food: clamp(1 - (h + B - BOW[0]) / (MOST - BOW[0])), deep };
}
const fate = (deep) => { const Q = grown(8, deep); return Q.out < 0.5 ? "Its food runs out in the dark, below the surface" : Q.hat > 0.5 ? "It comes up with the coat still stuck on its leaves" : "It reaches the light and opens its leaves"; };
export default {
  ask: "Why does a seed grow a root before it grows a leaf?",
  live: true, still: 1.2, thumb: 0, strip: [2, 3, 6, 8],
  opening: { a: 0, open: 0, wet: 0, drink: 0, rain: 0, sap: 0, deep: 250, hold: 0 },
  frame: [-95, 175, 190, 150], tall: [-85, 150, 170, 200],
  title: { set: { a: 2.62, wet: 1 }, frame: [-100, 172, 290, 410], tall: [-90, 150, 280, 420], room: [0.34, 0.09, 1, 1], tallRoom: [0, 0.09, 1, 0.76], at: "bl", flood: "soil" },
  beats: [
    { say: "A dry sunflower seed lies in the soil. It is alive, but almost everything inside it has stopped.", set: {}, flood: "soil", at: "r" },
    { say: "Lift off half the coat and there is a plant inside, folded small. Two fat leaves are packed with food. At the pointed end is its first root.", set: { open: 1 }, frame: [-76, 194, 152, 112], tall: [-76, 175, 152, 150], at: "l", flood: "soil" },
    { say: "Rain soaks down. The seed drinks through its coat and swells until the coat splits.", set: { a: 1.25, wet: 1, drink: 1, rain: 1 }, frame: [-330, -135, 660, 500], tall: [-190, -90, 380, 520], room: [0, 0.09, 1, 1], at: "tl" },
    { say: "The root comes out first.", size: "l", set: { a: 2.03, wet: 1 }, frame: [-78, 188, 215, 222], tall: [-84, 172, 236, 270], at: "r", flood: "soil" },
    { say: "The root goes looking for water. Fine hairs behind its tip, each a single long cell, slip between the grains and drink the water clinging to them.", set: { a: 3, wet: 1, drink: 1, sap: 1 }, frame: [30, 404, 140, 100], tall: [50, 380, 110, 150], at: "l", flood: "soil" },
    { say: "Now it has water to grow with, so it spends its food on the stem. The stem pushes up bent, and drags the soft leaves out of the coat behind it.", set: { a: 4.86, wet: 1, sap: 1 }, frame: [-190, -175, 430, 530], tall: [-170, -90, 390, 500], room: [0.3, 0.09, 1, 1], at: "tl" },
    { say: "In the light the stem straightens. The leaves open, turn green and start to make food of their own.", set: { a: 8, wet: 1, sap: 1 }, frame: [-190, -520, 570, 600], tall: [-190, -560, 560, 680], room: [0, 0.2, 0.74, 1], at: "tr" },
    { say: "The seed packed food for the climb, but hardly any water. The stem could not stretch until the root had found some.", set: { a: 8, wet: 1, sap: 1 }, frame: [-330, -500, 860, 1400], tall: [-320, -520, 840, 1420], room: [0.4, 0.1, 1.06, 1], at: "tl" },
  ],
  play: { say: "Find the deepest spot it can still climb out of. Then plant it almost at the surface.", at: "tr", room: [0, 0.09, 0.7, 1], set: { a: 8, wet: 1, sap: 1, deep: 470, hold: 1 }, frame: [-370, -530, 860, 1370], tall: [-330, -530, 780, 1310] },
  handles: [{ key: "deep", min: 46, max: 690, label: "How deep the seed is planted, in tenths of a millimeter", from: 9, at: (s) => [F[0], F[1] + s.deep], value: (s) => `Planted ${(s.deep / 100).toFixed(1)} cm deep. ${fate(s.deep)}` }],
  buttons: [{ name: "grow", label: "Start again", from: 9, lasts: 8, says: (s) => `The root comes out first, then the stem. ${fate(s.deep)}` }],
  draw(g, s, env) {
    const { look, view: V, t, px, since } = env, dry = grown(0, s.deep), lid = clamp(s.open * 2 - 1), a = Number.isFinite(since?.grow) ? 8 * clamp(since.grow / 8) : s.a * clamp(1 - s.open * 2), Q = grown(a, s.deep), S = add(dry.neck, turn([0, -60], dry.rot)), rootAt = DOWN.map((p) => add(p, Q.f)), wide = V[2] - V[0];
    // ---- daylight above, the earth, and rain sinking into it
    if (V[1] < 20) sunlight(g, look, { from: [-900, -1050], to: [330, 40], wide: 800, strength: (1.15 - 0.45 * smooth((wide - 1100) / 900)) * (1 - 0.85 * s.rain), t });
    if (s.rain > 0 && V[1] < 0) rain(g, look, V, env, s.rain);
    soil(g, look, { top: 0, avoid: ([x, y], r) => (x > -175 - r && x < 215 + r) || (wide < 900 && y > s.deep - 190 && y < s.deep + 640 && x > -470 && x < 600) });
    const close = env.tall ? clamp((0.82 - px) / 0.14) : clamp((0.56 - px) / 0.18); if (close > 0 && V[3] > 40) clods(g, look, V, S, close, px, s.wet, 1 - smooth((a - 2.3) / 0.7));
    if (s.wet > 0) { const low = lerp(-120, 1700, s.wet ** 1.6); g.poly([[V[0] - 9, 12], [V[2] + 9, 12], [V[2] + 9, Math.max(13, V[3] + 9)], [V[0] - 9, Math.max(13, V[3] + 9)]], { fill: g.linear([0, 0], [0, Math.max(1, low)], [[0, alpha(look.edge, 0.13)], [0.75, alpha(look.edge, 0.12)], [1, alpha(look.edge, 0)]]) }); }
    grit(g, look, Q.f, s, px, V);
    // ---- the root, with its hairs
    const early = a < 3.02, from = early ? [...[...Q.pts].slice(-31).reverse(), ...rootAt.slice(1)] : rootAt, reach = early ? Q.long : Q.long - BOW[0], n = Math.floor(reach / 4) + 1;
    if (Q.long > 3) {
      const line = cutTo(from, reach); hairs(g, look, rootAt, Q.long - BOW[0], s, t, px);
      root(g, look, line, { r: [13.5, 10.5], side: early ? 0 : 40, gap: 39, reach: 430, sideR: 6, cap: reach > 24 });
    }
    // ---- the coat, and what it still holds
    const rest = grown(4, s.deep), k = 1, sw = smooth(a), fatK = 1 + sw * 0.16, tall = 1 + sw * 0.05, coatAt = (q) => add(q.neck, turn([0, -60 * tall], q.rot)), gone = Math.max(0, Q.h - LET), held = a < 4 || gone < 165;
    const L = lerp(118, lerp(255, 175, clamp(s.deep / 620)) * lerp(1, 0.62, Q.hat), smooth((a - 6.2) / 1.8) * Q.out), limp = (1 - Q.out) * smooth((a - 6) / 1.6);
    const leaves = (o) => pair(g, look, { L, fat: 52, open: Q.open, green: 0.12 + 0.88 * smooth((a - 6) / 2) * Q.out, food: Q.food * (1 - smooth((a - 6.4) / 1.2)), limp, tip: 0.9 * Q.open, ...o });
    const where = a < 4 ? Q : rest, lie = coatAt(where), hatAt = add(Q.neck, turn([0, -L * 0.74], Q.rot)), hatOn = Q.hat * smooth((a - 4) / 0.2), cAt = [lerp(lie[0], hatAt[0], hatOn), lerp(lie[1], hatAt[1], hatOn)], cRot = lerp(where.rot, Q.rot, hatOn);
    // ---- the stem, white in the dark and green in the light
    const day = smooth((a - 5) / 2) * Q.out, tint = mix(mix(look.root, look.stem, 0.18), look.stem, day), y1 = Q.neck[1];
    const stalk = () => { if (a > 2.7) stem(g, look, Q.pts, { r: [13.5, 14.5], hairs: 0.8 * phase(a, 4, 5), alpha: phase(a, 2.7, 3), fill: g.linear([0, Q.f[1]], [0, Math.min(Q.f[1] - 160, y1 - 60)], [[0, look.root], [0.35, mix(look.root, tint, 0.35)], [1, tint]]) }); };
    const gape = lerp(0, 0.42, smooth((a - 0.9) / 0.7)) + 0.26 * smooth((a - 3) / 1.2);
    if (a < 1e-3) {
      if (lid > 0) { seed(g, look, { at: S, rot: LIE, cut: 1 }); food(g, look, S); g.with({ at: [-520 * lid ** 1.25, -330 * lid ** 1.25] }, () => seed(g, look, { at: S, rot: LIE - 0.7 * lid })); } else seed(g, look, { at: S, rot: LIE });
    } else {
      stalk();
      const drawn = held && hatOn < 0.01;
      seed(g, look, { at: cAt, rot: cRot, swell: sw, gape, empty: true, inside: drawn ? () => leaves({ at: [0, 60 + gone / tall], rot: 0, L: L / tall, fat: 52 / 1.16 * 1.16 }) : undefined });
      if (!drawn) { leaves({ at: Q.neck, rot: Q.rot }); if (hatOn > 0) seed(g, look, { at: cAt, rot: cRot, swell: sw, gape: gape * 0.6, empty: false, alpha: hatOn }); }
      if (a > 6) sill(g, look, Q);
    }
    if (s.sap > 0 && a > 2.6) sap(g, look, rootAt, Q, s.sap * smooth((a - 2.6) / 0.4), t, px);
    if (s.drink > 0 && a < 2) drink(g, look, S, s.drink, t);
    if (s.hold > 0 && env.hands) { const x = -190; g.dim([x, 0], [x, s.deep], `${(s.deep / 100).toFixed(1)} cm`, { size: 17, off: 0 }); }
  },
  notes: {
    answer: "Most seeds carry their own food but almost no water. When one gets wet it swells, its coat splits, and the first root pushes out to find more. Only then is there enough water to stretch the stem and lift the leaves. Once they are in the light, they make their own food. This waking up is called germination.",
    meet: [["Bean sprouts", "Sold pale and long because they were grown in the dark. The stem keeps reaching for a surface that never comes."], ["Beer", "Barley is made wet until it sprouts, then dried. The sprouting grain makes enzymes that turn starch into sugar. In the brewer's warm water they do most of that work."], ["Masada, Israel", "A date palm seed about 2,000 years old was found in the ruins of this fortress. It was planted in 2005, and it grew."], ["A wet paper towel", "Fold a few beans in one, keep it damp, and in some days you can watch the root come out first."]],
    number: ["8.5 cm", "About as long as a sunflower stem can get in the dark on the food in its seed. Its bent top uses up some of that, so on this page a seed 6 cm down never gets out. Farmers plant 4 to 5 cm deep."],
    wrong: ["A seed needs soil to feed it.", "It brings its own food, which is why it can sprout on a wet paper towel. Soil matters later, when that food is gone."],
    about: { name: "Germination", wiki: "https://en.wikipedia.org/wiki/Germination" }, see: ["chemistry/osmosis", "plants/gravitropism", "plants/photosynthesis"],
  },
};
function cutTo(pts, L) { const out = [pts[0]]; let d = 0; for (let i = 1; i < pts.length; i++) { const q = dist(pts[i - 1], pts[i]); if (d + q >= L) { const k = (L - d) / (q || 1); out.push([lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]); break; } d += q; out.push(pts[i]); } return out.length < 4 ? range(4, (i) => { const [a, b] = [out[0], out.at(-1)]; return [lerp(a[0], b[0], i / 3), lerp(a[1], b[1], i / 3)]; }) : out; }
/** The oil in the folded leaves of the cut seed. */
function food(g, look, at) {
  g.with({ at, rot: LIE }, () => { for (let i = 0; i < 120; i++) { const y = lerp(-54, 40, hash(i, 51)), w = 25 * Math.sqrt(Math.max(0, 1 - ((y + 14) / 62) ** 2)), x = spread(i, 52) * w * 0.94, r = 1 + 1.7 * hash(i, 53); if (Math.abs(x) < 2.6 + r || (y > 14 && Math.abs(x) < 10 + r) || (y > 30 && Math.abs(x) > 12)) continue; g.circle([x, y], r, { fill: look.petal, stroke: shade(look.petal, -0.45), width: 0.7 }).circle([x - r * 0.3, y - r * 0.3], r * 0.3, { fill: shade(look.petal, 0.6) }); } });
}
/** The earth right around the seed, close enough to see its crumbs. They lose themselves toward the edges, where the words are. */
function clods(g, look, V, c, k, px, wet, snug) {
  const deep = (y) => lerp(0, -0.22, clamp((y / 1100 - 0.1) / 0.45)), W = V[2] - V[0], top = Math.max(V[1], 6), C = 13, dark = shade(look.soil, -0.72);
  g.with({ alpha: k }, () => {
    g.rect(V[0] - 5, top, W + 10, V[3] - top + 5, { fill: g.linear([0, 0], [0, 1100], [[0, shade(look.soil, -0.12)], [0.1, look.soil], [0.55, shade(look.soil, -0.22)], [1, shade(look.soil, -0.46)]]) });
    g.rect(V[0] - 5, top, W + 10, V[3] - top + 5, { fill: g.radial([c[0] + 20, c[1] + 30], 230, [[0, alpha(look.edge, 0.42)], [0.5, alpha(look.edge, 0.3)], [1, alpha(look.edge, 0)]]) });
    for (let j = Math.floor(top / C); j <= V[3] / C + 1; j++) for (let i = Math.floor(V[0] / C) - 1; i <= V[2] / C + 1; i++) {
      const id = i * 7919 + j * 104729, p = [(i + (j % 2) * 0.5 + 0.4 * spread(id, 91)) * C, (j + 0.4 * spread(id, 92)) * C], r = 3.4 + 6 * hash(id, 93) ** 1.4; if (p[1] < top + r) continue;
      const near = 1 - smooth((dist(p, [c[0] + 20, c[1] + 30]) - 85) / 130), a = lerp(0.12 * clamp((0.5 - px) / 0.12), 1, near); if (a < 0.02) continue; const e = deep(p[1]) + 0.13 * spread(id, 94) - 0.02 * wet, ring = through(range(7, (n) => { const b = (n / 7) * Math.PI * 2 + hash(id, 95) * 6, q = r * (1 + 0.2 * spread(id + n, 96)); return [p[0] + Math.cos(b) * q * 1.08, p[1] + Math.sin(b) * q * 0.9]; }), 3, true);
      g.poly(ring, { fill: shade(look.soil, e), alpha: a }).poly(ring.map(([x, y]) => [p[0] - r * 0.16 + (x - p[0]) * 0.62, p[1] - r * 0.2 + (y - p[1]) * 0.56]), { fill: shade(look.soil, e + 0.085), alpha: 0.75 * a });
      for (let n = 0; n < 3; n++) { const z = 0.7 + 1.3 * hash(id + n, 97); g.ellipse([p[0] + C * 0.62 * spread(id + n, 98), p[1] + C * 0.62 * spread(id + n, 99)], z * 1.15, z, { fill: shade(look.soil, 0.2 * spread(id + n, 100)), alpha: 0.8 * a }); }
    }
    // the seed lies in a hollow of its own size
    if (snug > 0) g.with({ at: [c[0] + 5, c[1] + 9], rot: LIE, scale: [0.6, 1] }, () => g.circle([0, 0], 88, { fill: g.radial([0, 0], 88, [[0, alpha(dark, 0.9)], [0.66, alpha(dark, 0.72)], [0.82, alpha(dark, 0.3)], [1, alpha(dark, 0)]]), alpha: snug }));
  });
}
/** Rain on its way down, and the small splash of every drop. It keeps clear of the words. */
function rain(g, look, V, env, k) {
  const W = V[2] - V[0], H = V[3] - V[1], low = V[1] + (env.tall ? 0.17 : 0.24) * H, long = 0.055 * H, lines = [[], [], []];
  for (let i = 0; i < 170; i++) {
    const u = mod(env.t * (0.85 + 0.3 * hash(i, 41)) + hash(i, 42), 1), x0 = V[0] + W * 1.05 * hash(i, 43), clear = (x, y) => Math.max(env.tall ? 0 : smooth((x - V[0] - 0.53 * W) / (0.07 * W)), smooth((y - low) / 24));
    if (u < 0.86) { const y = lerp(V[1] - long, -2, u / 0.86), x = x0 - 0.13 * y, a = clear(x, y - long); if (a > 0.05) lines[Math.min(2, Math.floor(a * 3))].push([[x + 0.13 * long * 0.5, y - long * (0.55 + 0.45 * hash(i, 44))], [x, y]]); }
    else { const e = (u - 0.86) / 0.14, r = H * 0.022 * (0.4 + e); g.line(range(9, (n) => { const b = Math.PI * (1 + n / 8); return [x0 + Math.cos(b) * r, -3 + Math.sin(b) * r * 0.55]; }), { stroke: look.water, width: 1.3, alpha: 0.8 * (1 - e) * k, cap: "round" }); for (const d of [-1, 1]) g.circle([x0 + d * r * 1.25, -4 - r * 1.5 * Math.sin(e * Math.PI)], H * 0.0028, { fill: look.water, alpha: (1 - e) * k }); }
  }
  lines.forEach((L, i) => { if (L.length) g.line(L, { stroke: look.water, width: 1.8, alpha: k * (0.24 + 0.24 * i), cap: "round" }); });
}
/** Water inside: up the root, up the stem, to the leaves. Every bead keeps its place on the way, however much the seedling grows. */
function sap(g, look, rootAt, Q, k, t, px) {
  const low = Q.long - BOW[0] - 70, high = length(Q.pts) - 6, r = clamp(px * 3.3, 1.5, 4.4), gap = 46, n = 60; if (low < 20) return;
  for (let i = 0; i < n; i++) { const z = mod((i + 0.42 * spread(i, 88)) * gap + t * 34, n * gap) - n * gap * 0.5, e = k * smooth(clamp((z + low) / 60)) * smooth(clamp((high - z) / 40)); if (e < 0.02) continue; const j = -z / 4, a = rootAt[Math.min(rootAt.length - 2, Math.floor(j))], p = z < 0 ? add(a, [rootAt[Math.floor(j) + 1][0] - a[0], rootAt[Math.floor(j) + 1][1] - a[1]], j % 1) : along(Q.pts, clamp(z / (high + 6))).p; p[0] += 6.5 * spread(i, 89); g.circle(p, r * e * (0.7 + 0.5 * hash(i, 87)), { fill: look.water, stroke: shade(look.water, -0.6), width: 0.8 * e }).circle([p[0] - r * 0.3, p[1] - r * 0.3], r * 0.3 * e, { fill: shade(look.water, 0.7) }); }
}
/** Small stones around the root, each with a skin of water once the rain has come. */
function grit(g, look, f, s, px, V) {
  if (px > 1.3) return; const A = clamp((1.3 - px) / 0.4);
  for (const { p, r, i } of GRIT) {
    const c = add(p, f); if (c[1] < r + 14 || c[0] < V[0] - 30 || c[0] > V[2] + 30 || c[1] < V[1] - 30 || c[1] > V[3] + 30) continue; const ring = through(range(8, (n) => { const b = (n / 8) * Math.PI * 2, q = r * (1 + 0.15 * spread(i * 9 + n, 6)); return add(c, turn([Math.cos(b) * q * 1.12, Math.sin(b) * q * 0.9], hash(i, 5) * 6)); }), 5, true), m = mix(look.soil, hash(i, 8) > 0.5 ? look.root : look.leaf, 0.14 + 0.22 * hash(i, 9)), grow = (k) => ring.map((q) => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]);
    if (s.wet > 0) g.poly(ring.map((q) => { const d = dist(q, c); return add(c, [(q[0] - c[0]) / d, (q[1] - c[1]) / d], d + 2.2); }), { fill: look.water, alpha: 0.5 * s.wet * A });
    g.poly(ring, { fill: shade(m, -0.28), stroke: look.edge, width: 1, alpha: A }).poly(grow(0.78).map((q) => add(q, [-0.8, -0.6], r * 0.12)), { fill: m, alpha: A }).poly(grow(0.4).map((q) => add(q, [-0.8, -0.6], r * 0.34)), { fill: shade(m, 0.2), alpha: 0.7 * A });
  }
}
/** Root hairs: each belongs to one spot on the root, starts once the tip has moved on, and withers when it is old. */
function hairs(g, look, pts, L, s, t, px) {
  const all = []; for (let i = 0; i < 230; i++) {
    const q = 6 + i * 2.15, late = L - 44 - q; if (late <= 0) break; const k = smooth(late / 70) * (1 - smooth((late - 270) / 190)); if (k < 0.03) continue;
    const j = q / 4, b = pts[Math.floor(j)], c = pts[Math.floor(j) + 1], d = i % 2 ? 1 : -1, v = [(c[1] - b[1]) / 4 * d, -(c[0] - b[0]) / 4 * d], o = add(b, [c[0] - b[0], c[1] - b[1]], j % 1), len = (15 + 21 * hash(i, 61)) * k, sag = 5 * spread(i, 62), P = range(6, (m) => { const u = m / 5; return add(add(o, v, 9 + len * u), [v[1] * d, -v[0] * d], sag * u * u + 1.6 * Math.sin(u * 5 + i) * u); }); all.push(P);
    if (px < 0.34 && s.drink > 0) { const u = mod(t * 0.32 + hash(i, 63), 1), m = (1 - u) * 5, e = Math.min(4, Math.floor(m)); if (hash(i, 64) > 0.45) P.bead = [[lerp(P[e][0], P[e + 1][0], m - e), lerp(P[e][1], P[e + 1][1], m - e)], Math.sin(u * Math.PI)]; }
  }
  if (!all.length) return; const thin = px > 0.55; g.line(all, { stroke: thin ? look.root : look.edge, thick: thin ? 1 : 2, alpha: thin ? 0.55 : 0.75, cap: "round" }); if (!thin) g.line(all, { stroke: mix(look.root, look.stem, 0.12), thick: 1.35, cap: "round" });
  for (const P of all) if (P.bead) g.circle(P.bead[0], 1.35 * P.bead[1] * s.drink, { fill: look.water, stroke: look.edge, width: 0.6 });
}
/** Water on its way to the seed: beads from all around that end on the coat. */
function drink(g, look, S, k, t) {
  for (let i = 0; i < 74; i++) { const b = (i / 74) * Math.PI * 2 + 0.05 * spread(i, 70), far = 110 + 120 * hash(i, 71), u = mod(t * 0.16 + hash(i, 72), 1), above = i % 4 > 0, e0 = turn([33 * Math.cos(b), 60 * Math.sin(b)], LIE), e = above && e0[1] > 0 ? [-e0[0], -e0[1]] : e0, dir = Math.atan2(e[1], e[0]), o = above ? [e[0] * 1.2 + 90 * spread(i, 74) + 9 * Math.sin(u * 9 + i) * (1 - u), -S[1] + 14 + 30 * hash(i, 75) - e[1]] : [Math.cos(dir + 0.5 * spread(i, 74)) * far, Math.sin(dir + 0.5 * spread(i, 74)) * far - 20], q = u * u * (3 - 2 * u) * 0.6 + u * 0.4, p = [S[0] + lerp(o[0] + e[0], e[0] * 1.1, q), S[1] + lerp(o[1] + e[1], e[1] * 1.05, q)]; if (p[1] < 14) continue; const r = 4.6 * Math.min(1, u * 5, (1 - u) * 7) * k; if (r > 0.2) g.circle(p, r, { fill: look.water, stroke: look.edge, width: 0.8 }).circle([p[0] - r * 0.3, p[1] - r * 0.3], r * 0.3, { fill: shade(look.water, 0.7) }); }
}
/** Crumbs of earth the stem has lifted, lying around its foot. */
function sill(g, look, Q) { if (Q.out < 0.5) return; for (let i = 0; i < 9; i++) { const x = Q.f[0] + (i % 2 ? 1 : -1) * (15 + 34 * hash(i, 81)), r = 3 + 5 * hash(i, 82); g.ellipse([x, -r * 0.4 - 3], r * 1.2, r, { fill: shade(look.soil, 0.15 * spread(i, 83)), stroke: look.edge, width: 0.9 }); } }
