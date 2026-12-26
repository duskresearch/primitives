// The tracks, the race and the wheel in brachistochrone.mjs. The numbers are for a marble that rolls without slipping, so gravity counts for 5/7.
import { TAU, add, clamp, dist, lerp, perp, rad, range, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { G, R, marble, print, rolled, screw, track } from "./parts.mjs";

const PULL = (G * 5) / 7, N = 120;
/** T: the best track takes 0.6 seconds, 12 flashes. WHEEL: the radius of the wheel that draws it. The stop is half a turn to the right and one wheel down. */
export const T = 0.6, FLASH = 0.05, WHEEL = PULL * (T / Math.PI) ** 2, X = Math.PI * WHEEL, Y = 2 * WHEEL;
/** The way the middle of a marble takes from the top to the stop. 0 is straight, 1 is the fastest there is, and more dives deeper. */
export const way = (k) => range(N + 1, (i) => { const p = (Math.PI * i) / N, x = WHEEL * (p - Math.sin(p)); return [x, (1 - k) * x * (Y / X) + k * WHEEL * (1 - Math.cos(p))]; });
/** Let a marble go on a way, `from` degrees along the wheel's half turn. Gives where it is after t seconds: { at, dir, gone (cm rolled), v (cm a second) }. */
export function ride(P, from = 0) {
  const q = clamp((from / 180) * N, 0, N - 0.01), i0 = Math.floor(q), top = P[i0].map((v, j) => lerp(v, P[i0 + 1][j], q - i0)), Q = [top, ...P.slice(i0 + 1)], when = [0], gone = [0], v = (p) => Math.sqrt(2 * PULL * Math.max(0, p[1] - top[1]));
  for (let i = 1; i < Q.length; i++) { const d = dist(Q[i - 1], Q[i]); gone.push(gone[i - 1] + d); when.push(when[i - 1] + (2 * d) / Math.max(1e-6, v(Q[i - 1]) + v(Q[i]))); }
  return Object.assign((t) => { let i = 1; while (i < Q.length - 1 && when[i] < t) i++; const u = clamp((t - when[i - 1]) / (when[i] - when[i - 1] || 1)), v0 = v(Q[i - 1]), v1 = v(Q[i]), w = v0 + v1 ? (u * (2 * v0 + (v1 - v0) * u)) / (v0 + v1) : u, at = Q[i - 1].map((c, j) => lerp(c, Q[i][j], w)); return { at, dir: unit(sub(Q[i], Q[i - 1])), gone: lerp(gone[i - 1], gone[i], w), v: v(at) }; }, { last: when.at(-1) });
}
/** The line a marble touches: its way pushed out by one radius, with a little more track above the start and as far as the stop. */
const touch = (P) => {
  const n = P.length - 1, S = P.map((p, i) => add(p, perp(unit(sub(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]))), R)), a = unit(sub(P[1], P[0])), b = unit(sub(P[n], P[n - 1]));
  return [add(S[0], a, -5), add(S[0], a, -2.5), ...S.filter((_, i) => i % 2 === 0), add(S[n], b, Math.max(0.1, X + R - S[n][0]) / b[0])];
};
const EDGE = [0.9, -0.6]; // half the depth of a track on the page
/** The outline of one track, for its shadow on the wall. */
export const ribbon = (P) => { const S = touch(P), n = S.length - 1, low = S.map((p, i) => add(sub(p, EDGE), perp(unit(sub(S[Math.min(n, i + 1)], S[Math.max(0, i - 1)]))), 1.8)); return [...S.map((p) => add(p, EDGE)), ...low.reverse()]; };
/** One track with its screws, its latch (1 is shut) and the block that stops the marble. */
export function lane(g, look, P, { shut = 0, color = look.wood } = {}) {
  const S = touch(P), z = [X + R, Y - 6.5], w = 3.2, h = 13, d = [1.8, -1.2];
  track(g, look, { points: S, color });
  for (const i of [6, 24, 42, 57]) { const n = perp(unit(sub(S[i + 1], S[i - 1]))); screw(g, look, add(sub(S[i], EDGE), n, 0.9), 0.44, i); }
  // the block, felt side toward the marble
  g.poly([z, add(z, [w, 0]), add(add(z, [w, 0]), d), add(z, d)], { fill: shade(color, 0.4), stroke: look.edge, width: 1.2 }).poly([add(z, [w, 0]), add(add(z, [w, 0]), d), add(add(z, [w, h]), d), add(z, [w, h])], { fill: shade(color, -0.26), stroke: look.edge, width: 1.2 });
  g.rect(z[0], z[1], w, h, { fill: g.linear(z, add(z, [w, h]), [[0, shade(color, 0.14)], [1, shade(color, -0.12)]]), stroke: look.edge, width: 1.3 }).rect(z[0], z[1] + 1, 0.55, h - 2, { fill: look.cream, stroke: look.edge, width: 0.9 });
  screw(g, look, [z[0] + 1.9, z[1] + 2], 0.55, 0.9); screw(g, look, [z[0] + 1.9, z[1] + h - 2], 0.55, 2.2);
  // the latch swings down and away
  const a = lerp(rad(-24), rad(134), shut), hub = [4.4, -1.2], tip = add(hub, [Math.cos(a), Math.sin(a)], 4.1);
  g.line([hub, tip], { stroke: look.edge, thick: 1.15, cap: "round" }).line([hub, tip], { stroke: look.brass, thick: 1.15 - 2.4 * g.px, cap: "round" }).line([add(hub, [-0.12, -0.16]), add(tip, [-0.12, -0.16])], { stroke: shade(look.brass, 0.6), thick: 0.16, cap: "round" }); screw(g, look, hub, 0.8, a + 0.8, shade(look.brass, 0.1));
}
/** The marble on its track at time t, with a print for every flash since it was let go. */
export function runner(g, look, go, t, color, { from = 0.42, glass = true } = {}) {
  const n = Math.floor(t / FLASH + 1e-6), v = g.env.view, near = (p) => p[0] > v[0] - 2 && p[0] < v[2] + 2 && p[1] > v[1] - 2 - v[3] && p[1] < v[3] + 2;
  for (let k = 0; k <= n; k++) if (k * FLASH < t - 1e-4) { const p = go(k * FLASH); if (near(p.at)) print(g, look, p.at, { turn: rolled(p.gone / R), color, alpha: lerp(from, 1, k / Math.max(1, n)) }); }
  const p = go(t); if (glass) marble(g, look, { at: p.at, turn: rolled(p.gone / R), color }); return p;
}
/** How fast it goes: an arrow as long as the way it would cover in 0.06 seconds. */
export const speed = (g, look, p, k = 1) => { const L = p.v * 0.06 * k, a = add(p.at, p.dir, R + 0.5); if (L > 0.3) g.arrow(a, add(a, p.dir, L), { stroke: look.edge, thick: Math.min(0.95, L * 0.3) }); };

/** The wheel under its beam after rolling `p` radians, with 24 spokes, so it turns by one spoke for each flash. The chalk on its rim starts at the beam. */
export function drawer(g, look, p) {
  const at = [WHEEL * p, WHEEL], r = WHEEL, deep = [1.2, -0.8], ring = (c, k) => { g.circle(c, r - 1, { stroke: look.edge, thick: 2 + 2.4 * g.px }).circle(c, r - 1, { stroke: k, thick: 2 }); };
  ring(add(at, deep), shade(look.brass, -0.34));
  g.with({ at, rot: -p }, () => {
    const spoke = (i, a, b) => { const c = [Math.sin((i / 24) * TAU), -Math.cos((i / 24) * TAU)]; return [c.map((q) => q * a), c.map((q) => q * b)]; };
    g.line(range(24, (i) => spoke(i, 2, r - 2)), { stroke: look.edge, thick: 0.34 + 1.6 * g.px, cap: "butt" }).line(range(24, (i) => spoke(i, 2, r - 2)), { stroke: shade(look.steel, 0.5), thick: 0.34, cap: "butt" }).line(spoke(0, 2, r - 2), { stroke: look.cream, thick: 0.62, cap: "butt" });
    g.line(range(24, (i) => spoke(i + 0.5, r - 1.55, r - 0.45)), { stroke: shade(look.brass, -0.5), width: 1, alpha: 0.7 });
  });
  g.circle(at, r - 1, { stroke: look.edge, thick: 2 + 2.6 * g.px }).circle(at, r - 1, { stroke: look.brass, thick: 2 }).arc(at, r - 0.45, rad(-170), rad(-60), { stroke: shade(look.brass, 0.62), thick: 0.3 }).arc(at, r - 1.7, rad(10), rad(120), { stroke: shade(look.brass, 0.4), thick: 0.22 });
  g.circle(at, 2.7, { fill: g.linear(add(at, [-2, -2]), add(at, [2, 2]), [[0, shade(look.brass, 0.45)], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.3 }).circle(at, 1.1, { fill: look.steel, stroke: look.edge, width: 1.1 });
  const dot = [at[0] - r * Math.sin(p), at[1] - r * Math.cos(p)];
  g.circle(dot, 0.95, { fill: look.cream, stroke: look.edge, width: 1.3 });
}
/** What the dot has drawn, from one turn of the wheel to another. */
export const chalk = (g, look, a, b) => { if (b - a > 0.01) g.line(range(60, (i) => { const p = lerp(a, b, i / 59); return [WHEEL * (p - Math.sin(p)), WHEEL * (1 - Math.cos(p))]; }), { stroke: look.cream, thick: 0.42, cap: "round" }); };
export const dark = (look) => mix(look.wood, look.edge, 0.12);
