// Many beads of one size in a few strokes. Same paint as dot() in parts.mjs, for beads that touch but never overlap.
import { clamp } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";

/** groups: a Map from color to a list of [x, y]. */
export function beads(g, look, groups, r = 10, o = {}) {
  const q = r / g.px, all = [...groups.values()].flat(); if (!all.length) return g;
  const spots = (l, dx, dy, thick, stroke, a) => g.line(l.map((p) => [[p[0] + dx, p[1] + dy], [p[0] + dx + 0.01, p[1] + dy]]), { stroke, thick, alpha: a });
  if (o.shadow) spots(all, r * 0.22, r * 0.34, r * 2, look.shadow, 0.2 * o.shadow);
  spots(all, 0, 0, 2 * r, look.edge); const w = 2 * r - clamp(q / 9, 0.4, 1.3) * 2 * g.px;
  for (const [c, l] of groups) { if (q > 4) spots(l, 0, 0, w, shade(c, -0.3)); spots(l, -r * 0.08, -r * 0.09, q > 4 ? w * 0.87 : w, c); if (q > 6) spots(l, -r * 0.2, -r * 0.22, r * 1.12, shade(c, 0.1)); if (q > 3.2) g.line(l.map((p) => [[p[0] - r * 0.46, p[1] - r * 0.37], [p[0] - r * 0.3, p[1] - r * 0.5]]), { stroke: shade(c, 0.85), thick: r * 0.26, alpha: 0.92 }); }
  return g;
}
