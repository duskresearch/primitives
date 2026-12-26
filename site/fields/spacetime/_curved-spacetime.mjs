// Drawings only the page about curved spacetime needs: jets on the globe, the wire that marks a path, and the Sun's column of light.
import { clamp, lerp, part, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, unit3 } from "../../engine/solid.mjs";
import { onEarth } from "../astronomy/parts.mjs";

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t)));
// a jet seen from above, nose at 0.5 and tail at -0.5
const half = (pts) => [...pts, ...[...pts].reverse().map(([a, b]) => [a, -b])], BODY = half([[0.5, 0], [0.47, 0.026], [0.4, 0.045], [0.3, 0.052], [-0.3, 0.05], [-0.42, 0.03], [-0.5, 0.008]]);
const WINGS = half([[0.17, 0.045], [0.1, 0.13], [-0.12, 0.47], [-0.16, 0.48], [-0.17, 0.46], [-0.06, 0.14], [-0.07, 0.045]]), TAIL = half([[-0.33, 0.03], [-0.44, 0.17], [-0.48, 0.17], [-0.45, 0.02]]), FIN = half([[-0.28, 0.006], [-0.44, 0.013], [-0.5, 0.008]]);
/** A jet flying due north over the Earth `E`, seen in true perspective, with the line it has flown since the equator and, dashed, the rest of the way to the pole. */
export function jet(w, K, E, la, lo, { size = 5.6, up = 0.9, alpha: a = 1, layer = 8 } = {}) {
  const at = onEarth(E, la, lo, up), F = unit3(minus(onEarth(E, la + 0.5, lo, up), onEarth(E, la - 0.5, lo, up))), U = unit3(minus(at, E.at)), R = cross(F, U);
  const lie = (pts, h = 0) => pts.map(([f, r]) => w.p(add3(add3(add3(at, F, f * size), R, r * size), U, h))), way = (from, to) => range(61, (i) => w.p(onEarth(E, lerp(from, to, i / 60), lo, 0.25)));
  return w.paint(at, () => { const { g } = w, line = way(0, la), thick = size * 0.075;
    g.with({ alpha: a }, () => {
      g.line(way(la, 90), { stroke: K.light, width: 1.6, dash: [2, 7], alpha: 0.9 }).line(line, { stroke: K.edge, thick: thick + 2 * g.px, alpha: 0.55 }).line(line, { stroke: K.light, thick });
      for (const q of [line[0], w.p(onEarth(E, 90, 0, 0.25))]) g.dot(q, 4.5, K.light, { stroke: K.edge, width: 1.2 });
      g.poly([lie(BODY, -up), lie(WINGS, -up)], { fill: K.edge, alpha: 0.35 });
      for (const s of [1, -1]) g.poly(lie([[0.14, 0.17 * s], [0.13, 0.205 * s], [-0.02, 0.205 * s], [-0.03, 0.17 * s]]), { fill: K.steel, stroke: K.edge, width: 0.9 });
      g.poly(lie(WINGS), { fill: shade(K.bone, -0.08), stroke: K.edge, width: 1.1 }).poly(lie(TAIL), { fill: shade(K.bone, -0.12), stroke: K.edge, width: 1 }).poly(lie(BODY), { fill: K.bone, stroke: K.edge, width: 1.1 });
      g.line(lie([[0.4, -0.018], [-0.3, -0.02]]), { stroke: "#fffaf0", thick: size * 0.014, alpha: 0.9 }).poly(lie(FIN), { fill: K.ember, stroke: K.edge, width: 0.7 }).poly(lie(half([[0.455, 0.012], [0.435, 0.03], [0.415, 0.03], [0.425, 0.01]])), { fill: K.ground });
    }); }, { layer });
}
/** The equator, where it faces us. */
export function equator(w, K, E, a = 1) {
  const seen = range(181, (i) => onEarth(E, 0, i * 2, 0.1)).map((q) => { const n = minus(q, E.at); return n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2] > 0 ? w.p(q) : null; }), runs = [[]];
  for (const q of [...seen, ...seen]) q ? runs.at(-1).push(q) : runs.at(-1).length && runs.push([]);
  const line = runs.reduce((p, q) => (q.length > p.length ? q : p), []);
  return w.paint(E.at, () => w.g.line(line, { stroke: K.light, width: 1.3, alpha: 0.6 * a }), { layer: 7 });
}
/** The path of the Earth: a round wire of bone. ink(color) may turn a color into a paint that fades out. `lead` is the last few points of the piece before, and `on` says that another piece follows: with both, the pieces join without a mark. */
export function wire(g, K, pts, { r = 3.4, ink = (c) => c, alpha: a = 1, lead = [], on = false } = {}) {
  if (pts.length < 2 || a < 0.01) return g; const up = ([x, y]) => [x - r * 0.22, y - r * 0.36], line = (back, list, color, thick) => g.line([...(back ? lead.slice(-back) : []), ...list], { stroke: ink(color), thick, cap: "butt", alpha: a });
  line(1, on && pts.length > 3 ? pts.slice(0, -1) : pts, K.edge, 2 * r + 2.4 * g.px); line(3, pts, shade(K.bone, -0.14), 2 * r); line(0, [...lead, ...pts].map(up), mix(K.bone, "#fffaf0", 0.6), r * 0.75); return g;
}
/** The path of the Sun through time. It stays where it is, so it draws a straight column, `high` units tall: the Sun itself, smeared upward and slowly dimming. */
export function column(w, K, { at, r, high, layer }) {
  if (high < 1) return w;
  return w.paint(at, () => { const { g } = w, c = w.p(at), y0 = g.env.view[1], end = w.p([at[0], at[1], at[2] + high])[1], step = 8 * g.px, hot = mix(K.light, "#fffaf0", 0.45), rim = mix(K.brass, K.ember, 0.6);
    const across = (k, stops) => g.linear([c[0] - r * k, 0], [c[0] + r * k, 0], [...stops.map(([t, col, a]) => [0.5 - t / 2, alpha(col, a)]).reverse(), ...stops.map(([t, col, a]) => [0.5 + t / 2, alpha(col, a)])]);
    // cream at the foot, gold above it, and the last red of a sunset at the top
    const low = across(1, [[0, hot, 1], [0.45, K.light, 1], [0.78, mix(K.light, K.brass, 0.75), 1], [0.94, rim, 0.9], [1, K.ember, 0]]), mid = across(1, [[0, mix(K.light, K.brass, 0.5), 1], [0.45, K.brass, 1], [0.8, rim, 0.85], [1, K.ember, 0]]), high2 = across(1, [[0, mix(K.brass, K.ember, 0.5), 1], [0.5, mix(K.brass, K.ember, 0.75), 0.9], [0.86, K.ember, 0.6], [1, K.ember, 0]]), halo = across(2.6, [[0.3, K.brass, 0.32], [0.5, K.brass, 0.13], [0.75, K.brass, 0.03], [1, K.brass, 0]]);
    // bands that sit on whole pixels, so no seams show
    for (let j = Math.max(0, Math.floor((end - y0) / step)); y0 + j * step < c[1]; j++) {
      const y = y0 + j * step, h = Math.min(step, c[1] - y), up = (c[1] - y) / (c[1] - y0), a = clamp((y - end) / (140 * g.px)) * lerp(0.96, 0.3, up ** 0.8), k = part(up, 0.02, 0.5), m = part(up, 0.45, 1), band = (x, fill, b, blend) => b > 0.004 && g.rect(c[0] - r * x, y, r * 2 * x, h, { fill, alpha: b, blend });
      band(2.6, halo, a * part(up, 0, 0.12), "screen"); band(1, low, a * (1 - k)); band(1, mid, a * k * (1 - m)); band(1, high2, a * m);
    }
  }, { layer });
}
