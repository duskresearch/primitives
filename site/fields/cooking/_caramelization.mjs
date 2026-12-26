// Sugar, one molecule at a time: rings of five and six, drawn the same way in caramelization and in the Maillard reaction.
import { lerp, polar, range, smooth, TAU } from "../../engine/math.mjs";
import { contrast, mix, shade } from "../../engine/color.mjs";

/** A sugar ring. n: 6 for glucose, 5 for fructose. One corner is oxygen, the pale one. open: 0 a closed ring to 1 a loose chain. keep: how much of the chain is left. */
export function ring(g, look, { at, r = 1, n = 6, rot = 0, color = look.butter, open = 0, keep = 1, alpha = 1, fill = 0.5 }) {
  const glint = mix(color, mix(look.butter, look.white, 0.7), contrast(color, look.white) > 4 ? 0.38 : 0.6);
  if (alpha <= 0.01 || keep <= 0.01) return; const k = smooth(open), thick = r * 0.34, line = g.px * 1.3;
  const pts = range(n + 1, (i) => { const a = polar(r, (i / n) * TAU, [0, 0]), b = [(i - n / 2) * r * 0.74, (i % 2 ? 1 : -1) * r * 0.26]; return polar(1, 0, [lerp(a[0], b[0], k) - 1, lerp(a[1], b[1], k)]); }).slice(0, Math.max(2, Math.round((n + 1) * keep)));
  g.with({ at, rot, alpha }, () => {
    const pen = { join: "round", cap: "round" }, shut = k < 0.001 && keep > 0.999, path = shut ? pts.slice(0, -1) : pts, draw = (o) => (shut ? g.poly(path, { ...o, ...pen }) : g.line(path, { ...o, ...pen }));
    if (shut && fill) g.poly(path, { fill: color, alpha: fill * 0.55 });
    draw({ stroke: look.edge, thick: thick + 2 * line }); draw({ stroke: color, thick });
    const c = Math.cos(-rot), s = Math.sin(-rot), lx = (-0.6 * c + 0.8 * s) * thick * 0.22, ly = (-0.6 * s - 0.8 * c) * thick * 0.22;
    const lit = path.map(([x, y]) => [x + lx, y + ly]); (shut ? g.poly(lit, { stroke: glint, thick: thick * 0.24, alpha: 0.75, ...pen }) : g.line(lit, { stroke: glint, thick: thick * 0.24, alpha: 0.75, ...pen }));
    g.circle(pts[1], thick * 0.78, { fill: mix(color, look.white, 0.8), stroke: look.edge, width: 1.3 });
  });
}
/** A drop of water coming off: one oxygen, two hydrogens. */
export function drop(g, look, at, r, rot = 0, alpha = 1) {
  if (alpha <= 0.01) return;
  g.with({ alpha }, () => { for (const e of [-0.912, 0.912]) g.circle(polar(r * 1.02, rot + e, at), r * 0.58, { fill: look.white, stroke: look.edge, width: 1.1 }); g.circle(at, r, { fill: g.radial(at, r, [[0, mix(look.water, look.white, 0.6)], [0.6, look.water], [1, shade(look.water, -0.2)]], [at[0] - r * 0.35, at[1] - r * 0.4]), stroke: look.edge, width: 1.2 }); });
}
/** A small piece that flies off and that a nose can catch. kind 0 to 2. */
export function whiff(g, look, at, r, kind, rot = 0, alpha = 1) {
  if (alpha <= 0.01) return; const shapes = [[[-1.2, 0.35], [-0.4, -0.35], [0.4, 0.35], [1.2, -0.35]], [[-0.9, -0.5], [0, 0], [0.9, -0.5]], [[-1, 0], [0, 0.45], [1, 0], [1.7, 0.5]]][kind % 3].map(([x, y]) => [x * r, y * r]);
  g.with({ at, rot, alpha }, () => { g.line(shapes, { stroke: look.edge, thick: r * 0.42 + 2.6 * g.px, cap: "round", join: "round" }).line(shapes, { stroke: mix(look.white, look.dough, 0.25), thick: r * 0.42, cap: "round", join: "round" }); g.circle(shapes.at(-1), r * 0.36, { fill: look.white, stroke: look.edge, width: 1.1 }); });
}
