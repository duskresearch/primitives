// Clay, as a bowl and as flakes.
import { TAU, add, clamp, cubic, hash, lerp, mod, phase, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { hot } from "./parts.mjs";

export const raw = (look) => mix(look.clay, look.concrete, 0.62), fired = (look) => shade(look.clay, 0.06);

/** A thrown bowl standing at [x, 0]. melt 0-1: how far the rain has taken it down. color: of its clay. full 0-1: water in it. */
export function bowl(g, look, x, { melt = 0, color = look.clay, full = 0, t = 0, scale = 1, glow = 0 } = {}) {
  const m = smooth(melt), R = lerp(176, 205, m), top = lerp(-176, -38, m), ry = lerp(36, 30, m), foot = lerp(66, 214, m), lip = lerp(13, 22, m), c = mix(color, shade(color, -0.24), m * 0.8);
  const sag = (a) => m * (15 * Math.sin(a * 2 + 0.7) + 7 * Math.sin(a * 5 + 2) - 12 * Math.exp(-(((a - 2.3) / 0.35) ** 2))) * (1 - 0.35 * m) + 5 * m * Math.sin(a * 9), ring = (k, dy = 0) => range(120, (i) => { const a = (i / 120) * TAU; return [(R - k) * Math.cos(a) * (1 + 0.03 * m * Math.sin(3 * a + 1)), top + dy + (ry - k * 0.55) * Math.sin(a) - sag(a) * (dy ? 0.3 : 1)]; });
  const rim = ring(0), end = (a) => [R * Math.cos(a), top - sag(a)], A = rim[0], B = rim[60];
  const right = cubic(A, [R * lerp(0.99, 1.05, m), lerp(-74, -22, m)], [lerp(120, 236, m), lerp(-10, -7, m)], [foot, 0], 20), left = cubic([-foot, 0], [-lerp(120, 242, m), lerp(-10, -6, m)], [-R * lerp(0.99, 1.07, m), lerp(-74, -24, m)], B, 20), base = range(13, (i) => { const a = (i / 12) * Math.PI; return [foot * Math.cos(a), lerp(9, 15, m) * Math.sin(a)]; });
  const shell = [...right, ...base, ...left, ...rim.slice(61)], outline = [...right, ...base, ...left];
  g.with({ at: [x, 0], scale }, () => {
    if (m > 0.01) { const w = 250 * smooth(melt * 1.3); g.ellipse([4, 8], w * 1.16, 34 * smooth(melt * 1.3), { fill: mix(look.water, color, 0.55), stroke: mix(look.edge, color, 0.3), width: 1.2, alpha: 0.95 }).ellipse([-w * 0.42, 2], w * 0.32, 7, { fill: look.glass, alpha: 0.28 }); }
    else g.ellipse([14, 7], 128, 15, { fill: look.edge, alpha: 0.34 });
    const side = g.linear([-R, 0], [R, 0], [[0, shade(c, 0.02)], [0.2, shade(c, 0.24)], [0.45, c], [0.78, shade(c, -0.3)], [0.93, shade(c, -0.46)], [1, shade(c, -0.34)]]);
    g.poly([...rim.slice(0, 61), ...left.slice().reverse(), ...base.slice().reverse(), ...right.slice().reverse()], { fill: side, stroke: look.edge, width: 1.8, join: "round" });
    // the rings that the potter's fingers left
    g.with({ clip: [...outline, [-R - 40, top - 60], [R + 40, top - 60]] }, () => { for (const k of range(6, (i) => (i + 1) / 7)) { const y = lerp(top + ry, 4, k), w = lerp(R, foot, k ** 2.2) * lerp(1.06, 1.1, m); g.line(range(25, (i) => { const a = Math.PI * (1 - i / 24); return [w * Math.cos(a), y + lerp(ry * 0.8, 9, k) * Math.sin(a) - 12 + 5 * m * Math.sin(a * 4 + k * 9)]; }), { stroke: shade(c, -0.4), width: 1.3, alpha: 0.42 * (1 - m * 0.45) }).line(range(25, (i) => { const a = Math.PI * (1 - i / 24); return [w * Math.cos(a), y + lerp(ry * 0.8, 9, k) * Math.sin(a) - 9]; }), { stroke: shade(c, 0.42), width: 1.1, alpha: 0.34 * (1 - m) }); }
      if (m > 0.05) for (const i of range(15)) { const a = 0.25 + (i / 15) * 2.7, u = [R * Math.cos(a), top + ry * Math.sin(a)], l = 22 + 58 * hash(i, 5); g.line([u, [u[0] * 1.04, u[1] + l * (0.4 + m * 0.6) * 0.6], [u[0] * 1.09, u[1] + l * (0.4 + m * 0.6)]], { stroke: shade(c, i % 2 ? 0.2 : -0.32), thick: 3 + 6 * hash(i, 6), cap: "round", alpha: 0.6 * clamp(m * 2) }); } });
    g.poly(rim, { fill: shade(c, 0.34), stroke: look.edge, width: 1.7 });
    const hole = ring(lip); g.poly(hole, { fill: g.linear([-R, top], [R, top], [[0, shade(c, -0.52)], [0.5, shade(c, -0.36)], [1, shade(c, -0.06)]]), stroke: shade(c, -0.55), width: 1.3 });
    if (full > 0) g.with({ clip: hole }, () => { const y = top + lerp(30, 9, full); g.ellipse([0, y], R - lip - 5, ry - lip * 0.4, { fill: g.linear([-R, 0], [R, 0], [[0, shade(look.water, -0.3)], [0.6, look.water], [1, mix(look.water, look.glass, 0.4)]]), stroke: shade(look.water, -0.5), width: 1.1 }); for (const i of range(4)) { const f = mod(t * 0.55 + i / 4, 1), p = [(-0.55 + 0.38 * i) * (R - 40), y + 9 * spread(i, 3)]; g.ellipse(p, 6 + 44 * f, (6 + 44 * f) * 0.17, { stroke: look.glass, width: 1.4, alpha: 0.85 * (1 - f) }); } });
    if (glow > 0) g.glow([0, top / 2], 270, look.fire, 0.5 * glow);
  });
}
/** Rain across what the reader sees. k: how hard it falls. land: where it splashes. */
export function rain(g, look, view, t, k, land = 0) {
  if (k <= 0) return; const [x0, y0, x1, y1] = view, w = x1 - x0, h = y1 - y0, n = Math.round(74 * k);
  for (const i of range(n)) { const len = 26 + 30 * hash(i, 11), v = 900 + 260 * hash(i, 12), y = y0 - 60 + mod(hash(i, 13) * 1000 + t * v, land - y0 + 60 + 26 * hash(i, 15)), x = x0 - 60 + (w + 120) * hash(i, 14) - (y - y0) * 0.1; if (y < y1 + 40) g.line([[x, y], [x - len * 0.1, y + len]], { stroke: i % 3 ? look.glass : look.cream, thick: 1.5 + 1.1 * hash(i, 16), cap: "round", alpha: 0.75 }); }
  for (const i of range(Math.round(20 * k))) { const f = mod(t * 1.7 + hash(i, 21), 1), q = Math.floor(t * 1.7 + hash(i, 21)), p = [x0 + w * hash(i + (q % 7) * 31, 22), land + 5 + 32 * hash(i + (q % 7) * 31, 23)]; if (p[1] < y1) g.ellipse(p, 4 + 20 * f, (4 + 20 * f) * 0.24, { stroke: look.glass, width: 1.4, alpha: 0.7 * (1 - f) }); }
}

// ---- The flakes: thin six-sided sheets, lying on each other like roof tiles
const RAD = 92, THICK = 12, FLAT = 0.16, ROWS = 23, COLS = 13;
const FLAKES = range(ROWS * COLS, (n) => { const j = Math.floor(n / COLS), i = n % COLS; return { i: n, col: i - (COLS - 1) / 2 + (j % 2 ? 0.25 : -0.25) + 0.13 * spread(n, 1), row: (ROWS - 1) / 2 - j, r: RAD * (0.84 + 0.24 * hash(n, 2)), turn: hash(n, 3) * TAU, tilt: 0.15 * spread(n, 4), tone: spread(n, 5), drift: spread(j, 6) }; });
/** wet: water between them. celsius: how hot they are. gone: 0-1, the water inside them has left. join: how far they have grown together. soak: water in the holes. */
export function flakes(g, look, { wet = 0, celsius = 20, gone = 0, join = 0, soak = 0, t = 0, view }) {
  const pitch = lerp(lerp(39, 36, join), 56, wet), pull = lerp(0.965, 1.05, wet) - 0.03 * join, base = mix(raw(look), fired(look), gone), back = mix(mix(shade(look.clay, -0.78), look.edge, 0.3), shade(look.water, -0.1), Math.max(wet, soak)), H = hot(look, base, celsius);
  if (wet > 0.001) { const x = view[2] + 5 - (1 - wet ** 0.35) * (view[2] - view[0] + 900); g.rect(-2000, -2000, x + 2000, 4000, { fill: back }); }
  const near = ([x, y]) => y > view[1] - 60 && y < view[3] + 60 && x > view[0] - 130 && x < view[2] + 130, place = (f) => [f.col * 188 * pull + wet * (56 * f.drift + 26 * Math.sin(t * 0.55 + f.row * 0.9)), f.row * pitch + 7 * f.tone * wet], under = mix(back, look.fire, 0.16 * H.glow);
  for (const f of FLAKES) { const [x, y] = place(f); if (near([x, y])) { const last = f.i % COLS === COLS - 1, b = last ? f.r * 0.78 : 118; g.rect(x - 118, y - 4, 118 + b, pitch + 8, { fill: under }); } }
  for (const f of FLAKES) {
    const at = place(f), tilt = f.tilt * lerp(0.55, 1.15, wet); if (!near(at)) continue;
    const c = hot(look, shade(base, 0.1 * f.tone), celsius + 40 * f.tone).color, P = (k, r = f.r, dy = 0) => { const a = f.turn + (k * TAU) / 6; const p = [r * Math.cos(a), r * Math.sin(a) * FLAT + dy]; return [at[0] + p[0] * Math.cos(tilt) - p[1] * Math.sin(tilt), at[1] + p[0] * Math.sin(tilt) + p[1] * Math.cos(tilt)]; };
    if (wet > 0.01) g.poly(range(6, (k) => P(k, f.r * 1.1, THICK + 11)), { fill: mix(look.water, look.glass, 0.24), alpha: 0.62 * wet, stroke: look.glass, width: 1.2 });
    // necks: where a flake touches the one below, the two grow into each other
    if (join > 0.01) for (const k of [-0.6, -0.02, 0.58]) { const w = (13 + 13 * hash(f.i, 8 + k)) * join, x = at[0] + (k + 0.1 * spread(f.i, 7 + k)) * f.r, y = at[1] + k * f.r * tilt + THICK * 0.8, h = pitch - 6, p = [...cubic([x - w * 2.1, y], [x - w * 0.85, y + 8], [x - w * 0.85, y + h - 10], [x - w * 2.1, y + h], 10), ...range(13, (i) => [x - w * 2.1 * Math.cos((i / 12) * Math.PI), y + h + w * 0.42 * Math.sin((i / 12) * Math.PI)]), ...cubic([x + w * 2.1, y + h], [x + w * 0.85, y + h - 10], [x + w * 0.85, y + 8], [x + w * 2.1, y], 10)]; g.poly(p, { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(c, 0.08)], [0.5, shade(c, -0.1)], [1, shade(c, -0.36)]]) }).line([p.slice(0, 11), p.slice(24)], { stroke: shade(c, -0.55), width: 1.2, alpha: join }); }
    const top = range(6, (k) => P(k)), low = top.map((p) => add(p, [0, THICK])), round = join * 6, pen = { stroke: join > 0.02 ? mix(look.edge, shade(c, -0.45), join * 0.8) : look.edge, width: 1.2, join: "round" };
    for (const k of range(6)) { const a = top[k], b = top[(k + 1) % 6]; if (b[0] < a[0]) { const s = shade(c, a[0] - b[0] > 0 && (a[1] + b[1]) / 2 > at[1] ? lerp(-0.34, -0.05, clamp((at[0] - (a[0] + b[0]) / 2) / f.r + 0.4)) : -0.3); g.poly([a, b, low[(k + 1) % 6], low[k]], { fill: s, ...pen }); } }
    if (round > 0.2) g.poly(low, { stroke: shade(c, -0.24), thick: round, join: "round" });
    g.poly(top, { fill: g.linear([at[0] - f.r, 0], [at[0] + f.r, 0], [[0, shade(c, 0.34)], [0.55, shade(c, 0.1)], [1, shade(c, -0.1)]]), ...pen });
  }
  if (H.glow > 0) g.glow([(view[0] + view[2]) / 2, (view[1] + view[3]) / 2], (view[2] - view[0]) * 0.7, look.fire, 0.3 * H.glow);
}
/** Water leaving the flakes as steam. */
export function steam(g, look, t, k, view) { if (k > 0) for (const i of range(64)) { const f = mod(t * (0.13 + 0.06 * hash(i, 31)) + hash(i, 32), 1), x = view[0] - 40 + Math.min(view[2] - view[0] + 80, 1190 - view[0]) * hash(i, 33) + 22 * Math.sin(f * 7 + i), y = 300 - 640 * f + 60 * spread(i, 34), r = 5 + 6 * hash(i, 35), a = k * Math.sin(Math.PI * f) ** 0.6; g.circle([x, y], r, { fill: g.radial([x - r * 0.3, y - r * 0.4], r * 1.5, [[0, look.spark], [0.4, mix(look.glass, look.water, 0.25)], [1, look.water]]), stroke: look.edge, width: 1, alpha: a }); } }
