import { TAU, clamp, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
export function hull(pts) { const q = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && cross(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(q), ...half(q.reverse())]; }
/** Someone out for a walk, seen from behind: coat, legs and a hat, each a turned solid. The eyes are 1.6 m up, the same as yours. */
export function walker(g, look, cam, [x, y, coat, straw], px, fade = 1) {
  const at = [x, y, 0.9], d = cam.depth(at); if (d < 0.5 || fade < 0.01) return; const k = cam.f / d; if (k < px * 1.2) return;
  const ring = (r, z, dx = 0) => range(14, (i) => cam.p([x + dx + r * Math.cos((TAU * i) / 14), y + r * Math.sin((TAU * i) / 14), z])), fine = k > px * 16;
  const part = (color, ...rings) => { const h = hull(rings.flat()), xs = h.map((p) => p[0]), a = Math.min(...xs), b = Math.max(...xs); g.poly(h, { fill: fine ? g.linear([a, 0], [b, 0], [[0, shade(color, 0.2)], [0.45, color], [1, shade(color, -0.36)]]) : color, stroke: fine ? look.edge : null, width: clamp(k / px / 70, 0.5, 1.2) }); };
  g.with({ alpha: fade }, () => {
    g.poly(cam.poly(range(18, (i) => [x + 0.2 + 0.42 * Math.cos((TAU * i) / 18), y - 0.06 + 0.24 * Math.sin((TAU * i) / 18), 0.004])), { fill: look.shadow, alpha: 0.34 });
    const c = look[coat]; for (const dx of [-0.1, 0.1]) part(look.black, ring(0.075, 0, dx), ring(0.085, 0.75, dx));
    part(shade(c, -0.06), ring(0.29, 0.56), ring(0.19, 1.06)); for (const dx of [-0.25, 0.25]) part(shade(c, -0.1), ring(0.05, 0.8, dx), ring(0.065, 1.34, dx * 0.84)); part(c, ring(0.19, 1.04), ring(0.235, 1.34), ring(0.09, 1.47));
    part(mix(look.brass, look.paper, 0.45), ring(0.058, 1.42), ring(0.06, 1.54)); part(mix(look.brass, look.paper, 0.45), ring(0.066, 1.485), ring(0.104, 1.56), ring(0.104, 1.66)); const hat = straw ? look.yellow : mix(look.paper, look.brass, 0.25);
    part(hat, ring(0.27, 1.67), ring(0.27, 1.69)); part(look.black, ring(0.142, 1.69), ring(0.14, 1.735)); part(hat, ring(0.135, 1.735), ring(0.115, 1.82));
  });
}
