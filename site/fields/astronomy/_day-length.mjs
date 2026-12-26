// The two objects of the day length page: a strip that is one day long, and the cloth woven from a year of them.
import { TAU, easeOut, hash, lerp, part, phase, rad, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, unit3 } from "../../engine/solid.mjs";

export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), sum = (...l) => [0, 1, 2].map((i) => l.reduce((n, [v, k]) => n + v[i] * k, 0));
const HOURS = [[-135, "3"], [-90, "6"], [-45, "9"], [0, "noon"], [45, "3"], [90, "6"], [135, "9"]];

/** One day as a band of brass (light) and blue enamel (night), engraved with the hours. u 0 wraps it around the globe, u 1 lays it flat on the page.
 *  q: the globe's axes. ring: { c, r }, where it wraps. to: { at, w }, where it lies. f0: the angle from noon to sunset. */
export function strip(w, look, q, { ring, to, f0, u = 0, wide = 11, gold, dark, layer = 0 }) {
  const g = w.g, { r } = ring, k = phase(u, 0, 1), right = [1, 0, 0], e1 = unit3(mix3(q.e1, w.eye, k)), e2raw = mix3(q.e2, right, k), e2 = unit3(add3(e2raw, e1, -dot3(e2raw, e1))), a = cross(e1, e2);
  const end = sum([right, to.at[0]], [cross(w.eye, right), -to.at[1]], [w.eye, 400]), o = mix3(add3(ring.c, q.e1, r), end, k), size = lerp(1, to.w / (TAU * r), k), bend = (1 - u) / r, v = wide / 2, fine = wide / g.px;
  const spot = (f, h) => { const l = r * rad(f), x = bend > 1e-5 ? Math.sin(bend * l) / bend : l, z = bend > 1e-5 ? (1 - Math.cos(bend * l)) / bend : 0; return sum([o, 1], [e2, x * size], [e1, -z * size], [a, h]); }, out = (f) => { const b = bend * r * rad(f); return dot3(sum([e1, Math.cos(b)], [e2, Math.sin(b)]), w.eye); };
  if (k > 0.96) w.paint(o, () => { for (const i of [3, 2, 1]) g.poly([spot(-180, v), spot(180, v), spot(180, -v), spot(-180, -v)].map((p) => { const [x, y] = w.p(p); return [x + i * 0.6, y + 1.4 + i * 1.5]; }), { fill: look.shadow, alpha: 5 * (k - 0.96) }); }, { layer: layer - 0.1, nudge: 9 });
  const cuts = [...new Set([-180, 180, ...range(96, (i) => -178.125 + i * 3.75), -f0, f0])].filter((f) => Math.abs(f) <= 180).sort((x, z) => x - z);
  for (let i = 1; i < cuts.length; i++) {
    const A = cuts[i - 1], B = cuts[i], m = (A + B) / 2, day = Math.abs(m) < f0, n = out(m), c = shade(day ? gold : dark, n > 0 ? 0.13 * n - 0.07 : -0.32), row = (h0, h1) => [spot(A, h0 * v), spot(B, h0 * v), spot(B, h1 * v), spot(A, h1 * v)].map(w.p);
    w.paint(spot(m, 0), () => {
      g.poly(row(-1, 1), { fill: c, stroke: c, width: 0.8 });
      if (n > 0 && fine > 14) { g.poly(row(0.86, 1), { fill: shade(c, day ? 0.5 : 0.26), alpha: 0.85 }).poly(row(-1, -0.86), { fill: shade(c, -0.36), alpha: 0.85 }); if (!day) for (const j of [0, 1]) if (hash(i * 3 + j, 7) > 0.45) g.circle(w.p(spot(lerp(A, B, hash(i * 3 + j, 8)), v * 0.7 * spread(i * 3 + j, 9))), 0.014 * wide * (0.5 + hash(i, 10 + j)), { fill: look.cream, alpha: 0.75 }); }
      const [p, q1, q2, q3] = row(-1, 1); g.line([[p, q1], [q2, q3]], { stroke: day ? look.edge : mix(dark, look.cream, 0.3), width: 1 });
      const hr = Math.round(m / 15) * 15; if (hr > A && hr < B && Math.abs(hr) < 180) g.line([spot(hr, v), spot(hr, v * (hr % 45 ? 0.52 : 0.3))].map(w.p), { stroke: day ? look.edge : look.cream, width: hr % 45 ? 1 : 1.6, alpha: day ? 0.85 : 0.6 });
    }, { layer });
  }
  if (fine > 22) for (const [f, l] of HOURS) if (out(f) > 0.12) w.decal(spot(f, 0), unit3(add3(spot(f + 1, 0), spot(f - 1, 0), -1)), a.map((x) => -x), () => g.type(l, [0, v * 0.36], wide * 0.5, { fill: Math.abs(f) < f0 ? look.edge : look.cream, alpha: Math.abs(f) < f0 ? 0.9 : 0.7 }), { layer, nudge: -9 });
}

/** The year as a hanging cloth. b: { x, y, w, h }. half(la, day) is the angle from noon to sunset. k 0-1: the rod comes down with its threads, then the days are woven in from the top. */
export const ROWS = 122;
export function cloth(g, look, b, la, k, half, { gold, dark }) {
  if (k <= 0) return; const { x, y, w, h } = b, rh = h / ROWS, drop = (1 - easeOut(part(k, 0, 0.3))) * -(h + 190), done = part(k, 0.28, 1) * (ROWS + 16), X = (i) => x + (w * (i + 0.5)) / 48, sway = (i) => 0.8 * Math.sin(i * 1.7);
  g.with({ at: [0, drop] }, () => {
    const cord = mix(look.brass, look.cream, 0.3); g.line(range(48, (i) => [[X(i), y - 7], [X(i) + sway(i), y + h + 9]]), { stroke: cord, width: 1, alpha: 0.6, cap: "butt" });
    for (let i = 0; i < 48; i += 2) g.circle([X(i) + 0.5 * w / 48, y + h + 10.5 + sway(i)], 1.7, { fill: g.radial([X(i) + 2, y + h + 10], 2.4, [[0, shade(look.brass, 0.5)], [0.6, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 0.8 });
  });
  const night = [[], []], light = [[], []];
  for (let i = 0; i < ROWS; i++) {
    const p = smooth(part(done, i, i + 16)); if (p <= 0) break; const d = ((i + 0.5) * 365) / ROWS, f = half(la, d), yy = y + (i + 0.5) * rh, e = 0.5 * spread(i, 31), x1 = x + w * p + e * p, m = i % 2;
    night[m].push([[x - e, yy], [x1, yy]]); const l = [x + w * (0.5 - f / 360), Math.min(x1, x + w * (0.5 + f / 360))]; if (f > 0.5 && l[1] > l[0]) light[m].push([[l[0], yy], [l[1], yy]]);
  }
  const deep = night[0].length + night[1].length; if (deep) {
    for (const m of [0, 1]) for (const [rows, c] of [[night[m], m ? shade(dark, 0.05) : dark], [light[m], m ? gold : shade(gold, -0.07)]]) if (rows.length) { g.line(rows, { stroke: c, thick: rh * 1.06, cap: "butt" }).line(rows.map((r) => r.map(([a, c1]) => [a, c1 - rh * 0.2])), { stroke: shade(c, 0.2), thick: rh * 0.26, cap: "butt", alpha: 0.75 }).line(rows.map((r) => r.map(([a, c1]) => [a, c1 + rh * 0.45])), { stroke: look.edge, thick: rh * 0.16, cap: "butt", alpha: 0.5 }); }
    // over one thread, under the next
    const y1 = y + rh * Math.min(ROWS, Math.max(0, done - 16)); for (const m of [0, 1]) g.line(range(24, (i) => [[X(i * 2 + m), y + m * rh], [X(i * 2 + m), Math.max(y + m * rh, y1)]]), { stroke: look.edge, thick: 0.55, alpha: 0.42, dash: [rh, rh], cap: "butt" });
    const fold = (s, a) => [s, alpha(look.shadow, a)]; g.rect(x - 1, y, w + 2, rh * deep, { fill: g.linear([x, 0], [x + w, 0], [fold(0, 0.12), fold(0.06, 0), fold(0.2, 0.02), fold(0.31, 0.15), fold(0.4, 0), fold(0.62, 0.02), fold(0.74, 0.17), fold(0.83, 0.02), fold(1, 0.28)]) });
  }
  // the rod hides the knots
  const ry = y - 6.5 + drop, bar = g.linear([0, ry - 3], [0, ry + 3], [[0, shade(look.brass, -0.15)], [0.22, shade(look.brass, 0.65)], [0.42, look.brass], [1, shade(look.brass, -0.5)]]);
  g.line(range(24, (i) => [[X(i * 2), ry - 3.6], [X(i * 2) + w / 48, ry + 6]]), { stroke: mix(look.brass, look.cream, 0.45), thick: 0.9, alpha: 0.9 }).rect(x - 9, ry - 3, w + 18, 6, { fill: bar, stroke: look.edge, width: 1.2 });
  for (const s of [x - 9, x + w + 9]) g.circle([s, ry], 5.4, { fill: g.radial([s, ry], 5.6, [[0, shade(look.brass, 0.6)], [0.4, look.brass], [1, shade(look.brass, -0.45)]], [s - 1.8, ry - 2]), stroke: look.edge, width: 1.2 });
}

/** A paper tag hanging from the thread, with a line of type on it. at: the point on the thread. s: 1 below it, -1 above. */
export function tag(g, look, text, at, s, a) {
  if (a <= 0) return; const px = g.px, W = (text.length * 7.7 + 26) * px, H = 27 * px, y = at[1] + s * 24 * px;
  g.with({ alpha: a }, () => { g.rect(at[0] - W / 2 + 2 * px, y - H / 2 + 3 * px, W, H, { r: 3 * px, fill: look.shadow, alpha: 0.5 }).line([-1, 1].map((k) => [[at[0] + k * (W / 2 - 9 * px), at[1]], [at[0] + k * (W / 2 - 9 * px), y - s * (H / 2 - 6 * px)]]), { stroke: look.rust, width: 1.6 }).rect(at[0] - W / 2, y - H / 2, W, H, { r: 3 * px, fill: look.cream, stroke: look.edge, width: 1.2 }); });
  g.label(text, [at[0], y + 0.5 * px], { size: 15, bold: true, color: look.edge, alpha: a });
}
