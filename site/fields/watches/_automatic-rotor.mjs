// The watch around the self-winding works: the same case as watchCase() in parts.mjs, with a crown, and a strap that can slide off along its own length.
import { lerp, range, through } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { circle, crown, onPlane, slab } from "./parts.mjs";

const R0 = 268, H = 120, R = R0 + 26, LONG = 620;
const back = (l) => [...l].reverse(), RING = [circle(R, 160), circle(R0 + 9, 160)], BEZEL = [circle(R - 6, 160), circle(R0, 160)];
/** The four lugs. Their feet end inside the metal of the case, so that nothing shows once the strap is off. */
const LUGS = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([k, m]) => { const p = through([[0.63, 0.785], [0.635, 0.92], [0.65, 1.1], [0.69, 1.135], [0.745, 1.1], [0.83, 0.88], [0.84, 0.605]].map(([a, b]) => [k * R0 * a, m * R * b]), 6); return { k, p: k * m > 0 ? back(p) : p }; });
/** Where the crown sits, seen from the middle of the watch: how far out, and how high above the foot of the case. */
export const CROWN = { r: 322, z: 48 };

/** o: { at: [x, y, z of the back], strap: 1 on the watch, 0 pulled off both ways, turn: how far the crown has turned } */
export function watch(w, look, { at: [x, y, z], strap = 1, turn = 0 }) {
  const { g } = w, off = 1100 * (1 - strap), top = z + H * 0.42, W = R0 * 0.6;
  if (strap > 0.002) for (const s of [1, -1]) {
    const y0 = R * 0.86 + off, side = (k) => range(25, (i) => { const u = i / 24; return [k * lerp(W, W * 0.86, u), s * (y0 + LONG * u)]; }), edge = [...side(-1), ...side(1).reverse()];
    slab(w, look, [s > 0 ? [...edge].reverse() : edge], { at: [x, y, z + H * 0.18], h: H * 0.24, color: look.leather, shine: 0, light: false, layer: -62 });
    w.paint([x, y, top], () => onPlane(w, [x, y, top], () => {
      g.poly(edge, { fill: g.linear([-W, 0], [W, 0], [[0, alpha(shade(look.leather, -0.5), 0.75)], [0.13, alpha(shade(look.leather, 0.25), 0.5)], [0.4, alpha(shade(look.leather, 0.3), 0.35)], [0.8, alpha(look.leather, 0)], [1, alpha(shade(look.leather, -0.6), 0.75)]]) });
      for (const k of [-1, 1]) { const seam = side(k).map(([p, q]) => [p - k * 13, q]); g.line(seam, { stroke: shade(look.leather, -0.55), thick: 5, dash: [13, 8], alpha: 0.6, cap: "butt" }).line(seam, { stroke: look.enamel, thick: 2.6, dash: [12, 9], alpha: 0.9, cap: "round" }); }
    }), { layer: -61.9 }); // it runs in behind the case
  }
  crown(w, look, { at: [x + R - 12, y, z + CROWN.z], stem: 16, r: 33, angle: turn, pinion: false, layer: z + 20 });
  const c = look.gold; for (const { k, p } of LUGS) slab(w, look, [p], { at: [x, y, z + H * 0.2], h: H * 0.5, color: c, layer: -61.5, fill: g.linear([k * R0 * 0.62, 0], [k * R0 * 0.9, 0], [[0, shade(c, -0.3)], [0.22, shade(c, 0.35)], [0.5, c], [1, shade(c, -0.35)]]) });
  // The works fill the case up to height 0. What is lower than that lies behind them, what is higher lies in front.
  for (const [ring, from, to, o] of [[RING, z, z + H * 0.86, { shine: 0 }], [BEZEL, z + H * 0.86, z + H, { grooves: [R0 + 13] }]]) {
    if (from < 0) slab(w, look, ring, { ...o, at: [x, y, from], h: Math.min(to, 0) - from, color: c, layer: to < z + H ? -61 : -60.9 });
    if (to > 0) slab(w, look, ring, { ...o, at: [x, y, Math.max(from, 0)], h: to - Math.max(from, 0), color: c });
  }
  // The near side of the wall hides the edge of the works, for as long as any of the works are down inside the case.
  const rim = Math.min(z + H * 0.86, 0); if (rim > -62) slab(w, look, [RING[0]], { at: [x, y, z], h: rim - z, color: c, sides: "out", top: false, layer: z + H * 0.85 });
  return w;
}
