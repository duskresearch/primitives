// Gravity bends light. A point behind a heavy mass is seen twice: once outside a ring, pushed away from the mass, and once inside it, upside down, on the other side.
// b is how far the point really is from the mass, E the radius of the ring:  seen = (b ± √(b² + 4E²)) / 2.   It is the law the field's own `lensed` uses.
import { glyph } from "./type.mjs";
const TAU = Math.PI * 2;
export const seen = ([cx, cy], E, sign) => ([x, y]) => { const dx = x - cx, dy = y - cy, b = Math.max(1e-3, Math.hypot(dx, dy)), r = (b + sign * Math.sqrt(b * b + 4 * E * E)) / 2; return [cx + (dx / b) * r, cy + (dy / b) * r]; };
/** Points along a ring of the page, mapped, with more of them wherever the map pulls them apart. */
export function pulled(ring, map, gap, close = true) {
  const out = [], n = ring.length, go = (a, b, A, B, deep) => { if (deep > 6 || Math.hypot(A[0] - B[0], A[1] - B[1]) < gap) { out.push(B); return; } const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], M = map(m); go(a, m, A, M, deep + 1); go(m, b, M, B, deep + 1); };
  let a = ring[0], A = map(a); out.push(A); for (let i = 1; i < n + (close ? 1 : 0); i++) { const b = ring[i % n], B = map(b); go(a, b, A, B, 0); a = b; A = B; } return out;
}
const inside = ([x, y], ring) => { let w = 0; for (let i = 0; i < ring.length; i++) { const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length]; if (ay <= y ? by > y && (bx - ax) * (y - ay) - (x - ax) * (by - ay) > 0 : by <= y && (bx - ax) * (y - ay) - (x - ax) * (by - ay) < 0) w += ay <= y ? 1 : -1; } return w; };
const trace = (p, q) => { q.forEach((v, i) => (i ? p.lineTo(v[0], v[1]) : p.moveTo(v[0], v[1]))); p.closePath(); };
/** Both pictures of some letters: { out: Path2D (outside the ring), in: Path2D (inside it, fill evenodd) }. near: how far from the mass the second picture is still worth drawing. */
export function letters(list, c, E, gap, near = E * 5) {
  const out = new Path2D(), back = new Path2D(), far = seen(c, E, 1), turned = seen(c, E, -1);
  for (const l of list) { const rings = glyph(l.id).rings.map((r) => r.map(([x, y]) => [l.x + x * l.s, l.y + y * l.s])); for (const r of rings) trace(out, pulled(r, far, gap));
    if (Math.hypot(l.x + l.w / 2 - c[0], l.y - l.s * 0.3 - c[1]) > near + l.s) continue; let w = 0; for (const r of rings) { w += inside(c, r); trace(back, pulled(r, turned, gap)); } if (w) { back.moveTo(c[0] + E, c[1]); back.arc(c[0], c[1], E, 0, TAU); } }
  return { out, back };
}
