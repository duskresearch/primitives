// The night hills of the magnitude page, and starlight coming down on them as grains. Used by magnitude.mjs only.
import { P, TAU, add, clamp, lerp, mod, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { star, starSize } from "./parts.mjs";

const { sin, cos, sqrt } = Math;
/** Three hills, one behind the other: how high hill k stands at x. The people and the light are on hill 2. */
export const hill = (x, k) => (k === 0 ? -7 - 5 * sin(x / 61 + 1) - 3 * sin(x / 23) - 0.8 * sin(x / 7.1) : k === 1 ? 3 - 8 * sin(x / 88 + 2.2) - 2.4 * sin(x / 31 + 0.6) : 11 + 8 * sin(x / 108 - 1.1) + 1.6 * sin(x / 37));

// Six stars, one of each class, shine on six equal patches of ground. Starlight comes in straight, parallel rays, so each patch stands under
// a column of falling grains. Every grain comes down at the same speed, because light has only one.
// So the columns differ in one way: while one grain comes down from magnitude 6, STEP times as many come down for every class you go up.
const STEP = 100 ** 0.2, FALL = 5.2, FLAT = 0.3, ORDER = ["st", "nd", "rd", "th", "th", "th"], COUNT = ["100", "40", "16", "6", "2.5", "1"];
const light = (n) => STEP ** (6 - n);
/** The star of class n hangs over its own patch: { x, w: how wide the patch is, y: the ground, top: where the star hangs }. near: 1 while the camera stands close. */
const lane = (n, tall, near) => { const x = tall ? 65 + (n - 3.5) * 37 : 10 + (n - 3) * 64; return { x, w: tall ? 25 : 36, y: hill(x, 2) + 7, top: tall ? lerp(-256, -132, near) : lerp(-152, -103, near) }; };
/** How far the star of class n has come out of the sky, 0 to 1. They come one by one, the faintest first. */
export const called = (s, n) => clamp(s.rain - (6 - n));
/** How strongly the light comes down. It goes out as the reader takes hold of the Sun, all six columns together. */
export const falling = (s) => clamp(s.rain) * (1 - phase(s.free, 0.08, 0.5));

/** How much of a real star at p is left when the columns come down: the ones behind a column or beside a label go out. */
export const clear = (p, s, tall, px) => { let k = 1; for (let n = 1; n <= 6; n++) { const a = called(s, n), l = a > 0 && lane(n, tall, s.near); if (l && Math.abs(p[0] - l.x) < Math.max(l.w * 0.62, (tall ? 24 : 56) * px) && p[1] > l.top - 58 * px) k = Math.min(k, 1 - phase(a, 0.3, 0.8) * (n > 1 && n < 6 ? 1 - s.extra : 1) * falling(s)); } return k; };
/** from(n): where the star of class n stands in the real sky. */
export function rain(g, look, s, env, from) {
  const { t, tall, thumb } = env, px = g.px, now = t / FALL + 0.87, white = shade(look.cream, 0.75), body = tall ? 2.9 : 2.5, C = look.light;
  const spare = mod(now + 0.5, 1); // the extra grain comes down at the same moment under the brightest star and the faintest
  for (let n = 6; n >= 1; n--) {
    const a = called(s, n); if (a <= 0.004) continue;
    const { x, w, y, top } = lane(n, tall, s.near), N = light(n), out = phase(a, 0, 0.7), S = P(from(n), [x, top], out), down = phase(a, 0.45, 1);
    const lit = (n > 1 && n < 6 ? 1 - phase(s.extra, 0, 0.7) : 1) * (1 - phase(s.free, 0.08, 0.5)), force = (N / 100) ** 0.4, more = s.extra * (n === 1 || n === 6 ? 1 : 0);
    const y0 = S[1] + 9, spot = (u, dx, dz) => [lerp(S[0], x, u) + (dx * w) / 2, lerp(y0, y, u) + dz * (w / 2) * FLAT];
    if (lit > 0.004) g.with({ alpha: lit }, () => {
      // the lit patch of ground
      const pool = phase(down, 0.8, 1);
      if (pool > 0) g.with({ at: [x, y], scale: [1, FLAT] }, () => { g.glow([0, 0], w * 2.6, look.sun, 0.55 * force * pool).glow([0, 0], w * 1.1, C, (0.12 + 0.75 * force) * pool); g.circle([0, 0], w / 2, { fill: alpha(C, 0.05 + 0.12 * force), stroke: alpha(C, 0.3 + 0.3 * force), width: 1, alpha: pool }); });
      // the air it comes through: one smooth fill, brightest near the ground
      if (down > 0) { const rx = w * 0.74, tall = (y - y0) * 1.04; g.with({ clip: [[x - w, y0 - 9], [x + w, y0 - 9], ...range(25, (i) => { const h = (i / 24) * Math.PI; return spot(1, 1.5 * cos(h), 1.5 * sin(h)); })] }, () => g.with({ at: [x, y], scale: [1, tall / rx] }, () => g.circle([0, 0], rx, { fill: g.radial([0, 0], rx, [[0, alpha(C, 0.42)], [0.3, alpha(mix(C, look.sun, 0.3), 0.27)], [0.65, alpha(C, 0.14)], [1, alpha(C, 0)]]), alpha: force * down }))); }
      // the grains, each with the streak it leaves behind
      const all = [], odd = []; for (let i = Math.ceil((now - 1) * N); i <= now * N; i++) { const u = now - i / N; if (u > down) continue; const q = sqrt(mod(i * 0.75488 + n * 0.31, 1)) * (N < 3 ? 0.5 : 0.94), h = TAU * mod(i * 0.56984 + n * 0.17, 1); all.push([u, q * cos(h), q * sin(h)]); }
      if (more > 0.01) odd.push([spare, n === 1 ? 0.1 : -0.2, 0.6]);
      const streak = (list, tone, k) => { for (const [u, dx, dz] of list) { const long = Math.min(0.15, u - 0.05); if (long < 0.02) continue; const p = spot(u, dx, dz), q = spot(u - long, dx, dz), h = body * 0.72; g.poly([[p[0] - h, p[1]], q, [p[0] + h, p[1]]], { fill: g.linear(q, p, [[0, alpha(tone, 0)], [0.4, alpha(tone, 0.1)], [1, alpha(tone, 0.62)]]), alpha: Math.min(1, k) }); } };
      const orb = ([u, dx, dz], core, tone, k) => { const p = spot(u, dx, dz), r = body * 1.9 * lerp(0.3, 1, clamp(u / 0.2)); g.circle(p, r, { fill: g.radial(p, r, [[0, core], [0.26, core], [0.5, alpha(tone, 0.95)], [0.6, alpha(tone, 0.34)], [1, alpha(tone, 0)]]), alpha: k * clamp(u / 0.06) }); };
      streak(all, C, 1); all.sort((p, q) => p[2] - q[2]).forEach((q) => orb(q, white, mix(look.sun, C, 0.45), 1));
      streak(odd, look.rust, 1.6 * more); odd.forEach((q) => orb(q, mix(look.rust, white, 0.35), look.rust, more));
      // where a grain lands, a ring runs out across the patch
      const rings = []; for (let i = Math.ceil((now - 1.09) * N); i < (now - 1) * N; i++) { const late = (now - i / N - 1) / 0.09, q = sqrt(mod(i * 0.75488 + n * 0.31, 1)) * (N < 3 ? 0.5 : 0.94), h = TAU * mod(i * 0.56984 + n * 0.17, 1); rings.push([late, q * cos(h), q * sin(h)]); }
      if (down > 0.99) for (const [late, dx, dz] of rings) g.ellipse(spot(1, dx, dz), body * (0.8 + 3.4 * late), body * (0.8 + 3.4 * late) * FLAT, { stroke: C, width: 1.4, alpha: 0.8 * (1 - late) });
      // the star itself. The area of its dot is in proportion to its light.
      const many = 1 + (more / N) * (n === 6 ? 1 : 1), r = starSize(n, lerp(1.05, tall ? 1.7 : 2.3, out)) * sqrt(many);
      star(g, look, S, { size: Math.max(r, 0.8), glow: 0.55 + 0.45 * force, rays: [0, 30, 20, 11, 0, 0, 0][n] * out, color: C }); if (n === 6 && more > 0) g.glow(S, 26 * px, C, 0.5 * more);
      if (thumb) return;
      const label = phase(a, 0.85, 1), unit = (tall || env.low) && n > 1 && n < 6 ? "" : n === 6 ? " grain" : " grains", over = [S[0] - (env.low && n === 1 ? 13 * px : 0), S[1] - (env.low ? 23 : lerp(37, 25, s.near)) * px];
      g.label(COUNT[n - 1] + unit, over, { size: tall || env.low ? 14 : 16, alpha: label * (1 - clamp(more * 2)) }); if (more > 0) g.label(COUNT[n - 1] + " + 1" + (tall || env.low ? "" : " grains"), over, { size: tall || env.low ? 14 : 16, color: mix(look.rust, C, 0.45), alpha: label * clamp(more * 2 - 1) });
      // its number, standing in its light
      const f = (tall ? 21 : lerp(20, 16, s.near)) * (1 + 0.16 * s.place), at = [x, y + (tall ? 25 : 20)], shift = f * 0.3 * s.place, ink = g.linear([0, -f / 2], [0, f / 2], [[0, mix(C, white, 0.4)], [1, mix(C, look.sun, 0.35)]]);
      g.type(String(n), add(at, [-shift, 0]), f, { fill: ink, alpha: label * (0.74 + 0.26 * force) }).type(ORDER[n - 1], add(at, [f * 0.27 - shift, -f * 0.14]), f * 0.5, { fill: ink, anchor: "left", alpha: s.place * label * (0.74 + 0.26 * force) });
    });
  }
}
