import { TAU, clamp, hash, lerp, phase, range, smooth, spread, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { LEAN, at3, conePath, curved, flank, melt, push, rockColor, roof, sea, smoke, strata, under, vein, volcano } from "./parts.mjs";

// One unit is one kilometer. x 0 is the trench, y 0 is the sea. Only the volcanoes are too tall (and the sea a little too deep in wide views: `deep`).
const COAST = 62, THICK = 78, LONG = 640, WET = 24, CONE = { w: 74, h: 40 }, ROW = [0, 68, 136, 204], SPEED = 3.4, GAP = 9, NEAR = { x0: 84, back: 72 };
const kept = new Map(), memo = (key, make) => { if (!kept.has(key)) { if (kept.size > 60) kept.clear(); kept.set(key, make()); } return kept.get(key); };
/** Depth of the sea floor: a flat plain, a low swell where the plate starts to bend, and the trench. */
const floor = (x) => 5 + 5.9 * (1 - smooth(clamp(-x / 56))) - 0.55 * Math.exp(-(((x + 66) / 20) ** 2));
/** The top of the sinking plate for a final slope of `dip` degrees, and where it is 100 km down. */
const plate = (dip, deep) => memo(`${dip.toFixed(2)}|${deep.toFixed(2)}`, () => {
  const top = range(66, (i) => { const x = -420 + i * 6.4; return [x, floor(x) * deep]; }); let x = 0, z = 10.9; top.push([0, z * deep]); const start = top.length - 1;
  for (let s = 4; s <= LONG; s += 4) { const a = (lerp(7, dip, smooth(clamp(s / 135))) * Math.PI) / 180; x += 4 * Math.cos(a); z += 4 * Math.sin(a); top.push([x, z + (deep - 1) * 10.9 * (1 - smooth(clamp(s / 170)))]); }
  const warp = curved(top); let s0 = 0; for (let i = 1; i <= start; i++) s0 += Math.hypot(top[i][0] - top[i - 1][0], top[i][1] - top[i - 1][1]);
  let lo = s0, hi = warp.long; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; warp(m, 0)[1] < 100 ? (lo = m) : (hi = m); } const low = range(180, (i) => warp((i / 179) * warp.long, THICK));
  const level = (pts, q) => { for (let i = 1; i < pts.length; i++) if (pts[i][0] >= q && pts[i][0] > pts[i - 1][0]) return lerp(pts[i - 1][1], pts[i][1], (q - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return 1e4; };
  return { top, start, warp, trench: s0, s100: lo, hot: warp(lo, 0), topAt: (q) => level(top, q), lowAt: (q) => level(low, q) };
});
/** The ground, from the trench up to the beach and the land behind it. */
const ground = (deep) => (x) => (x < COAST ? 10.9 * deep * (1 - smooth(clamp(x / COAST)) * 0.35 - 0.65 * clamp(x / COAST)) : -4.5 * smooth(clamp((x - COAST) / 50)) - 0.5 * wobble(x / 13, 4) * smooth(clamp((x - COAST) / 20)));

// The rock above the plate, seen very close: crystals that fit together with no gaps. The patch is larger than the page whenever it can be seen.
const STEP = 0.36, CRYSTALS = (() => {
  const at = (i, j) => { const k = i * 31 + j * 7; return [(i + (j & 1 ? 0.5 : 0) + 0.34 * spread(k, 1)) * STEP, (j * 0.88 + 0.32 * spread(k, 2)) * STEP]; }, all = [];
  for (let j = -30; j <= 30; j++) for (let i = -33; i <= 33; i++) { const c = at(i, j); let P = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((p) => [c[0] + p[0], c[1] + p[1]]);
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { if (!u && !v) continue; const o = at(i + u, j + v), d = [o[0] - c[0], o[1] - c[1]], m = (c[0] + o[0]) / 2 * d[0] + (c[1] + o[1]) / 2 * d[1], f = (p) => p[0] * d[0] + p[1] * d[1] - m, Q = []; P.forEach((a, n) => { const b = P[(n + 1) % P.length], x = f(a), y = f(b); if (x <= 0) Q.push(a); if (x * y < 0) Q.push([lerp(a[0], b[0], x / (x - y)), lerp(a[1], b[1], x / (x - y))]); }); P = Q; }
    all.push({ P, mid: [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length), n: (i + 40) * 101 + j + 40 }); }
  return all; })();
/** Coming close, the grain of the rock shows first and then the color of each crystal, all over the page at once. They thin out only where the words stand. see: what the reader sees, from the middle of the patch. */
function crystals(g, look, at, { wet, melted, see: [vx, vy, wx, wy], tall }) {
  const size = STEP / g.px, z = tall ? 0.8 : 1, grain = smooth(clamp((size / z - 17) / 11)), come = smooth(clamp((size / z - 25) / 30)), near = clamp((size - (tall ? 40 : 58)) / (tall ? 20 : 40)); if (grain < 0.004) return;
  const right = lerp(0.58, 1.4, phase(melted, 0, 0.5)), left = lerp(-0.4, 0.42, phase(melted, 0.4, 1)), fade = (c) => { const x = (c.mid[0] - vx) / (wx - vx), y = (c.mid[1] - vy) / (wy - vy); return tall ? smooth(clamp((0.81 - y) / 0.12)) : smooth(clamp((right - x) / 0.13)) * smooth(clamp((x - left) / 0.13)); };
  const seen = CRYSTALS.filter((c) => c.mid[0] > vx - 0.4 && c.mid[0] < wx + 0.4 && c.mid[1] > vy - 0.4 && c.mid[1] < wy + 0.4).map((c) => ({ ...c, a: fade(c) })).filter((c) => c.a > 0.02), hot = phase(melted, 0, 1), ink = mix(shade(look.basalt, -0.1), look.lava, hot), pen = lerp(0.6, 1.2, come);
  const tone = (n) => { const p = hash(n, 3), q = Math.round(hash(n, 4) * 3) / 3; return p < 0.56 ? mix(look.moss, look.basalt, 0.04 + 0.28 * q) : p < 0.8 ? mix(look.moss, look.cream, 0.16 + 0.22 * q) : p < 0.91 ? mix(look.moss, look.basalt, 0.42) : mix(look.rust, look.basalt, 0.4); };
  const shape = (c) => { const here = hot * (0.8 + 0.4 * hash(c.n, 6)), k = 0.985 - 0.15 * here, bend = (0.02 + 0.3 * here) * near, n = c.P.length, Q = c.P.map((p) => [lerp(c.mid[0], p[0], k), lerp(c.mid[1], p[1], k)]); return near > 0 ? Q.flatMap((p, i) => { const b = Q[(i + n - 1) % n], d = Q[(i + 1) % n], u = [lerp(p[0], b[0], bend), lerp(p[1], b[1], bend)], v = [lerp(p[0], d[0], bend), lerp(p[1], d[1], bend)]; return range(4, (j) => { const t = j / 3; return [0, 1].map((e) => (1 - t) ** 2 * u[e] + 2 * t * (1 - t) * p[e] + t * t * v[e]); }); }) : Q; };
  g.with({ at }, () => {
    const whole = seen.filter((c) => c.a > 0.99), rest = seen.filter((c) => c.a <= 0.99); if (whole.length) g.poly(whole.map((c) => c.P), { fill: ink, stroke: ink, width: 1.5, alpha: come }); for (const c of rest) g.poly(c.P, { fill: ink, stroke: ink, width: 1.5, alpha: c.a * come });
    if (near > 0) for (const c of seen) { const S = shape(c), col = tone(c.n), l = 0.16; g.with({ alpha: c.a * come }, () => { g.poly(S, { fill: g.linear([c.mid[0] - l, c.mid[1] - l], [c.mid[0] + l, c.mid[1] + l], [[0, shade(col, 0.3 * near)], [0.5, col], [1, shade(col, -0.28 * near)]]), stroke: look.edge, width: pen });
      const q = hash(c.n, 8) * 3, C = Math.cos(q), N = Math.sin(q); g.with({ clip: S }, () => g.line(range(3, (j) => { const o = (j - 1) * 0.075 + 0.02 * spread(c.n + j, 2), l = 0.05 + 0.09 * hash(c.n + j, 5); return [[c.mid[0] - C * l - N * o, c.mid[1] - N * l + C * o], [c.mid[0] + C * l - N * o, c.mid[1] + N * l + C * o]]; }), { stroke: shade(col, 0.5), width: 1, alpha: 0.55 * near })); }); }
    else { const kinds = new Map(); for (const c of seen) { const key = `${tone(c.n)}|${c.a > 0.99 ? 1 : c.a.toFixed(1)}`; if (!kinds.has(key)) kinds.set(key, { col: tone(c.n), a: c.a > 0.99 ? 1 : c.a, list: [] }); kinds.get(key).list.push(shape(c)); } for (const { col, a, list } of kinds.values()) { if (come > 0) g.poly(list, { fill: col, alpha: a * come }); g.poly(list, { stroke: look.edge, width: pen, alpha: a * grain * lerp(0.85, 1, come) }); } }
    const lines = []; for (const c of seen) c.P.forEach((p, i) => { const b = c.P[(i + 1) % c.P.length], m = (p[1] + b[1]) / 2, q = clamp(0.5 - m / 3 + 0.12 * spread(c.n + i, 9)), w = phase(wet, 0.66 * q, 0.66 * q + 0.3) * c.a ** 2; if (w > 0.13) lines.push([p, b, w]); });
    const thin = 0.036 * (1 - 0.72 * hot); for (let q = 1; q <= 4; q++) { const L = lines.filter((l) => clamp(Math.round(l[2] * 4), 1, 4) === q).map(([a, b]) => [a, b]); if (L.length) g.line(L, { stroke: look.quartz, thick: thin, alpha: (q / 4) * come, cap: "round" }); }
  });
}
const drop = (g, look, p, r) => { if (r < 0.4 * g.px) return; g.poly(range(28, (i) => { const a = (i / 28) * TAU, y = Math.sin(a), k = Math.max(0, -y); return [p[0] + r * Math.cos(a) * (1 - 0.5 * k ** 1.3), p[1] + r * y * (1 + 0.75 * k ** 2)]; }), { fill: look.quartz, stroke: look.edge, width: Math.min(1.1, r / g.px / 4) }); if (r > 4 * g.px) g.ellipse([p[0] - r * 0.38, p[1] + r * 0.12], r * 0.13, r * 0.3, { fill: look.ice, alpha: 0.85 }, 0.25); };
/** A crack, wide where it opens and closing to a point. An open outline, so nothing is drawn across its mouth. */
const split = (p, w) => { const n = p.length - 1; return [...p.map((q, i) => [q[0] - w * (1 - i / n) ** 0.8, q[1]]), ...p.map((q, i) => [q[0] + w * (1 - i / n) ** 0.8, q[1]]).reverse()]; };
/** Seawater in the plate: some is there from the start, some runs in along the cracks where the plate bends. It is squeezed out about 100 km down. */
function water(g, look, G, { t, amount, box }) {
  if (amount < 0.02) return; const move = t * SPEED, R = Math.min(Math.max(0.62, 2.3 * g.px), 10 * g.px) * amount * clamp((g.px - 0.01) / 0.02), far = 1 - clamp((g.px - 0.28) / 0.14), close = clamp((0.11 - g.px) / 0.04), first = Math.floor((G.trench - 330 - move) / GAP), last = Math.ceil((G.s100 + 60 - move) / GAP), see = (p) => p[0] > box[0] - 3 && p[0] < box[2] + 3 && p[1] > box[1] - 3 && p[1] < box[3] + 3;
  const cracks = [], soak = [], D = [];
  for (let j = first; j <= last; j++) {
    const s = j * GAP + move, from = s - G.trench, open = phase(from, -78, -22), deep = 5.5 + 5 * hash(j, 1); if (open > 0.02 && s < G.s100 + 6) { const heal = 1 - phase(from, 16, 62); if (heal > 0.02) { const z = deep * open, way = (n, q0, d0, dq, dd, seed) => range(n, (i) => { const u = i / (n - 1), q = z * (q0 + dq * u) + 0.32 * spread(i + j * 7, seed) * Math.min(1, z / 3) * (i ? 1 : seed === 3 ? 0 : 1), d = z * (d0 + dd * u) * heal; return G.warp(s + q, d); }), p = way(10, 0, 0, 0.55, 1, 3); if (see(p[0]) || see(p[9])) { soak.push(p.slice(3)); cracks.push(split(p, 0.27 * open)); for (const [i, dq, seed] of [[3, -0.3, 11], [5, 0.42, 12], [7, -0.2, 13]]) { const a = p[i], b = way(5, 0.55 * (i / 9), i / 9, dq * (0.7 + 0.6 * hash(j, seed)), 0.24, seed); b[0] = a; cracks.push(split(b, 0.13 * open)); soak.push(b); } } } }
    for (let k = 0; k < 11; k++) { // three run in along the crack, eight were there before. Far away we draw only some of them, larger.
      const id = j * 11 + k, old = k > 2, m = k - 3, size = k === 1 || (old && m % 4 === 2) ? far : old && m % 2 ? close : 1; if (size < 0.03) continue; const d = old ? 0.9 + 6.5 * ((((m * 3) % 8) + 0.2 + 0.6 * hash(id, 2)) / 8) : deep * (0.25 + 0.3 * k), q = old ? s + d * 0.55 + 1.5 + (GAP - 2.7) * ((m + 0.15 + 0.7 * hash(id, 4)) / 8) : s + d * 0.55, enter = old ? 1 : phase(from, -72 + k * 8, -30 + k * 9), out = q - G.s100 - 9 * spread(id, 5);
      if (enter < 0.02) continue; if (out <= 0) D.push([G.warp(q, d * enter), enter * size]); else { const e = G.warp(q - out, d), h = out * 1.05 + 2, to = WET + 6 * hash(id, 7); if (out < to) D.push([[e[0] + 1.6 * Math.sin(out / 5 + id) * smooth(out / 8), e[1] - h * smooth(clamp(out / 6))], size * (1 - phase(out / to, 0.72, 1))]); } } }
  if (cracks.length && g.px < 0.5) { const a = amount * clamp((0.5 - g.px) * 8); for (let i = 0; i < 6; i++) g.line(soak, { stroke: look.quartz, thick: 1.9 - i * 0.28, alpha: 0.045 * a, cap: "round", join: "round" }); g.line(cracks, { stroke: look.edge, width: 2.4, alpha: a, join: "round" }).poly(cracks, { fill: look.quartz, alpha: a }); }
  for (const [p, r] of D) if (see(p)) drop(g, look, p, R * r);
}
/** Melt on its way up. It gathers from many places in the hot rock, runs together, and climbs in drops strung along one crack, as on the volcano page. reach: how far up its first drop has come, 0 to 1. */
function climb(g, look, hx, low, reach, t) {
  const hot = look.lava, core = mix(shade(look.lava, 0.5), look.ochre, 0.4), px = g.px, big = 1 + 0.3 * clamp((px - 0.2) / 0.3);
  const at = (j, u) => { const w = (1 - u) ** 2.3; return [hx + 1.5 * Math.sin(u * 6.5) * (1 - u) + ((j - 3) / 3) * 15 * w + 1.1 * w * Math.sin(u * 19 + j * 2.1), lerp(low + 6 * spread(j, 61) - 1.2 * Math.abs(j - 3), 26, u)]; };
  const L = range(17, (i) => { const u = ((i + 0.5) / 17 + t * 0.022) % 1, p = at((i * 3) % 7, u); return { p, i, r: big * (0.8 + 2.3 * u ** 0.7 + 0.8 * hash(i, 62) ** 2) * smooth(clamp(u * 8)) * smooth(clamp((reach - u) * 7)) * smooth(clamp((1 - u) * 12)) }; }).filter((d) => d.r > 0.3 * px).sort((a, b) => b.p[1] - a.p[1]);
  for (const { p, r } of L) g.circle(p, r * 2.7, { fill: g.radial(p, r * 2.7, [[0, alpha(hot, 0.42)], [0.42, alpha(hot, 0.22)], [1, alpha(hot, 0)]]) });
  const k = smooth(clamp(reach * 8)) * clamp(0.2, 0.95 * px, 5 * px), roots = (z) => range(7, (j) => { const P = range(44, (i) => at(j, (i / 43) * reach)), w = (i) => k * z * clamp(i / 13) ** 0.8; return [...P.map((p, i) => [p[0] - w(i), p[1]]), ...P.map((p, i) => [p[0] + w(i), p[1]]).reverse()]; }), R = roots(1); g.poly(R, { stroke: look.edge, width: lerp(2.4, 1.3, clamp((px - 0.1) / 0.2)), join: "round" }).poly(R, { fill: hot }).poly(roots(0.36), { fill: core });
  const body = ({ p, r, i }, z) => range(36, (n) => { const a = (n / 36) * TAU, q = r * z * (1 + 0.07 * Math.sin(a * 2 + i + t * 0.4) + 0.045 * Math.sin(a * 3 + i * 2.3 - t * 0.3)); return [p[0] + 0.93 * q * Math.cos(a), p[1] + q * (Math.sin(a) > 0 ? 1.2 : 1) * Math.sin(a)]; }); // drops that touch run together, so all the outlines go down before the insides
  for (const [z, o] of [[1, { fill: look.edge, stroke: look.edge, width: 2.6 }], [1, { fill: hot }], [0.74, { fill: mix(hot, core, 0.6) }], [0.46, { fill: core }]]) for (const d of L) if (z === 1 || d.r > 3 * px) g.poly(body(d, z), o);
  for (const { p, r } of L) if (r > 4 * px) g.ellipse([p[0] - r * 0.34, p[1] - r * 0.42], r * 0.22, r * 0.13, { fill: shade(core, 0.65) }, -0.6);
}
/** A whole volcano standing behind the cut. */
function cone(g, look, at, w, h) {
  if (h < 1) return; const f = conePath({ w, h, mouth: w * 0.055 }), line = range(61, (i) => { const x = lerp(-w / 2, w / 2, i / 60); return [at[0] + x, at[1] - f(x)]; }), foot = range(21, (i) => { const a = (i / 20) * Math.PI; return [at[0] + (w / 2) * Math.cos(a), at[1] + w * 0.075 * Math.sin(a)]; }), all = [...line, ...foot], rock = mix(look.rust, look.basalt, 0.42);
  g.poly(all, { fill: g.linear([at[0] - w / 2, 0], [at[0] + w / 2, 0], [[0, shade(rock, 0.3)], [0.42, shade(rock, 0.12)], [0.56, shade(rock, -0.22)], [1, shade(rock, -0.42)]]) });
  g.with({ clip: all }, () => { const snow = range(25, (i) => { const x = lerp(-0.22, 0.22, i / 24) * w; return [at[0] + x, at[1] - h * (0.62 + 0.09 * (i % 2 ? 1 : -1) * (0.5 + hash(i, 3)))]; }); g.poly([[at[0] - w, at[1] - h * 2], [at[0] + w, at[1] - h * 2], ...snow.reverse()], { fill: g.linear([at[0] - w * 0.12, 0], [at[0] + w * 0.12, 0], [[0, look.ice], [0.5, shade(look.ice, -0.08)], [0.62, mix(look.ice, look.slate, 0.5)], [1, mix(look.ice, look.slate, 0.6)]]) });
    g.line(range(11, (i) => { const u = (i - 5) / 5.6; return range(7, (k) => { const q = 0.14 + (0.86 * k) / 6, x = u * (w / 2) * q; return [at[0] + x, at[1] - f(x) + w * 0.075 * (1 - Math.abs(u)) * q]; }); }), { stroke: look.edge, width: 0.8, alpha: 0.35 }); });
  g.poly(all, { stroke: look.edge, width: 1.3 });
}
const PEAK = [[-13, 0], [-11, 1.2], [-9.4, 1.9], [-8, 3.3], [-6.9, 3.6], [-5.4, 5.5], [-4.6, 5.8], [-3.2, 7.3], [-2.4, 7.4], [-1, 8.85], [0.4, 7.9], [1.1, 8], [2.6, 6.4], [3.3, 6.5], [5, 4.5], [6.2, 4.3], [7.9, 2.5], [9.4, 2], [11, 0.8], [13, 0]];
const CREST = PEAK.flatMap(([x, z], i) => { const b = PEAK[i + 1]; return b ? range(3, (k) => [lerp(x, b[0], k / 3) + (k ? 0.13 * spread(i * 3 + k, 41) : 0), Math.max(-0.5, lerp(z, b[1], k / 3) + (k ? 0.2 * spread(i * 3 + k, 42) : 0))]) : [[x, z]]; });
/** Mount Everest, 8.85 km tall, standing on y. A ridge comes toward us and parts the bright side from the dark one. The pale stripe under the top is the Yellow Band, about 8.2 to 8.6 km up. */
function everest(g, look, y) {
  const P = (L) => L.map(([x, z]) => [x - 1, y - z]), down = (c) => g.linear([0, y - 8], [0, y], [[0, c], [1, mix(c, look.sea, 0.42)]]), bright = mix(look.slate, look.cream, 0.4), dark = shade(look.slate, -0.42);
  const ridge = [[-0.75, 7.9], [0, 7.2], [-0.25, 6.3], [0.8, 5.4], [0.5, 4.3], [1.7, 3.2], [1.5, 2.2], [2.7, 1], [3, -0.5]], all = P([...CREST, [13, -0.5], [-13, -0.5]]), far = P([...CREST.slice(27), [13, -0.5], ...[...ridge].reverse()]);
  const jag = (z, seed) => P([[-10, 10], [10, 10], ...range(35, (i) => [9 - i * 0.53, z + (i % 2 ? 0.8 : -1.05) * (0.35 + hash(i, seed)) - 0.06 * (9 - i * 0.53)])]), rib = (x, z, d) => P([[x, z], [x + 0.5 * d, z * 0.8], [x + 0.25 * d, z * 0.62], [x + 1.1 * d, z * 0.4], [x + 0.9 * d, z * 0.2], [x + 1.6 * d, -0.5], [x + 3.4 * d, -0.5], [x + 2.2 * d, z * 0.3], [x + 1.7 * d, z * 0.55], [x + 0.9 * d, z * 0.78]]);
  g.poly(all, { fill: down(bright) });
  g.with({ clip: all }, () => {
    for (const [x, z] of [[-9.4, 1.9], [-6.9, 3.6], [-4.6, 5.8], [-2.4, 7.4]]) g.poly(rib(x, z, 1), { fill: look.basalt, alpha: 0.26 });
    g.poly(jag(5.9, 51), { fill: look.ice }); for (const [x, z] of [[-4.6, 5.8], [-2.4, 7.4]]) g.poly(rib(x, z, 1), { fill: look.slate, alpha: 0.22 });
    g.poly(P([[-3, 8.42], [2, 8.16], [2, 8.36], [-3, 8.62]]), { fill: mix(look.ochre, look.cream, 0.55), alpha: 0.85 });
    g.poly(far, { fill: down(dark) }).with({ clip: far }, () => { g.poly(jag(6.5, 53), { fill: mix(look.ice, look.slate, 0.55) }).poly(P([[-3, 8.42], [2, 8.16], [2, 8.36], [-3, 8.62]]), { fill: mix(look.ochre, look.slate, 0.6) }); for (const [x, z] of [[2.6, 6.4], [6.2, 4.3], [9.4, 2]]) g.poly(rib(x - 1.4, z, 0.9), { fill: look.ice, alpha: 0.1 }); });
    g.line([P([[-1, 8.85], ...ridge])], { stroke: look.edge, width: 1, alpha: 0.55 });
  });
  g.poly(all, { stroke: look.edge, width: 1.5, join: "round" });
}

export default {
  ask: "Why do volcanoes stand in a row beside the deepest trenches in the sea?",
  live: true, still: 5,
  opening: { dip: 44, deep: 2.6, x0: -190, x1: 330, base: 196, back: 228, reach: 1, wet: 0, seep: 0, melted: 0, rise: 0, raise: 0, everest: 0, push: 0, mark: 0 },
  frame: [-200, -150, 640, 360], tall: [-120, -190, 440, 420],
  title: { set: { rise: 1, x0: -270 }, frame: [-166, -240, 612, 383], tall: [-46, -340, 312, 392], at: "tl", room: [0, 0, 1, 1] },
  beats: [
    { say: "The floor of the ocean creeps toward the land, a few centimeters a year. It is heavier than the land, so here it bends and slides underneath.", at: "tl", set: { reach: 0.208, push: 1, x0: -270 }, frame: [-200, -98, 640, 304], tall: [-110, -84, 274, 380], room: [0, 0.22, 1, 1] },
    { say: "The bend drags the sea floor down into a trench. In the deepest one Mount Everest would be covered, with 2 kilometers of water above its top.", at: "bl", on: "basalt", set: { deep: 1, back: 1, everest: 1, reach: 0.52 }, frame: [-28, -4.6, 56, 23], tall: [-12, -9, 24, 37] },
    { say: "This slab of sea floor is part of a moving plate. It has been under water for millions of years, so its rock is wet. As it bends it cracks, and more seawater runs in.", at: "bl", on: "basalt", set: { deep: 1, back: 18, wet: 1 }, frame: [-56, 1.6, 42, 17], tall: [-45, 1.2, 17, 23] },
    { say: "The wet plate sinks and gets squeezed and heated. About 100 kilometers down, the water is driven out of it and rises into the hot rock above.", at: "r", flood: "rust", set: { wet: 1 }, frame: [124, 58, 62, 62], tall: [130, 60, 52, 62] },
    { say: "That rock is hot, but it is solid. Its crystals fit together with no gaps. The water works its way in along their edges.", at: "r", flood: "rust", set: { ...NEAR, wet: 1, seep: 0.62 }, frame: [150.58, 77.77, 3.95, 2.47], tall: [150.50, 77.65, 2.3, 2.7], room: [0, 0, 1, 1] },
    { say: "Now the rock melts, though nothing got hotter.", size: "l", at: "l", flood: "rust", set: { ...NEAR, wet: 1, seep: 1, melted: 1 }, frame: [148.77, 77.77, 3.95, 2.47], tall: [150.50, 77.65, 2.3, 2.7], room: [0, 0, 1, 1] },
    { say: "Water lowers the temperature at which rock melts, the way salt melts ice on a cold road. Melted rock is lighter than solid rock, so it rises.", at: "r", flood: "rust", set: { ...NEAR, wet: 1, seep: 1, melted: 1, rise: 0.3 }, frame: [130, 53, 44, 46], tall: [135, 48, 32, 50] },
    { say: "The melted rock breaks out on top and builds a volcano. Some of the old seawater comes out too, as steam.", at: "l", set: { wet: 1, seep: 1, melted: 1, rise: 1, ...NEAR }, frame: [72, -116, 222, 226], tall: [88, -118, 150, 246] },
    { say: "Lift the land off. The plate is 100 kilometers down along one long line beside the trench. Water comes out all along that line, so the volcanoes above it stand in a row.", at: "tl", set: { wet: 1, rise: 1, raise: 1, mark: 1 }, frame: [-376, -300, 830, 519], tall: [-54, -372, 482, 850], room: [0, 0, 1, 1] },
  ],
  play: { say: "Tilt the plate. The volcanoes follow the place where it is 100 kilometers down. Find the slope that puts them out.", at: "tl", set: { wet: 1, rise: 1, mark: 1, raise: 1, dip: 33 }, frame: [-376, -300, 830, 519], tall: [-54, -372, 482, 850], room: [0, 0, 1, 1] },
  handles: [{ key: "dip", min: 14, max: 66, label: "Slope of the sinking plate, in degrees", from: 10, value: (s) => `The plate slopes ${Math.round(s.dip)} degrees. ${s.dip < 25 ? "No volcanoes: hardly any of it gets deep enough under the land" : `The volcanoes stand ${Math.round(plate(s.dip, s.deep).hot[0])} kilometers from the trench`}`, at: (s) => { const G = plate(s.dip, s.deep); return G.warp(G.trench + 196, 14); } }],
  thumb: 0, strip: [1, 4, 6, 9],
  draw(g, s, env) {
    const G0 = plate(s.dip, s.deep), [a0, b0, a1, b1] = env.view, W = a1 - a0, w = smooth(clamp((90 - W) / 45)) * smooth(clamp((W - (env.tall ? 2.6 : 4.4)) / 6)) * (s.seep > 0 || s.wet > 0 ? 1 : 0) * smooth(clamp(s.seep * 6)) * (1 - smooth(clamp(s.rise / 0.3))), fx = env.tall ? 0.5 : lerp(0.27, 0.73, s.melted), go = [(lerp(a0, a1, fx) - G0.hot[0] - 1) * w, (lerp(b0, b1, env.tall ? 0.42 : 0.5) - G0.hot[1] + 21) * w];
    g.with({ at: go }, () => paint(g, s, env, [a0 - go[0], b0 - go[1], a1 - go[0], b1 - go[1]]));
  },
  notes: {
    answer: "The sea floor bends down into a trench and sinks under the land or under other sea floor, carrying seawater inside its rock. About 100 kilometers down the water is driven out. It makes the hot rock above melt at a lower temperature. The melt rises, and because the plate reaches that depth along a line, the volcanoes stand in a line. This sinking is called subduction.",
    meet: [["The Ring of Fire", "Most of the active volcanoes on land stand around the edge of the Pacific, beside trenches where the sea floor is sinking."], ["The top of Mount Everest", "The rock up there holds pieces of old sea animals. It rode north on the edge of India, while the floor of the ocean in between sank under Asia, until the two lands met."], ["Peru", "Under much of Peru the plate slides in almost flat. That part of the Andes has no active volcanoes."], ["The largest earthquakes", "The strongest ever measured, in Chile in 1960, came from a plate that had been stuck as it slid under South America. The ground shook for about ten minutes."]],
    number: ["100 km", "About how far down the sinking plate is, straight below most of the volcanoes it feeds. On this page the volcanoes are drawn about ten times too tall, and in the wide views the sea is too deep, so you can see them."],
    wrong: ["The sinking plate melts and feeds the volcanoes.", "Most of the plate stays solid, because it is still cold. The rock above it does the melting, once water from the plate gets in."],
    about: { name: "Subduction", wiki: "https://en.wikipedia.org/wiki/Subduction" }, see: ["geology/plate-tectonics", "geology/volcano", "chemistry/melting", "geology/fault"],
  },
};
/** Small waves on the top of the sea. */
function waves(g, look, a, b, back) { if (back < 60) return; const L = []; for (let i = 0; i < 46; i++) { const x = lerp(a + 6, b - 14, hash(i, 21 + a)), y = back * (0.05 + 0.9 * hash(i, 22)), p = at3([x, y, 0]), w = 3 + 4 * hash(i, 23); if ((b - a) * back / 1100 < i) break; L.push([[p[0], p[1]], [p[0] + w * 0.5, p[1] - 0.7], [p[0] + w, p[1]], [p[0] + w * 1.5, p[1] - 0.7]]); } if (L.length) g.line(L, { stroke: shade(look.sea, 0.45), width: 1, alpha: 0.7 }); }
/** Low hills on the land, away from the volcanoes. */
function hills(g, look, a, b, back, hx) { const H = range(34, (i) => ({ i, x: lerp(a, b - 8, hash(i, 31)), y: back * (0.06 + 0.88 * hash(i, 32)), r: 3 + 3.4 * hash(i, 33) })).filter((h) => Math.abs(h.x - hx) > 34 && back > 40).sort((p, q) => q.y - p.y), c = mix(look.moss, look.basalt, 0.18); for (const h of H) { const p = at3([h.x, h.y, 4]), k = clamp((Math.abs(h.x - hx) - 34) / 8) * clamp(34 * clamp(back / 170) - h.i), r = h.r * k, P = range(13, (i) => { const u = i / 12; return [p[0] + (u * 2 - 1) * r * 1.7, p[1] - r * Math.sin(u * Math.PI) ** 1.3]; }); if (r > 0.3) g.poly(P, { fill: g.linear([p[0] - r, 0], [p[0] + r * 1.5, 0], [[0, shade(c, 0.22)], [1, shade(c, -0.3)]]), stroke: look.edge, width: 0.8 }); } }
/** The whole block. box: what the reader can see. */
function paint(g, s, env, box) {
    const { look } = env, G = plate(s.dip, s.deep), t = env.t, { x0, x1, back } = s, base = s.base + (env.tall ? 225 * smooth(clamp((back - 60) / 168)) : 0), land = ground(s.deep), hx = G.hot[0], alive = smooth(clamp((s.dip - 22) / 7)), lift = (env.tall ? -186 : -112) * s.raise, body = mix(look.basalt, look.rust, 0.36), v = [back * LEAN[0], -back * LEAN[1]];
    const rise = s.rise * alive, blobs = phase(rise, 0, 0.45), pool = phase(rise, 0.35, 0.6), pipe = phase(rise, 0.5, 0.72), tall = s.rise > 0 ? phase(s.rise, 0.55, 1) * lerp(0.4, 1, alive) * smooth(clamp((x1 - 12 - hx) / 40)) : 0, puff = phase(rise, 0.75, 1), wide = tall ** 0.5 * smooth(clamp(tall * 5));
    const cover = G.top.slice(G.start).filter((p) => p[0] <= x1 && p[1] <= base), end = G.top.slice(G.start).find((p) => p[0] > x1 || p[1] > base); if (end && cover.length) { const a = cover.at(-1), u = Math.min(end[0] > x1 ? (x1 - a[0]) / (end[0] - a[0]) : 1, end[1] > base ? (base - a[1]) / (end[1] - a[1]) : 1); cover.push([lerp(a[0], end[0], u), lerp(a[1], end[1], u)]); }
    const meets = cover.at(-1), out = meets[1] < base - 0.01, L0 = Math.max(0, x0), sheet = cover.filter((p) => p[0] >= x0); if (x0 > 0) sheet.unshift([x0, G.topAt(x0)]);
    const slabEnd = G.trench + s.reach * 600, HOT = shade(look.rust, -0.05);
    if (g.px > 0.2 && back > 20) under(g, look, x0, out ? x1 : lerp(meets[0], x1, 1 - s.raise), base, back, 0.4);
    // ---- the lower piece: the sinking plate, and what is under it
    const tide = g.linear([Math.min(x0, -60), 0], [40, v[1]], [[0, shade(look.sea, 0.16)], [1, shade(look.sea, 0.03)]]);
    if (x0 < 0) { const lap = s.raise > 0.004 ? 0 : 1.2; g.poly([[x0, 0], [lap, 0], [v[0] + lap, v[1]], [x0 + v[0], v[1]]], { fill: tide, stroke: s.raise > 0.01 ? look.edge : undefined, width: 1.1 }); waves(g, look, x0, 0, back); }
    if (s.raise > 0.004) { roof(g, look, sheet, back, () => shade(look.basalt, 0.1)); g.line([0.2, 0.4, 0.6, 0.8].map((k) => sheet.map((p) => [p[0] + v[0] * k, p[1] + v[1] * k])), { stroke: look.edge, width: 0.8, alpha: 0.35 }); const b = floor(0) * s.deep; if (x0 < 0) g.poly([[0, 0], v, [v[0], v[1] + b], [0, b]], { fill: shade(look.sea, -0.25), stroke: look.edge, width: 1, alpha: 0.82 });
      const a = G.hot, b2 = [a[0] + v[0], a[1] + v[1]], k = phase(s.raise, 0.3, 0.8) * s.mark * smooth(clamp((x1 + 2 - hx) / 16)); if (k > 0.02) g.line([a, b2], { stroke: look.edge, thick: 5.4 * k }).line([a, b2], { stroke: look.quartz, thick: 3.2 * k });
      if (k > 0.02) for (const [i, y] of ROW.entries()) { const p = [a[0] + y * LEAN[0], a[1] - y * LEAN[1]]; for (let n = 0; n < 9; n++) { const u = (n / 9 + t * 0.05 + i * 0.13) % 1; drop(g, look, [p[0], p[1] - 3 - u * (16 - lift)], 2.5 * k * Math.min(1, u * 8, (1 - u) * 8)); } } }
    const lower = [[x0, x0 < 0 ? 0 : sheet[0][1]], ...(x0 < 0 ? [[0, 0]] : []), ...sheet, ...(out ? [[x1, base]] : []), [x0, base]];
    g.poly(lower, { fill: HOT });
    g.with({ clip: lower }, () => {
      strata(g, look, { layers: [{ kind: "mantle", color: HOT, h: 420 }], x0, x1, y: 0, mark: 15, line: 0, rough: 0, marks: 0.7 });
      if (x0 < 0) sea(g, look, { x0: x0 - 2, x1: 0.2, level: 0, bed: (x) => floor(Math.min(0, x)) * s.deep + 0.5, over: 13 * s.deep });
      const a = Math.max(0, G.trench - 430), z = slabEnd; if (g.px < 0.4) g.line(range(200, (i) => G.warp(lerp(G.trench - 60, Math.min(z, G.trench + 140), i / 199), 0.7)), { stroke: mix(look.cream, look.slate, 0.35), thick: 1.4 }); // no hot rock shows through where the plate bends
      strata(g, look, { layers: [{ kind: "shale", color: mix(look.cream, look.slate, 0.35), h: 0.9, mark: 1.2 }, { kind: "basalt", h: 7.1, mark: 4.2 }, { kind: "mantle", color: body, h: THICK - 8, mark: 13 }], x0: a, x1: z, warp: G.warp, slide: (t * SPEED) % 1e4, rough: 0.25, step: 5, marks: 0.8 });
      const q = [...range(120, (i) => G.warp(lerp(a, z, i / 119), 0)), ...range(120, (i) => G.warp(lerp(z, a, i / 119), THICK))]; g.poly(q, { stroke: look.edge, width: 1.5, join: "round" });
    });
    if (x0 < 0) g.line([[x0, 0], [0, 0]], { stroke: look.ice, width: 1.6, alpha: 0.85 });
    // ---- the upper piece: the land, and the hot rock under it
    g.with({ at: [0, lift] }, () => {
      const beach = range(41, (i) => { const y = (i / 40) * back, x = COAST + 3 * wobble(y / 17, 8) * smooth(clamp(y / 20)); const X = Math.max(x, L0); return at3([X, y, -land(X)]); }), right = [x1 + v[0], land(x1) + v[1]], turf = mix(look.moss, look.ochre, 0.36);
      if (back > 0.5) { if (L0 < COAST) { g.poly([[L0, 0], [COAST, 0], ...beach, [L0 + v[0], v[1]]], { fill: tide }); waves(g, look, L0, COAST, back); if (s.raise > 0.01) g.line([[L0, 0], [L0 + v[0], v[1]], beach.at(-1)], { stroke: look.edge, width: 1.1, alpha: clamp(s.raise * 5) }); }
        const front = range(60, (i) => { const x = lerp(Math.max(COAST, L0), x1, i / 59); return [x, land(x)]; }), rear = front.map((p) => [p[0] + v[0], p[1] + v[1]]).reverse(); g.poly([...front, ...rear, ...[...beach].reverse()], { fill: g.linear([COAST, 0], [x1, v[1]], [[0, mix(turf, look.cream, 0.28)], [0.35, turf], [1, shade(turf, -0.12)]]), stroke: look.edge, width: 1.2 }); if (L0 < COAST) g.line(beach, { stroke: look.cream, thick: 2.2 }).line(beach, { stroke: look.edge, width: 1 });
        hills(g, look, Math.max(COAST, L0) + 12, x1, back, hx); }
      const below = Math.min(base, out ? meets[1] : base), bands = [[land(x1), 35, "granite"], [35, 62, mix(look.slate, look.rust, 0.42)], [62, base, shade(look.rust, -0.05)]].map(([a, b, c]) => [a, Math.min(b, below), c]).filter(([a, b]) => b - a > 0.3); if (back > 0.5) { if (out) { const lo = Math.min(base, G.lowAt(x1)), cut = [[meets[1], Math.min(base, meets[1] + 9), "basalt"], [Math.min(base, meets[1] + 9), lo, body], [lo, base, shade(look.rust, -0.08)]].filter(([a, b]) => b - a > 0.3); if (cut.length) g.with({ at: [0, -lift] }, () => flank(g, look, { x: x1, depth: back, bands: cut })); } if (bands.length) flank(g, look, { x: x1, depth: back, bands }); }
      for (const y of [...ROW].reverse()) if (y && y < back - 8 && tall > 0.01) { const p = at3([hx, y, -land(hx) - 2]), k = smooth(clamp((back - 8 - y) / 16)); smoke(g, look, [p[0], p[1] - CONE.h * tall * 0.76 * k], { size: 30 * puff * k, t: t + y, lean: 0.75, n: 11 }); cone(g, look, p, CONE.w * wide * k, CONE.h * tall * k); }
      const skin = range(90, (i) => { const x = lerp(L0, x1, i / 89); return [x, land(x)]; }), foot = [[x1, out ? meets[1] : base], ...(out ? [] : [[meets[0], base]]), ...[...sheet].reverse()], upper = [...skin, ...foot]; let chamber = null;
      g.poly(upper, { fill: HOT });
      g.with({ clip: upper }, () => {
        strata(g, look, { layers: [{ kind: "mantle", color: HOT, h: 420 }], x0: L0, x1, y: 58, mark: 15, line: 0, rough: 0, marks: g.px < 0.12 ? 0 : 0.6 });
        const glow = Math.max(phase(s.wet, 0.4, 1) * 0.7, blobs) * alive * phase(s.reach, 0.3, 0.6) * clamp((g.px - 0.012) / 0.03), z = [hx + 1, G.hot[1] - 21]; if (glow > 0.01) g.with({ at: z, rot: 0.35, scale: [1, 0.64] }, () => g.circle([0, 0], 28, { fill: g.radial([0, 0], 28, [[0, alpha(look.lava, 0.5 * glow)], [0.35, alpha(look.lava, 0.36 * glow)], [0.7, alpha(look.lava, 0.12 * glow)], [1, alpha(look.lava, 0)]]) }));
        strata(g, look, { layers: [{ kind: "granite", h: (x) => 35 - land(x), mark: 8 }, { kind: "schist", color: mix(look.slate, look.rust, 0.42), h: 27, mark: 10 }], x0: Math.max(-2, x0), x1, y: land, rough: 1.4, marks: 0.8 }); g.line([[L0, 62], [x1, 62]], { stroke: look.edge, width: 1.1 });
        // mud scraped off the plate and piled up against the land
        if (x0 < 64) { const W = [...range(20, (i) => { const x = (i / 19) * 34; return [x, land(x)]; }), [44, 30], [64, G.topAt(64) + 6], [0, G.topAt(64) + 6]]; g.poly(W, { fill: mix(look.cream, look.slate, 0.42), stroke: look.edge, width: 1 }).line(range(9, (i) => { const x = 2.4 + i * 3.7, y = land(x), D = G.topAt(x + 9 + i) - y; return range(9, (k) => { const u = k / 8; return [x + (9 + i) * u ** 1.5, y + D * u ** 0.8]; }); }), { stroke: look.edge, width: 0.9, alpha: 0.6 }); }
        crystals(g, look, z, { wet: s.seep, melted: s.melted, tall: env.tall, see: [box[0] - z[0], box[1] - z[1], box[2] - z[0], box[3] - z[1]] });
        if (blobs > 0.01) climb(g, look, hx, G.hot[1] - 19, blobs, t);
        const room = chamber = range(44, (i) => { const a = (i / 44) * TAU, k = 1 + 0.09 * Math.sin(3 * a + 1) + 0.05 * Math.sin(5 * a); return [hx + 17 * pool * k * Math.cos(a), 22 + 6.4 * pool * k * Math.sin(a)]; });
        if (pool > 0.02) melt(g, look, room, { t });
      });
      if (x0 < COAST) g.with({ clip: [[L0 - (s.raise > 0.004 || x0 > 0 ? 0 : 1), -1], [COAST + 1, -1], [COAST + 1, 60], [L0 - (s.raise > 0.004 || x0 > 0 ? 0 : 1), 60]] }, () => sea(g, look, { x0: L0 - (s.raise > 0.004 || x0 > 0 ? 0.2 : 2), x1: COAST, level: 0, bed: (x) => Math.max(0, land(x)), over: 13 * s.deep }));
      g.line(skin, { stroke: look.edge, width: 1.4 });
      if (hx < x1 + 40) { const y1 = lerp(17, land(hx) + 1.5 - (wide > 0 ? conePath({ w: CONE.w * wide, h: CONE.h * tall, mouth: CONE.w * 0.055 * wide })(0) : 0), pipe); if (pipe > 0.01) smoke(g, look, [hx, y1 + 2.5], { size: 52 * puff, t, lean: 0.62 }); if (tall > 0.01) volcano(g, look, { at: [hx, land(hx) + 1.5], w: CONE.w * wide, h: CONE.h * tall, mouth: CONE.w * 0.055 * wide, skins: 9 });
        if (pipe > 0.01) { vein(g, look, [[hx, 20], [hx + 0.7, lerp(20, y1, 0.35)], [hx - 0.5, lerp(20, y1, 0.7)], [hx, y1]], 2.5 * smooth(clamp(pipe * 6)), { t, from: chamber }); if (puff > 0.5 && s.wet > 0.02) for (let i = 0; i < 7; i++) { const u = (i / 7 + t * 0.035) % 1; drop(g, look, [hx + 52 * (0.62 * u ** 1.7 + 0.1 * Math.sin(i * 2.4) * u), y1 - 3 - 60 * u ** 0.75], Math.max(1, 2.4 * g.px) * s.wet * (puff * 2 - 1) * Math.min(1, u * 9, (1 - u) * 5)); } } }
      if (x0 > 0) g.line([[x0, land(x0)], [x0, sheet[0][1]]], { stroke: look.edge, width: 1.7 }); g.line([[x1, land(x1)], ...foot.slice(0, out ? 1 : 2)], { stroke: look.edge, width: 1.5 }); if (s.raise > 0.002) g.line([...foot, [L0, 0]], { stroke: look.edge, width: 1.7, alpha: clamp(s.raise * 8) });
    });
    if (s.raise < 0.004) g.with({ clip: [[x0, -200], [x1, -200], [x1, base], [x0, base]] }, () => water(g, look, G, { t, amount: s.wet, box })); else if (s.wet > 0) g.with({ clip: lower }, () => water(g, look, G, { t, amount: s.wet, box }));
    g.line([[x0, lower[0][1]], [x0, base], [out ? x1 : lerp(x1, meets[0], clamp(s.raise * 8)), base]], { stroke: look.edge, width: 1.7 });
    if (s.push > 0.01) push(g, look, [env.tall ? -98 : -168, 52], [(env.tall ? -98 : -168) + 74 * s.push, 52], { thick: 12, alpha: clamp(s.push * 4) });
    if (s.mark > 0.02 && s.raise > 0.5 && hx < x1 - 4) { const p = G.warp(G.s100 + (env.tall ? 66 : 34), 0), k = env.tall ? 0.42 : 0.3; g.label("100 km\ndown", [p[0] + v[0] * k, p[1] + v[1] * k], { size: 15, color: look.cream, alpha: s.mark * (2 * s.raise - 1) * smooth(clamp((x1 - 24 - hx) / 24)) }); }
    // Mount Everest, lowered into the deepest trench
    if (s.everest > 0.002) { const y = 10.9 * s.deep - 60 * (1 - smooth(s.everest)) ** 1.4 * (1 / Math.max(0.3, s.everest)), bed = range(611, (i) => { const x = lerp(COAST, -60, i / 610); return [x, (x > 0 ? land(x) : floor(x) * s.deep) + 0.14]; });
      g.with({ clip: [[-60, -90], [60, -90], ...bed] }, () => everest(g, look, y)); g.line(bed.filter(([x]) => x > -12.95 && x < 9.7), { stroke: look.edge, width: 1.4, alpha: phase(s.everest, 0.7, 1) });
      const a = phase(s.everest, 0.9, 1); if (a > 0) { g.dim([-2, 0], [-2, y - 8.85], "2 km", { off: 0, alpha: a, stroke: look.ice, color: look.ice }); g.label(env.tall ? "Mount\nEverest" : "Mount Everest", env.tall ? [-11.2, y - 7.6] : [6.6, y - 5.2], { anchor: "start", size: 15, color: look.ice, alpha: a }); } }
    if (s.mark > 0.02 && s.raise < 0.5 && hx < x1) { const a = s.mark * (1 - 2 * s.raise); g.line([[hx, G.hot[1]], [hx, 31]], { stroke: look.cream, width: 1.6, dash: [5, 5], alpha: a }); g.circle(G.hot, 3.2, { fill: look.quartz, stroke: look.edge, width: 1.2, alpha: a }); g.label("100 km", [hx + 5, 74], { anchor: "start", size: 15, color: look.cream, alpha: a }); }
}
