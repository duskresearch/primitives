import { TAU, add, clamp, cubic, hash, lerp, mod, part, polar, rad, range, ring, smooth, sub } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { bowed, cast } from "./parts.mjs";

// The spot where the bow meets the string, in real millimeters: the string is 0.7 mm thick and a horsehair 0.18 mm.
// x runs along the bow, y along the string (away from the reader), z up. The middle of the string at rest is 0, 0, 0.
export const R = 0.35, HAIR = 0.09, TRAVEL = 1.02, SPAN = 328;
/** One swing of the string under the bow. q runs 0 to 1: it goes along with the hair until 1 - slip, then flies back. */
export const ride = (q, slip = 0.1) => { q = mod(q, 1); const hold = 1 - slip; return { x: TRAVEL * (q < hold ? q / hold - 0.5 : 0.5 - (q - hold) / slip), grip: q < hold ? 1 : clamp(1 - (q - hold) / (0.22 * slip)) + clamp((q - 1) / (0.12 * slip) + 1) }; };
export const hairAt = (q, slip = 0.1) => (TRAVEL / (1 - slip)) * q;

/** s: { pitch: 90 looks down on the bow, 0 looks along the string. x: where the string is, hair: how far the bow has gone, grip: 0-1, go: 0-1 to show which way the bow is going, rest, back: 0-1 to show the resting place and the pull home, fly: 0-1 to show the way it flew back, fat: 0-1 draws the string as thick as the one on the whole violin, part: "string" or "hair" for one of the two, seen: [x0, y0, x1, y1] the part of the drawing that is on the page } */
export function close(g, look, s) {
  const S = Math.sin(rad(s.pitch)), C = Math.cos(rad(s.pitch)), P = (x, y, z) => [x, -(y * S + z * C)], top = smooth((s.pitch - 14) / 70), near = lerp(-0.55, -70, top ** 3), far = lerp(9.4, 70, Math.sqrt(top)), hair0 = lerp(0.02, -4.75, top), fine = g.px < 0.007;
  const [x0, v0, x1, v1] = s.seen, [vx0, vy0, vx1, vy1] = g.env.view, cells = (size) => { const a = Math.floor((x0 - s.hair) / size) - 1; return range(Math.ceil((x1 - x0) / size) + 2, (i) => a + i); }, dust = 1 - part(Math.min(vx1 - vx0, vy1 - vy0), 21, 32), X = s.x, red = look.string, F = R * lerp(1, 2.8, s.fat ?? 0);
  if (s.part !== "hair") {
  // the resting place is a ring drawn behind the string, uncovered as the string leaves it
  if (s.rest > 0) { const c = P(0, near, 0), k = Math.max(0.3, C); for (const e of [-1, 1]) g.line(range(25, (i) => { const v = Math.PI * (1 + (e * s.rest * i) / 24); return [c[0] + R * 0.98 * Math.cos(v), c[1] + R * 0.98 * k * Math.sin(v)]; }), { stroke: look.soft, width: 1.4, dash: [5, 5] }); g.line([[c[0], c[1] + R * 1.15], [c[0], c[1] + R * (1.15 + 0.45 * s.rest)]], { stroke: look.soft, width: 1.4 }); }
  // the string: a red ribbon of metal wound around a soft core
  const a = P(X, near, 0), b = P(X, far, 0), body = [[a[0] - F, a[1]], [a[0] + F, a[1]], [b[0] + F, b[1]], [b[0] - F, b[1]]];
  g.poly(body.map((p) => add(p, [0.16, 0.2 * top])), { fill: look.shadow, alpha: 0.35 * top });
  g.poly(body, { fill: g.linear([X - F, 0], [X + F, 0], [[0, shade(red, -0.2)], [0.26, shade(red, 0.32)], [0.45, red], [1, shade(red, -0.42)]]), stroke: look.edge, width: 1.3 });
  const step = Math.max(0.13, 6 * g.px / Math.max(0.2, S)), y0 = Math.max(near, -v1 / Math.max(0.2, S) - 1), n = Math.max(0, Math.min(400, Math.floor((Math.min(far, top > 0.5 ? -v0 / S + 1 : 11) - y0) / step))), m = g.px > 0.02 ? 8 : 16; g.line(range(n, (i) => range(m + 1, (k) => { const u = (k / m) * Math.PI, y = y0 + (i + k / m) * step; return P(X - F * Math.cos(u), y, F * Math.sin(u)); })), { stroke: shade(red, -0.5), width: 0.9, alpha: 0.6 * (1 - (s.fat ?? 0)), cap: "butt" });
  }
  if (s.part === "string") return;
  // the hair, far strands first
  const N = 46, c0 = look.ivory, rim = 2 * Math.min(g.px, 0.012), pale = s.fat ?? 0;
  for (let j = N - 1; j >= 0; j--) {
    const y = hair0 + (j + 0.5 * hash(j, 21)) * 0.208, up = j ? 0.15 * (hash(j, 22) > 0.62) + 0.03 * hash(j, 23) : 0, z = R + HAIR + up, q = P(0, y, z), tone = shade(c0, lerp(-0.03 - 0.2 * hash(j, 24), 0.12 - 0.16 * hash(j, 24), pale)), row = range(9, (i) => { const x = lerp(x0 - 0.5, x1 + 0.5, i / 8); return [x, q[1] + 0.03 * top * Math.sin(x * 0.5 + j * 2.1)]; });
    if (top > 0.02 && dust > 0) g.line(row.map((p) => add(p, [0.03, 0.09])), { stroke: shade(look.rosewood, -0.4), thick: 0.2, alpha: 0.28 * top * dust, cap: "butt" });
    g.line(row, { stroke: look.edge, thick: 2 * HAIR + rim, cap: "butt" }).line(row, { stroke: top > 0.3 ? shade(tone, lerp(-0.16, -0.05, pale)) : g.linear([0, q[1] - HAIR], [0, q[1] + HAIR], [[0, tone], [0.24, shade(tone, 0.6)], [0.5, tone], [1, shade(tone, -0.34)]]), thick: 2 * HAIR, cap: "butt" });
    if (top > 0.3) g.line(row.map((p) => add(p, [0, -0.022])), { stroke: tone, thick: 1.36 * HAIR, cap: "butt" }).line(row.map((p) => add(p, [0, -0.042])), { stroke: shade(tone, 0.5), thick: 0.45 * HAIR, cap: "butt" });
    if (fine && j < 3) { const gap = 0.1; g.line(cells(gap).map((i) => { const x = (i + hash(i, 25) * 0.5) * gap + s.hair, w = HAIR * 0.92; return [[x - 0.035, q[1] - w], [x + 0.02, q[1] - w * 0.2], [x + 0.03, q[1] + w]]; }), { stroke: shade(c0, -0.5), width: 0.8, alpha: 0.42, cap: "butt" }); }
    // grains of rosin, carried along by the hair
    const size = j ? 0.75 : 0.34; if (dust > 0) for (const i of cells(size)) { const id = i * 61 + j, x = (i + hash(id, 26)) * size + s.hair, r = Math.max(0.024 + 0.038 * hash(id, 27) ** 2, 0.8 * g.px), e = j ? hash(id, 28) - 0.5 : hash(id, 28) > 0.45 ? 0.52 : -0.45, p = [x, q[1] + e * 2 * HAIR]; g.poly(range(6, (k) => polar(r * (0.75 + 0.5 * hash(id * 7 + k, 29)), (k / 6) * TAU, p)), { fill: shade(look.amber, 0.12 - 0.3 * hash(id, 30)), stroke: r > 1.6 * g.px ? shade(look.amber, -0.55) : undefined, width: 0.7, alpha: dust }); }
  }
  // the cut end, held to the hair by rosin
  if (top < 0.6) g.with({ alpha: 1 - top / 0.6 }, () => {
    const c = P(X, near, 0), k = Math.max(0.2, C), E = (r) => ring([0, 0], r, 60).map(([u, v]) => [c[0] + u, c[1] + v * k]);
    if (s.fly > 0) for (let i = 5; i > 0; i--) { const q = [lerp(X, TRAVEL / 2, i / 5), c[1]]; g.poly(E(R).map((p) => add(p, sub(q, c))), { fill: red, alpha: s.fly * (0.24 - 0.035 * i), stroke: look.edge, width: 0.8 }); }
    if (s.grip > 0) for (const e of [-1, 1]) {
      const h = P(X, 0, R)[1], on = (t) => [X + e * R * Math.sin(t), h + R * k * (1 - Math.cos(t))], [ax, ay] = on(0.66), out = cubic([ax, ay], [ax + e * 0.004, ay - 0.034], [X + e * 0.24, h + 0.02], [X + e * 0.33, h - 0.032], 12), top = [X, h - 0.036];
      g.poly([top, ...range(9, (i) => on((i / 8) * 0.66)), ...out], { fill: g.linear([X, h - 0.036], [X, ay], [[0, shade(look.amber, 0.35)], [1, shade(look.amber, -0.12)]]), alpha: s.grip }).line([...out, top], { stroke: shade(look.amber, -0.6), width: 1, alpha: s.grip });
    }
    g.poly(E(R), { fill: g.radial(c, R * 1.05, [[0, shade(red, 0.3)], [0.6, red], [1, shade(red, -0.3)]], [c[0] - 0.12, c[1] - 0.14]), stroke: look.edge, width: 1.4 }).poly(E(R * 0.74), { fill: shade(look.ivory, -0.06), stroke: look.edge, width: 1 });
    range(37, (i) => { const r = i ? (i < 7 ? 0.08 : i < 19 ? 0.155 : 0.225) : 0, m = i < 7 ? i / 6 : i < 19 ? (i - 7) / 12 : (i - 19) / 18, q = polar(r, m * TAU + r * 9); return [c[0] + q[0], c[1] + q[1] * k]; }).forEach((q, i) => g.circle(q, 0.028, { fill: shade(look.ivory, i % 3 ? -0.2 : -0.1), stroke: shade(look.ivory, -0.45), width: 0.7 }));
    const shove = (from, way) => Math.abs(way) > 0.04 && g.arrow(from, [from[0] + way, from[1]], { stroke: look.ink, thick: 0.075 * Math.min(1, Math.abs(way) / 0.3) });
    shove([-0.95, -0.53], 0.83 * s.go); shove([X - R - 0.05, c[1]], -1.9 * Math.max(0, X) * s.back);
  });
}
/** The path of the string under the bow, with time running down the page. x(s) is where it was s swings ago. */
export function track(g, look, x, { from = [0, 0], long, tall, thick, scale = 1 }) { const n = Math.round(long * 60); if (n > 2) g.cord(range(n + 1, (i) => { const s = (i / n) * long; return [from[0] + x(s) * scale, from[1] + s * tall]; }), thick, look.string, { light: 0.45 }); }

// ---- The whole string, in violin millimeters, with the bridge at 0 and the nut at -328
/** How far to the right the string stands at u (0 at the bridge) when the corner is at p laps. */
export const lean = (u, p, size) => -bowed(u, p) * size;
export const cornerAt = (p) => { p = mod(p, 1); return p < 0.5 ? 2 * p : 2 - 2 * p; };
/** The bow has to turn around when it runs out of hair. way is 1 while it goes right and -1 while it comes back. gone is how far it is, in laps of steady pulling. */
const TURN = 10; export const HALF = TURN / 2, way = (lap) => clamp(Math.sin((Math.PI * lap) / TURN) * 9, -1, 1);
export const gone = (lap) => { const l = mod(lap, 2 * TURN), n = 90; let y = 0; for (let i = 0; i < n; i++) y += way(((i + 0.5) / n) * l); return (y * l) / n; };
/** A strip of paper that keeps the track. It runs along the string, newest at the bow end, and slides in from the side of the page as k goes to 1. */
export function paper(g, look, { x, y0, y1, w, k, draw }) {
  if (k <= 0) return; const Q = [[x - w, y0], [x + w, y0], [x + w, y1], [x - w, y1]];
  g.with({ at: [260 * (1 - k), 0] }, () => { cast(g, look, Q, [5, 8], 0.4); g.poly(Q, { fill: g.linear([x - w, y0], [x + w, y0], [[0, shade(look.ivory, 0.35)], [1, shade(look.ivory, -0.05)]]), stroke: look.edge, width: 1.1 }).line([[x, y0], [x, y1]], { stroke: alpha(look.soft, 0.6), width: 1, dash: [3, 4] }).with({ clip: Q }, draw); });
}
