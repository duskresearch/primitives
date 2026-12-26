// A soft shadow under something resting on a flat place. The same as rest() in parts.mjs, in many more and much fainter steps,
// so that it still falls off evenly when the camera comes close.
import { lerp, range } from "../../engine/math.mjs";
export function soft(w, look, [x0, y0, x1, y1], z = 0, { soft = 26, strength = 0.5, shift = [8, -8], layer = -1, steps = 30 } = {}) {
  return w.paint([(x0 + x1) / 2, (y0 + y1) / 2, z], () => {
    for (const i of range(steps)) {
      const e = lerp(0.8, -0.8, i / (steps - 1)) * soft, r = Math.max(2, soft * 0.5 + e), a = x0 - e + shift[0], b = x1 + e + shift[0], c = y0 - e + shift[1], d = y1 + e + shift[1];
      const ring = [[b - r, d - r], [a + r, d - r], [a + r, c + r], [b - r, c + r]].flatMap(([cx, cy], f) => range(8, (k) => { const u = (Math.PI / 2) * (f + k / 7); return w.p([cx + r * Math.cos(u), cy + r * Math.sin(u), z]); }));
      w.g.poly(ring, { fill: look.shadow, alpha: 1 - (1 - strength) ** (1 / steps) });
    }
  }, { layer });
}
