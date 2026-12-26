// Eight simple pieces of painted wood. The same eight from the first screen to the last. Units: the box is 150 long. x is right, y is away from us, z is up.
import scenes from "@fields/sports/look.mjs"; import eyes from "@fields/perception/look.mjs"; import cloth from "@fields/textiles/look.mjs"; import type from "@fields/typography/look.mjs"; import cells from "@fields/cells/look.mjs"; import watches from "@fields/watches/look.mjs";
export const TAU = Math.PI * 2, PAPER = watches.enamel, INK = type.ink;
/** kind: 0 a box (half its sides), 1 a cylinder (radius, half its height), 2 a cone (radius, height; it stands on z = -height / 4, where its weight is in balance), 3 a ball, 4 a ring (outside, inside, half its height).
 *  way: along which of its own axes the grain of the wood runs */
export const PIECES = [
  { id: "box", kind: 0, size: [75, 48, 45], color: scenes.clay, way: 0 },
  { id: "disc", kind: 1, size: [54, 15, 0], color: eyes.petrol, way: 2 },
  { id: "wheel", kind: 1, size: [54, 15, 0], color: eyes.petrol, way: 2 },
  { id: "rod", kind: 1, size: [29, 88, 0], color: cloth.ochre, way: 2 },
  { id: "cone", kind: 2, size: [54, 116, 0], color: cloth.yarn, way: 2 },
  { id: "ball", kind: 3, size: [43, 0, 0], color: cells.stain, way: 2 },
  { id: "cube", kind: 0, size: [25, 25, 25], color: scenes.chalk, way: 2 },
  { id: "ring", kind: 4, size: [41, 25, 9], color: cloth.ochre, way: 2 },
];
export const N = PIECES.length, AT = Object.fromEntries(PIECES.map((p, i) => [p.id, i])), REACH = PIECES.map(({ kind: k, size: [a, b, c] }) => (k === 0 ? Math.hypot(a, b, c) : k === 1 ? Math.hypot(a, b) : k === 2 ? Math.max((3 * b) / 4, Math.hypot(a, b / 4)) : k === 3 ? a : Math.hypot(a, c)));
// ---- turns, as quaternions [x, y, z, w]
export const mulQ = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const axisQ = (ax, deg) => { const h = (deg * Math.PI) / 360, s = Math.sin(h); return ax === "x" ? [s, 0, 0, Math.cos(h)] : ax === "y" ? [0, s, 0, Math.cos(h)] : [0, 0, s, Math.cos(h)]; };
/** Turned by a list of [axis, degrees], one after the other. */
export const turnQ = (list = []) => list.reduce((q, [ax, d]) => mulQ(axisQ(ax, d), q), [0, 0, 0, 1]);
export const slerp = (a, b, t) => { let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (c < 0) { c = -c; s = -1; } let u = 1 - t, v = t * s; if (c < 0.9995) { const h = Math.acos(c), n = Math.sin(h); u = Math.sin((1 - t) * h) / n; v = (s * Math.sin(t * h)) / n; } const q = [0, 1, 2, 3].map((i) => a[i] * u + b[i] * v), l = Math.hypot(...q); return q.map((x) => x / l); };
/** The three axes of a turned piece, as they stand in the world. */
export const axes = ([x, y, z, w]) => [[1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], put = (P, A, v) => [P[0] + A[0][0] * v[0] + A[1][0] * v[1] + A[2][0] * v[2], P[1] + A[0][1] * v[0] + A[1][1] * v[1] + A[2][1] * v[2], P[2] + A[0][2] * v[0] + A[1][2] * v[1] + A[2][2] * v[2]];
/** From where we look, as in the site's own space(): yaw and pitch in degrees. R and U run right and up the page, E points at us. */
export const view = (yaw, pitch) => { const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), se = Math.sin(b), ce = Math.cos(b); return { R: [ca, -sa, 0], U: [sa * se, ca * se, ce], E: [-sa * ce, -ca * ce, se] }; };
/** Does a line from o along d meet piece i? (o and d in the piece's own axes) */
export function meets(i, o, d) {
  const { kind: k, size: [a, b, c] } = PIECES[i], [x, y, z] = o, [u, v, w] = d, e = 1e-3;
  if (k === 3) { const q = x * u + y * v + z * w, h = q * q - (x * x + y * y + z * z - a * a); return h > 0 && -q + Math.sqrt(h) > e; }
  if (k === 0) { let lo = -1e9, hi = 1e9; for (const [p, r, s] of [[x, u, a], [y, v, b], [z, w, c]]) { if (Math.abs(r) < 1e-9) { if (Math.abs(p) > s) return false; continue; } const t1 = (-s - p) / r, t2 = (s - p) / r; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2)); } return lo < hi && hi > e; }
  const A = u * u + v * v, wall = (r, h) => { const B = x * u + y * v, C = x * x + y * y - r * r, D = B * B - A * C; if (D <= 0 || A < 1e-9) return false; const s = Math.sqrt(D); return [(-B - s) / A, (-B + s) / A].some((t) => t > e && Math.abs(z + t * w) < h); }, lid = (h, lo, hi) => { if (Math.abs(w) < 1e-9) return false; const t = (h - z) / w, q = (x + t * u) ** 2 + (y + t * v) ** 2; return t > e && q < hi * hi && q >= lo * lo; };
  if (k === 1) return lid(b, 0, a) || lid(-b, 0, a) || wall(a, b);
  if (k === 4) return lid(c, b, a) || lid(-c, b, a) || wall(a, c) || wall(b, c);
  const top = 0.75 * b, m = (a / b) ** 2, Z = z - top, B = x * u + y * v - m * Z * w, C = x * x + y * y - m * Z * Z, Q = A - m * w * w, D = B * B - Q * C; if (lid(-b / 4, 0, a)) return true; if (D <= 0) return false; const s = Math.sqrt(D); return [(-B - s) / Q, (-B + s) / Q].some((t) => t > e && z + t * w < top && z + t * w > -b / 4);
}
