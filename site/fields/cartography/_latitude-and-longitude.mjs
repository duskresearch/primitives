// For the Latitude and longitude page: a desk globe that measures. A flat brass arm from pole to pole counts latitude, a flat paper ring counts longitude,
// a red pointer slides on the arm, and the foot carries the two numbers.
import { clamp, deg, lerp, mod, phase, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { earth } from "./parts.mjs";

export const R = 200, ARM = [1.05, 1.18], RING = [1.2, 1.35], THICK = 0.014, FOLLOW = 0.7; // sizes in globe radii
export const wrap = (l) => mod(l + 180, 360) - 180, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const unit = (p) => [p[0] / R, p[1] / R];

/** The globe as you see it. to(place, k) is the page point k radii out from the middle, axis the page arrow from the middle to the North Pole. turn is how far the arm stands from the middle of the view, lit how squarely its outer edge faces you. */
export function see(s) {
  const lon = wrap(s.spin + s.follow * FOLLOW * s.al), E = earth({ r: R, lon, lat: s.tilt }), to = (q, k = 1) => E.p(q).map((v) => v * k), t = rad(s.tilt), turn = wrap(s.al - lon);
  return { E, lon, to, turn, axis: to([0, 90]), ct: Math.cos(t), st: Math.sin(t), lit: Math.max(Math.sin(t) ** 6, Math.max(0, Math.cos(rad(turn))) ** 8), near: (q) => E.solid(q)[2] >= -0.004, split: deg(Math.atan2(-Math.cos(rad(turn)) * Math.cos(t), Math.max(Math.sin(t), 1e-6))) };
}
/** Lettering cut into a tilted face: x and y are the page arrows that one unit across and one unit down become. */
const engrave = (g, look, text, at, x, y, size, o = {}) => { if (Math.abs(x[0] * y[1] - x[1] * y[0]) > 0.06) g.with({}, () => { g.ctx.transform(x[0], x[1], y[0], y[1], at[0], at[1]); g.type(text, [0, 0], size, { fill: look.edge, weight: 600, ...o }); }); };
/** Marks every degree, longer at 5 and 10. The single degrees leave when they would run together. */
const marks = (g, look, from, to, line) => { const every = (n, len, skip, a) => a > 0.02 && g.line(range(Math.floor(to / n) - Math.ceil(from / n) + 1, (i) => (Math.ceil(from / n) + i) * n).filter((d) => !skip || d % skip).map((d) => line(d, len)), { stroke: look.edge, width: 0.9, alpha: a, cap: "butt" }); every(1, 0.015, 5, phase(3.67 / g.px, 2.6, 4)); every(5, 0.023, 10, 1); every(10, 0.036, 0, 1); };

/** The brass half ring at longitude l, from latitude f0 to f1. */
export function arm(g, look, V, l, f0, f1) {
  if (f1 - f0 < 0.5) return;
  const east = V.to([l + 90, 0], THICK), near = V.near([l + 90, 0]) ? 1 : -1, pt = (f, k, sd = near) => plus(V.to([l, f], k), east, sd), n = Math.ceil((f1 - f0) / 3) + 1, fs = range(n + 1, (i) => lerp(f0, f1, i / n)), [a, b] = ARM, dark = shade(look.brass, lerp(-0.36, 0.12, V.lit));
  const side = (k) => [...fs.map((f) => pt(f, k, 1)), ...fs.map((f) => pt(f, k, -1)).reverse()], along = (k) => fs.map((f) => pt(f, k));
  for (const k of [a, b]) g.poly(side(k), { fill: dark, stroke: look.edge, width: 1 });
  g.poly([...along(a), ...along(b).reverse()], { fill: g.linear([-R, -R], [R * 0.6, R], [[0, shade(look.brass, 0.46)], [0.35, shade(look.brass, 0.14)], [0.6, shade(look.brass, 0.32)], [1, shade(look.brass, -0.14)]]) }).line(along(b - 0.012), { stroke: shade(look.brass, 0.62), thick: 0.9 }).line([a, b].map(along), { stroke: look.edge, width: 1.4 });
  marks(g, look, f0, f1, (f, len) => [pt(f, a), pt(f, a + len)]);
  const h = unit(V.to([l, 0])), down = unit(V.axis).map((v) => -v), sd = h[0] * down[1] - h[1] * down[0] >= 0 ? 1 : -1;
  for (let f = -80; f <= 80; f += 10) if (f >= f0 && f <= f1) engrave(g, look, String(Math.abs(f)), pt(f, a + 0.083), h.map((v) => v * sd), down, R * 0.064);
}
/** The red pointer: a frame on the arm that you read the number through, with a tip that touches the ground. */
export function pointer(g, look, V, [l, f]) {
  const east = V.to([l + 90, 0], THICK * 1.9), near = V.near([l + 90, 0]) ? 1 : -1, pt = (df, k, sd = near) => plus(V.to([l, f + df], k), east, sd), a = ARM[0] - 0.02, b = ARM[1] + 0.018, w = 3.9, dark = shade(look.route, lerp(-0.32, -0.1, V.lit)), tip = V.to([l, f]), box = (w, a, b) => [[-w, a], [w, a], [w, b], [-w, b]].map(([d, k]) => pt(d, k));
  for (const sd of [1, -1]) g.poly([pt(-1.6, a, sd), pt(1.6, a, sd), tip], { fill: dark, stroke: look.edge, width: 1 });
  for (const q of [[[-w, a], [w, a]], [[-w, b], [w, b]], [[-w, a], [-w, b]], [[w, a], [w, b]]]) g.poly([...q.map(([d, k]) => pt(d, k, 1)), ...q.map(([d, k]) => pt(d, k, -1)).reverse()], { fill: shade(look.route, lerp(-0.2, 0.06, V.lit)), stroke: look.edge, width: 1.1 });
  g.poly([box(w, a, b), box(2.5, ARM[0] + 0.004, ARM[1] - 0.008).reverse()], { fill: look.route, stroke: look.edge, width: 1.3, rule: "evenodd" }).line([[pt(0, a), pt(0, ARM[0] + 0.034)], [pt(0, ARM[1] - 0.02), pt(0, b)]], { stroke: look.edge, width: 1.3, cap: "butt" }).circle(tip, 3, { fill: look.route, stroke: look.edge, width: 1.1 });
}
/** The paper ring around the equator, from longitude l0 to l1. lift: how far it is raised along the axis, in globe radii. */
export function dial(g, look, V, l0, l1, lift) {
  const pt = (l, k, sd = 1) => plus(V.to([l, 0], k), V.axis, sd * THICK + lift), ls = range(61, (i) => lerp(l0, l1, i / 60)), [a, b] = RING, side = (k) => [...ls.map((l) => pt(l, k, 1)), ...ls.map((l) => pt(l, k, -1)).reverse()], along = (k) => ls.map((l) => pt(l, k));
  for (const k of [a, b]) g.poly(side(k), { fill: shade(look.paper, -0.3), stroke: look.edge, width: 1.2 });
  g.poly([...along(a), ...along(b).reverse()], { fill: g.linear([-R * 1.3, 0], [R * 1.3, 0], [[0, shade(look.paper, 0.3)], [1, shade(look.paper, -0.1)]]) }).line([a, b].map(along), { stroke: look.edge, width: 1.4 });
  if (V.st < 0.04) return;
  marks(g, look, l0, l1, (l, len) => [pt(l, a), pt(l, a + len)]);
  for (let l = -170; l <= 180; l += 10) if (mod(l - l0, 360) <= 180) engrave(g, look, l % 90 ? String(Math.abs(l)) : l === 0 || l === 180 ? String(l) : `90 ${l < 0 ? "W" : "E"}`, pt(l, a + 0.09), unit(V.to([l + 90, 0])), unit(V.to([l, 0])), R * (l % 90 ? 0.052 : 0.066));
}
/** A short round piece on the axis, between heights h0 and h1 in globe radii. */
function round(g, look, V, r, h0, h1, color) {
  const at = (h, a) => [r * R * Math.cos(a), -h * R * V.ct + r * R * V.st * Math.sin(a)], half = (h) => range(25, (i) => at(h, (Math.PI * i) / 24)), top = -h1 * R * V.ct, tone = (l) => g.linear([-r * R, top], [r * R, top], l);
  g.poly([...half(h0), ...half(h1).reverse()], { fill: tone([[0, shade(color, 0.05)], [0.25, shade(color, 0.36)], [0.55, color], [1, shade(color, -0.42)]]), stroke: look.edge, width: 1.3 }).ellipse([0, top], r * R, Math.max(0.01, r * R * V.st), { fill: tone([[0, shade(color, 0.3)], [0.5, shade(color, 0.08)], [1, shade(color, -0.22)]]), stroke: look.edge, width: 1.3 });
}
/** The wooden foot, with a brass strip that carries the two numbers. first and second: how much of each number shows. */
export function foot(g, look, V, { af, al, first, second }) {
  const r = 0.72, h0 = -1.55, h1 = -1.335;
  g.shadow([R * 0.14, R * 1.55 * V.ct + R * 0.12 * V.st], R * (0.9 + 0.5 * V.st ** 4), R * (0.1 + 0.3 * V.st + V.st ** 4), 0.42);
  for (const [r2, a, b, c] of [[r, h0, h1, look.wood], [0.6, h1, -1.285, shade(look.wood, -0.1)], [0.16, -1.285, -1.24, look.brass], [0.055, -1.24, -1, look.brass], [0.1, -1.22, -1, look.brass]]) round(g, look, V, r2, a, b, c);
  if (V.ct < 0.3) return;
  const at = (h, d) => [r * R * Math.sin(rad(d)), -h * R * V.ct + r * R * V.st * Math.cos(rad(d))], strip = (h, w, sd = 1) => range(17, (i) => at(h, sd * lerp(-w, w, i / 16))), lo = h0 + 0.032, hi = h1 - 0.032, m = (lo + hi) / 2, name = (v, a, b) => `${Math.abs(Math.round(v))}°${Math.round(v) ? ` ${v > 0 ? a : b}` : ""}`, tilt = (d) => [[Math.cos(rad(d)), -V.st * Math.sin(rad(d))], [0, V.ct]];
  g.poly([...strip(lo, 33), ...strip(hi, 33, -1)], { fill: g.linear([-R * 0.4, 0], [R * 0.4, 0], [[0, shade(look.brass, 0.28)], [0.3, shade(look.brass, 0.6)], [0.62, shade(look.brass, 0.3)], [1, shade(look.brass, 0.02)]]), stroke: look.edge, width: 1.3 }).line([at(lo + 0.02, 0), at(hi - 0.02, 0)], { stroke: look.edge, width: 1, alpha: 0.5 });
  for (const [t, d, a] of [[name(af, "N", "S"), -15.5, first], [name(wrap(al), "E", "W"), 15.5, second]]) if (a > 0.02) g.with({ alpha: a }, () => engrave(g, look, t, plus(at(m, d), [0, 0.6]), ...tilt(d), R * 0.094));
}
export const knob = (g, look, V) => { for (const [r, h0, h1] of [[0.06, 1, 1.05], [0.03, 1.05, 1.2]]) round(g, look, V, r, h0, h1, look.brass); const p = V.axis.map((v) => v * 1.22), r = R * 0.052; g.circle(p, r, { fill: g.radial(p, r, [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.35)]], plus(p, [-r * 0.4, -r * 0.4])), stroke: look.edge, width: 1.3 }); };

/** The equator as globe makers print it: a band of dark and pale blocks, 10 degrees each. */
export const equator = (look) => { const flat = (color, thick) => (g, pts) => g.line(pts, { stroke: color, thick, cap: "butt" }); return [{ pts: range(121, (i) => [i * 3, 0]), draw: flat(look.edge, 5.6) }, ...range(18, (i) => ({ pts: range(5, (j) => [i * 20 + j * 2.5, 0]), draw: flat(look.paper, 3.8) }))]; };
/** Pale pins stuck in the globe along one meridian, each with the streak it has drawn while the globe spun. */
export function trails(g, look, V, lon) {
  for (const f of [-60, -40, -20, 20, 40, 60]) {
    const run = range(40, (i) => [lon - 78 + i * 2, f]), pts = run.slice(run.findLastIndex((q) => !V.near(q)) + 1).map((q) => V.to(q)), n = pts.length - 1; if (!V.near([lon, f]) || n < 1) continue;
    const p = pts[n], wide = (i, sd) => plus(pts[i], [0, sd * (0.2 + (2 * i) / n)]);
    g.poly([...pts.map((_, i) => wide(i, -1)), ...pts.map((_, i) => wide(i, 1)).reverse()], { fill: g.linear(pts[0], p, [[0, alpha(look.paper, 0)], [1, shade(look.paper, 0.2)]]) });
    g.circle(plus(p, [2, 3]), 5.4, { fill: look.shadow, alpha: 0.3 }).circle(p, 5.4, { fill: g.radial(p, 5.4, [[0, shade(look.paper, 0.8)], [1, shade(look.paper, -0.12)]], plus(p, [-2, -2])), stroke: look.edge, width: 1.3 });
  }
}
/** A card cut to an angle at the middle of the Earth and laid on the globe. pts run along the ground one degree apart. */
export function fan(g, look, pts, text) {
  if (pts.length < 2) return; const m = pts[Math.floor(pts.length / 2)], card = [[0, 0], ...pts], q = [m[0] * 0.6, m[1] * 0.6];
  g.poly(card.map((c) => plus(c, [4 * g.px, 7 * g.px])), { fill: look.shadow, alpha: 0.26 });
  g.poly(card, { fill: g.linear([-R, 0], [0, 0], [[0, alpha(shade(look.straw, 0.22), 0.96)], [1, alpha(look.straw, 0.9)]]), stroke: look.edge, width: 1.7 });
  g.line(pts.filter((_, i) => i % 10 === 0).flatMap((c) => { const cut = (k) => c.map((v) => v * k), hit = text && Math.hypot(c[0] * 0.6 - q[0], c[1] * 0.6 - q[1]) < R * 0.07; return hit ? [[[0, 0], cut(0.47)], [cut(0.73), c]] : [[[0, 0], c]]; }), { stroke: look.edge, width: 1, alpha: 0.5 }).line(pts.map((c, i) => [c, c.map((v) => v * (i % 5 ? 0.975 : i % 10 ? 0.962 : 0.95))]), { stroke: look.edge, width: 0.9, alpha: phase(3.5 / g.px, 2.6, 4), cap: "butt" }).circle([0, 0], 3.4, { fill: look.edge });
  if (text) g.type(text, q, R * 0.1, { fill: look.edge, weight: 600 });
}
/** A paper flag that flies from `top`. turn: 1 flies to the right, -1 to the left, and in between it swings around its pole. */
export function flag(g, look, top, text, turn = 1, size = 16) {
  if (Math.abs(turn) < 0.02) return; const px = g.px, w = (text.length * 0.56 + 1.5) * size, t = size * 1.62, at = (x, y) => [top[0] + turn * x * px, top[1] + (y + 2.2 * Math.sin((x / w) * 5)) * px], along = range(13, (i) => (w * i) / 12), cloth = [...along.map((x) => at(x, 0)), at(w - 7, t / 2), ...[...along].reverse().map((x) => at(x, t))], m = at(w / 2 - 1, t / 2 + 0.6);
  g.poly(cloth.map((c) => plus(c, [5 * px, 8 * px])), { fill: look.shadow, alpha: 0.2 }).poly(cloth, { fill: g.linear(at(0, 0), at(w, 0), [[0, shade(look.paper, -0.1)], [0.3, shade(look.paper, 0.4)], [0.7, look.paper], [1, shade(look.paper, 0.3)]]), stroke: look.edge, width: 1.5 });
  const say = (q) => g.label(text, q, { size, bold: true, color: look.ink });
  if (Math.abs(turn) > 0.98) say(m); else g.with({}, () => { g.ctx.transform(Math.abs(turn), 0, 0, 1, m[0], m[1]); say([0, 0]); });
}
/** The same flag on a pin planted at p. The pin leans the way the flag flies. drop: 1 is still off the page, 0 is planted. up: 1 stands, 0 has folded down flat. */
export function planted(g, look, p, text, { turn = 1, drop = 0, size = 16, h = 67 - 9 * turn, cast = 1, up = 1 } = {}) {
  if (drop >= 1 || up < 0.02) return; h *= up; const px = g.px, q = plus(p, [0, -drop * 1100 * px]), top = plus(q, [turn * h * 0.32 * px, -h * px]), head = plus(top, [turn * 1.4 * px, -5 * px]);
  if (drop < 0.02 && cast) g.line([p, plus(p, [h * 0.62 * px, -h * 0.12 * px])], { stroke: look.shadow, width: 3, alpha: 0.24 });
  flag(g, look, top, text, turn * phase(up, 0.35, 1), size);
  g.line([q, head], { stroke: look.edge, width: 4.4 }).line([q, head], { stroke: mix(look.slate, look.paper, 0.65), width: 2 }).circle(head, 4 * px, { fill: look.brass, stroke: look.edge, width: 1.2 });
}
