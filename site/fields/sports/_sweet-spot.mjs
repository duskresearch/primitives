// What the sweet spot page needs close up: gloved hands around a handle, the tape on it, and the grass far below.
import { add, clamp, hash, lerp, perp, range, through, unit } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";

/** The outline around a handful of points. */
const hull = (pts) => { const l = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const o = []; for (const p of list) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } return o.slice(0, -1); }; return [...half(l), ...half(l.reverse())]; };

const WIDE = [[0, 0.5], [0.05, 0.9], [0.17, 1.06], [0.36, 0.95], [0.5, 1.03], [0.7, 0.93], [0.86, 0.82], [0.95, 0.58], [1, 0.2]]; // half the width of a finger from its first knuckle to its tip, in cm
const THUMB = [[4.6, 4.2, 1.25], [4.55, 2.4, 1.3], [3.7, 0.95, 1.12], [2, 0.3, 1.02], [0.7, 0.35, 0.8], [0.25, 0.4, 0.3]];
/** A gloved hand, in two parts, because the bat goes between them: behind() is the palm and the strap at the wrist, front() the four fingers and the thumb. at: a page point on the handle, along: 1 cm along it, toward: the way the arm goes. */
export function glove(g, look, { at, along, toward, color = look.chalk, plain = false }) {
  const n = perp(unit(along)), q = (u, v) => add(add(at, along, u), n, v), lit = along[0] + along[1] > 0 ? 1 : -1, pen = { stroke: plain ? shade(color, -0.35) : look.edge, width: 1.4 };
  const behind = () => {
    const f = perp(toward), w = (d, k) => add(add(at, toward, d), f, k); if (f[0] * along[0] + f[1] * along[1] < 0) f.forEach((v, i) => { f[i] = -v; });
    g.poly(through(hull([q(-4.1, -1.5), q(-2, -2), q(3, -2), q(4.5, -1.2), q(5, 1.6), q(-4.7, 1.6), w(4, 3.5), w(4, -3.5), w(7.4, 3.5), w(7.4, -3.5)]), 5, true), { fill: shade(color, -0.22), ...pen });
    const strap = [w(6.5, 3.8), w(9, 4), w(9, -4), w(6.5, -3.8)]; g.poly(strap, { fill: look.coal, ...pen }); g.poly([w(6.9, 0.6), w(8.6, 0.6), w(8.6, -3.97), w(6.9, -3.83)], { fill: shade(look.coal, 0.2), stroke: look.edge, width: 1 }).line([w(7.2, -0.1), w(8.3, -0.1)], { stroke: color, width: 1.2, alpha: 0.7 });
  };
  const limb = (mid, wide) => { const m = mid.length, side = (k) => mid.map((p, i) => { const d = unit([mid[Math.min(m - 1, i + 1)][0] - mid[Math.max(0, i - 1)][0], mid[Math.min(m - 1, i + 1)][1] - mid[Math.max(0, i - 1)][1]]); return add(p, perp(d), k * wide[i]); }); return { out: through([...side(1), ...side(-1).reverse()], 4, true), side }; };
  const skin = (mid, wide, folds, root) => {
    const { out, side } = limb(mid, wide), a = mid[0], b = mid.at(-1); g.poly(out, { fill: g.linear(a, b, root ? [[0, shade(color, -0.24)], [0.3, shade(color, -0.2)], [0.62, color], [1, shade(color, 0.12)]] : [[0, shade(color, 0.12)], [0.42, color], [1, shade(color, -0.2)]]) });
    if (!plain) g.with({ clip: out }, () => {
      const p = side(1), o = side(-1), dark = (p[2][0] - o[2][0]) * along[0] + (p[2][1] - o[2][1]) * along[1] > 0 === lit > 0 ? 1 : -1; g.poly([...side(dark * 1.2), ...side(dark * 0.42).reverse()], { fill: shade(color, -0.24), alpha: 0.62 });
      g.line(folds.map((i) => { const u = p[i], v = o[i], m = add(mid[i], unit([mid[i + 1][0] - mid[i][0], mid[i + 1][1] - mid[i][1]]), 0.2); return through([add(mid[i], [u[0] - mid[i][0], u[1] - mid[i][1]], 0.78), m, add(mid[i], [v[0] - mid[i][0], v[1] - mid[i][1]], 0.78)], 5); }), { stroke: shade(color, -0.42), width: 1.2, alpha: 0.8 });
    });
    if (root) g.line(through([...side(1), ...side(-1).reverse()], 4), pen); else g.poly(out, pen); // the thumb grows out of the palm, so its root has no edge
  };
  const front = () => {
    for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 2.04, top = -3.35 + [0.4, 0, 0.02, 0.35][i], tip = [2.2, 2.75, 2.8, 2.35][i]; skin(WIDE.map(([t]) => q(u + 0.24 * Math.sin(Math.PI * t) - 0.18 * t, lerp(top, tip, t))), WIDE.map((k) => k[1]), [3, 5]); }
    skin(THUMB.map(([u, v]) => q(u, v)), THUMB.map((k) => k[2]), [2], true);
  };
  return { behind, front };
}

/** Tape wound around the handle, over the bare wood. P(u, v): a page point u of the way along the bat and v cm toward the light, off(u): how far the bat is bent there, thick(u): its radius. */
export function tape(g, look, { P, off, thick, from = 0.052, to = 0.3 }) {
  const e = range(31, (i) => lerp(from, to, i / 30)), at = (u, k) => P(u, off(u) + thick(u) * k), band = (lo, hi) => [...e.map((u) => at(u, hi)), ...[...e].reverse().map((u) => at(u, lo))], out = band(-1.05, 1.05);
  g.poly(out, { fill: look.coal }); g.with({ clip: out }, () => {
    g.poly(band(0.3, 0.72), { fill: shade(look.coal, 0.24) }).poly(band(-1.1, -0.45), { fill: shade(look.coal, -0.3) });
    const turns = range(Math.round((to - from) / 0.021), (i) => from + 0.021 * (i + 0.4)); g.line(turns.map((u) => through([at(u, 1.05), at(u + 0.007, 0), at(u + 0.012, -1.05)], 5)), { stroke: look.edge, width: 1.5, alpha: 0.9 }).line(turns.map((u) => through([at(u + 0.002, 1.05), at(u + 0.009, 0), at(u + 0.014, -1.05)], 5)), { stroke: shade(look.coal, 0.34), width: 1, alpha: 0.8 });
  });
  g.poly(out, { stroke: look.edge, width: 1.5 });
}

/** Cut grass seen from straight above: short blades, rooted in a fixed grid. From farther off some of them shrink away, so that there are never too many to draw. */
export function lawn(g, look) {
  const [x0, y0, x1, y1] = g.env.view, gap = 1.5, soft = lerp(0.5, 1, clamp((g.px - 0.03) / 0.045)), keep = Math.min(1.2, (2500 * gap * gap) / ((x1 - x0) * (y1 - y0))), sets = [[], []];
  for (let i = Math.floor(x0 / gap) - 1; i * gap < x1; i++) for (let j = Math.floor(y0 / gap) - 1; j * gap < y1 + gap; j++) {
    const h = i * 7919 + j * 104729, k = clamp((keep * 1.1 - hash(h, 7)) / 0.1); if (k <= 0) continue; const p = [(i + hash(h, 1)) * gap, (j + hash(h, 2)) * gap], a = 1.95 + 0.9 * (hash(h, 3) - 0.5), l = k * (0.42 + 0.6 * hash(h, 4)), b = a + 0.5 * (hash(h, 5) - 0.5);
    sets[hash(h, 6) < 0.5 ? 0 : 1].push([p, [p[0] + l * Math.cos(a), p[1] - l * Math.sin(a)], [p[0] + l * (Math.cos(a) + Math.cos(b)), p[1] - l * (Math.sin(a) + Math.sin(b))]]);
  }
  g.line(sets[0], { stroke: shade(look.turf, 0.2), thick: 0.09, alpha: 0.36 * soft, cap: "butt" }).line(sets[1], { stroke: shade(look.ground, -0.3), thick: 0.11, alpha: 0.42 * soft, cap: "butt" });
}
