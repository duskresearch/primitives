// The enamel, the brass wire, the pulls and the balance for equal areas. Page units, with the Sun at the origin.
import { add, angle, clamp, dist, hash, lerp, perp, rad, range, sub, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { rays } from "./_table.mjs";

const WIDE = 44; // how wide the track is
/** Enamel, from amber near the Sun to deep blue far out. r is how far out the middle of the piece is. */
const tint = (look, r) => { const k = clamp((r - 150) / 300) * 4, c = [mix(look.sun, look.light, 0.12), mix(look.sun, look.land, 0.62), mix(look.land, look.sea, 0.6), look.sea, mix(look.sea, look.ground, 0.5)], i = Math.min(3, Math.floor(k)); return mix(c[i], c[i + 1], k - i); };
/** The inner edge of a piece: at the Sun for a slice, WIDE short of the path for a piece of track. */
const inside = (p, ring, at = [0, 0]) => { const d = dist(p, at) || 1; return add(at, sub(p, at), (Math.max(0, d - WIDE) / d) * ring); };
const outline = ([hub, ...arc], ring) => (ring > 0.002 ? [...arc, ...arc.map((p) => inside(p, ring, hub)).reverse()] : [hub, ...arc]);
/** One piece of enamel, with fine engraved lines that all point at the Sun. pts are the Sun and then the path. o: { at, ring (0-1), dim (0-1) } */
export function pane(g, look, pts, r, k, { at = [0, 0], ring = 0, dim = 0 } = {}) {
  if (k <= 0 || pts.length < 3) return; const c = mix(tint(look, r), look.ground, 0.66 * dim), far = Math.max(...pts.map((p) => dist(p, at))), n = pts.length - 1;
  g.poly(outline(pts, ring), { fill: g.radial(at, far, range(9, (i) => { const u = i / 8; return [u, shade(mix(c, look.light, 0.78 * (1 - u) ** 2.4 * (1 - 0.55 * dim)), -0.26 * u ** 2.2)]; })), alpha: k });
  g.line(range(Math.max(0, n * 2 - 2), (i) => { const u = (i + 1) / 2, a = pts[1 + Math.floor(u)], b = pts[Math.min(n, 2 + Math.floor(u))], q = [lerp(a[0], b[0], u % 1), lerp(a[1], b[1], u % 1)], from = inside(q, ring, at); return [add(from, sub(q, from), (0.16 + 0.62 * hash(i, 7)) * (1 - 0.7 * ring)), q]; }), { stroke: shade(c, r < 260 ? -0.5 : 0.4), width: 0.8, alpha: 0.4 * k, cap: "butt" });
}
/** Brass wire between the pieces. */
export function wires(g, look, cells, ring = 0, dim = 0) {
  const brass = mix(look.brass, look.ground, 0.5 * dim), all = new Map(); for (const c of cells) { const k = Math.min(1, c.k), l = outline(c.pts, ring); if (k > 0) all.set(k, [...(all.get(k) ?? []), [...l, l[0]]]); }
  for (const [k, lines] of [...all].sort((a, b) => a[0] - b[0])) g.line(lines, { stroke: look.edge, thick: 5.4, alpha: 0.9 * k }).line(lines, { stroke: brass, thick: 3.6, alpha: k }).line(lines.map((l) => l.map((p) => add(p, [-0.6, -0.7]))), { stroke: shade(brass, 0.55), thick: 0.9, alpha: 0.9 * k });
}
/** Inside the track: dark blue, lit by the Sun. */
export function pool(g, look, rim, k) {
  g.poly(rim, { fill: mix(look.ground, look.sea, 0.24), alpha: k });
  g.with({ clip: rim, alpha: k, blend: "screen" }, () => g.circle([0, 0], 420, { fill: g.radial([0, 0], 420, [[0, alpha(mix(look.sun, look.light, 0.4), 0.5)], [0.16, alpha(look.sun, 0.3)], [0.42, alpha(look.sun, 0.11)], [1, alpha(look.sun, 0)]]) }));
  g.with({ clip: rim }, () => rays(g, look, (q) => q, () => 999, k, [90, 300]));
}
/** Light left on the track behind the planet: always half a month of it, so it is long where the planet is fast. */
export function trail(g, look, pts, k) { const n = pts.length - 1, q = (p, d) => add(p, unit(p), -d); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1]; g.poly([q(a, 3), q(b, 3), q(b, 14), q(a, 14)], { fill: look.light, stroke: look.light, width: 0.5, alpha: 0.9 * k * ((i + 1) / n) ** 1.7 }); } }
/** The pull at two mirrored moments, one falling in and one climbing out, and the part of it that lies along the path. */
export function pulls(g, look, two, k, px, tall) {
  for (const { p, v: V, r, falling } of two) {
    const d = unit(sub([0, 0], p)), v = unit(V), F = 205 * (300 / r) ** 2, along = F * (d[0] * v[0] + d[1] * v[1]), tip = add(p, d, F), foot = add(p, v, along), n = perp(d), out = (n[0] * v[0] + n[1] * v[1]) * along > 0 ? -1 : 1, off = unit(p);
    const go = 150 * Math.hypot(...V); g.arrow(p, add(p, v, falling ? along + 74 : go), { stroke: look.light, thick: 4.4, head: 20, alpha: k });
    g.line([tip, foot], { stroke: look.cream, width: 1.4, dash: [3, 5], alpha: 0.85 * k }).arrow(p, tip, { stroke: look.rust, thick: 8, head: 30, alpha: k });
    g.arrow(p, foot, { stroke: shade(look.rust, 0.34), thick: 12, head: 36, alpha: k });
    g.label("pull", add(add(p, d, F * 0.6), n, 26 * px * out), { size: 17, bold: true, color: shade(look.rust, 0.36), alpha: k, halo: mix(look.ground, look.sea, 0.24) });
    g.label(falling ? "speeding up" : "slowing down", tall ? [Math.sign(off[0]) * Math.max(Math.abs(p[0]) - 94 * px, 62 * px), p[1] + 58 * px] : add(p, [24 * px, Math.sign(off[1]) * (g.env.low ? 26 : 56) * px]), { size: 18, bold: true, color: look.light, alpha: k, halo: true, anchor: tall ? "middle" : "start" });
  }
}
/** Two slices lifted out of the orbit and hung from a brass beam. The beam turns by the difference in area, which is nothing, so all it does is tremble. */
export function balance(g, look, pieces, h, t) {
  const top = [0, -40], arm = 134, end = arm + 14, e = h * h * (3 - 2 * h), k = clamp(e * 2 - 1), tremble = rad(1.1 * Math.sin(t * 1.15)), yaw = -14 * e, w = space(g, { yaw, pitch: 0, at: top }), W = (x, y, z = 0) => w.p([x, z, -y]), tilt = (p) => turn(p, tremble);
  const two = pieces.map((q) => { const c = middle(q.pts), a = angle([0, 0], c); return { ...q, local: q.pts.map((p) => turn(p, Math.PI / 2 - a)), from: angle([0, 0], q.T(c)) - Math.PI / 2, hook: tilt([q.side * arm, 3]), thread: q.side < 0 ? 150 : 50 }; });
  g.with({ alpha: k }, () => {
    g.line([W(0, -400), W(0, -100)], { stroke: look.edge, thick: 11, cap: "butt" }).line([W(0, -400), W(0, -100)], { stroke: shade(look.brass, -0.1), thick: 9, cap: "butt" }).line([W(-2, -400), W(-2, -100)], { stroke: shade(look.brass, 0.45), thick: 1.8, cap: "butt" });
    for (const q of two) g.cord([W(...q.hook), W(q.hook[0], q.hook[1] + q.thread)], 3, look.cream, { twist: 5, light: 0 });
  });
  for (const q of two) {
    const o = W(q.hook[0], q.hook[1] + q.thread), at = [lerp(0, o[0], e), lerp(0, o[1], e)], c = tint(look, q.r), rot = lerp(q.from, rad(0.9 * Math.sin(t * 1.15 - 0.9)), e), v = space(g, { yaw, pitch: 0, at }), shape = q.local.map((p) => turn(p, rot)), f = (p) => v.p([p[0], 0, -p[1]]), face = shape.map(f);
    v.extrude({ shape, h: 11 * e + 0.5, axis: "y", at: [0, 0, 0], color: c, side: mix(look.brass, look.ground, 0.25), top: c, layer: 1 }); v.done(); pane(g, look, face, q.r, 1, { at }); wires(g, look, [{ pts: face, k: 1 }]);
    if (e > 0.5) { const m = f(turn([0, 11], rot)); g.circle(m, 5.5, { fill: look.ground, stroke: look.edge, width: 1, alpha: e }).circle(add(m, [0, -6]), 6, { stroke: look.edge, thick: 4, alpha: e }).circle(add(m, [0, -6]), 6, { stroke: look.cream, thick: 2.4, alpha: e }); }
  }
  if (k <= 0) return;
  const b = space(g, { yaw, pitch: 0, at: top }), xs = range(41, (i) => lerp(-end, end, i / 40)), body = (x) => (1 - Math.abs(x) / end) ** 0.85, up = (x) => -5 - 17 * body(x), low = (x) => 5 + 8 * body(x), slot = (s) => { const q = range(13, (i) => lerp(24, arm - 26, i / 12)); return [...q.map((x) => [s * x, up(x) + 5.4]), ...[...q].reverse().map((x) => [s * x, low(x) - 5])].map(tilt); };
  const bar = (shape, o) => b.extrude({ shape: shape.map(tilt), axis: "y", alpha: k, ...o });
  b.extrude({ shape: [[-8, -104], [8, -104], [15, -92], [15, 10], [8, 19], [-8, 19], [-15, 10], [-15, -92]], holes: [[[-8.5, -86], [8.5, -86], [8.5, -12], [-8.5, -12]]], h: 6, axis: "y", at: [0, 9, 0], color: shade(look.brass, -0.24), alpha: k, layer: -1 });
  bar([...xs.map((x) => [x, up(x)]), ...[...xs].reverse().map((x) => [x, low(x)])], { holes: [slot(-1), slot(1)], h: 11, at: [0, -5, 0], color: look.brass, gloss: 0.5 });
  b.paint([0, -17, 0], () => { const q = (y) => xs.map((x) => { const p = tilt([x, y(x)]); return b.p([p[0], -16.4, -p[1]]); }); g.with({ alpha: k }, () => g.line(q((x) => up(x) + 1.6), { stroke: shade(look.brass, 0.62), thick: 1.8 }).line(q((x) => low(x) - 1.4), { stroke: shade(look.brass, -0.5), thick: 1.8 })); }, { layer: 1 });
  b.cylinder({ r: 10, h: 6, axis: "y", at: [0, -11, 0], color: shade(look.brass, 0.15), alpha: k, layer: 2 });
  for (const q of two) b.cylinder({ r: 6.5, h: 6, axis: "y", at: [q.hook[0], -11, -q.hook[1] + 3], color: shade(look.brass, 0.15), alpha: k, layer: 2 });
  bar([[-3.4, 0], [3.4, 0], [0.7, -80], [-0.7, -80]], { h: 2, at: [0, -13, 0], color: look.rust, layer: 3 }); b.done();
}
const middle = (pts) => { let k = 0, c = [0, 0]; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], z = p[0] * q[1] - q[0] * p[1]; k += z; c = add(c, add(p, q), z / 3); }); return [c[0] / k, c[1] / k]; };
