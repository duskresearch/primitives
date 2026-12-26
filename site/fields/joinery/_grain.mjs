// Small helpers shared by grain and wood-movement: a camera with a pivot, frames worked out from points in space, and round straws that can part, sag and swell.
import { TAU, clamp, hash, lerp, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { add3, space } from "../../engine/solid.mjs";

const rad = (d) => (d * Math.PI) / 180;
export const proj = (yaw, pitch) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), se = Math.sin(rad(pitch)), ce = Math.cos(rad(pitch)); return ([x, y, z]) => [x * c - y * s, -((x * s + y * c) * se + z * ce)]; };
/** The camera: s.yaw, s.pitch, and the point s.px, s.py, s.pz that stays at the page's origin. */
export const cam = (g, s) => { const q = proj(s.yaw, s.pitch)([s.px, s.py, s.pz]); return space(g, { yaw: s.yaw, pitch: s.pitch, at: [-q[0], -q[1]] }); };
/** A frame that holds these points, with room added [left, top, right, bottom]. */
export const shot = (s, pts, [l, t, r, b] = [0, 0, 0, 0]) => { const f = proj(s.yaw, s.pitch), o = f([s.px, s.py, s.pz]), q = pts.map((p) => { const e = f(p); return [e[0] - o[0], e[1] - o[1]]; }), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs) - l, y = Math.min(...ys) - t; return [x, y, Math.max(...xs) + r - x, Math.max(...ys) + b - y].map((v) => Math.round(v * 10) / 10); };
/** Keep the part of a convex outline where nx * x + ny * y <= d. */
export const trim = (poly, nx, ny, d) => { const out = [], h = (p) => nx * p[0] + ny * p[1] - d; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = h(p), b = h(q); if (a <= 0) out.push(p); if (a < 0 !== b < 0 && a !== 0 && b !== 0) out.push([lerp(p[0], q[0], a / (a - b)), lerp(p[1], q[1], a / (a - b))]); }); return out; };

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Straws, packed like honeycomb. at: the corner of the bundle where it leaves the wood. A runs along the straws into the wood, U across the columns, V down the rows.
 *  seg(i, j): [from, to] along A (minus is out of the wood), or null. shift(a, i, j): how far that point is pushed, in space. wet: 0 to 1. Draws at once. */
export function fibers(w, look, { at, A, U, V, cols, rows, cell, seg, shift, wet = 0, fat = 0.08, skip }) {
  const g = w.g, s = cell * (1 + fat * wet), r = s * 0.505, list = [], tilt = Math.abs(dot(A, w.eye)), o0 = w.p([0, 0, 0]), oa = w.p(A), turn = Math.atan2(oa[1] - o0[1], oa[0] - o0[0]);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = seg(i, j); if (!q || q[1] - q[0] < 0.02 || skip?.(i, j)) continue; const c = add3(add3(at, U, (i + 0.5 + (j % 2) * 0.5) * s), V, (j + 0.5) * s * 0.866); list.push({ i, j, q, c, d: w.depth(add3(c, A, -dot(c, A))) }); }
  list.sort((a, b) => b.d - a.d);
  let n = [-Math.sin(turn), Math.cos(turn)]; if (n[0] * -0.6 + n[1] * -0.8 < 0) n = [-n[0], -n[1]];
  const wall = mix(look.cherry, look.sapwood, 0.5), hole = mix(look.cherry, look.edge, 0.8), damp = shade(look.chalk, 0.18), fine = r / g.px;
  for (const { i, j, q, c } of list) {
    const steps = shift ? 18 : 1, P = range(steps + 1, (k) => { const a = lerp(q[0], q[1], k / steps), p = add3(c, A, a); return w.p(shift ? add3(p, shift(a, i, j)) : p); }), side = (k) => P.map((p) => [p[0] + n[0] * k * r, p[1] + n[1] * k * r]);
    const skin = shade(mix(look.cherry, look.chalk, 0.05 * wet), 0.02 + 0.13 * (hash(i * 13 + j * 57, 4) - 0.5));
    g.line(P, { stroke: look.edge, thick: 2 * r + 1.7 * g.px, cap: "butt" }).line(P, { stroke: shade(skin, -0.26), thick: 2 * r, cap: "butt" }).line(side(0.2), { stroke: skin, thick: 1.45 * r, cap: "butt" }).line(side(0.42), { stroke: shade(skin, 0.2), thick: 0.55 * r, cap: "butt" });
    if (fine > 7) g.line(side(0.56), { stroke: shade(skin, 0.55), thick: 0.13 * r, alpha: 0.8, cap: "butt" }).line(side(-0.62), { stroke: shade(skin, -0.48), thick: 0.12 * r, alpha: 0.5, cap: "butt" });
    const e = P[0], t = lerp(0.62, 0.54, wet); // the open end
    g.ellipse(e, r * tilt, r, { fill: shade(wall, 0.12 * (hash(i * 5 + j * 31, 6) - 0.5)), stroke: look.edge, width: 1 }, turn);
    if (wet > 0.01) g.ellipse(e, r * tilt * 0.9, r * 0.9, { fill: damp, alpha: clamp(wet * 1.2) * 0.9 }, turn);
    g.ellipse(e, r * tilt * t, r * t, { fill: hole, stroke: shade(wall, -0.4), width: 0.8 }, turn);
  }
}
