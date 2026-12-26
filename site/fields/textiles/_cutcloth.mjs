// Woven cloth cut across, seen edge on, with the threads pushed aside wherever a sewing thread comes through. Shared by the sewing pages.
import { range, through } from "../../engine/math.mjs";
import { cut, dusk, yarn } from "./parts.mjs";

/** o: { from, to (page x), y (middle of the cloth), gap (between threads), r, holes: [x, ...], push (how far a hole opens), warp, weft, odd }. Thickness is about 5.8 r. */
export function cutCloth(g, look, { from, to, y = 0, gap = 9.6, r = 2.1, holes = [], push = 6, warp = look.wool, weft = dusk(look, look.linen, 0.1), odd = 0 }) {
  const n = Math.round((to - from) / gap), aside = (x) => holes.reduce((q, h) => q + push * Math.sign(x - h) * Math.exp(-((Math.abs(x - h) / 11) ** 2)), x);
  const xs = range(n, (i) => aside(from + (i + 0.5) * gap)), wave = (f) => through([[from, y], ...xs.map((x, i) => [x, y + ((i + f) % 2 ? 1 : -1) * r * 1.95]), [to, y]], 6);
  yarn(g, look, wave(odd + 1), { r: r * 0.82, color: dusk(look, weft, 0.28), fuzz: 0 });
  for (const x of xs) cut(g, look, [x, y], r, warp);
  yarn(g, look, wave(odd), { r: r * 0.82, color: weft, fuzz: 0 });
  return g;
}
