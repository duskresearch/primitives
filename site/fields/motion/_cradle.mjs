// Physics and drawing for newtons-cradle.mjs: five steel balls, seen at the speed of a swing and at the speed of a hit.
import { TAU, clamp, lerp, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { G, R, ball, cast, cradleBall, rod, wall } from "./parts.mjs";

export const L = 18, N = 5, LIFT = 45, D = 2 * R; // cm, balls, degrees
const rad = Math.PI / 180, DEEP = 5.5, OFF = [1.3, 1.9], none = () => range(N, () => 0);

// ---- The swing: five pendulums. Two that meet swap speeds. keep: how much of the speed between them is left after a hit.
function swing(n, lift, keep) {
  const a = range(N, (i) => (i < n ? -lift * rad : 0)), w = none(), dt = 1 / 2400, list = [], hits = []; let s = 0;
  const grow = (seconds) => {
    for (; s <= seconds * 2400; s++) {
      if (s % 10 === 0) list.push([...a, ...w]);
      for (let i = 0; i < N; i++) { w[i] += (-(G / L) * Math.sin(a[i]) - (keep < 1 ? 0.05 * w[i] : 0)) * dt; a[i] += w[i] * dt; }
      let hard = 0; for (let k = 0, on = true; on && k < 60; k++) { on = false; for (let i = 0; i + 1 < N; i++) if (a[i] >= a[i + 1] - 1e-9 && w[i] > w[i + 1] + 1e-7) { const p = w[i], q = w[i + 1], m = (a[i] + a[i + 1]) / 2; hard = Math.max(hard, p - q); w[i] = ((1 - keep) * p + (1 + keep) * q) / 2; w[i + 1] = ((1 + keep) * p + (1 - keep) * q) / 2; if (a[i] > a[i + 1]) a[i] = a[i + 1] = m; on = true; } }
      if (hard > 0.3) hits.push([s * dt, hard]);
    }
  };
  return { list, hits, grow };
}
const kept = new Map();
/** The run of a cradle: n balls let go from lift degrees. real: with the small losses of a real one. */
export function swinging(n, lift = LIFT, real = false) { const key = `${n} ${lift.toFixed(1)} ${real}`; if (!kept.has(key)) { if (kept.size > 6) kept.delete(kept.keys().next().value); kept.set(key, swing(n, lift, real ? 0.985 : 1)); } return kept.get(key); }
/** The five angles and the five speeds t seconds after letting go. Speed 1 is the speed at the bottom after a drop from LIFT. */
const TOP = Math.sqrt(2 * (G / L) * (1 - Math.cos(LIFT * rad)));
export function pose(run, t) { t = clamp(t, 0, 150); run.grow(t + 0.05); const f = t * 240, i = Math.floor(f), p = run.list[i], q = run.list[i + 1], at = (k) => lerp(p[k], q[k], f - i); return { a: range(N, at), v: range(N, (k) => Math.abs(at(N + k)) / TOP) }; }
/** Seconds from letting go to the first hit. */
export const HIT = (() => { const run = swinging(1); run.grow(1); return run.hits[0][0]; })();

// ---- The hit: steel presses back with the 3/2 power of how deep it is pushed in (Hertz). The balls hang 0.02 mm apart. Lengths in thousandths of a millimeter, times in millionths of a second.
const GAP = 20, STIFF = (4 / 3) * (2e11 / (2 * (1 - 0.3 ** 2))) * Math.sqrt(R / 200), MASS = (4 / 3) * Math.PI * (R / 100) ** 3 * 7850;
function chain(n) {
  const x = range(N, (i) => (i - n + 1) * GAP * 1e-6), v = range(N, (i) => (i < n ? 1 : 0)), dt = 5e-8, list = [];
  for (let s = 0; s <= 20 * 640; s++) {
    if (s % 20 === 0) list.push([...x.map((q) => q * 1e6), ...v]); const f = range(N - 1, (i) => STIFF * Math.max(0, x[i] - x[i + 1]) ** 1.5);
    for (let i = 0; i < N; i++) v[i] += (((i ? f[i - 1] : 0) - (i < N - 1 ? f[i] : 0)) / MASS) * dt; for (let i = 0; i < N; i++) x[i] += v[i] * dt;
  }
  return list;
}
const CHAIN = { 1: chain(1), 2: chain(2) };
export const STEP = 73.7, BIG = 100; // from one pair's hardest push to the next, and how much larger the squeeze is drawn
/** How far each ball has moved (cm, drawn BIG times larger) and how fast it goes, t millionths of a second in. */
export function moment(n, t) { const list = CHAIN[n], f = clamp(t, 0, list.length - 1.001), i = Math.floor(f), at = (k) => lerp(list[i][k], list[i + 1][k], f - i); return { x: range(N, (k) => at(k) * 1e-4 * BIG), v: range(N, (k) => at(N + k)) }; }

// ---- What a mirror ball shows of an equal ball beside it, d radii away on the right: an outline on a disc of radius 1, found by following the light.
const images = new Map();
function image(d) {
  const key = Math.round(clamp(d, 2, 5) * 20); if (images.has(key)) return images.get(key);
  const far = key / 20, hit = (x, y) => { const q = 1 - x * x - y * y; if (q <= 0) return false; const z = Math.sqrt(q), r = [2 * z * x, 2 * z * y, 2 * q - 1], o = [far - x, -y, -z], k = o[0] * r[0] + o[1] * r[1] + o[2] * r[2]; return k > 0 && o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - k * k < 1; };
  const span = (y) => { const on = range(100, (i) => 0.5 + i / 200).filter((x) => hit(x, y)); if (!on.length) return null; const edge = (a, b) => { for (let i = 0; i < 9; i++) { const m = (a + b) / 2; hit(m, y) ? (a = m) : (b = m); } return a; }; return [edge(on[0], on[0] - 0.005), edge(on.at(-1), on.at(-1) + 0.005)]; };
  let lo = 0, hi = 0.7; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; span(m) ? (lo = m) : (hi = m); }
  const rows = range(12, (i) => { const y = lo * Math.sin((i / 11) * (Math.PI / 2)); return [y, span(y) ?? [0.8, 0.8]]; }), half = [...rows.map(([y, s]) => [s[0], y]), ...rows.toReversed().map(([y, s]) => [s[1], y])], shape = [...half, ...half.toReversed().map(([x, y]) => [x, -y])];
  images.set(key, shape); return shape;
}
/** The redder a ball is, the faster it moves. */
export const heat = (look, v) => mix(look.steel, look.marble, clamp((v - 0.05) / 0.95) ** 0.7);
function steel(g, look, at, v, sides, beside) {
  const draw = () => {
    ball(g, look, { at, r: R, color: heat(look, v) });
    if (R / g.px > 12) for (const b of beside) { const d = Math.hypot(b.at[0] - at[0], b.at[1] - at[1]) / R; if (d > 4.6) continue; const u = [(b.at[0] - at[0]) / d / R, (b.at[1] - at[1]) / d / R], c = heat(look, b.v); g.poly(image(d).map(([x, y]) => [at[0] + R * (x * u[0] - y * u[1]), at[1] + R * (x * u[1] + y * u[0])]), { fill: g.linear([0, at[1] - R * 0.46], [0, at[1] + R * 0.46], [[0, shade(c, 0.35)], [0.5, shade(c, -0.05)], [0.52, shade(c, -0.62)], [0.74, shade(c, -0.5)], [0.76, shade(c, 0.05)], [1, shade(c, -0.3)]]), alpha: 0.96, stroke: alpha(look.edge, 0.55), width: 0.8 }); }
  };
  const [l, r] = sides; if (l == null && r == null) return draw();
  const a = l ?? at[0] - R - 1, b = r ?? at[0] + R + 1; g.with({ clip: [[a, at[1] - R - 1], [b, at[1] - R - 1], [b, at[1] + R + 1], [a, at[1] + R + 1]] }, draw);
  for (const e of [l, r]) if (e != null) { const h = Math.sqrt(Math.max(0, R * R - (e - at[0]) ** 2)); g.line([[e, at[1] - h], [e, at[1] + h]], { stroke: look.edge, width: 1.6 }); }
}
/** Balls beside each other, c: their centers, v: their speeds. Two that overlap are pressed flat against each other. */
export function balls(g, look, c, v) {
  const flat = (i, j) => (c[i] && c[j] && Math.abs(c[i][0] - c[j][0]) < D - 0.004 && Math.abs(c[i][1] - c[j][1]) < 0.2 ? (c[i][0] + c[j][0]) / 2 : undefined);
  range(N, (i) => i).sort((p, q) => c[q][1] - c[p][1]).forEach((i) => steel(g, look, c[i], v[i], [flat(i, i - 1), flat(i, i + 1)], [i - 1, i + 1].filter((j) => c[j]).map((j) => ({ at: c[j], v: v[j] }))));
}
/** The shadows balls throw on the wall behind them. */
export const shadows = (g, look, c) => { const n = R / g.px > 90 ? 120 : 36; cast(g, look, c.map((q) => range(n, (i) => [q[0] + R * Math.cos((i / n) * TAU), q[1] + R * Math.sin((i / n) * TAU)])), { off: OFF, strength: 0.15 }); };

/** The polished block the toy stands on: a thin strip of its top, then its front, which runs off the page. y: the near edge. c: the balls that hang over it. */
export function block(g, look, y, c) {
  const [x0, , x1, y1] = g.env.view, top = y - 0.8, a = x0 - 3, w = x1 - x0 + 6, end = Math.max(y1, y) + 3, wood = look.wood; if (top > y1) return;
  g.rect(a, top, w, 0.9, { fill: g.linear([0, top], [0, y], [[0, shade(wood, 0.12)], [1, shade(wood, 0.44)]]) });
  for (const q of c) { const k = clamp(1 + q[1] / 9); if (k > 0) g.ellipse([q[0] + 0.5, y - 0.42], R * lerp(1.5, 1.04, k), 0.27, { fill: look.shadow, alpha: 0.42 * k }); }
  g.rect(a, y, w, end - y, { fill: wood });
  // the grain runs along the block
  g.line(range(16, (i) => range(64, (j) => { const x = lerp(a, a + w, j / 63); return [x, y + 0.75 + i * 1.35 + 0.34 * Math.sin(x * 0.13 + i * 1.9) + 0.13 * Math.sin(x * 0.41 + i * 4.1)]; })), { stroke: shade(wood, -0.3), width: 1, alpha: 0.24 });
  g.rect(a, y, w, 0.75, { fill: g.linear([0, y], [0, y + 0.75], [[0, shade(wood, -0.2)], [1, alpha(shade(wood, -0.2), 0)]]) });
  g.line([[a, top], [a + w, top]], { stroke: look.edge, width: 1.3 }).line([[a, y], [a + w, y]], { stroke: shade(wood, 0.7), width: 1.5 });
}

/** Five balls on cords from two steel rails. The rails run off the page. a: the five angles, v: the five speeds, below: draws what hangs lower, over the shadows and under the balls. */
export function hang(g, look, at, a, v, below) {
  const P = wall(at), [x0, , x1] = g.env.view, y = (d) => P(0, d, L)[1], c = range(N, (i) => cradleBall({ at, r: R, L }, i, a[i])), ring = c.map((q, i) => [q[0] - Math.sin(a[i]) * (R + 0.66), q[1] - Math.cos(a[i]) * (R + 0.66)]), thick = Math.max(0.05, 1.5 * g.px);
  const rail = (d) => rod(g, look, [x0 - 3, y(d)], [x1 + 3, y(d)], 0.8), wire = (d, color) => { const top = range(N, (i) => P(i * D, d, L)); g.line(top.map((q, i) => [q, ring[i]]), { stroke: color, thick, cap: "butt" }); return () => g.line(top.flatMap((q) => [-0.16, 0, 0.16].map((k) => [[q[0] + k, q[1] - 0.44], [q[0] + k, q[1] + 0.44]])), { stroke: color, thick: Math.max(0.12, g.px), cap: "butt" }); };
  shadows(g, look, c); g.line(range(N, (i) => [[P(i * D, -DEEP, L)[0] + OFF[0], y(-DEEP) + OFF[1]], [ring[i][0] + OFF[0], ring[i][1] + OFF[1]]]), { stroke: look.shadow, thick, alpha: 0.13, cap: "butt" }).line([[x0 - 3, y(-DEEP) + OFF[1]], [x1 + 3, y(-DEEP) + OFF[1]]], { stroke: look.shadow, thick: 0.8, alpha: 0.15, cap: "butt" });
  below?.(); rail(DEEP); wire(DEEP, mix(look.cream, look.soft, 0.42))(); balls(g, look, c, v);
  c.forEach((q, i) => g.with({ at: q, rot: -a[i] }, () => {
    const t = -R, eye = [0, t - 0.66], w = 0.34; g.circle(eye, 0.3, { stroke: look.edge, thick: 0.15 + 2.2 * g.px }).circle(eye, 0.3, { stroke: look.brass, thick: 0.15 });
    g.poly([[-w, t + 0.12], [-w, t - 0.36], [w, t - 0.36], [w, t + 0.12]], { fill: g.linear([-w, 0], [w, 0], [[0, shade(look.brass, -0.4)], [0.3, shade(look.brass, 0.6)], [0.6, look.brass], [1, shade(look.brass, -0.55)]]), stroke: look.edge, width: 1.1 });
  }));
  const tie = wire(-DEEP, shade(look.cream, 0.1)); rail(-DEEP); tie();
}
