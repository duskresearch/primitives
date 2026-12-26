// A molded gelatin on a stand. All the gelatin in it is one thin layer. Go inside: ropes of three chains come undone in hot water, and as it cools
// the chains wind together again in short stretches, each with new partners, until they are one net full of water. Warm it and the net lets go.
import { P, TAU, add, clamp, cubic, hash, lerp, part, phase, polar, range, smooth, spread, through, wobble } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, helix, spoon, thermometer } from "./parts.mjs";

// ---- The dessert, turned like a pot and fluted. Radius and height of each tier, seen from 26 degrees above.
const SN = Math.sin(26 / 57.2958), CS = Math.cos(26 / 57.2958), TOP = 240, LOBES = 12;
const TIERS = [[[148, 0], [153, 18], [153, 60], [148, 78], [134, 91], [112, 97], [60, 100]], [[109, 97], [113, 110], [112, 146], [107, 162], [94, 173], [74, 179], [36, 181]], [[71, 179], [75, 190], [73, 211], [64, 226], [46, 235], [22, 239.5], [0, 240]]].map((T) => through(T, 2));
const flute = (a, k, F) => 1 - F * (1 - Math.abs(Math.cos((a * LOBES) / 2 + (k * Math.PI) / 2)) ** 0.75);
const wide = (z) => { for (const t of TIERS) for (let i = 1; i < t.length; i++) if (z <= t[i][1]) return lerp(t[i - 1][0], t[i][0], part(z, t[i - 1][1], t[i][1])); return 0; };
const VOL = range(120, (i) => Math.PI * (wide((i + 0.5) * 2) * 0.955) ** 2 * 2).reduce((a, b) => a + b, 0); // 0.955 for the hollows between the lobes
const BASE = Math.PI * (150 * 0.955) ** 2, LAYER = (VOL * 0.011) / BASE; // 1.5 percent of it by weight is gelatin, which is 1.1 percent by volume
const DISH = 240, POOL = VOL / (Math.PI * DISH ** 2);
const unit3 = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, LAMP = unit3([-0.6, 0.45, 0.66]), HALF = unit3([-0.6, 0.45 + CS, 0.66 + SN]);
const SHAPE = new Map(); // where every strip of the surface goes and how the light meets it, worked out once
const strips = (F, N) => { const key = N + "/" + Math.round(F * 200); if (SHAPE.size > 60) SHAPE.clear(); if (!SHAPE.has(key)) SHAPE.set(key, TIERS.map((T, k) => {
  const f = Math.round(F * 200) / 200, r = (a) => flute(a, k, f), list = range(N, (i) => { const a = ((i + 0.5) / N) * TAU, az = a - Math.atan((r(a + 0.01) - r(a - 0.01)) / 0.02 / r(a));
    return { a, a0: a - TAU / N * 0.62, a1: a + TAU / N * 0.62, f0: r(a - TAU / N * 0.62), f1: r(a + TAU / N * 0.62), f: r(a), light: T.map((p, j) => { const q = T[Math.max(0, j - 1)], s = T[Math.min(T.length - 1, j + 1)], e = Math.atan2(q[0] - s[0], s[1] - q[1]), n = [Math.sin(az) * Math.cos(e), Math.cos(az) * Math.cos(e), Math.sin(e)]; return [n[0] * LAMP[0] + n[1] * LAMP[1] + n[2] * LAMP[2], n[0] * HALF[0] + n[1] * HALF[1] + n[2] * HALF[2], n[1] * CS + n[2] * SN, -n[0] * LAMP[0], p[1] / TOP]; }) }; }).filter((q) => Math.cos(q.a) > -0.5 || k === 2);
  return list.sort((p, q) => Math.cos(p.a) - Math.cos(q.a)); })); return SHAPE.get(key); };
/** The fluted shape. sx, sz: how far it has spread and sunk. lean: how far the top is pushed. up: how high it floats. tone: light to a color. */
function fluted(g, look, { sx = 1, sz = 1, lean = 0, up = 0, F = 0.17, tone, kind, line, alpha: a = 1, layer = 0, fine = 1 }) {
  const at = (r, ang, z) => [r * sx * Math.sin(ang) + lean * (z / TOP) ** 1.4, r * sx * Math.cos(ang) * SN - (z * sz + up) * CS], S = strips(F, Math.round(fine * (g.px < 0.45 ? 396 : 252))), shapes = S.map((L, k) => L.flatMap((q) => { const from = Math.cos(q.a) > 0 ? 0 : q.light.findIndex((v) => v[2] > 0); if (from < 0) return []; const T = TIERS[k].slice(from), l = T.map(([r, z]) => at(r * q.f0, q.a0, z)), m = T.map(([r, z]) => at(r * q.f1, q.a1, z)); return [{ q, l, light: from ? q.light.slice(from) : q.light, p: [...l, ...m.reverse()] }]; }));
  g.with({ alpha: a }, () => {
    for (const L of shapes) for (const { p, q } of L) if (Math.abs(Math.cos(q.a)) < 0.5 || L === shapes[2]) g.poly(p, { stroke: look.edge, width: 3, join: "round" });
    shapes.forEach((L, k) => {
      for (const { q, l, p, light } of L) { if (q.kind !== kind) { q.kind = kind; q.colors = q.light.map((v) => tone(...v)); } const colors = q.colors.slice(-light.length); const y0 = l[0][1], y1 = l.at(-1)[1]; if (Math.abs(y1 - y0) < 0.01) continue; let w = 0; const stops = light.map((v, j) => [(w = Math.max(w, clamp((l[j][1] - y0) / (y1 - y0)))), colors[j]]); g.poly(p, { fill: g.linear([0, y0], [0, y1], stops) });
        if (!k && layer > 0 && Math.cos(q.a) > 0) { const lo = [at(148 * q.f0, q.a0, 0), at(148 * q.f1, q.a1, 0)], hi = [at(148.6 * q.f1, q.a1, layer), at(148.6 * q.f0, q.a0, layer)], d = clamp(0.5 + 0.7 * light[1][0]); g.poly([...lo, ...hi], { fill: mix(shade(look.yolk, -0.24), shade(look.yolk, 0.26), d) }).line(hi, { stroke: shade(look.yolk, -0.5), width: 1, cap: "butt" }); } } // the layer of gelatin follows the wall round
      for (let i = 0; i < LOBES; i++) { const hollow = ((i + (k % 2 ? 0 : 0.5)) / LOBES) * TAU; if (Math.cos(hollow) < 0.05) continue; // a hollow at the side hides behind the lobe in front of it, so the line runs along that lobe's edge
        const e = Math.sign(Math.sin(hollow)), ang = range(25, (n) => hollow - (e * n * TAU) / LOBES / 24).reduce((a, b) => (e * flute(b, k, F) * Math.sin(b) > e * flute(a, k, F) * Math.sin(a) + 1e-6 ? b : a)); g.line(TIERS[k].map(([r, z]) => at(r * flute(ang, k, F), ang, z)), { stroke: line, width: 1.1, alpha: 0.75 * Math.min(1, F * 6) }); }
      if (k) g.line(range(61, (i) => { const ang = lerp(-1.25, 1.25, i / 60); return at(TIERS[k][0][0] * flute(ang, k, F), ang, TIERS[k][0][1]); }), { stroke: line, width: 1.2, alpha: 0.8 });
    });
  });
}
// ---- The stand
const oval = (r, z, n = 72) => range(n, (i) => [r * Math.sin((i / n) * TAU), r * Math.cos((i / n) * TAU) * SN - z * CS]);
const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const h = []; for (const q of L) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); }; return [...half(p), ...half(p.reverse())]; };
function stand(g, look, part2) {
  const rim = oval(264, 54), bowl = hull([...rim, ...oval(236, 14), ...oval(150, -20)]), stem = [[-34, 40], [-22, 74], [-30, 112], [30, 112], [22, 74], [34, 40]], foot = hull([...oval(128, -150), ...oval(118, -138), ...oval(30, -112)]);
  if (part2 === "shadow") return cast(g, look, [bowl, foot, stem], { by: [26, 26] });
  const china = (r) => g.linear([-r, 0], [r, 0], [[0, look.white], [0.22, shade(look.white, 0.5)], [0.5, look.white], [0.82, mix(look.white, look.dough, 0.6)], [1, mix(look.white, look.shadow, 0.35)]]);
  g.poly(foot, { fill: china(128), stroke: look.edge, width: 1.4 }).line(oval(118, -140).slice(54).concat(oval(118, -140).slice(0, 19)), { stroke: look.copper, width: 2 });
  const left = [...cubic([-46, 20], [-24, 56], [-22, 70], [-24, 80], 8), ...cubic([-24, 80], [-27, 98], [-40, 108], [-62, 112], 8)], right = left.map(([x, y]) => [-x, y]).reverse(), under = range(25, (i) => [-62 * Math.cos((i / 24) * Math.PI), 112 + 25 * Math.sin((i / 24) * Math.PI)]);
  g.poly([...left, ...under, ...right], { fill: china(56) }).line([left, right], { stroke: look.edge, width: 1.3 }).line(under, { stroke: look.shadow, width: 1.1, alpha: 0.55 });
  g.poly(bowl, { fill: china(264), stroke: look.edge, width: 1.5 });
  g.poly(rim, { fill: shade(look.white, 0.4), stroke: look.edge, width: 1.3 }).poly(oval(258, 54), { stroke: look.copper, width: 2.4 }).poly(oval(250, 52), { fill: g.linear([-250, 0], [250, 0], [[0, mix(look.white, look.shadow, 0.34)], [0.4, mix(look.white, look.dough, 0.55)], [1, look.white]]), stroke: look.edge, width: 0.9 });
  g.with({ clip: oval(250, 52) }, () => g.poly(oval(232, 0), { fill: g.linear([-200, -60], [200, 60], [[0, shade(look.white, 0.3)], [1, mix(look.white, look.dough, 0.35)]]) }));
}
// ---- The net. Knots stand in rows. Three chains run into every knot, wind round each other, and leave for three different knots.
const spot = (i, j, seed) => [i + (j & 1 ? 0.5 : 0) + 0.24 * spread(i * 13 + j * 57, seed), j + 0.27 * spread(i * 13 + j * 57, seed + 1)];
function chains(nx, ny, seed) {
  const seen = new Set(), out = [], cut = (i, j, s) => hash(i * 71 + j * 13 + s * 5 + 400, seed + 2) < 0.24;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const s of [-1, 0, 1]) {
    const c = []; let a = i, b = j, k = s;
    while (a < nx && b >= 0 && b < ny && !seen.has(a + "," + b + "," + k)) { seen.add(a + "," + b + "," + k); c.push([a, b, k]); if (cut(a, b, k)) break; const turned = Math.floor(3 * hash(a * 31 + b * 17, seed + 3)), d = ((k + 1 + turned) % 3) - 1; a += 1; b += d; k = d; }
    if (c.length) out.push(c);
  }
  return out;
}
/** Draws a net. at(i, j): where a knot stands. half, r: how long and how fat its rope is. loose: 0 wound to 1 drifting. roam: how far a free chain gets. */
function net(g, look, list, { at, tilt, half, r, thick, loose = 0, roam, t, bring = 1, rise = 14, seed, gloss, ends = 1, seen }) {
  const FINE = gloss ? 30 : 15, bits = [], tones = [look.yolk, shade(look.yolk, 0.28), shade(look.yolk, -0.2)];
  list.forEach((c, n) => {
    if (seen && !c.some(([i, j]) => { const p = at(i, j), far = half * 4 + roam * 2.6; return p[0] > seen[0] - far && p[0] < seen[2] + far && p[1] > seen[1] - far - (bring < 1 ? roam * rise : 0) && p[1] < seen[3] + far; })) return;
    const f = smooth(clamp(loose * 1.5 - 0.5 * hash(n, seed + 5))), from = (1 - smooth(clamp(bring * 1.6 - 0.6 * hash(n, seed + 6)))) * roam * rise, drift = [roam * f * (1.1 * spread(n, seed + 7) + 0.8 * wobble(t * 0.35 + n * 3.1, n)), roam * f * (1.1 * spread(n, seed + 8) + 0.8 * wobble(t * 0.35 + n * 1.7, n + 50)) + from], pts = [];
    const push = (p, z, k) => { const u = pts.length * (gloss ? 0.5 : 1), w = f * roam * 0.62; pts.push({ p: [p[0] + drift[0] + w * wobble(u * 0.16 + t * 0.5 + n * 9, n + 90), p[1] + drift[1] + w * wobble(u * 0.16 - t * 0.45 + n * 7, n + 120)], z, k: k * (1 - f) }); };
    const knot = ([i, j, s]) => { const m = at(i, j), a = tilt(i, j), d = polar(1, a), q = [-d[1], d[0]]; return { d, end: (e) => add(add(m, d, e * half), q, lerp(r * Math.sin(e * 4 + (s * TAU) / 3), 1.7 * r * s, f)), on: (u) => { const w = u * 4 + (s * TAU) / 3, k = smooth(clamp((1 - Math.abs(u)) * 3)); return [add(add(m, d, u * half), q, lerp(r * Math.sin(w), 1.7 * r * s, f)), Math.cos(w) * k * (1 - f), k]; } }; };
    const K = c.map(knot), first = K[0], last = K.at(-1), out = ends * (0.75 + 0.8 * hash(n, seed + 9)), tail = (k, e) => cubic(k.end(e), add(k.end(e), k.d, e * half * 0.8 * ends), add(add(k.end(e), k.d, e * half * out), [0, half * 0.8 * spread(n, seed + 10 + e)]), add(add(k.end(e), k.d, e * half * out * 1.5), [0, half * 1.1 * spread(n, seed + 10 + e)]), gloss ? 14 : 7);
    tail(first, -1).reverse().slice(0, -1).forEach((p) => push(p, -2, 0));
    K.forEach((k, i) => { for (let u = 0; u <= FINE; u++) push(...k.on(-1 + (u / FINE) * 2)); const m = K[i + 1]; if (m) { const a = k.end(1), b = m.end(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.45; cubic(a, add(a, k.d, L), add(b, m.d, -L), b, gloss ? 21 : 10).slice(1, -1).forEach((p) => push(p, -2, 0)); } });
    tail(last, 1).slice(1).forEach((p) => push(p, -2, 0));
    for (let n = 0; n < (gloss ? 5 : 3); n++) { const old = pts.map((q) => q.p); for (let i = 1; i < pts.length - 1; i++) { const w = 0.5 * Math.max(f, 1 - 1.9 * pts[i].k); if (w > 0) pts[i].p = P(old[i], P(old[i - 1], old[i + 1], 0.5), w); } } // a chain has no corners
    for (let i = 0; i < pts.length - 1; i += 3) { const q = pts[Math.min(i + 1, pts.length - 1)]; bits.push({ z: q.z, k: q.k, tips: [...(i ? [] : [pts[0].p]), ...(i + 4 >= pts.length ? [pts.at(-1).p] : [])], k0: pts[Math.max(0, i - 1)].k, k1: pts[Math.min(pts.length - 1, i + 4)].k, c: tones[((c[0][2] + 1 + n) % 3 + 3) % 3], core: [...(i ? [P(pts[i].p, pts[i - 1].p, 0.5)] : []), ...pts.slice(i, i + 4).map((v) => v.p), ...(pts[i + 4] ? [P(pts[i + 3].p, pts[i + 4].p, 0.5)] : [])], long: pts.slice(Math.max(0, i - 1), i + 5).map((v) => v.p) }); }
  });
  for (const b of bits.sort((p, q) => p.z - q.z)) { const c = mix(look.white, b.c, b.k), tint = gloss && Math.abs(b.k0 - b.k1) > 0.02 ? g.linear(b.long[0], b.long.at(-1), [[0, mix(look.white, b.c, b.k0)], [1, mix(look.white, b.c, b.k1)]]) : c; for (const p of b.tips) g.circle(p, thick / 2 + 1.1 * g.px, { fill: look.edge }); g.line(b.core, { stroke: look.edge, thick: thick + 2.2 * g.px, cap: "butt" }); for (const p of b.tips) g.circle(p, thick / 2, { fill: c }); g.line(b.long, { stroke: tint, thick, cap: "butt" }); if (gloss) g.line(b.long.map((p) => add(p, [-0.16 * thick, -0.22 * thick])), { stroke: shade(c, 0.6), thick: thick * 0.2, alpha: 0.75, cap: "butt" }); }
}
const DEEP = chains(9, 10, 4), GX = 168, GY = 104, deepAt = (i, j) => { const p = spot(i, j, 4); return [(p[0] - 4.2) * GX, (p[1] - 4) * GY]; }, leaning = (i, j) => 1.15 * spread(i * 7 + j * 29, 12);
// The same net inside the dessert, small. depth: 1 at the near wall, 0 in the middle.
const smaller = (nx, ny, seed, depth) => ({ list: chains(nx, ny, seed), at: (i, j, { sx, sz, lean, m }) => { const p = spot(i, j, seed), u = clamp((p[0] - (nx - 0.5) / 2) / (nx / 2 - 0.1), -1, 1), h = clamp(p[1] / (ny - 0.8), 0, 1), z = 9 + h * 217, r = wide(z), a = [u * 0.93 * r * sx + lean * (z / TOP) ** 1.4, depth * r * SN * Math.sqrt(1 - 0.86 * u * u) * sx - z * sz * CS], b = [u * 208, -POOL * m * CS + (h - 0.5) * 168 * Math.sqrt(Math.max(0, 1 - 0.86 * u * u))]; return P(a, b, smooth(part(m, 0.08, 0.78))); } });
const SMALL = smaller(7, 7, 9, 0.55);
const DOTS = range(110, (i) => [(hash(i, 31) - 0.5) * 1150, (hash(i, 32) - 0.5) * 820, 3 + 5 * hash(i, 33) ** 2, TAU * hash(i, 34)]);
const melted = (T) => smooth(part(T, 29.5, 37)), let_go = (T) => part(T, 27, 36);
// ---- Inside: a place in the dessert where the camera goes down, twenty times smaller
const IN = [24, -52], K = 0.05, deep = (w, h, [x, y] = IN) => [x - (w * K) / 2, y - (h * K) / 2, w * K, h * K], HEART = [0, -96];
const PER = 6.6, scaleAt = (s, env) => (env.tall ? [0, -362 - 700 * (1 - s.thermo)] : [372 + 560 * (1 - s.thermo), 74]);
const knotAt = deepAt(4, 4);

export default {
  ask: "A gelatin dessert is almost all water. Why does it stand up?",
  live: true, still: 0.62,
  opening: { wob: 1, push: 0, layer: 0, dive: 0, rope: 1, undo: 0, swim: 0, loose: 1, mesh: 0, lift: 2.6, mx: 0, my: 0, temp: 8, pooled: 0, thermo: 0 },
  frame: [-290, -240, 580, 420], tall: [-285, -260, 570, 460],
  title: { frame: [-286, -240, 574, 368], tall: [-206, -246, 412, 440], at: "bl", room: [0.32, 0.05, 0.985, 1.05] },
  beats: [
    { say: "Gather up all the gelatin, and it fills only this thin orange layer. The rest is flavored water, which ought to run flat across the dish.", at: "bl", set: { layer: 1 }, frame: [-118, -26, 158, 106], tall: [-84, -84, 118, 154] },
    { say: "Gelatin starts out as collagen, the rope that makes skin and bone tough. Each rope is three long chains wound together. Hours in hot water make the chains let go.", at: "bl", set: { dive: 1, undo: 1 }, flood: "water", frame: deep(760, 470), tall: deep(420, 560) },
    { say: "The loose chains are gelatin. While the water is hot, they drift past each other, and the water runs freely between them.", at: "bl", set: { dive: 1, undo: 1, rope: 0, swim: 1, lift: 0.72 }, flood: "water", frame: deep(860, 520), tall: deep(480, 640) },
    { say: "As the water cools, the chains slow down. Where they meet, they wind together again, three by three, but only for a short stretch.", at: "bl", set: { dive: 1, undo: 1, rope: 0, swim: 1, loose: 0, mesh: 1, lift: 0.72, mx: knotAt[0], my: knotAt[1] }, flood: "water", frame: deep(240, 150), tall: deep(170, 210) },
    { say: "Every chain is long enough to join several of these short ropes. Soon they are all tied into one net, with the water caught in its gaps.", at: "bl", set: { dive: 1, undo: 1, rope: 0, swim: 1, loose: 0, mesh: 1, lift: 0.72 }, flood: "water", frame: deep(980, 590, HEART), tall: deep(540, 740, HEART) },
    { say: "The net keeps the shape of the mold it cooled in.", size: "l", at: "r", set: { mesh: 1, lift: 0.86, loose: 0, swim: 1, rope: 0, undo: 1, wob: 0.4 }, frame: [-275, -566, 550, 668], tall: [-272, -580, 544, 740] },
    { say: "Push it, and the chains stretch. Let go, and they pull back. That is the wobble.", at: "l", set: { mesh: 1, loose: 0, swim: 1, rope: 0, undo: 1, wob: 0, push: 1 }, room: [0.43, 0, 1.03, 1], frame: [-218, -262, 456, 312], tall: [-164, -330, 350, 420] },
    { say: "The short ropes are weak. A little below body heat, 37 °C (99 °F), they come undone. With no net to hold it up, the water runs flat, and the dessert melts in your mouth.", at: "l", set: { mesh: 1, loose: 0, swim: 1, rope: 0, undo: 1, temp: 34, thermo: 1, wob: 0 }, frame: [-275, -340, 730, 520], tall: [-275, -770, 550, 910] },
  ],
  play: { say: "Drag the red column. Find the heat that makes the net let go. Then cool it down, and see what shape you get.", at: "l", set: { temp: 12 } },
  handles: [{ keys: ["temp", "pooled"], ranges: [[2, 46], [0, 1]], key: "temp", min: 2, max: 46, label: ["Temperature, in degrees Celsius", "How much of it has melted into the dish"], from: 9, value: (s) => { const m = Math.max(s.pooled, melted(s.temp)), how = s.temp > 36 ? "The net is gone and the dish is full of liquid" : s.temp > 28 ? "The short ropes are coming undone" : m > 0.9 ? "It has set again, flat, in the shape of the dish" : m > 0.1 ? "It has set again, slumped" : "It stands in the shape of the mold"; return [`${Math.round(s.temp)} degrees Celsius. ${how}`, `${Math.round(m * 100)} percent has run into the dish`]; },
    at: (s, env) => { const [x, y] = scaleAt(s, env); return [x, y - s.temp * PER]; }, drag: (p, s, env) => { const T = clamp((scaleAt(s, env)[1] - p[1]) / PER, 2, 46); return { temp: T, pooled: Math.max(s.pooled, melted(T)) }; } }],
  buttons: [{ name: "flick", label: "Flick it", from: 9, lasts: 4.5, says: (s) => (Math.max(s.pooled, melted(s.temp)) > 0.6 ? "Nothing wobbles. It lies flat in the dish" : "It wobbles for a few seconds and stands still again") }, { name: "fresh", label: "Turn out a new one", from: 9, lasts: 1, set: { temp: 8, pooled: 0 }, says: "A new one stands in the dish" }],
  thumb: 0, strip: [1, 2, 5, 7],
  draw(g, s, env) {
    const { look } = env, v = env.view, W = Math.sqrt((v[2] - v[0]) * (v[3] - v[1])), down = smooth(part(s.dive, 0.9, 1)), near = s.dive > 0 ? Math.max(down, smooth(part(W, 104, 60))) : 0, m = Math.max(s.pooled, melted(s.temp)), t = env.t, ring = (u, A) => A * Math.exp(-1.05 * u) * Math.sin(TAU * 1.9 * u);
    // a spoon leans on it, holds, and lets go: once every five seconds
    const u = (((t + 1.05) % 5) + 5) % 5, free = Math.max(0, u - 1.9), shove = -44 * (free > 0 ? Math.exp(-1.15 * free) * Math.cos(TAU * 1.9 * free) * (1 - smooth(part(free, 2.4, 3.1))) : smooth(part(u, 0.5, 1.4))), clear = (free > 0 ? smooth(part(free, 0, 0.35)) : 1 - smooth(part(u, 0, 0.5))) * 74;
    const lean = ((env.hands ? ring(Math.min(env.since.flick ?? 99, 40), 46) : ring(((t % 5) + 5) % 5, 34) * s.wob) + shove * s.push) * (1 - m), sx = lerp(1, 0.55, m ** 3) * (1 - m) ** 0.12 + 0.28 * m * (1 - m), sz = (1 - m) ** 0.75, body = { sx, sz, lean, m };
    if (near < 1) {
      stand(g, look, "shadow"); if (s.thermo > 0) thermometer(g, look, { at: scaleAt(s, env), value: s.temp, per: PER, from: 0, to: 50, half: 58, part: "shadow" });
      stand(g, look);
      const outline = TIERS.map((T) => hull(T.flatMap(([r, z], j) => (j % 2 ? [] : range(28, (i) => { const a = (i / 28) * TAU; return [r * 0.97 * sx * Math.sin(a) + lean * (z / TOP) ** 1.4, r * 0.97 * sx * Math.cos(a) * SN - z * sz * CS]; })))));
      if (m < 0.9) g.with({ clip: oval(250, 52) }, () => g.poly(range(240, (i) => { const a = (i / 240) * TAU, r = 149 * flute(a, 0, 0.17 * (1 - m * 0.8)) * sx; return [r * Math.sin(a) + 5, r * Math.cos(a) * SN + 2.2]; }), { fill: look.shadow, alpha: 0.4 * (1 - m) })); // a dark line where it rests on the dish
      const level = POOL * m, wet = mix(look.water, look.white, 0.1);
      g.with({ clip: oval(250, 52) }, () => { // light that has come through the dessert lands on the dish, blue-green
        g.poly(oval(150 * sx, 0).map(([x, y]) => [x * 1.24 + 58, y * 1.12 + 6]), { fill: mix(look.white, look.water, 0.5), alpha: 0.85 * (1 - m) }).poly(oval(80 * sx, 0).map(([x, y]) => [x + 128, y + 16]), { fill: mix(look.white, look.water, 0.16), alpha: 0.8 * (1 - m) });
        if (m > 0) { const p = oval(lerp(120, 245, m ** 0.42), level); g.poly(p, { fill: g.linear([-240, -80], [240, 60], [[0, mix(wet, look.white, 0.35)], [0.45, wet], [1, shade(look.water, -0.2)]]), stroke: shade(look.water, -0.5), width: 1.2, alpha: Math.min(1, m * 8) }).line(oval(lerp(112, 236, m ** 0.42), level).slice(40, 54), { stroke: shade(look.white, 0.7), width: 3, alpha: 0.85 * Math.min(1, m * 4) }); }
      });
      if (m < 0.995) {
        const cold = shade(look.water, -0.5), pale = mix(look.water, look.white, 0.72), quiet = s.mesh * 0.55, F = 0.17 * (1 - m * 0.8);
        const tone = (d, h, v, thru, z) => { const k = 0.3 + 0.2 * d + 1.15 * Math.max(0, thru) ** 1.25 + 0.24 * Math.max(0, 1 - z) ** 1.5 - 0.4 * (1 - Math.max(0, v)) ** 2.2, spec = Math.max(0, h) ** 52, // light goes in at the upper left and comes out glowing at the lower right
          c = k < 0.5 ? mix(cold, look.water, clamp(k * 2)) : mix(look.water, pale, clamp(k * 2 - 1)); return mix(mix(c, shade(look.water, -0.04), quiet), shade(look.white, 0.7), 0.92 * spec); };
        fluted(g, look, { ...body, fine: s.mesh > 0 && g.px < 0.45 ? 2 / 3 : 1, F, tone, kind: "jelly" + quiet.toFixed(3), line: shade(look.water, -0.5), layer: LAYER * smooth(part(s.layer, 0.45, 1)), alpha: 1 - smooth(part(m, 0.93, 0.995)) });
        if (s.layer > 0) { // every speck of gelatin sinks to the bottom
          for (let i = 0; i < 420; i++) { const z0 = 232 * hash(i, 61) ** 1.5, a = 1.5 * spread(i, 62), r = wide(z0) * 0.97, u = smooth(part(s.layer, 0.15 + 0.35 * hash(i, 63), 0.6 + 0.4 * hash(i, 63))), rr = lerp(r, 147, u) * flute(a, 0, F), z = z0 * (1 - u); g.circle([rr * Math.sin(a), rr * Math.cos(a) * SN - z * CS], 1.1, { fill: look.yolk, alpha: smooth(part(s.layer, 0, 0.15)) * (1 - smooth(part(u, 0.94, 1))) }); }
        }
      }
      if (s.mesh > 0) g.with({ clip: [...outline, ...(m > 0 ? [hull(oval(lerp(112, 243, m ** 0.42), level))] : [])] }, () => { // the net, behind the skin
        net(g, { ...look, edge: mix(look.edge, look.water, 0.34) }, SMALL.list, { at: (i, j) => SMALL.at(i, j, body), tilt: (i, j) => 1.15 * spread(i * 7 + j * 29, 3), half: 12, r: 3.7, thick: 2.8, ends: 0.35, loose: let_go(s.temp), roam: 9, t, seed: 21 });
        g.poly(oval(300, 90), { fill: look.water, alpha: 0.13 });
      });
      if (s.mesh > 0) for (let k = 0; k < 3; k++) for (let i = 0; i < LOBES; i++) { const a = ((i + (k % 2 ? 0.5 : 0)) / LOBES) * TAU - 0.09, c = Math.cos(a), T = TIERS[k].slice(2, 9); if (c > 0.15) g.line(T.map(([r, z]) => [r * sx * Math.sin(a) + lean * (z / TOP) ** 1.4, r * sx * c * SN - z * sz * CS]), { stroke: shade(look.white, 0.6), thick: 5 * c, alpha: 0.36 * s.mesh * (1 - m) }); }
      if (s.push > 0) { const z = 151, touch = [112 * sx + lean * (z / TOP) ** 1.4, -z * CS]; spoon(g, look, { at: [touch[0] - 2 + clear + 620 * (1 - s.push), touch[1] + 13 - clear * 0.35 - 300 * (1 - s.push)], rot: 1.02, s: 0.62 }); } // the skin of the dessert shines in front of the net
      if (s.lift < 2.55) { // the copper mold
        const up = 420 * s.lift, metal = (d, h, v) => { const k = 0.42 + 0.5 * d - 0.35 * (1 - Math.max(0, v)) ** 2, c = k < 0.5 ? mix(shade(look.copper, -0.62), look.copper, clamp(k * 2)) : mix(look.copper, shade(look.copper, 0.5), clamp(k * 2 - 1)); return mix(c, shade(look.butter, 0.75), Math.max(0, h) ** 22); };
        const lip = oval(172, up - 3); g.poly(lip, { fill: shade(look.copper, -0.5), stroke: look.edge, width: 3 }); fluted(g, look, { fine: 0.5, sx: 1.05, sz: 1.03, up, tone: metal, kind: "copper", line: shade(look.copper, -0.6) });
        const edge = range(61, (i) => lerp(-Math.PI / 2, Math.PI / 2, i / 60)), arc = (r, z) => edge.map((a) => [r * Math.sin(a), r * Math.cos(a) * SN - (up + z) * CS]); g.poly([...arc(173, -3), ...arc(160, 5).reverse()], { fill: g.linear([-170, 0], [170, 0], [[0, look.copper], [0.25, shade(look.copper, 0.55)], [0.55, look.copper], [1, shade(look.copper, -0.45)]]), stroke: look.edge, width: 1.3 });
      }
      if (s.thermo > 0) thermometer(g, look, { at: scaleAt(s, env), value: s.temp, per: PER, from: 0, to: 50, half: 58, shadow: null });
    }
    // ---- inside the water
    if (near <= 0) return;
    g.flood(look.water, { alpha: near }); const inner = Math.max(down, smooth(part(W, 84, 52))); if (inner < 0.004) return;
    g.with({ at: [lerp(v[0], v[2], 0.5) - s.mx * K, lerp(v[1], v[3], 0.44) - s.my * K], scale: K, alpha: inner }, () => {
      const runs = lerp(1, 0.12, 1 - s.loose);
      for (const [x, y, r, a] of DOTS) { const q = [x + runs * 130 * Math.cos(a + t * 0.5), y + runs * 70 * Math.sin(a * 2 + t * 0.5) + (1 - runs) * 3 * Math.sin(t * 3 + a)]; g.circle(q, r, { fill: mix(look.water, look.white, 0.5), stroke: shade(look.water, -0.28), width: 0.9 }).circle([q[0] - r * 0.3, q[1] - r * 0.35], r * 0.3, { fill: look.white }); }
      if (s.swim > 0) net(g, look, DEEP, { at: deepAt, tilt: leaning, half: 44, r: 13, thick: 8.4, loose: s.loose, roam: 74, t, bring: s.swim, rise: env.tall ? 22 : 14, seed: 40, gloss: true, seen: [s.mx + (v[0] - v[2]) / 2 / K, s.my + (v[1] - v[3]) * 0.44 / K, s.mx + (v[2] - v[0]) / 2 / K, s.my + (v[3] - v[1]) * 0.56 / K] });
      if (s.rope > 0) { const off = (1 - s.rope) * -1250, d = env.tall ? [0.451, 0.892] : [0.93, 0.36], a = env.tall ? [-215, -500] : [-640, -235], b = env.tall ? [250, 420] : [640, 235], w = s.undo; g.with({ at: [d[0] * off, d[1] * off] }, () => { // round ends for the three chains, then the rope itself
        const r = env.tall ? 48 : 58, L = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = smooth(part(1, lerp(1.1, 0.42, w), lerp(1.6, 0.72, w)));
        for (let k = 0; k < 3; k++) { const h = lerp(r * 0.64 * Math.sin((k * TAU) / 3), r * ((k - 1) * 2 + 2 * wobble(L / (r * 8) + k * 17 + t * 0.25, 3 + k)), f); g.circle(add(b, [-dir[1], dir[0]], h), env.tall ? 16.5 : 19.5, { fill: [look.white, mix(look.white, look.dough, 0.55), look.dough][k], stroke: look.edge, width: 2.2 }); }
        helix(g, look, { from: a, to: b, r: env.tall ? 48 : 58, thick: env.tall ? 33 : 39, turns: 5, t, seed: 3, loose: (u) => smooth(part(u, lerp(1.1, 0.42, w), lerp(1.6, 0.72, w))) }); }); }
    });
  },
  notes: {
    answer: "Because a net holds the water still. Gelatin is made of long protein chains. In hot water they drift about, but as the water cools they wind together in short stretches, each chain with several others. That makes one net all through the dessert, with the water caught in its gaps.",
    meet: [
      ["Homemade stock", "Simmer bones and skin for hours and the broth turns to jelly in the refrigerator. The collagen in them has become gelatin."],
      ["Fresh pineapple", "It keeps a gelatin dessert from setting, because it holds an enzyme that cuts the chains apart. Canned pineapple has been heated, which ruins the enzyme, so it is safe to use."],
      ["Gummy bears", "They have far more gelatin and far less water than a dessert, so they chew instead of wobbling."],
      ["Photographs", "The light-sensitive grains in black and white film are held in a thin coat of gelatin."],
    ],
    number: ["7 grams", "The gelatin in one small packet, a quarter of an ounce. It sets about half a liter (two cups) of water."],
    wrong: ["Gelatin sets the way an egg does.", "They are opposites. Heat ties the net in an egg, and it stays tied. Cold ties the net in gelatin, and warmth undoes it again."],
    about: { name: "Gelatin", wiki: "https://en.wikipedia.org/wiki/Gelatin" }, see: ["cooking/protein-setting", "chemistry/hydrogen-bond", "chemistry/melting"],
  },
};
