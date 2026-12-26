// The barrel vault cut across, as loose blocks that rest on each other: 100 units of its length, in centimeters, tons and seconds.
// Each block obeys gravity, contact and friction (stone on stone, 0.65), solved with sequential impulses. Nothing is keyed by hand:
// with thick walls it stands, and with thin ones the walls go over outward and the roof comes down between them.
// fallen(T, t) works out only as much as it is asked for and keeps it, so a frame costs one small step.
import { range } from "../../engine/math.mjs";

export const r = 400, R = 470, HS = 450, STONES = 13, RHO = 2.3e-4; // inside and outside radius of the roof, height of the walls, tons in a square centimeter of front
export const LASTS = 4.2;
const G = 981, STEP = 1 / 600, FRAME = 1 / 60, TURNS = 8, CHIP = 7; // CHIP: the outer foot of the wall crushes this far before it bears

/** Fronts of the blocks, as [x, z]. First the stones of the ring from left to right, then the left wall from the ground up, then the right one. */
export function blocks(T) {
  const one = Math.PI / STONES, at = (q, a) => [q * Math.cos(a), HS + q * Math.sin(a)];
  const ring = range(STONES, (i) => { const a = Math.PI - i * one, b = a - one; return [at(r, a), ...range(3, (j) => at(R, a + ((b - a) * j) / 2)), at(r, b)]; });
  const side = (k) => range(3, (i) => { const z = i * 150; return [[k * r, z], [k * (r + T), z], [k * (r + T), z + 150], [k * r, z + 150]]; });
  return [...ring, ...side(-1), ...side(1)];
}
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
function body(pts, mu, fixed) {
  let a = 0, x = 0, y = 0; const each = (p, f) => p.forEach((v, i) => f(v, p[(i + 1) % p.length]));
  each(pts, (p, q) => { const c = cross(p, q); a += c / 2; x += ((p[0] + q[0]) * c) / 6; y += ((p[1] + q[1]) * c) / 6; });
  if (a < 0) return body([...pts].reverse(), mu, fixed);
  x /= a; y /= a; const loc = pts.map((p) => [p[0] - x, p[1] - y]); let I = 0;
  each(loc, (p, q) => { I += (cross(p, q) * (p[0] ** 2 + p[0] * q[0] + q[0] ** 2 + p[1] ** 2 + p[1] * q[1] + q[1] ** 2)) / 12; });
  return { loc, p: [x, y], c: [x, y], a: 0, v: [0, 0], w: 0, im: fixed ? 0 : 1 / (a * RHO), ii: fixed ? 0 : 1 / (I * RHO), mu, fixed, size: Math.max(...loc.map((p) => Math.hypot(...p))) };
}
const corners = (b) => { const c = Math.cos(b.a), s = Math.sin(b.a); return b.loc.map(([x, y]) => [b.p[0] + x * c - y * s, b.p[1] + x * s + y * c]); };
/** The side of A that B is farthest outside of. */
function apart(A, B) {
  let best = -1e9, at = 0;
  for (let i = 0; i < A.length; i++) { const p = A[i], q = A[(i + 1) % A.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, ny = (p[0] - q[0]) / l; let low = 1e9; for (const v of B) { const d = (v[0] - p[0]) * nx + (v[1] - p[1]) * ny; if (d < low) low = d; } if (low > best) { best = low; at = i; if (best > 0.5) break; } }
  return [best, at];
}
/** Where two blocks touch: a direction from A to B, and one or two points. */
function touch(A, B) {
  const [sa, ia] = apart(A, B); if (sa > 0.5) return null; const [sb, ib] = apart(B, A); if (sb > 0.5) return null;
  const flip = sb > sa + 0.02, Q = flip ? B : A, O = flip ? A : B, i = flip ? ib : ia, p = Q[i], q = Q[(i + 1) % Q.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [t[1], -t[0]];
  let k = 0, low = 1e9; for (let j = 0; j < O.length; j++) { const a = O[j], b = O[(j + 1) % O.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = ((b[1] - a[1]) * n[0] + (a[0] - b[0]) * n[1]) / L; if (d < low) { low = d; k = j; } }
  let s = [O[k], O[(k + 1) % O.length]];
  for (const [e, m] of [[p, [-t[0], -t[1]]], [q, t]]) { const d = s.map((v) => (v[0] - e[0]) * m[0] + (v[1] - e[1]) * m[1]), o = s.filter((_, j) => d[j] <= 0); if (d[0] * d[1] < 0) { const u = d[0] / (d[0] - d[1]); o.push([s[0][0] + u * (s[1][0] - s[0][0]), s[0][1] + u * (s[1][1] - s[0][1])]); } s = o; if (s.length < 2) return null; }
  return { n: flip ? [-n[0], -n[1]] : n, at: s.map((v) => ({ p: v, d: (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1] })).filter((c) => c.d <= 0.5) };
}
const kick = (c, d, j) => { const { a, b, ra, rb } = c; a.v[0] -= d[0] * j * a.im; a.v[1] -= d[1] * j * a.im; a.w -= cross(ra, d) * j * a.ii; b.v[0] += d[0] * j * b.im; b.v[1] += d[1] * j * b.im; b.w += cross(rb, d) * j * b.ii; };
const slip = ({ a, b, ra, rb }) => [b.v[0] - b.w * rb[1] - a.v[0] + a.w * ra[1], b.v[1] + b.w * rb[0] - a.v[1] - a.w * ra[0]];

const kept = new Map();
function start(T) {
  const list = blocks(T).map((s, i) => { const foot = i === STONES || i === STONES + 3, k = i === STONES ? -1 : 1, x = k * (r + T); return body(foot ? [s[0], [x - k * CHIP, 0], [x, CHIP], s[2], s[3]] : s, 0.62 + 0.05 * ((i * 7) % 3)); });
  return { bodies: [body([[-4000, -200], [4000, -200], [4000, 0], [-4000, 0]], 0.8, true), ...list], old: new Map(), film: [] };
}
function step(S) {
  const { bodies, old } = S, V = bodies.map(corners), list = [], next = new Map(), n = bodies.length;
  for (const b of bodies) if (!b.fixed) b.v[1] -= G * STEP;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = bodies[i], b = bodies[j]; if (i ? Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) > a.size + b.size + 1 : b.p[1] > b.size + 1) continue;
    const m = touch(V[i], V[j]); if (!m) continue;
    m.at.forEach(({ p, d }, q) => {
      const key = i * 1000 + j * 10 + q, was = old.get(key), ra = [p[0] - a.p[0], p[1] - a.p[1]], rb = [p[0] - b.p[0], p[1] - b.p[1]], t = [-m.n[1], m.n[0]], mass = (e) => a.im + b.im + a.ii * cross(ra, e) ** 2 + b.ii * cross(rb, e) ** 2;
      const c = { a, b, ra, rb, n: m.n, t, kn: mass(m.n), kt: mass(t), pn: was?.pn ?? 0, pt: was?.pt ?? 0, fix: Math.min(120, (Math.max(0, -d - 0.15) * 0.12) / STEP), gap: Math.max(0, d) / STEP, mu: Math.sqrt(a.mu * b.mu) };
      list.push(c); next.set(key, c); kick(c, c.n, c.pn); kick(c, t, c.pt);
    });
  }
  for (let k = 0; k < TURNS; k++) for (let i = 0; i < list.length; i++) {
    const c = list[k % 2 ? i : list.length - 1 - i]; let u = slip(c), to = c.pt - (u[0] * c.t[0] + u[1] * c.t[1]) / c.kt; to = Math.max(-c.mu * c.pn, Math.min(c.mu * c.pn, to)); kick(c, c.t, to - c.pt); c.pt = to;
    u = slip(c); to = Math.max(0, c.pn - (u[0] * c.n[0] + u[1] * c.n[1] - c.fix + c.gap) / c.kn); kick(c, c.n, to - c.pn); c.pn = to;
  }
  S.old = next;
  for (const b of bodies) if (!b.fixed) { b.p[0] += b.v[0] * STEP; b.p[1] += b.v[1] * STEP; b.a += b.w * STEP; }
}
const open = (T) => { const key = Math.round(T); if (!kept.has(key)) { if (kept.size > 12) kept.clear(); kept.set(key, start(key)); } return kept.get(key); };
const work = (S, n) => { while (S.film.length < n) { S.film.push(S.bodies.slice(1).map((b) => [b.p[0], b.p[1], b.a])); for (let k = Math.round(FRAME / STEP); k > 0; k--) step(S); } };
/** Works out a little of a fall before it is needed, so that no frame has to wait for it. It draws nothing. */
export const ready = (T, t) => { const S = open(T); if (S.film.length < t / FRAME) work(S, S.film.length + 3); };
/** Every block, t seconds after the props are gone, for walls T thick: [{ c: its middle at rest, to: its middle now, turn }] */
export function fallen(T, t) {
  const u = Math.max(0, Math.min(LASTS, t)) / FRAME, i = Math.floor(u), f = u - i, S = open(T); work(S, i + 2);
  return S.bodies.slice(1).map((b, k) => { const [p, q] = [S.film[i][k], S.film[i + 1][k]]; return { c: b.c, to: [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], turn: p[2] + (q[2] - p[2]) * f }; });
}
