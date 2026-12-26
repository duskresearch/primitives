// The black hole as a river. Space falls inward at sqrt(RS / r) times the speed of light, and light moves through it at its own steady speed.
// That is not a comparison: written in these coordinates (Painleve's), it is exactly what Einstein's equations say. RS is the edge of the hole.
import { TAU, clamp, hash, lerp, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";

export const RS = 100, C = 24; // C: how far light goes in a second here
export const WAYS = 96;
const ROOT = Math.sqrt(RS), STEPS = 48;
export const river = (r) => Math.sqrt(RS / r);
/** Where a thing the river carries is, `age` (in units of light travel) after it was at r. */
export const drift = (r, age) => Math.max(0, r ** 1.5 - 1.5 * ROOT * age) ** (2 / 3);
/** How long a flash set off at r is worth following: until the light aimed straight in has nearly reached the middle. */
export const life = (r) => { const x = Math.sqrt(r / RS); return Math.min(185, 0.9 * 2 * RS * ((x * x) / 2 - x + Math.log(1 + x))); };
/** Whether light leaving r in direction a (0: straight out) gets away. */
const free = (r, a) => { if (r <= RS * 1.0005) return false; const v = river(r), n = Math.cos(a), out = n - v, b = (r * Math.abs(Math.sin(a))) / (1 - v * n); return r > 1.5 * RS ? out > 0 || b > 2.598 * RS : out > 0 && b < 2.598 * RS; };
const KEEP = new Map();
/** A flash at [r, 0]: { ways: [the path of the light in each direction, STEPS + 1 points], free: [does it get away], T } */
export function burst(r0) {
  const r = Math.round(Math.max(8, r0) * 5) / 5; if (KEEP.has(r)) return KEEP.get(r); const T = life(r), h = T / STEPS;
  const go = (x, y, kx, ky) => { const R2 = Math.max(9, x * x + y * y), R = Math.sqrt(R2), m = Math.hypot(kx, ky) || 1, s = ROOT / R ** 1.5, d = (1.5 * (x * kx + y * ky)) / R2; return [kx / m - s * x, ky / m - s * y, s * (kx - d * x), s * (ky - d * y)]; };
  const ways = range(WAYS, (i) => { const a = (i / WAYS) * TAU; let q = [r, 0, Math.cos(a), Math.sin(a)], done = false; const out = [[r, 0]]; for (let j = 0; j < STEPS; j++) { for (let u = 0; u < 3 && !done; u++) { const H = h / 3, k1 = go(...q), k2 = go(...q.map((v, n) => v + (k1[n] * H) / 2)); q = q.map((v, n) => v + k2[n] * H); if (Math.hypot(q[0], q[1]) < 3) { q = [0, 0, 0, 0]; done = true; } } out.push([q[0], q[1]]); } return out; });
  const B = { ways, free: range(WAYS, (i) => free(r, (i / WAYS) * TAU)), T }; if (KEEP.size > 12) KEEP.delete(KEEP.keys().next().value); KEEP.set(r, B); return B;
}
/** A flash of light set off at p, drawn as the paths of its light and the ring it makes at several moments. Cream light gets away, red light never does. ages: rings that are on the move now. grown: how much of its life is drawn, so a flash can open out of its lamp. */
export function flower(g, K, p, { alpha: a = 1, ages = [], nest = 6, rays = 1, thick = 2, grown = 1 } = {}) {
  if (a <= 0.01 || grown <= 0.01) return g; const r = Math.hypot(...p), B = burst(r), u = [p[0] / r, p[1] / r], put = (q) => [q[0] * u[0] - q[1] * u[1], q[0] * u[1] + q[1] * u[0]], open = B.free.some(Boolean), shut = B.free.some((f) => !f);
  const at = (i, k) => { const f = clamp(k * grown * STEPS, 0, STEPS - 1e-6), j = Math.floor(f), w = B.ways[i], A = w[j], Z = w[j + 1]; return put([lerp(A[0], Z[0], f - j), lerp(A[1], Z[1], f - j)]); };
  const arcs = (k, side) => { const out = []; let run = null; for (let i = 0; i <= WAYS; i++) { const m = i % WAYS; if (B.free[m] === side) { (run ??= []).push(at(m, k)); } else if (run) { run.push(at(m, k)); out.push(run); run = null; } } if (run) out.push(run); return out.filter((q) => q.length > 1); };
  return g.with({ alpha: a }, () => {
    const last = range(WAYS, (i) => at(i, 1)); g.poly(last, { fill: alpha(K.light, 0.05) });
    if (shut) { const F = B.free, from = range(WAYS, (i) => i).find((i) => !F[i] && F[(i + WAYS - 1) % WAYS]), to = range(WAYS, (i) => i).find((i) => F[i] && !F[(i + WAYS - 1) % WAYS]), way = (i) => range(17, (n) => at(i, n / 16)); g.poly(open ? [...way(from), ...arcs(1, false)[0], ...way(to).reverse()] : last, { fill: alpha(K.ember, 0.13) }); } // the part that is lost, between the first and the last way that never gets out
    for (const side of [true, false]) { const col = side ? K.light : K.ember, L = B.ways.flatMap((w, i) => (i % 3 === 0 && B.free[i] === side ? [w.slice(0, Math.ceil(grown * STEPS) + 1).map(put)] : [])); if (L.length) g.line(L, { stroke: col, width: 1, alpha: 0.42 * rays, cap: "butt" });
      for (let n = 1; n <= nest; n++) { const q = arcs(n / nest, side); if (q.length) g.line(q, { stroke: col, width: thick * lerp(0.62, 1, n / nest), alpha: lerp(0.95, 0.7, n / nest) }); } }
    for (const age of ages) { const k = age / B.T; if (k <= 0 || k >= grown) continue; const f = smooth(k * 6) * smooth((grown - k) * 4); for (const side of [true, false]) { const q = arcs(k / grown, side), col = side ? "#fffaf0" : mix(K.ember, "#fffaf0", 0.35); if (q.length) g.line(q, { stroke: side ? K.light : K.ember, width: thick * 6, alpha: 0.22 * f, blend: "screen" }).line(q, { stroke: col, width: thick * 1.9, alpha: f }); } }
  });
}
// Streaks in the river. Each set fills a circle twice as small as the one before it, so there are always enough of them however close we come.
const SETS = [2400, 1100, 500, 230].map((R, k) => ({ R, k, T: R ** 1.5 / (1.5 * ROOT), list: range(k ? 800 : 1300, (i) => ({ a: hash(i, 11 + k) * TAU, u: hash(i, 31 + k), w: hash(i, 51 + k) })) }));
/** Space, falling in. t: seconds. calm: keeps the streaks away from the words, on the right (1) or on the left (-1). broad: 1 makes room for a large line. */
export function current(g, K, t, { alpha: a = 1, calm = 0, broad = 0 } = {}) {
  if (a <= 0.01) return g; const [x0, y0, x1, y1] = g.env.view, wide = Math.max(x1 - x0, y1 - y0), BINS = 14, tones = [mix(K.ground, K.web, 0.5), K.web, mix(K.web, K.ink, 0.25), mix(K.web, K.ember, 0.55), K.ember, shade(K.ember, -0.45), shade(K.ember, -0.75)];
  return g.with({ alpha: a }, () => {
    g.circle([0, 0], 900, { fill: g.radial([0, 0], 900, [[0, alpha(K.ember, 0.55)], [0.12, alpha(K.ember, 0.42)], [0.17, alpha(mix(K.ember, K.web, 0.55), 0.3)], [0.4, alpha(K.web, 0.14)], [1, alpha(K.web, 0)]]) });
    g.circle([0, 0], RS, { fill: g.radial([0, 0], RS, [[0, K.shadow], [0.7, alpha(K.shadow, 0.94)], [1, alpha(K.shadow, 0.8)]]) });
    const thin = range(BINS, () => []), bold = range(BINS, () => []);
    const quiet = (x, y) => Math.abs(calm) * smooth((1.25 - Math.hypot((x - lerp(x0, x1, calm > 0 ? 0.81 : 0.17)) / ((x1 - x0) * lerp(0.17, 0.2, broad)), (y - (y0 + y1) / 2) / ((y1 - y0) * lerp(0.13, 0.24, broad)))) * 2.2);
    for (const S of SETS) { const show = S.k === 0 ? 1 : clamp((S.R * 3.4 - wide) / (S.R * 1.4)); if (show < 0.02) continue; const slip = (t * C) / S.T;
      for (const s of S.list) { const u = 1 - ((s.u + slip) % 1), T = u * S.T, r = (1.5 * ROOT * T) ** (2 / 3); if (r < 4 || (S.k && s.w > show)) continue; const c = Math.cos(s.a), n = Math.sin(s.a), long = Math.min(58 * Math.sqrt(S.R / 1100), T * 0.7), r2 = (1.5 * ROOT * (T + long * (0.6 + 0.8 * s.w))) ** (2 / 3); if (Math.max(c * r, c * r2) < x0 || Math.min(c * r, c * r2) > x1 || Math.max(n * r, n * r2) < y0 || Math.min(n * r, n * r2) > y1) continue; const edge = clamp((1 - u) * 7); if (edge < s.w * 0.9 || (calm && quiet((c * (r + r2)) / 2, (n * (r + r2)) / 2) > s.w * 0.96)) continue;
        const v = r > RS ? 0.6 * (1 - (r - RS) / (r + 150)) : 0.62 + 0.38 * (1 - r / RS); (s.w > 0.8 ? bold : thin)[Math.min(BINS - 1, Math.floor(v * BINS))].push([[c * r, n * r], [c * r2, n * r2]]); } }
    for (const [L, w, al] of [[thin, 1.1, 0.62], [bold, 1.9, 0.8]]) L.forEach((q, i) => q.length && g.line(q, { stroke: ramp(tones, (i + 0.5) / BINS), width: w, alpha: al }));
  });
}
