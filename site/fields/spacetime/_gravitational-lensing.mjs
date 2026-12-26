// Pictures of galaxies for gravitational-lensing: a gold one that does the bending, and a blue one whose light is mapped point by point past it.
import { TAU, gauss, hash, polar, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";

const ARMS = 2, TIGHT = 3.3;
/** How bright the blue galaxy is at [x, y], measured in its own radius, and how starry blue that part is. */
const shine = (x, y) => { const X = x * 0.94 + y * 0.34, Y = (-x * 0.34 + y * 0.94) * 1.28, r = Math.hypot(X, Y); if (r >= 1) return 0; const w = Math.cos(ARMS * (Math.atan2(Y, X) - TIGHT * Math.log(r + 0.09))), arm = (0.5 + 0.5 * w) ** 2.4, edge = 1 - ((r - 0.62) / 0.38) ** 2 * (r > 0.62 ? 1 : 0); return Math.min(1, Math.exp(-((r / 0.13) ** 1.5)) * 1.05 + (0.13 + 0.74 * arm) * Math.exp(-r * 0.95) * edge); };
const STARS = range(420, (i) => { const r = 0.1 + 0.74 * hash(i, 61) ** 0.7, a = TIGHT * Math.log(r + 0.09) + (i % ARMS) * (TAU / ARMS) + gauss(i, 62) * 0.34, X = r * Math.cos(a), Y = (r * Math.sin(a)) / 1.28; return { p: [X * 0.94 - Y * 0.34, X * 0.34 + Y * 0.94], hot: hash(i, 63) }; });
const LEVELS = [0.03, 0.085, 0.15, 0.22, 0.3, 0.39, 0.49, 0.6, 0.72, 0.85]; let LOOPS;
/** Closed outlines of every patch of the galaxy brighter than each level, worked out once on a fine grid. */
const loops = () => (LOOPS ??= (() => {
  const G = 128, S = 2.12 / G, V = range(G + 1, (i) => range(G + 1, (j) => shine(-1.06 + i * S, -1.06 + j * S)));
  return LEVELS.map((t) => { const next = new Map(), at = new Map(), cut = (i, j, k) => { const key = `${i},${j},${k}`; if (!at.has(key)) { const u = V[i][j], v = k ? V[i][j + 1] : V[i + 1][j], f = (t - u) / (v - u); at.set(key, [-1.06 + (i + (k ? 0 : f)) * S, -1.06 + (j + (k ? f : 0)) * S]); } return key; };
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const c = [V[i][j] >= t, V[i + 1][j] >= t, V[i + 1][j + 1] >= t, V[i][j + 1] >= t]; if (c[0] === c[1] && c[1] === c[2] && c[2] === c[3]) continue; const side = [() => cut(i, j, 0), () => cut(i + 1, j, 1), () => cut(i, j + 1, 0), () => cut(i, j, 1)], outs = [], ins = []; for (let k = 0; k < 4; k++) { const u = c[k], v = c[(k + 1) % 4]; if (u && !v) outs.push(k); if (!u && v) ins.push(k); } for (const k of outs) { const m = ins.reduce((q, n) => ((n - k + 4) % 4 > (q - k + 4) % 4 ? n : q)); next.set(side[k](), side[m]()); } }
    const out = []; while (next.size) { const loop = []; let k = next.keys().next().value; while (next.has(k)) { loop.push(at.get(k)); const n = next.get(k); next.delete(k); k = n; } if (loop.length > 8) out.push(loop); } return out; });
})());
/** The blue galaxy as we see it, with a heavy one at c in front. ring: radius of the full circle when they line up (0: nothing bends). at: where it would seem to be with nothing in the way, from c. r: its own radius.
 *  Every spot at distance b from c shows up twice, at (b + q) / 2 and (b - q) / 2 with q = sqrt(b^2 + 4 ring^2). Light keeps its brightness on the way, so each patch keeps its color and only changes its shape. */
export function bentGalaxy(g, K, { c = [0, 0], at, r, ring, alpha: a = 1 } = {}) {
  if (a <= 0.01) return g; const tones = [shade(K.sea, -0.6), shade(K.sea, -0.25), K.sea, mix(K.sea, K.ink, 0.55), K.light, "#fffaf0"], q4 = 4 * ring * ring, far = (b, k) => (k ? (b - Math.sqrt(b * b + q4)) / 2 : (b + Math.sqrt(b * b + q4)) / 2), n = LEVELS.length;
  const bend = (loop, k) => { const out = []; let px = at[0] + loop.at(-1)[0] * r, py = at[1] + loop.at(-1)[1] * r; for (const q of loop) { const x = at[0] + q[0] * r, y = at[1] + q[1] * r, turn = Math.abs(Math.atan2(px * y - py * x, px * x + py * y)), m = ring > 0.5 ? Math.min(40, Math.ceil(turn / 0.07)) || 1 : 1; for (let i = 1; i <= m; i++) { const X = px + ((x - px) * i) / m, Y = py + ((y - py) * i) / m, b = Math.max(1e-3, Math.hypot(X, Y)), f = far(b, k) / b; out.push([c[0] + X * f, c[1] + Y * f]); } px = x; py = y; } return out; };
  const picture = (images) => {
    const rim = loops()[0].flatMap((l) => images.map((k) => bend(l, k))), shut = rim.map((l) => [...l, l[0]]);
    for (let i = 0; i < 9; i++) g.line(shut, { stroke: K.sea, thick: r * (0.09 + 0.085 * i), alpha: 0.042 - 0.003 * i, blend: "screen", join: "round" }); // it glows a little past its edge
    loops().forEach((L, i) => g.poly(i ? L.flatMap((l) => images.map((k) => bend(l, k))) : rim, { fill: mix(K.ground, ramp(tones, (i + 0.4) / (n - 0.6)), Math.min(1, 0.42 + i * 0.2)), rule: "evenodd" }));
    const arcs = [[], []]; for (const s of STARS) { const v = [at[0] + s.p[0] * r, at[1] + s.p[1] * r], b = Math.max(0.4, Math.hypot(...v)), f = Math.atan2(v[1], v[0]), df = Math.min(0.42, (r * 0.012) / b); for (const k of images) { const R = far(b, k); if (Math.abs(R) * df < 0.05) continue; arcs[s.hot > 0.72 ? 1 : 0].push(range(5, (m) => polar(R, f + df * (m / 2 - 1), c))); } } g.line(arcs[0], { stroke: mix(K.sea, K.ink, 0.7), thick: r * 0.014, alpha: 0.6 }).line(arcs[1], { stroke: "#fffaf0", thick: r * 0.018, alpha: 0.85 });
  };
  // far off the line the second picture shrinks and sinks into the glare of the gold galaxy
  const lost = smooth((Math.hypot(...at) - 150) / 80);
  return g.with({ alpha: a }, () => { if (ring <= 0.5) picture([0]); else if (lost < 0.01) picture([0, 1]); else { picture([0]); if (lost < 0.99) g.with({ alpha: 1 - lost }, () => picture([1])); } });
}
const SWARM = range(420, (i) => { const r = Math.min(1.25, Math.abs(gauss(i, 71)) * 0.42 + 0.04), a = hash(i, 72) * TAU; return { p: [r * Math.cos(a), r * Math.sin(a) * 0.86], hot: hash(i, 73) }; });
/** A giant round galaxy of old gold stars, the same from every side. */
export function goldGalaxy(g, K, { c = [0, 0], r = 60, alpha: a = 1, glow = 1 } = {}) {
  if (a <= 0.01) return g; const big = r / g.px;
  return g.with({ at: c, rot: -0.5, alpha: a }, () => {
    g.glow([0, 0], r * 2.5, K.brass, 0.3 * glow);
    g.with({ scale: [1, 0.86] }, () => g.circle([0, 0], r * 1.25, { fill: g.radial([0, 0], r * 1.25, [[0, "#fffaf0"], [0.09, K.light], [0.24, mix(K.light, K.brass, 0.55)], [0.48, alpha(K.brass, 0.62)], [0.75, alpha(mix(K.brass, K.ember, 0.4), 0.2)], [1, alpha(K.ember, 0)]]) }));
    if (big > 18) for (const [lo, hi, col, th] of [[0, 0.5, K.light, 0.018], [0.5, 0.85, K.brass, 0.024], [0.85, 1, "#fffaf0", 0.03]]) g.line(SWARM.slice(0, 90 + big * 2.5).filter((s) => s.hot >= lo && s.hot < hi).map((s) => [[s.p[0] * r, s.p[1] * r], [s.p[0] * r + 0.01, s.p[1] * r]]), { stroke: col, thick: r * th, alpha: 0.75 });
  });
}
/** The same blue galaxy with nothing in the way, turned and tipped. */
export const blueGalaxy = (g, K, { c = [0, 0], r = 50, tip = 0.6, rot = -0.5, glow = 1, alpha: a = 1 } = {}) => a <= 0.01 ? g : g.glow(c, r * 1.7, K.sea, 0.3 * a * glow).with({ at: c, rot, scale: [1, tip] }, () => bentGalaxy(g, K, { at: [0, 0], r, ring: 0, alpha: a }));
/** Faint small galaxies all over a patch of sky. pts are [x, y] in world units. */
export function deepField(g, K, a = 1) {
  if (a <= 0.01) return g; const kinds = [mix(K.sea, K.ink, 0.3), K.brass, mix(K.ember, K.ground, 0.25), mix(K.light, K.web, 0.4)];
  for (let i = 0; i < 46; i++) { const p = [(hash(i, 81) - 0.5) * 1150, (hash(i, 82) - 0.5) * 1000], R = 4 + 9 * hash(i, 83) ** 2; if (Math.hypot(...p) < 215 || (Math.abs(p[1]) < 95 && Math.abs(p[0]) < 420)) continue; const col = kinds[i % 4]; g.with({ at: p, rot: hash(i, 84) * 3.14, scale: [1, 0.3 + 0.6 * hash(i, 85)], alpha: a * (0.45 + 0.4 * hash(i, 86)) }, () => g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, shade(col, 0.5)], [0.25, col], [0.6, alpha(col, 0.3)], [1, alpha(col, 0)]]) })); }
  return g;
}
