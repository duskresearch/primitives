// The whole gut, laid out in millimeters at its true length and width and cut open: gullet, stomach, small intestine, large intestine.
// We look at it from the front, so the stomach bulges to our right and the food travels to our left. gut(true) is packed for a phone.
import { TAU, add, clamp, hash, lerp, mod, perp, polar, range, spread, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ribbon, track, wax } from "./parts.mjs";

const OUT = 13.6, IN = 11, FOLD = 9, STEP = 28, BENT = 20;
export const wheat = (look) => mix(look.nerve, look.bone, 0.42), crust = (look) => mix(shade(look.nerve, -0.42), look.muscle, 0.35);

/** Straight runs joined by quarter turns of radius r. Every corner is square. */
function road(pts, r) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = pts.slice(i - 1, i + 2), u = unit(sub(a, b)), v = unit(sub(c, b)), o = add(add(b, u, r), v, r), a0 = Math.atan2(-v[1], -v[0]), a1 = Math.atan2(-u[1], -u[0]), da = mod(a1 - a0 + Math.PI, TAU) - Math.PI; for (let k = 0; k <= 14; k++) out.push(polar(r, a0 + (da * k) / 14, o)); }
  return [...out, pts.at(-1)];
}

export function gut(tall) {
  // the small intestine, from the stomach's way out to the side of the large one
  const small = tall
    ? road([[-70, 424], [-110, 424], [-110, 800], [-70, 800], [-70, 482], [-30, 482], [-30, 800], [10, 800], [10, 482], [50, 482], [50, 842], [-152, 842], [-152, -92], [-192, -92], [-192, 800], [-232, 800], [-232, 690], [-262, 690]], BENT)
    : road([[-70, 424], [-110, 424], [-110, -96], [-150, -96], [-150, 460], [-190, 460], [-190, -96], [-230, -96], [-230, 460], [-270, 460], [-270, -96], [-310, -96], [-310, 460], [-350, 460], [-350, 372], [-384, 372]], BENT);
  const bend = tall ? [-90, 800] : [-170, 460];
  const T = track(small); let dive = 0, best = 1e9; for (let d = 0; d < T.L; d += 0.5) { const p = T.at(d).p, e = Math.hypot(p[0] - bend[0], p[1] - bend[1]); if (e < best) [best, dive] = [e, d]; }
  const S = []; for (let d = 0; d < T.L; d += Math.abs(d - dive) < 60 ? 0.35 : 0.95) { const { p } = T.at(d), a = T.at(Math.max(0, d - 1)).p, b = T.at(Math.min(T.L, d + 1)).p; S.push({ d, p, n: perp(unit(sub(b, a))) }); }
  const under = Math.sign(S.reduce((q, x) => (Math.abs(x.d - dive) < Math.abs(q.d - dive) ? x : q)).n[1]), quiet = (d) => 1 - Math.exp(-(((d - dive) / 62) ** 4));
  // folds that run around the inside, in pairs, with a clear stretch where the camera goes in
  for (const x of S) x.f = [1, -1].map((m) => { const v = (x.d - dive) / FOLD, k = Math.floor(v), e = (v - k - 0.5) * FOLD + spread(k, m + 3); return (3.3 + 1.9 * hash(k, m + 7)) * Math.exp(-((e / 1.25) ** 4)) * clamp(x.d / 12); });
  const squeeze = (d, t) => 1 - 0.36 * quiet(d) * Math.max(0, Math.sin(TAU * (d / 170 - t / 8))) ** 8;
  // where the short fingers of the lining stand, counted along each side
  const edge = (x, m, w = 1) => add(x.p, x.n, m * (IN - x.f[m > 0 ? 0 : 1]) * w), acc = [1, -1].map((m) => { let s = 0; return S.map((x, i) => (i ? (s += Math.hypot(...sub(edge(x, m), edge(S[i - 1], m))) / 0.3) : 0)); });
  const colon = track(tall ? road([[-284, 770], [-284, -76], [-350, -76], [-350, 868]], 33) : road([[-406, 452], [-406, -84], [-472, -84], [-472, 492]], 33)), join = colon.pts[0];
  const pouch = (d) => (0.78 + 0.22 * Math.abs(Math.sin((Math.PI * d) / 36)) ** 0.7) * (1 - 0.45 * clamp((d - colon.L + 60) / 60)), tip = through([add(join, [4, 12]), add(join, [10, 32]), add(join, [-2, 44]), add(join, [-14, 36])].map((p) => (tall ? p : [p[0], p[1] - 12])), 6);
  const gullet = track(through([[0, -60], [0, -20], [0, 0], [0, 80], [0, 170], [1, 215], [8, 242], [26, 264], [48, 292], [54, 330]], 10)), zero = 60;
  const tube = gullet.pts.filter((p) => p[1] > -4 && p[1] < 296), along = [0]; for (let i = 1; i < tube.length; i++) along.push(along[i - 1] + Math.hypot(...sub(tube[i], tube[i - 1])));
  const AXIS = through([[-72, 424], [-40, 425], [-8, 420], [24, 402], [50, 368], [62, 325], [66, 290], [64, 262]], 10), RAD = [13, 20, 31, 41, 48, 50, 48, 45], NS = AXIS.length - 1;

  return {
    B: [bend[0], bend[1] + IN - 0.8],
    draw(g, look, t, V, px) {
      const seen = (x0, y0, x1, y1) => V[0] < x1 && V[2] > x0 && V[1] < y1 && V[3] > y0, lining = mix(look.muscle, look.bone, 0.36), close = V[2] - V[0] < 38 && V[3] - V[1] < 24, food = wheat(look);
      const bites = [0, 1, 2].map((k) => mod(t * STEP + 38 + k * 115, 345) - 40), parts = [];
      // each part: a function that gives its outline e millimeters fatter, and the outline of its inside
      const run = close ? S.filter((x) => Math.abs(x.d - dive) < 64) : S, W = run.map((x) => squeeze(x.d, t));
      const sides = (f) => [...run.map((x, i) => add(x.p, x.n, f(x, i, 0))), ...run.map((x, i) => add(x.p, x.n, -f(x, i, 1))).reverse()];
      parts.push({ out: (e) => sides((x, i) => OUT * (0.4 + 0.6 * W[i]) + e), in: (e) => sides((x, i, m) => (IN - x.f[m]) * W[i] + e) });
      if (!close) {
        if (seen(-60, -20, 60, 300)) { const r = (q) => { let v = 5 + 9 * Math.exp(-q / 9); for (const b of bites) v = Math.max(v, 0) + 5.6 * Math.exp(-(((q - b) / 17) ** 4)) - 4.2 * Math.exp(-(((q - b + 31) / 12) ** 2)); return Math.max(0.7, v); }, thick = (v) => 3.2 + 3.6 / (0.6 + v * 0.3); parts.push({ gullet: true, r, thick, out: (e) => ribbon(tube, along.map((q) => r(q) + thick(r(q)) + e)), in: (e) => ribbon(tube, along.map((q) => r(q) + e)) }); }
        if (seen(-80, 200, 125, 470)) { const wave = (u) => { let v = 1; for (const k of [0, 1]) { const c = 0.8 - 0.8 * mod(t / 16 + k / 2, 1); v -= 0.5 * (1 - c / 0.8) ** 0.7 * clamp((0.8 - c) * 8) * clamp(c * 9) * Math.exp(-(((u - c) / 0.05) ** 2)); } return v; }, rad = (i) => { const v = (i / NS) * 7, k = Math.min(6, Math.floor(v)); return lerp(RAD[k], RAD[k + 1], v - k) * wave(i / NS); }; parts.push({ stomach: true, rad, out: (e) => ribbon(AXIS, AXIS.map((_, i) => rad(i) + e), true), in: (e) => ribbon(AXIS, AXIS.map((_, i) => Math.max(2.2, rad(i) - 4.6 - (1.5 + 1.5 * Math.sin(i * 1.45)) * clamp((i - 5) / 12)) + e), true) }); }
        if (seen(-520, -140, -240, 900)) { const d = range(Math.floor(colon.L / 2.5), (i) => i * 2.5).reverse(), pts = d.map((q) => colon.at(q).p); parts.push({ out: (e) => ribbon(tip, (u) => 5 - u + e * 0.6, true), in: () => ribbon(tip, 1.6, true) }, { out: (e) => ribbon(pts, d.map((q) => 26.8 * pouch(q) + e), true), in: (e) => ribbon(pts, d.map((q) => 26.8 * pouch(q) - 4.4 + e), true) }); }
      }
      const O = parts.map((p) => p.out(0));
      g.with({ at: [3.5, 6] }, () => { for (const o of O) g.poly(o, { fill: look.shadow, alpha: 0.55 }); });
      for (const o of O) g.poly(o, { stroke: look.edge, width: 2.6, join: "round" });
      for (const o of O) g.poly(o, { fill: shade(look.muscle, -0.3) });
      g.with({ at: [-0.5, -0.75] }, () => { for (const p of parts) g.poly(p.out(-1.1), { fill: look.muscle }); });
      g.with({ at: [-0.9, -1.3] }, () => { for (const p of parts) if (!p.stomach) g.poly(p.out(-1.9), { fill: shade(look.muscle, 0.16) }); });
      // the ring muscle, cut across, shows as a row of dots
      if (px > 4) for (const p of parts) if (p.gullet) for (let q = 2; q < along.at(-1) - 20; q += 3.1) { const c = gullet.at(q + zero - 2), n = perp(c.dir), r = p.r(q), w = p.thick(r); for (const m of [1, -1]) g.ellipse(add(c.p, n, m * (r + 0.9 + w * 0.52)), w * 0.27, 1.2, { fill: shade(look.muscle, -0.34), stroke: look.edge, width: 0.6, alpha: 0.9 }, Math.atan2(n[1], n[0])); }
      for (const p of parts) g.poly(p.in(0.95), { fill: lining, stroke: look.edge, width: 0.7 });
      const I = parts.map((p) => p.in(0)); for (const o of I) g.poly(o, { fill: look.deep });
      // the food: bites, then soup, then less and less of it
      if (!close && seen(-60, -60, 70, 340)) for (const b of bites) { const { p, dir } = gullet.at(clamp(b + zero, 0, gullet.L)); g.with({ at: p, rot: Math.atan2(dir[1], dir[0]) }, () => { wax(g, through(range(11, (i) => { const a = (i / 11) * TAU; return [Math.cos(a) * (15 + 2 * spread(i, 3)), Math.sin(a) * (9.4 + 0.8 * spread(i, 4))]; }), 5, true), food, { depth: 3.4, steps: 5 }); pores(g, look, 13, (i) => [spread(i, 5) * 11, spread(i, 6) * 6], 1.1); }); }
      flow(g, look, S, run, t, V, food, T.L, close, squeeze);
      const st = parts.findIndex((p) => p.stomach); if (st >= 0) soup(g, look, I[st], AXIS, parts[st].rad, NS, t, food);
      if (!close) paste(g, look, colon, pouch, t, V);
      if (px > 5) velvet(g, look, S, W, run, acc, edge, dive, under, V, px, lining);
    },
  };
}
/** The slim layer of soup in the small intestine. It starts gold and is nearly gone at the far end. */
function flow(g, look, S, run, t, V, food, L, close, squeeze) {
  const n = 26, size = run.length / n, left = (d) => 0.86 * (1 - clamp(d / L)) ** 1.5;
  for (let k = 0; k < n; k++) { const a = Math.floor(k * size), b = Math.min(run.length - 1, Math.floor((k + 1) * size) + 1), seg = run.slice(a, b + 1).filter((_, i, l) => i % (close ? 1 : 3) === 0 || i === l.length - 1); if (seg.length < 2) continue; const m = left(seg[0].d), wide = (x) => (2.6 + 3.6 * m + 0.9 * Math.sin(x.d * 0.31 - t) + 0.6 * Math.sin(x.d * 0.83 + t * 0.7)) * squeeze(x.d, t); g.poly([...seg.map((x) => add(x.p, x.n, wide(x))), ...seg.map((x) => add(x.p, x.n, -wide(x))).reverse()], { fill: mix(look.deep, food, m * 0.9) }); }
  for (let i = 0; i * 8 < L; i++) { const d = mod(i * 8 + t * 5, L), m = left(d), x = S[idx(S, d)], p = add(x.p, x.n, spread(i, 2) * 5.4 * squeeze(d, t)); if (hash(i, 9) > m * 1.5 + 0.06 || p[0] < V[0] - 4 || p[0] > V[2] + 4 || p[1] < V[1] - 4 || p[1] > V[3] + 4) continue; const r = (0.9 + 1.9 * hash(i, 3)) * (0.5 + 0.6 * m) * clamp(d / 14); g.circle(p, r, { fill: shade(food, 0.2 * spread(i, 4)), stroke: look.edge, width: 0.6 }); }
}
const idx = (S, d) => { let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; S[m].d <= d ? (lo = m) : (hi = m); } return lo; };
/** The stomach's soup: a level top, a pocket of air above it, and lumps that go round and get smaller toward the way out. */
function soup(g, look, inside, axis, rad, NS, t, food) {
  const top = 262 + Math.sin(t * 0.9), at = (u, v) => { const k = clamp(Math.round(u * NS), 1, NS - 1), n = perp(unit(sub(axis[k + 1], axis[k - 1]))); return add(axis[k], n, v * (rad(k) - 8)); };
  g.with({ clip: inside }, () => {
    const c = mix(food, look.muscle, 0.22), line = range(25, (i) => [-90 + i * 9, top + 0.9 * Math.sin(i * 0.8 + t * 1.4)]);
    g.poly([...line, [130, 480], [-90, 480]], { fill: g.linear([-10, top], [40, 452], [[0, shade(c, 0.12)], [0.45, c], [1, shade(c, -0.3)]]) });
    g.line(range(7, (k) => range(24, (j) => at(0.12 + 0.74 * (j / 23), (k - 3) * 0.27 + 0.07 * Math.sin(j * 0.5 + k * 2 + t * 0.4)))), { stroke: shade(c, 0.34), thick: 1.6, alpha: 0.3, cap: "round" }); g.line(line, { stroke: shade(c, 0.4), width: 2, alpha: 0.9 });
    for (let i = 0; i < 74; i++) { const a = hash(i, 11) * TAU + t * 0.28, u = 0.47 + 0.39 * Math.cos(a) * (0.4 + 0.6 * hash(i, 12)), v = 0.82 * Math.sin(a) * (0.35 + 0.65 * hash(i, 13)), p = at(u, v), r = (1.4 + 5.6 * hash(i, 14) ** 2) * (0.35 + 0.9 * u) * clamp((p[1] - top) / 8); if (r < 0.3) continue; wax(g, range(10, (j) => polar(r * (0.82 + 0.3 * hash(i * 10 + j, 6)), (j / 10) * TAU + a, p)), shade(food, 0.18 * spread(i, 15)), { depth: r * 0.42, steps: 2, width: 0.9 }); }
  });
}
function paste(g, look, colon, pouch, t, V) {
  const c = shade(crust(look), -0.34);
  for (let i = 0; i * 36 < colon.L - 50; i++) { const d = i * 36 + 18, { p, dir } = colon.at(d); if (p[0] < V[0] - 30 || p[0] > V[2] + 30 || p[1] < V[1] - 30 || p[1] > V[3] + 30) continue; const r = 17 * pouch(d) * (0.8 + 0.12 * Math.sin(t * 0.5 + i)); g.with({ at: p, rot: Math.atan2(dir[1], dir[0]) }, () => wax(g, through(range(9, (j) => { const a = (j / 9) * TAU; return [Math.cos(a) * 15.5, Math.sin(a) * r * (0.9 + 0.18 * hash(i * 9 + j, 4))]; }), 4, true), mix(c, look.deep, 0.18 + 0.25 * hash(i, 5)), { depth: 4.5, steps: 3 })); }
}
/** The lining up close: fingers a millimeter tall, standing on every fold. */
function velvet(g, look, S, W, run, acc, edge, dive, under, V, px, lining) {
  const lines = [], first = S.indexOf(run[0]), pad = 1.5;
  for (const m of [1, -1]) { const A = acc[m > 0 ? 0 : 1]; for (let i = 1; i < run.length; i++) { const x = run[i]; if (x.p[0] < V[0] - 14 || x.p[0] > V[2] + 14 || x.p[1] < V[1] - 14 || x.p[1] > V[3] + 14) continue; if (m === under && Math.abs(x.d - dive) < 2.66) continue; const a = edge(run[i - 1], m, W[i - 1]), b = edge(x, m, W[i]); if (b[0] < V[0] - pad || b[0] > V[2] + pad || b[1] < V[1] - pad || b[1] > V[3] + pad) continue; const n = perp(unit(sub(b, a))), a0 = A[first + i - 1], a1 = A[first + i]; for (let k = Math.ceil(a0); k < a1; k++) { const f = (k - a0) / (a1 - a0 || 1), q = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)], h = 0.55 + 0.4 * hash(k, m + 2); lines.push([q, add(q, n, -m * h)]); } } }
  if (!lines.length) return;
  if (px > 14) g.line(lines, { stroke: look.edge, thick: 0.25, cap: "round", alpha: clamp((px - 14) / 10) * 0.8 });
  g.line(lines, { stroke: shade(lining, 0.04), thick: 0.18, cap: "round" });
}
/** Holes in the crumb. */
function pores(g, look, n, at, r) { const c = wheat(look); for (let i = 0; i < n; i++) { const p = at(i), k = r * (0.5 + 1.1 * hash(i, 21) ** 2); g.ellipse(p, k * 1.35, k, { fill: shade(c, -0.24) }, hash(i, 22) * 3); g.ellipse(add(p, [k * 0.2, k * 0.28]), k, k * 0.68, { fill: shade(c, -0.1) }, hash(i, 22) * 3); } }
/** A slice of bread, 12 centimeters wide, with one bite gone. */
export function slice(g, look, at) {
  const rim = through([[-52, 6], [-54, -12], [-62, -27], [-57, -47], [-36, -57], [0, -60], [36, -57], [57, -47], [62, -27], [54, -12], [53, 8], [51, 44], [42, 54], [18, 56], [2, 55]], 8), teeth = range(37, (i) => polar(44 + 3.4 * Math.abs(Math.sin((i / 36) * Math.PI * 4)), -(i / 36) * (Math.PI / 2 + 0.06), [-48, 55]));
  g.with({ at }, () => {
    g.with({ at: [4, 7] }, () => g.poly([...rim, ...teeth], { fill: look.shadow, alpha: 0.5 }));
    wax(g, [...rim, ...teeth], crust(look), { depth: 5, steps: 5, width: 1.4 });
    const crumb = [...rim.map(([x, y]) => [x * 0.905, (y + 2) * 0.905 - 2]), ...teeth]; wax(g, crumb, shade(wheat(look), 0.14), { depth: 3, steps: 4, edge: shade(crust(look), -0.2), width: 0.9 });
    g.with({ clip: crumb }, () => pores(g, look, 120, (i) => [spread(i, 31) * 50, spread(i, 32) * 52], 1.7));
  });
}
