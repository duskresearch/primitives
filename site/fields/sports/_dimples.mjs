import { TAU, clamp, lerp, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";

// The air around a golf ball, in units of its radius: x downstream, y across. In front it is the exact flow around a sphere.
// Behind, the air leaves the skin along the tangent and closes in, so the later it lets go, the narrower the wake.
const X0 = -4.6, X1 = 10.5, LINES = [0.09, 0.3, 0.54, 0.82, 1.14, 1.5, 1.9, 2.35];
const U = [...range(32, (i) => X0 + i * 0.1), ...range(120, (i) => -1.4 + i * 0.025), ...range(64, (i) => 1.6 + (i * (X1 - 1.6)) / 63)];
const free = (x, b) => { let lo = Math.sqrt(Math.max(0, 1 - x * x)), hi = 6; for (let i = 0; i < 26; i++) { const y = (lo + hi) / 2; y * y * (1 - 1 / Math.max(1, x * x + y * y) ** 1.5) < b * b ? (lo = y) : (hi = y); } return (lo + hi) / 2; };
const FREE = LINES.map((b) => U.map((x) => free(x, b))), ROOM = LINES.map((b) => free(0, b) ** 2 - b * b);
/** Half the width of the ball, and then of the wake, at x. grip: how far around the ball the air holds on, in degrees from the front. */
export const wake = (x, grip) => { const g = rad(grip), xs = -Math.cos(g), ys = Math.sin(g); return x < xs ? Math.sqrt(Math.max(0, 1 - x * x)) : ys + (Math.cos(g) / ys) * 0.5 * (1 - Math.exp(-(x - xs) / 0.5)) + 0.012 * (x - xs); };
const quick = (x, y) => { const R = Math.max(1, Math.hypot(x, y)), k = 1 / R ** 3, u = Math.hypot((1 - k) * (x / R), (1 + k / 2) * (y / R)); return lerp(Math.max(0.2, u), 1.05, smooth((x - 0.1) / 1.3)); }; // how fast the air goes there: slow in front, fastest over the top

/** Draw that air, streaming to the left past a ball at `at`. Every dash is the distance the air covers in the same short time, so it stretches where the air is fast.
 *  churn: how much of the wake shows, apart from the lines. was: 0 to 1 shows, faintly, the wider wake that a smooth ball leaves. */
export function stream(g, look, { at, r, t = 0, grip, alpha: a = 1, churn = a, was = 0, thick = 0.034 }) {
  const m = (x, y) => [at[0] - r * x, at[1] - r * y], xs = -Math.cos(rad(grip)), color = mix(look.air, look.chalk, 0.15), wave = (x, s) => 0.045 * smooth((x - xs) / 2) * Math.sin(x * 2.6 - t * 3.4 + s * 1.3);
  if (was > 0.01) { const X = U.filter((x) => x > -0.17), pale = mix(look.clay, look.coal, 0.35); g.poly([...X.map((x) => m(x, wake(x, 80))), ...X.map((x) => m(x, -wake(x, 80))).reverse()], { fill: g.linear(m(0, 0), m(X1, 0), [[0, alpha(pale, 0.34)], [0.6, alpha(pale, 0.2)], [1, alpha(pale, 0)]]), alpha: was }); }
  if (churn > 0.01) {
    const X = U.filter((x) => x > xs - 0.02), side = (s) => X.map((x) => m(x, s * (wake(x, grip) * 0.985 + wave(x, s)))), warm = mix(look.clay, look.coal, 0.35);
    g.poly([...side(1), ...side(-1).reverse()], { fill: g.linear(m(0, 0), m(X1, 0), [[0, alpha(warm, 0.62)], [0.35, alpha(warm, 0.4)], [1, alpha(warm, 0)]]), alpha: churn });
    const n = 9; for (let i = 0; i < n; i++) {
      const u = ((i + 0.55 * t) / n) % 1, s = i % 2 ? 1 : -1, x = 1.3 + u * (X1 - 3), h = wake(x, grip), R = h * (0.34 + 0.16 * u), c = [x, s * h * 0.44];
      g.line(range(64, (k) => { const f = k / 63, w = s * (f * 9.5 - t * 1.6 + i); return m(c[0] + R * f * Math.cos(w), c[1] + R * f * Math.sin(w)); }), { stroke: mix(look.air, look.clay, 0.45), thick: thick * r * 0.95, cap: "round", alpha: churn * Math.min(1, u * 6) * (1 - u) ** 0.8 * 0.95 });
    }
  }
  if (a < 0.01) return;
  const ink = g.linear(m(X0, 0), m(X1, 0), [[0, alpha(color, 0)], [0.17, color], [0.7, color], [1, alpha(color, 0)]]), every = 1.75, on = 0.85;
  LINES.forEach((b, i) => { for (const s of [1, -1]) {
    const pts = U.map((x, k) => [x, s * lerp(FREE[i][k], Math.max(FREE[i][k] * (x < 0 ? 1 : 0), Math.sqrt(b * b + ROOM[i] * wake(x, grip) ** 2)), smooth((x + 0.4) / 0.4))]), soft = 1 - 0.5 * (b / 2.35), when = [0], dashes = [];
    for (let k = 1; k < pts.length; k++) when.push(when[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) / quick(...pts[k]));
    const spot = (q) => { let k = 1; while (k < when.length - 1 && when[k] < q) k++; const f = clamp((q - when[k - 1]) / (when[k] - when[k - 1])); return m(lerp(pts[k - 1][0], pts[k][0], f), lerp(pts[k - 1][1], pts[k][1], f)); }, end = when.at(-1), first = ((t * 2 + b * 1.9 + (s > 0 ? 0.7 : 0)) % every) - every;
    for (let q = first; q < end; q += every) { const q0 = Math.max(0, q), q1 = Math.min(end, q + on); if (q1 - q0 > 0.05) dashes.push([spot(q0), ...pts.filter((_, k) => when[k] > q0 && when[k] < q1).map((p) => m(...p)), spot(q1)]); }
    g.line(pts.map((p) => m(...p)), { stroke: ink, thick: thick * r * 0.42, alpha: a * soft * 0.4, cap: "butt" }).line(dashes, { stroke: ink, thick: thick * r, alpha: a * soft, cap: "round" });
  } });
}
