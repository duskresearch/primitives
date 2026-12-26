// Helpers for the pages with curved surfaces: the shadow a surface casts, a line drawn on it, and whether it hides a place.
import { add, perp, range, sub, unit } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { ON, shadowOf, trail3 } from "./parts.mjs";

/** A line lying on a surface. front(i) says whether the surface faces the reader at the point i. The far side is drawn too, under the surface, so the line bends out of sight at the outline.
 *  hidden(p), from screen(), is for a surface that passes close in front of itself: then every piece is tested, and goes on top of everything or under everything.
 *  trim(i) is for a wire around an edge: the place where the surface comes out of the wire at the point i. A surface that tips toward the reader covers the wire up to there. */
export function skinLine(w, look, pts, front, o = {}) {
  const { hidden, nudge = ON } = o, n = pts.length - 1, S = pts.map((p, i) => (hidden ? (front(i) ? (hidden(p, o.deep) ? 1 : 2) : hidden(p, o.deep) ? -1 : 0) : front(i) ? 1 : 0));
  const piece = (i) => { const a = S[i], b = S[Math.min(n, i + 1)], hi = Math.max(a, b), lo = Math.min(a, b); return hidden ? (hi === 2 && lo < 1 ? 2 : lo) : a; }, at = new Map(pts.map((q, i) => [q, i])), g = w.g, how = { 2: { layer: 1 }, 1: { nudge: -nudge }, 0: { nudge: 16 }, [-1]: { layer: -0.5 } };
  const cut = (i, fn) => { const j = Math.min(n, i + 1), A = o.trim(i), B = o.trim(j); if (w.depth(A) > w.depth(pts[i])) return fn; const [a, b, p, q] = [A, B, pts[i], pts[j]].map(w.p), e = unit(sub(q, p)), d = perp(e), k = d[0] * (a[0] - p[0]) + d[1] * (a[1] - p[1]) > 0 ? -9 : 9, m = 1.2 * g.px, [a1, b1] = [add(a, e, -m), add(b, e, m)]; return () => g.with({ clip: [add(add(p, d, k), e, -m), add(add(q, d, k), e, m), b1, a1] }, fn).line([a1, b1], { stroke: shade(o.color, -0.62), width: 0.9, cap: "butt" }); };
  return trail3({ ...w, paint: (q, fn, k) => { const i = at.get(q), z = piece(i); return w.paint(q, z === 2 && o.trim ? cut(i, fn) : fn, { ...k, ...how[z] }); } }, look, pts, { ...o, step: hidden ? 1 : o.step });
}
/** Is any part of the surface f between this place and the reader? Returns a function to ask: hidden(p, thick), where thick is how far the thing at p reaches toward the reader.
 *  The surface is taken as nu by nv flat patches, each cut into two triangles. */
export function screen(w, f, nu = 96, nv = 2) {
  const G = range(nu + 1, (i) => range(nv + 1, (j) => { const p = f(i / nu, j / nv); return [...w.p(p), w.depth(p)]; })), T = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (const t of [[G[i][j], G[i + 1][j], G[i + 1][j + 1]], [G[i][j], G[i + 1][j + 1], G[i][j + 1]]]) {
    const [a, b, c] = t, area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(area) > 1e-6) T.push({ a, b, c, area, x0: Math.min(a[0], b[0], c[0]), x1: Math.max(a[0], b[0], c[0]), y0: Math.min(a[1], b[1], c[1]), y1: Math.max(a[1], b[1], c[1]) });
  }
  return (p, thick = 0.3) => { const [x, y] = w.p(p), d = w.depth(p) - thick; return T.some(({ a, b, c, area, x0, x1, y0, y1 }) => { if (x < x0 || x > x1 || y < y0 || y > y1) return false; const v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area, u = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area; return v >= 0 && u >= 0 && u + v <= 1 && a[2] + v * (b[2] - a[2]) + u * (c[2] - a[2]) < d; }); };
}

/** The outline around a set of page points, the way a rubber band would lie. */
const band = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q) => { const h = []; for (const c of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (c[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (c[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(c); } return h.slice(0, -1); }; return [...half(p), ...half(p.reverse())]; };
/** The shadow: every patch casts its own, and together they make one flat shape. f(u, v) is a surface, as in parts.mjs, or a list of them that share one shadow.
 *  o: { u: [from, to], v: [from, to], nu, nv, floor, alpha, layer, solids: point lists, one for each solid with no hollows (a slice, a post), which joins the same shadow } */
export function castShadow(w, look, f, o = {}) {
  const { u = [0, 1], v = [0, 1], nu = 48, nv = 14, floor = 0 } = o, g = w.g, quads = (o.solids ?? []).map((pts) => band(pts.map((p) => { const s = shadowOf(p, floor); return [s[0], -s[1]]; })));
  for (const one of [f].flat()) {
    const P = range(nu + 1, (i) => range(nv + 1, (j) => { const s = shadowOf(one(u[0] + ((u[1] - u[0]) * i) / nu, v[0] + ((v[1] - v[0]) * j) / nv), floor); return [s[0], -s[1]]; }));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]; let area = 0;
      for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; area += a[0] * b[1] - b[0] * a[1]; }
      if (Math.abs(area) > 1e-6) quads.push(area > 0 ? q : q.reverse()); // all wound the same way, so overlaps don't cancel
    }
  }
  return w.decal([0, 0, floor], [1, 0, 0], [0, -1, 0], () => g.poly(quads, { fill: look.shadow, alpha: o.alpha ?? 0.3 }), { nudge: 1e6, layer: o.layer ?? -1 });
}
