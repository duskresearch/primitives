import { TAU, hash, lerp, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

// Real sizes and real seconds. One unit is 1.5 mm, so gravity is 6540 units per second per second. A ball is 10 cm across.
export const G = 6540, R = 33;
const agm = (a, b) => { while (Math.abs(a - b) > 1e-10) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return a; };
/** Seconds for one swing there and back, for a string of length L let go at angle A. True for any width: 2 pi root(L / G), made longer by the mean of 1 and cos(A / 2). */
export const beat = (L, A) => (TAU * Math.sqrt(L / G)) / agm(1, Math.cos(A / 2));
/** The angle t seconds after letting go at angle A, true for any width: sin(angle / 2) = k cd(t root(G / L), k), with k = sin(A / 2). */
export function swing(L, A, t) {
  const u = t * Math.sqrt(G / L), k = Math.sin(Math.abs(A) / 2); if (k < 1e-5) return A * Math.cos(u);
  const a = [1], c = [k]; let b = Math.sqrt(1 - k * k), n = 0;
  while (c[n] > 1e-9) { a.push((a[n] + b) / 2); c.push((a[n] - b) / 2); b = Math.sqrt(a[n] * b); n++; }
  let f = 2 ** n * a[n] * u; for (let i = n; i > 0; i--) f = (f + Math.asin((c[i] / a[i]) * Math.sin(f))) / 2;
  return Math.sign(A) * 2 * Math.asin((k * Math.cos(f)) / Math.sqrt(1 - (k * Math.sin(f)) ** 2));
}
/** The string that makes a ball let go at the distance `out` swing once in T seconds. */
export const stringFor = (T, out) => range(40).reduce((L) => G * ((T * agm(1, Math.cos(Math.asin(out / L) / 2))) / TAU) ** 2, 300);

/** Draw on the plane a ball swings in: x to the right, y down, the beam at 0, 0. */
export const flat = (w, y, layer, draw, down = 0) => w.decal([0, y, -down], [1, 0, 0], [0, 0, -1], draw, { layer });
export const at = (L, a) => [L * Math.sin(a), L * Math.cos(a)];
/** A ball on a V of string. The V opens along the beam, so the ball can only swing across it. L is measured to the middle of the ball. */
export function hang(w, look, { y, L, a, color, layer, up = 0 }) {
  const { g } = w, on = (d) => [d * Math.sin(a), y, up - d * Math.cos(a)], neck = on(L - R - 4), c = on(L), lines = [-28, 28].map((e) => [w.p([0, y + e, up]), w.p(neck)]);
  w.paint(neck, () => g.line(lines, { stroke: look.edge, thick: 2.7 + 2.2 * g.px }).line(lines, { stroke: look.cream, thick: 2.7 }), { layer: layer + 0.2 });
  w.sphere({ at: neck, r: 6.5, color: look.steel, layer: layer + 0.3 }).sphere({ at: c, r: R, color, gloss: 0.55, layer: layer + 0.4 });
  w.paint(c, () => { const [x, v] = w.p(c); g.ellipse([x - R * 0.42, v - R * 0.47], R * 0.17, R * 0.09, -0.75, { fill: shade(color, 0.7), alpha: 0.85 }).arc([x, v], R * 0.87, 0.2, 1.3, { stroke: shade(color, 0.32), thick: R * 0.045, alpha: 0.6, cap: "round" }); }, { layer: layer + 0.5 });
}
/** What is left of the pull between the ball and the middle. At every place it is as wide as the pull along the path is strong there: the weight times the sine of the slope. */
export function pull(w, look, { y, L, a, layer, up = 0 }, size, alpha = 1) {
  if (Math.abs(a) < 0.004 || alpha < 0.01) return;
  const half = (q) => (size * Math.sin(Math.abs(q))) / 2, n = 36, q = range(n + 1, (i) => a * (1 - i / n)), side = (k) => q.map((v) => at(L + k * half(v), v)), pen = { stroke: shade(look.push, 0.42), width: 1.3, alpha: 0.85 * alpha, cap: "round" };
  flat(w, y, layer, (g) => {
    g.poly([...side(1), ...side(-1).reverse()], { fill: look.push, stroke: look.edge, width: 1.3, alpha });
    g.line(range(4, (i) => i).map((i) => a - Math.sign(a) * ((R + 9 + i * 19) / L)).filter((v) => v * a > 0 && half(v) > 5).map((v) => { const s = Math.sign(a) / L, h = half(v) * 0.5; return [at(L - h, v + s * h * 0.8), at(L, v), at(L + h, v + s * h * 0.8)]; }), pen);
  }, -up);
}
/** A length of beam, seen from above or from below, on a rod that goes up off the page. `up` lifts it. */
export function beam(w, look, { y0, y1, rod, up = 0, below, front = 0 }) {
  const layer = (below ? -30 : 60) + front, W = 74, H = 56, mid = (y0 + y1) / 2, dark = shade(look.wood, -0.42), pale = shade(look.wood, 0.16);
  w.cylinder({ at: [0, rod, up + H], r: 9, h: 1600, n: 24, color: look.steel, layer: layer - 0.2 }).cylinder({ at: [0, rod, up + H], r: 17, h: 7, n: 28, color: look.steel, layer: layer - 0.1 });
  w.box({ at: [0, mid, up], size: [W, y1 - y0, H], color: look.wood, layer });
  w.decal([0, y0, up + H / 2], [1, 0, 0], [0, 0, -1], (g) => g.with({ clip: [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]] }, () => { for (const r of range(7, (i) => 9 + i * 10)) g.arc([-6, 34], r, Math.PI, TAU, { stroke: dark, width: 0.9, alpha: 0.8 }); }), { layer: layer + 0.1 });
  if (!below) return;
  w.decal([0, 0, up], [1, 0, 0], [0, 1, 0], (g) => {
    g.line(range(9, (i) => range(40, (k) => [(i - 4) * 7.6 + 1.8 * Math.sin(k * 0.55 + i * 2.1) + 2 * hash(i, 3), lerp(y0 + 4, y1 - 4, k / 39)])), { stroke: look.edge, width: 1, alpha: 0.34 }).line([[-W / 2 + 3, y0 + 3], [-W / 2 + 3, y1 - 3]], { stroke: pale, width: 1.4, alpha: 0.8 });
  }, { layer: layer + 0.1 });
}
/** Where the strings go into the beam: a steel eye for each end of a V. */
export const eyes = (w, look, y, up = 0) => w.decal([0, y, up], [1, 0, 0], [0, 1, 0], (g) => { for (const e of [-28, 28]) g.circle([0, e], 6.5, { fill: look.steel, stroke: look.edge, width: 1.1 }).dot([0, e], 2.6, look.edge); }, { layer: -29 });

/** A board of pale wood cut to the curve of the swing. Dots on it mark where each ball is at equal moments. The balls throw their shadows on it. */
export function board(w, look, { y, L, down, balls, layer }) {
  const r0 = L + R + 10, color = mix(look.wood, look.cream, 0.6), cut = range(61, (i) => at(r0, lerp(rad(38), rad(-29), i / 60))), [ex, ey] = cut[0], [lx, ly] = cut.at(-1), x0 = lx - 14, x1 = ex + 70, face = [...cut, [x0, ly], [x0, 1500], [x1, 1500], [x1, ey]], grain = { stroke: shade(color, -0.32), width: 0.9, alpha: 0.55 };
  w.extrude({ at: [0, y, -down], axis: "y", shape: face, h: 60, smooth: true, color, layer });
  flat(w, y, layer + 0.1, (g) => g.with({ clip: face }, () => {
    g.line(range(26, (i) => range(50, (k) => [lerp(x0, x1, k / 49), ey - 20 + i * 15 + 5 * Math.sin(k * 0.16 + i * 0.5) + 9 * hash(i, 4) + 16 * Math.exp(-(((k - 31) / 5) ** 2)) * Math.max(0, 1 - Math.abs(i - 12) / 9) * Math.sign(i - 12.5)])), grain);
    for (const b of balls) { const d = y - b.y, [x, v] = at(b.L, b.a); g.circle([x + d * 0.4, v + d * 0.36 - down], R, { fill: shade(color, -0.36), alpha: 0.6 }); }
    g.line(cut, { stroke: shade(color, 0.6), thick: 3.4, alpha: 0.7 });
    balls.forEach((b, j) => range(7, (i) => b.A * Math.cos((Math.PI * i) / 6)).sort((p, q) => Math.abs(q - b.a) - Math.abs(p - b.a)).forEach((q) => g.circle(at(r0 + 21 + j * 22, q), 6.6 * (1 + 0.55 * Math.exp(-(((b.a - q) / 0.035) ** 2))), { fill: b.color, stroke: look.edge, width: 1.3 }))); // the dot a ball is passing swells
  }), down);
}
