import { clamp, lerp, range, through } from "../../engine/math.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";
import { cast } from "./parts.mjs";

// An organ pipe standing up. The air column runs from y = 0 (the slot) to y = -L (the open top).
export const FOOT = 128, T = 7;
const across = (g, look, x, w, k = 0) => g.linear([x - w, 0], [x + w, 0], [[0, shade(look.brass, -0.42 + k)], [0.1, shade(look.brass, -0.12 + k)], [0.3, shade(look.brass, 0.62 + k)], [0.42, shade(look.brass, 0.2 + k)], [0.72, shade(look.brass, -0.16 + k)], [0.93, shade(look.brass, -0.5 + k)], [1, shade(look.brass, -0.3 + k)]]);
/** The case the pipes stand in: a molding, the rail with the names of the notes, and paneled wood that runs down off the page. */
export function chest(g, look, x0, x1, foot, y = FOOT - 10) {
  const R = look.rosewood, low = y + 96, end = Math.max(foot, low + 60) + 30, grain = (a, b, y0, y1, n) => g.line(range(n, (i) => range(80, (k) => [lerp(a, b, k / 79), lerp(y0, y1, (i + 0.5) / n) + Math.sin(k * 0.7 + i * 2) * 1.6])), { stroke: shade(R, -0.5), width: 0.7, alpha: 0.4 });
  g.rect(x0 + 24, y + 20, x1 - x0, end - y, { fill: look.shadow, alpha: 0.2 });
  g.rect(x0 + 22, low - 4, x1 - x0 - 44, end - low, { fill: g.linear([0, low], [0, low + 420], [[0, shade(R, -0.3)], [1, shade(R, -0.4)]]), stroke: look.edge, width: 1.2 });
  if (foot > low) {
    const room = x1 - x0 - 74, many = Math.floor(room / 232), gap = room / many; for (let j = 0; j < many; j++) { const x = x0 + 37 + j * gap + (gap - 202) / 2, q = [x, low + 34, 202, end + 200]; g.rect(...q, { fill: g.linear([x, 0], [x + 202, 0], [[0, shade(R, -0.42)], [0.5, shade(R, -0.24)], [1, shade(R, -0.2)]]) }).line([[x, end], [x, low + 34], [x + 202, low + 34]], { stroke: shade(R, -0.68), thick: 5, join: "miter" }).line([[x + 202, low + 34], [x + 202, end]], { stroke: shade(R, 0.16), thick: 3 }); }
    g.rect(x0 + 22, low - 4, x1 - x0 - 44, 26, { fill: g.linear([0, low - 4], [0, low + 22], [[0, see(look.edge, 0.5)], [1, see(look.edge, 0)]]) });
  }
  g.rect(x0 + 8, y + 22, x1 - x0 - 16, 74, { fill: g.linear([0, y + 22], [0, y + 96], [[0, shade(R, -0.3)], [0.14, shade(R, 0.04)], [1, shade(R, -0.16)]]), stroke: look.edge, width: 1.2 }); grain(x0 + 12, x1 - 12, y + 32, y + 94, 6);
  g.rect(x0, y, x1 - x0, 22, { r: 3, fill: g.linear([0, y], [0, y + 22], [[0, shade(R, 0.5)], [0.6, shade(R, 0.24)], [1, shade(R, -0.05)]]), stroke: look.edge, width: 1.3 });
}
/** Seen from the outside, whole. turn: 0 to 1, a quarter turn that carries the mouth around to the left edge. drop: how strong its shadow is. */
export function pipe(g, look, x, L, W, cutup, turn = 0, drop = 0.34) {
  const R = W + T, toe = 13, body = [[x - R, 0], [x - R, -L], [x + R, -L], [x + R, 0]], foot = [[x - R, 0], [x + R, 0], [x + toe, FOOT], [x - toe, FOOT]];
  if (drop > 0.01) cast(g, look, [[x - R, -L], [x + R, -L], [x + R, 0], [x + toe, FOOT], [x - toe, FOOT], [x - R, 0]], [20, 24], drop);
  g.poly(foot, { fill: across(g, look, x, R), stroke: look.edge, width: 1.3 });
  g.poly(body, { fill: across(g, look, x, R), stroke: look.edge, width: 1.3 });
  g.ellipse([x, -L], R, R * 0.14, { fill: g.linear([x - R, 0], [x + R, 0], [[0, shade(look.brass, -0.75)], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.3 });
  // the two flattened lips and the mouth between them
  const co = Math.cos((turn * Math.PI) / 2); if (co > 0.03) g.with({ at: [x * (1 - co) - R * Math.sin((turn * Math.PI) / 2), 0], scale: [co, 1] }, () => {
  const m = W * 0.78, h = W * 2.1, up = [...through([[x - m, -cutup], [x - m * 0.86, -cutup - h * 0.36], [x, -cutup - h]], 14), ...through([[x, -cutup - h], [x + m * 0.86, -cutup - h * 0.36], [x + m, -cutup]], 14)], low = [...through([[x - m, 0], [x - m * 0.6, h * 0.3], [x, h * 0.58]], 12), ...through([[x, h * 0.58], [x + m * 0.6, h * 0.3], [x + m, 0]], 12)];
  g.poly(up, { fill: g.linear([x - m, -cutup - h], [x + m, -cutup], [[0, shade(look.brass, 0.5)], [0.55, shade(look.brass, 0.12)], [1, shade(look.brass, -0.12)]]), stroke: shade(look.brass, -0.6), width: 1.1 });
  g.poly(low, { fill: g.linear([x - m, 0], [x + m * 0.4, h * 0.5], [[0, shade(look.brass, 0.3)], [1, shade(look.brass, -0.3)]]), stroke: shade(look.brass, -0.6), width: 1.1 });
  g.rect(x - m, -cutup, 2 * m, cutup, { fill: g.linear([0, -cutup], [0, 0], [[0, shade(look.brass, -0.86)], [1, shade(look.brass, -0.66)]]), stroke: look.edge, width: 1.3 });
  for (const e of [-1, 1]) g.rect(x + e * m - 3.5, -cutup - 7, 7, cutup + 14, { r: 2, fill: shade(look.brass, e < 0 ? 0.4 : -0.05), stroke: look.edge, width: 1 });
  });
}
/** Seen from the side, sawn in half from top to toe. flip: -1 to 1, where the sheet of air bends. Paint the air between back() and walls(). */
export function back(g, look, x, L, W, cutup) {
  const R = W + T, toe = 13, line = [[x - R, 6], [x - W - 1, 0], [x - W - 1, -cutup], [x - R, -cutup - 20], [x - R, -L], ...range(17, (i) => { const a = Math.PI + (i / 16) * Math.PI; return [x + R * Math.cos(a), -L + R * 0.14 * Math.sin(a)]; }), [x + R, 0], [x + toe, FOOT], [x - toe, FOOT]];
  cast(g, look, line, [20, 24], 0.34);
  const deep = (k) => shade(mix(look.brass, look.ebony, 0.5), k);
  g.poly(line, { fill: g.linear([x - W, 0], [x + W, 0], [[0, deep(-0.5)], [0.35, deep(-0.3)], [0.8, deep(-0.1)], [1, deep(-0.24)]]), stroke: look.edge, width: 1.3 });
}
export function walls(g, look, x, L, W, cutup, o = {}) {
  const R = W + T, toe = 13, met = (a, b) => g.linear(a, b, [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.2)]]), S = { stroke: look.edge, width: 1.3 }, slit = cutup * 0.2;
  // the sheet of air: out of the slot, across the mouth, onto the lip. A pipe that is not blown has none.
  const f = o.flip ?? 0; if (o.blown !== false) {
  const mid = through([[x - W + slit * 0.55 + 15, 46], [x - W + slit * 0.55 + 2, 14], [x - W + slit * 0.5, 0], [x - W + slit * 0.42 + f * cutup * 0.05, -cutup * 0.5], [x - W + f * cutup * 0.2, -cutup * 1.0], [x - W + f * cutup * 0.5, -cutup * 1.5], [x - W + f * cutup * 0.8, -cutup * 1.85], [x - W + f * cutup * 1.15, -cutup * 1.95]], 10), N = mid.length - 1;
  const wide = (i) => slit * lerp(0.2, 0.75, clamp((i / N - 0.25) / 0.75) ** 1.4), side = (e) => mid.map(([X, Y], i) => { const A = mid[Math.max(0, i - 1)], B = mid[Math.min(N, i + 1)], m = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [X + ((B[1] - A[1]) / m) * wide(i) * e, Y - ((B[0] - A[0]) / m) * wide(i) * e]; });
  g.poly([...side(1), ...side(-1).reverse()], { fill: g.linear([0, 0], [0, -cutup * 1.96], [[0, look.amber], [0.5, mix(look.amber, look.ivory, 0.3)], [0.85, see(look.amber, 0.35)], [1, see(look.amber, 0)]]) }); for (const e of [-0.45, 0, 0.45]) g.line(side(e).slice(0, N - 4), { stroke: g.linear([0, -cutup], [0, -cutup * 1.9], [[0, look.ivory], [1, see(look.ivory, 0)]]), thick: slit * 0.07, alpha: 0.7 });
  }
  g.poly([[x + W, -L], [x + R, -L], [x + R, 0], [x + toe, FOOT], [x + toe - 6, FOOT], [x + W, 4]], { fill: met([x + W, 0], [x + R, 0]), ...S });
  g.poly([[x - R, -L], [x - W, -L], [x - W, -cutup - 26], [x - W - 1, -cutup], [x - R, -cutup - 20]], { fill: met([x - R, 0], [x - W, 0]), ...S });
  g.poly([[x - R, 6], [x - W - 1, -2], [x - W, 5], [x - toe + 6, FOOT], [x - toe, FOOT]], { fill: met([x - R, 0], [x - W, 0]), ...S });
  g.poly([[x - W + slit, 0], [x + W, 0], [x + W, 13], [x - W + slit + 9, 13]], { fill: g.linear([0, 0], [0, 13], [[0, shade(look.brass, 0.5)], [1, shade(look.brass, -0.3)]]), ...S }); // the floor of the pipe
}
/** Rushing air drawn as a short arrow is only for the slot; everywhere else the specks tell it. */
export const wind = (g, look, x, t, a) => { for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; g.line([[x, FOOT - 8 - u * 74], [x, FOOT - 22 - u * 74]], { stroke: look.ivory, thick: 2.6, alpha: a * Math.sin(u * Math.PI) }); } };
