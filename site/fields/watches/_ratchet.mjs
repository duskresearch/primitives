import { add, sub } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { slab } from "./parts.mjs";

const unit = ([a, b]) => { const l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
/** The side walls of a flat piece of metal, shaded without steps or seams, for looking at from very close.
 *  Takes the same rings and options as slab. A stretch of wall that faces the reader always runs one way across the page, so one paint can follow its curve. */
export function walls(w, look, rings, o) {
  const { at: [x, y, z], h = 6, color = look.brass, angle = 0, sides = "all" } = o;
  return w.paint([x, y, z + h], () => {
    const { g } = w, O = w.p([x, y, z + h]), X = sub(w.p([x + 1, y, z + h]), O), Y = sub(w.p([x, y + 1, z + h]), O), D = sub(w.p([x, y, z]), O), v = g.env.view, c = Math.cos(angle), s = Math.sin(angle), dim = shade(color, -0.1), runs = [];
    if (Math.hypot(...D) / g.px < 0.4) return;
    const put = ([a, b]) => { const p = a * c - b * s, q = a * s + b * c; return [O[0] + p * X[0] + q * Y[0], O[1] + p * X[1] + q * Y[1]]; };
    rings.forEach((r, i) => {
      if ((i ? "out" : "in") === sides) return;
      const n = r.length, e = i ? -1 : 1, N = r.map((p, j) => { const q = r[(j + 1) % n], a = e * (q[1] - p[1]), b = -e * (q[0] - p[0]); return unit([a * c - b * s, a * s + b * c]); }), seen = N.map((m, j) => { const q = r[(j + 1) % n]; return m[0] * w.eye[0] + m[1] * w.eye[1] > 0.001 && Math.hypot(q[0] - r[j][0], q[1] - r[j][1]) > 1e-6; });
      const from = seen.findIndex((k, j) => k && !seen[(j + n - 1) % n]), start = from < 0 ? (seen[0] ? 0 : -1) : from; if (start < 0) return;
      for (let j = 0, run = null; j <= n; j++) { const q = (start + j) % n; if (j < n && seen[q]) { run ??= { top: [put(r[q])], N: [] }; run.top.push(put(r[(q + 1) % n])); run.N.push(N[q]); } else if (run) { runs.push(run); run = null; } }
    });
    for (const k of runs) k.y = k.top.reduce((a, p) => a + p[1], 0) / k.top.length;
    for (const { top, N } of runs.sort((a, b) => a.y - b.y)) {
      const xs = top.map((p) => p[0]), ys = top.map((p) => p[1]); if (Math.max(...xs) < v[0] || Math.min(...xs) > v[2] || Math.min(...ys) > v[3] || Math.max(...ys) + D[1] < v[1]) continue;
      const m = N.length, a = xs[0], b = xs[m], W = b - a || 1e-6, stops = [], tone = (n) => w.tone([n[0], n[1], 0], dim, 0.2), low = top.map((p) => add(p, D)), sharp = [];
      N.forEach((n, j) => { // around a curve the light changes little by little; at a corner it changes at once
        const soft = (q) => N[q] && N[q][0] * n[0] + N[q][1] * n[1] > 0.88, mid = (q) => (soft(q) ? unit(add(n, N[q])) : n);
        stops.push([(xs[j] - a) / W, tone(mid(j - 1))], [(xs[j + 1] - a) / W, tone(mid(j + 1))]); if (j && !soft(j - 1)) sharp.push([top[j], low[j]]);
      });
      let t = 0; for (const q of stops) { t = Math.min(1, Math.max(t, q[0])); q[0] = t; }
      g.poly([...top, ...[...low].reverse()], { fill: Math.abs(W) < 0.02 ? stops[0][1] : g.linear([a, 0], [b, 0], stops) });
      g.line([top[0], ...low, top[m]], { stroke: look.edge, width: 0.9 }); if (sharp.length) g.line(sharp, { stroke: look.edge, width: 0.6, alpha: 0.45 });
    }
  }, { layer: o.layer ?? z + h, nudge: o.nudge });
}
/** A slab with those walls: first its shadow, then its sides, then its top. */
export function block(w, look, rings, o) {
  const { at: [x, y, z], h = 6, cast = 0, angle = 0 } = o, L = o.layer ?? z + h, c = Math.cos(angle), s = Math.sin(angle);
  if (cast) w.paint([x, y, z + h], () => { const X = sub(w.p([1, 0, 0]), w.p([0, 0, 0])), Z = sub(w.p([0, 0, 1]), w.p([0, 0, 0])), k = Math.hypot(...X), S = [0.42 * cast * k, -Z[1] * cast * 0.55 + 0.3 * cast * k]; w.g.poly(rings.map((r) => r.map(([a, b]) => add(w.p([x + a * c - b * s, y + a * s + b * c, z + h]), S))), { fill: look.shadow, alpha: 0.3, rule: "evenodd" }); }, { layer: L - 0.02 });
  walls(w, look, rings, { ...o, layer: L - 0.01 });
  return slab(w, look, rings, { ...o, at: [x, y, z + h - 0.001], h: 0.001, cast: 0, layer: L });
}
