// A round table for one orbit. The brass rim is a perfect circle. The orbit is laid inside it and touches it at both ends, so any red
// enamel you can see is what the oval leaves out of the circle.
// Table units: the oval is always 2 x A long. The middle of the table is the origin, the Sun sits at [A x e, 0], and z is up.
import { TAU, clamp, hash, lerp, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { sun } from "./parts.mjs";

export const A = 300, RIM = A + 14;
export const wide = (e) => A * Math.sqrt(Math.max(0, 1 - e * e));
/** A point on the oval, or `inn` units inside it. */
export const on = (e, E, inn = 0) => [(A - inn) * Math.cos(E), Math.max(1, wide(e) - inn) * Math.sin(E), 0];

/** Where we look from. `near` 0 is a drawing with no perspective. Above 0 it is one over our distance from the middle of the table. */
export function view(g, { yaw, pitch, near = 0 }) {
  const w = space(g, { yaw, pitch }), f = ([x, y, z = 0]) => 1 / Math.max(0.2, 1 - near * (x * w.eye[0] + y * w.eye[1] + z * w.eye[2])), p = (q) => { const [x, y] = w.p(q), k = f(q); return [x * k, y * k]; };
  return { w, p, f, yaw, flat: w.eye[2], /** A small space for a solid thing standing at q. */ at: (q) => { const k = f(q), c = p(q), l = w.p(q); return space(g, { yaw, pitch, scale: k, at: [c[0] - k * l[0], c[1] - k * l[1]] }); } };
}
const oval = (v, e, inn = 0, n = 180) => range(n, (i) => v.p(on(e, (i / n) * TAU, inn)));
const closed = (pts) => [...pts, pts[0]];
/** Polished metal: two soft highlights, always from the upper left of the page. */
const metal = (look, f) => { const c = Math.cos(f - 2.2); return shade(look.brass, 0.46 * Math.max(0, c) ** 4 + 0.2 * Math.max(0, -c) ** 6 + 0.1 * c - 0.17); };
/** The top of the table as page points, to keep shadows from falling off it. */
export const top = (v) => range(120, (i) => v.p([RIM * Math.cos((i / 120) * TAU), RIM * Math.sin((i / 120) * TAU), 0]));

/** o: { e, k (0-1, how much of the table has been laid), steps (0-1, six ovals instead of one), lit (0-1), trail (where the planet is, or null) } */
export function table(g, look, v, o) {
  const { e, k = 1, steps = 0 } = o; if (k <= 0) return;
  const N = 144, dirs = range(N + 1, (i) => [Math.cos((i / N) * TAU), Math.sin((i / N) * TAU)]), ring = (r, z = 0) => dirs.map(([x, y]) => v.p([x * r, y * r, z])), inner = ring(A), rim = ring(RIM), low = ring(RIM, -18);
  const clip = k < 1 ? [v.p([0, 0, 0]), ...range(73, (i) => { const f = TAU * (0.25 - (k * i) / 72); return v.p([2.6 * A * Math.cos(f), 2.6 * A * Math.sin(f), 0]); })] : undefined;
  g.with({ clip }, () => {
    for (let i = 0; i < N; i++) { const f = ((i + 0.5) / N) * TAU; if (Math.cos(f) * v.w.eye[0] + Math.sin(f) * v.w.eye[1] <= 0) continue; const c = shade(metal(look, f + rad(v.yaw)), -0.45); g.poly([rim[i], rim[i + 1], low[i + 1], low[i]], { fill: c, stroke: c, width: 0.7 }); }
    const red = mix(look.ground, look.rust, 0.72), a = v.p([-A * 0.6, A * 0.7, 0]), z = v.p([A * 0.6, -A * 0.7, 0]);
    g.poly(inner, { fill: g.linear(a, z, [[0, shade(red, 0.1)], [1, shade(red, -0.26)]]) });
    const cut = range(97, (i) => (i - 48) * 6.2).flatMap((y) => { const out = Math.sqrt(Math.max(0, A * A - y * y)), b = wide(e), inn = Math.abs(y) < b ? A * Math.sqrt(1 - (y / b) ** 2) : 0; return out - inn < 1 ? [] : inn > 0 ? [[v.p([-out, y, 0]), v.p([-inn, y, 0])], [v.p([inn, y, 0]), v.p([out, y, 0])]] : [[v.p([-out, y, 0]), v.p([out, y, 0])]]; });
    g.line(cut, { stroke: shade(look.rust, 0.18), width: 1, alpha: 0.5, cap: "butt" });
    if (steps > 0) nested(g, look, v, e, steps); else pane(g, look, v, e, mix(look.ground, look.sea, 0.34), o.lit ?? 1);
    if (steps <= 0 && o.trail != null) trail(g, look, v, e, o.trail);
    g.line(closed(ring(A - 2)), { stroke: look.shadow, thick: 5, alpha: 0.34 });
    for (let i = 0; i < N; i++) { const c = metal(look, ((i + 0.5) / N) * TAU + rad(v.yaw)); g.poly([inner[i], inner[i + 1], rim[i + 1], rim[i]], { fill: c, stroke: c, width: 0.7 }); }
    g.line(inner, { stroke: look.edge, width: 1.5 }).line(ring(A + 3), { stroke: shade(look.brass, 0.6), width: 1, alpha: 0.75 }).line(ring(RIM - 2.4), { stroke: shade(look.brass, -0.5), width: 1, alpha: 0.7 }).line(rim, { stroke: look.edge, width: 2.2 });
  });
}
/** The oval itself: blue enamel lit by its Sun, edged with the pale strip the planet runs on. */
function pane(g, look, v, e, blue, lit) {
  g.poly(oval(v, e), { fill: blue });
  shine(g, look, v, e, lit);
  lane(g, look, v, e);
}
/** The light its Sun throws on an oval. */
function shine(g, look, v, e, lit) {
  const pts = oval(v, e), S = [A * e, 0, 0], c = v.p(S), R = A * 1.55 * v.f(S);
  if (lit > 0) {
    g.with({ clip: pts, at: c, scale: [1, v.flat], blend: "screen" }, () => g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, alpha(mix(look.sun, look.light, 0.4), 0.62 * lit)], [0.16, alpha(look.sun, 0.36 * lit)], [0.42, alpha(look.sun, 0.13 * lit)], [1, alpha(look.sun, 0)]]) }));
    rays(g, look, (q) => v.p([S[0] + q[0], q[1], 0]), (f) => (A * (1 - e * e)) / (1 + e * Math.cos(f)) - 9, lit);
  }
}
/** Sunlight in engraved lines, from a Sun at [0, 0]. reach(angle) is how far a line may go. */
export function rays(g, look, p, reach, k = 1, [lo, hi] = [110, 330], N = 132) {
  const all = range(N, (i) => { const f = (i / N) * TAU; return { f, L: Math.min(reach(f), lerp(lo, hi, hash(i, 91) ** 1.5)) }; });
  for (const [a, b, s] of [[0, 0.3, 0.5], [0.3, 0.55, 0.32], [0.55, 0.78, 0.18], [0.78, 1, 0.08]]) g.line(all.filter((r) => r.L > 14).map(({ f, L }) => [p([Math.cos(f) * L * a, Math.sin(f) * L * a]), p([Math.cos(f) * L * b, Math.sin(f) * L * b])]), { stroke: mix(look.sun, look.light, 0.5), width: 1, alpha: s * k, blend: "screen", cap: "butt" });
}
function lane(g, look, v, e, color = mix(look.brass, look.light, 0.42)) {
  const out = closed(oval(v, e, 0)), inn = closed(oval(v, e, 6));
  g.poly([out, inn], { fill: color, rule: "evenodd" }).line(inn, { stroke: look.edge, width: 1.2, alpha: 0.85 }).line(out, { stroke: look.edge, width: 1, alpha: 0.7 });
}
/** Light left on the strip behind the planet. */
function trail(g, look, v, e, E) { const n = 36, at = (i, inn) => v.p(on(e, E - (i / n) * 1.25, inn)); for (let i = 0; i < n; i++) g.poly([at(i, -2), at(i + 1, -2), at(i + 1, 8), at(i, 8)], { fill: look.light, stroke: look.light, width: 0.4, alpha: 0.95 * (1 - i / n) ** 1.6 }); }

/** Five ovals as long as each other, each Sun 0.24 farther from the middle than the last. */
export const STEP = [0, 0.24, 0.48, 0.72, 0.96];
export const step = (e, i, k) => lerp(e, STEP[i], k);
function nested(g, look, v, e, k) {
  const blue = mix(look.ground, look.sea, 0.34), tint = [shade(look.rust, 0.12), mix(look.rust, look.ground, 0.26), mix(look.rust, look.ground, 0.58), mix(look.sea, look.ground, 0.3), mix(look.sea, look.cream, 0.36)];
  STEP.forEach((_, i) => {
    const E = step(e, i, k), b = wide(E), col = mix(blue, tint[i], smooth(clamp(k * 1.5)));
    g.poly(oval(v, E), { fill: col }).line(range(97, (j) => (j - 48) * 6.2).filter((y) => Math.abs(y) < b - 2).map((y) => { const x = A * Math.sqrt(1 - (y / b) ** 2); return [v.p([-x, y, 0]), v.p([x, y, 0])]; }), { stroke: shade(col, 0.22), width: 1, alpha: 0.42 * k, cap: "butt" });
    if (i === STEP.length - 1) shine(g, look, v, E, 1 - smooth(clamp(k * 2.5))); // the one lit oval lets go of its light as the five part
    lane(g, look, v, E);
  });
}

/** A brass magnifying glass with its middle at page point c. draw() paints what is seen through it. */
export function loupe(g, look, c, R, floor, draw) {
  const u = [Math.cos(rad(37)), Math.sin(rad(37))], ringAt = (r) => range(97, (i) => [c[0] + r * Math.cos((i / 96) * TAU), c[1] + r * Math.sin((i / 96) * TAU)]), wood = mix(look.rust, look.shadow, 0.5), handle = (dark) => g.with({ at: c, rot: rad(37) }, () => {
    const bar = (x, l, h, col, r) => g.rect(x, -h / 2, l, h, { r, fill: dark ? look.shadow : g.linear([0, -h / 2], [0, h / 2], [[0, shade(col, -0.1)], [0.24, shade(col, 0.42)], [0.5, col], [1, shade(col, -0.55)]]), stroke: dark ? undefined : look.edge, width: 1.6 });
    bar(R + 8, 50, 17, look.brass, 2); bar(R + 50, 220, 38, wood, [8, 19, 19, 8]); bar(R + 44, 26, 34, look.brass, 4); if (!dark) for (const x of [50, 57, 64]) g.line([[R + x, -16], [R + x, 16]], { stroke: shade(look.brass, -0.5), width: 1 });
  });
  g.with({ clip: floor }, () => g.with({ at: [20, 26], alpha: 0.42 }, () => { g.circle(c, R + 7, { stroke: look.shadow, thick: 17 }); handle(true); }));
  handle(false);
  g.with({ clip: ringAt(R + 2) }, () => {
    g.circle(c, R + 2, { fill: mix(look.ground, look.sea, 0.42) }); draw();
    g.circle(c, R + 2, { fill: g.radial(c, R + 2, [[0.72, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.6)]]) });
    g.arc(c, R * 0.87, rad(196), rad(248), { stroke: look.cream, thick: R * 0.05, alpha: 0.2 }).arc(c, R * 0.87, rad(254), rad(262), { stroke: look.cream, thick: R * 0.05, alpha: 0.2 }).arc(c, R * 0.9, rad(20), rad(52), { stroke: look.cream, thick: R * 0.025, alpha: 0.12 });
  });
  const [a, b] = [ringAt(R), ringAt(R + 15)]; for (let i = 0; i < 96; i++) { const col = metal(look, -((i + 0.5) / 96) * TAU); g.poly([a[i], a[i + 1], b[i + 1], b[i]], { fill: col, stroke: col, width: 0.7 }); }
  g.line(a, { stroke: look.edge, width: 1.6 }).line(ringAt(R + 3.4), { stroke: shade(look.brass, 0.6), width: 1, alpha: 0.8 }).line(b, { stroke: look.edge, width: 2 });
}
/** What the glass shows: the Sun at its true size, and how far it stands from the middle of the oval. */
export function center(g, look, c, e, r, M) {
  const at = (x, y = 0) => [c[0] + M * (x - (A * e) / 2), c[1] - M * y], S = at(A * e), q = M * r, px = g.px, m = at(0);
  g.glow(S, q * 5.5, look.sun, 0.42); rays(g, look, ([x, y]) => [S[0] + x, S[1] + y], () => 999, 0.8, [130, 300], 96);
  for (const i of [1, 2]) g.circle([S[0] - 2 * q * i, S[1]], q, { stroke: look.light, width: 1.4, dash: [4, 5], alpha: 0.85 });
  g.line([m, S], { stroke: look.rust, width: 4.5, cap: "butt" }).circle(m, 10 * px, { fill: look.ground, stroke: look.cream, width: 1.6 }).line([[[m[0] - 6 * px, m[1]], [m[0] + 6 * px, m[1]]], [[m[0], m[1] - 6 * px], [m[0], m[1] + 6 * px]]], { stroke: look.cream, width: 1.6 });
  const w = space(g, { yaw: 0, pitch: 90, at: S }); sun(w, look, { r: q, shine: 0.7 }); w.done();
}
