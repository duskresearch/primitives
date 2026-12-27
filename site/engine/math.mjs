// Small math shared by every drawing. Pure functions, no randomness, no clock.
export const TAU = Math.PI * 2;
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const lerp = (a, b, t) => a + (b - a) * t;
export const unlerp = (a, b, v) => clamp((v - a) / (b - a));
export const remap = (v, a, b, c, d) => lerp(c, d, unlerp(a, b, v));
export const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
export const smoother = (t) => ((t = clamp(t)), t * t * t * (t * (t * 6 - 15) + 10));
export const easeOut = (t) => 1 - (1 - clamp(t)) ** 3;
export const easeIn = (t) => clamp(t) ** 3;
/** Part of a longer move: 0 before a, 1 after b, eased between. phase(s.build, .2, .5) */
export const phase = (t, a, b) => smooth((t - a) / (b - a || 1e-9));
/** The same without easing. */
export const part = (t, a, b) => clamp((t - a) / (b - a || 1e-9));
export const rad = (deg) => (deg * Math.PI) / 180;
export const deg = (r) => (r * 180) / Math.PI;
export const mod = (n, m) => ((n % m) + m) % m;
export const range = (n, f = (i) => i) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => f(i));

// 2D points are [x, y].
export const P = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
export const len = (a) => Math.hypot(a[0], a[1]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const unit = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
export const perp = (a) => [-a[1], a[0]];
export const polar = (r, a, c = [0, 0]) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
export const turn = (p, a, c = [0, 0]) => {
  const co = Math.cos(a), si = Math.sin(a), x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * co - y * si, c[1] + x * si + y * co];
};
export const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

/** Points on an arc from angle a to b (radians). */
export const arc = (c, r, a, b, n = 48) => range(n + 1, (i) => polar(r, lerp(a, b, i / n), c));
export const ring = (c, r, n = 72) => range(n, (i) => polar(r, (i / n) * TAU, c));
/** Sample y = f(x) from x0 to x1. */
export const plot = (f, x0, x1, n = 120) => range(n + 1, (i) => { const x = lerp(x0, x1, i / n); return [x, f(x)]; });
/** Length along a polyline, and the piece of it up to t (0 to 1). Good for a line that draws itself. */
export const length = (pts) => { let l = 0; for (let i = 1; i < pts.length; i++) l += dist(pts[i - 1], pts[i]); return l; };
export function along(pts, t) {
  let want = length(pts) * clamp(t);
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    if (want <= d || i === pts.length - 1) { const u = d ? clamp(want / d) : 0; return { p: P(pts[i - 1], pts[i], u), dir: unit(sub(pts[i], pts[i - 1])), i }; }
    want -= d;
  }
  return { p: pts[0], dir: [1, 0], i: 0 };
}
export function upto(pts, t) {
  if (t <= 0) return [];
  if (t >= 1) return pts;
  const a = along(pts, t);
  return [...pts.slice(0, a.i), a.p];
}
/** A smooth curve through points (Catmull-Rom), sampled. */
export function through(pts, n = 12, closed = false) {
  const out = [], m = pts.length, at = (i) => (closed ? pts[mod(i, m)] : pts[clamp(i, 0, m - 1)]);
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  if (!closed) out.push(pts[m - 1]);
  return out;
}
/** Cubic Bezier sampled to points. */
export const cubic = (a, b, c, d, n = 32) => range(n + 1, (i) => { const t = i / n, u = 1 - t; return a.map((_, j) => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * d[j]); });

/** Repeatable scatter. hash(i) is 0 to 1 and always the same for the same i. */
export const hash = (i, seed = 0) => { let h = (Math.imul((i | 0) + 1, 374761393) + Math.imul((seed | 0) + 1, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const spread = (i, seed = 0) => hash(i, seed) * 2 - 1;
export const gauss = (i, seed = 0) => Math.sqrt(-2 * Math.log(1 - hash(i, seed) * 0.9999)) * Math.cos(TAU * hash(i, seed + 101));
/** Smooth 1D and 2D noise, -1 to 1. */
export const wobble = (x, seed = 0) => { const i = Math.floor(x), f = x - i; return lerp(spread(i, seed), spread(i + 1, seed), smooth(f)); };
export const noise2 = (x, y, seed = 0) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), h = (a, b) => spread(a + b * 7919, seed); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };

// Optics and geometry used in several fields.
/** Where the ray from o along d meets segment a-b: { t, p, n } or null. */
export function hit(o, d, a, b) {
  const e = sub(b, a), den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((a[0] - o[0]) * e[1] - (a[1] - o[1]) * e[0]) / den, u = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / den;
  return t > 1e-4 && u >= 0 && u <= 1 ? { t, p: add(o, d, t), n: unit(perp(e)) } : null;
}
export const mirror = (d, n) => add(d, n, -2 * dot(d, n));
/** Snell's law. eta is n1/n2. Returns null past the critical angle. */
export function refract(d, n, eta) {
  let c = -dot(d, n);
  if (c < 0) { n = [-n[0], -n[1]]; c = -c; }
  const k = 1 - eta * eta * (1 - c * c);
  return k < 0 ? null : unit(add([d[0] * eta, d[1] * eta], n, eta * c - Math.sqrt(k)));
}
/** Find x in [lo, hi] where f changes sign. */
export function solve(f, lo, hi, n = 50) { const a = f(lo), z = f(hi); if (a * z > 0 && Math.abs(a) < Math.abs(z)) return lo; /* nothing fits: the nearer end */ for (let i = 0; i < n; i++) { const m = (lo + hi) / 2, v = f(m); if ((v > 0) === (a > 0)) lo = m; else hi = m; } return (lo + hi) / 2; }

/** A gear outline centered on 0,0. Two gears with the same module mesh when their centers are (z1+z2)*module/2 apart. */
export function gear(teeth, module = 6, { phase: ph = 0, addendum = 0.95, dedendum = 1.15 } = {}) {
  const r = (teeth * module) / 2, ro = r + module * addendum, ri = r - module * dedendum, step = TAU / teeth, pts = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step + ph;
    for (const [rr, k] of [[ri, -0.31], [lerp(ri, r, 0.72), -0.285], [r, -0.245], [lerp(r, ro, 0.62), -0.185], [ro, -0.115], [ro, 0.115], [lerp(r, ro, 0.62), 0.185], [r, 0.245], [lerp(ri, r, 0.72), 0.285], [ri, 0.31]]) pts.push(polar(rr, a + k * step));
  }
  return pts;
}
/** The turn that makes gear b mesh with gear a, when b sits at angle `dir` from a. */
export const mesh = (angleA, teethA, teethB, dir) => dir + Math.PI + Math.PI / teethB - (angleA - dir) * (teethA / teethB);
