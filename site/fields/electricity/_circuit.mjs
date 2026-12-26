// Three helpers for the three pages about circuits.
import { lerp, mod } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { electron } from "./parts.mjs";


/** Counts beads. count(t, [rates], still) returns how many beads have gone by on each wire. When a rate changes, the beads change speed
 *  and none of them jumps, which rate × t can't do. */
export const tally = (first = 0.35) => {
  let last = null, sum = null;
  return (t, rates, still) => {
    if (!sum || sum.length !== rates.length) sum = rates.map(() => first);
    if (still) return rates.map(() => first);
    const dt = last == null ? 0 : t - last; last = t;
    if (dt > 0 && dt < 1.1) sum = sum.map((v, i) => v + rates[i] * dt);
    return sum;
  };
};

/** A smooth curve through points of any dimension, for a wire that hangs, bends and lies down. */
export const bend = (pts, n = 14) => {
  const out = [pts[0]], q = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 1; k <= n; k++) {
    const t = k / n, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  return out;
};

/** Copper wire through points in space, as smooth as the flat wire() at any distance. Painted in short lengths, so solids sort between them. */
export function strand(w, K, pts, { run = 0, color = K.copper, thick = 13, hot = 0 } = {}) {
  const g = w.g, q = pts.map(w.p), v = g.env.view, by = (l, k) => l.map(([x, y]) => [x - thick * 0.8 * k, y - thick * k]), M = 6;
  if (hot > 0.01) w.paint(pts[pts.length >> 1], () => { for (let k = 0; k < 9; k++) g.line(q, { stroke: K.vermilion, thick: thick * (1.3 + k * 0.42), alpha: 0.055 * hot, blend: "screen" }); }, { nudge: 60 });
  for (let i = 0; i < pts.length - 1; i += M) {
    const cut = (e) => q.slice(Math.max(0, i - e), Math.min(pts.length, i + M + 1 + e)); if (!cut(5).some((p) => p[0] > v[0] - 60 && p[0] < v[2] + 60 && p[1] > v[1] - 60 && p[1] < v[3] + 60)) continue;
    w.paint(pts[Math.min(pts.length - 1, i + (M >> 1))], () => { // each lighter band reaches a little farther than the one below it, so no seam shows where two lengths meet
      g.line(cut(0), { stroke: K.edge, thick: thick + 2.4 * g.px, cap: "butt" }); [[0, -0.44, 1], [0.05, -0.26, 0.86], [0.1, -0.1, 0.68], [0.15, 0.06, 0.46], [0.2, 0.32, 0.17]].forEach(([k, tone, f], j) => g.line(by(cut(j + 1), k), { stroke: shade(color, tone), thick: thick * f, cap: "butt" })); });
  }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(...pts[i].map((c, j) => c - pts[i - 1][j])));
  const L = cum.at(-1), n = Math.max(1, Math.round(L / 20)); let i = 1;
  for (let m = 0; m < n; m++) {
    const s = ((m + mod(run, 1)) * L) / n; while (i < pts.length - 1 && cum[i] < s) i++;
    const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), p = pts[i].map((c, j) => lerp(pts[i - 1][j], c, u)), c = w.p(p); if (c[0] < v[0] - 9 || c[0] > v[2] + 9 || c[1] < v[1] - 9 || c[1] > v[3] + 9) continue;
    w.paint(p, () => electron(g, K, c, thick * 0.34, { glow: 0.45 }), { nudge: -90 });
  }
}
