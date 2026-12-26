// The field's stars, left out where words sit on the bare sky. Beside a letter, a star reads as a comma or a dash.
import { lerp } from "../../engine/math.mjs";
import { starfield } from "./parts.mjs";

/** The same as starfield in parts.mjs, minus the stars that would fall on the words at the left or right side, or in the strip at the bottom of a phone. */
export function sky(g, look, o) {
  const { view: [x0, y0, x1, y1], tall, thumb } = g.env, words = thumb ? [] : tall ? [[0, 0.82, 1, 1]] : [[0.02, 0.35, 0.36, 0.65], [0.64, 0.35, 1, 0.65]];
  const covered = ([x, y]) => words.some(([a, b, c, d]) => x > lerp(x0, x1, a) && x < lerp(x0, x1, c) && y > lerp(y0, y1, b) && y < lerp(y0, y1, d));
  starfield({ env: g.env, px: g.px, circle: (p, r, f) => { if (!covered(p)) g.circle(p, r, f); } }, look, o);
  return g;
}
