// The air over a hot road, worked out exactly, and the things that stand on the road.
// The index of air falls with heat: n - 1 = 0.0798 / T. If the extra heat fades with height as exp(-y / H), a nearly level ray
// follows y = low + 2 H ln cosh(q (x - turn) / 2 H). Every ray and every strip of the picture on this page comes from that line.
import { clamp, lerp, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

export const EYE = 1.6, H = 0.15, AIR = 30, F = 12000; // meters, meters, degrees Celsius, page units for one radian of the view
export const thin = (road) => 0.0798 * (1 / (AIR + 273.15) - 1 / (road + 273.15));
/** The steepest look, in radians below level, that the hot air can still turn back up. */
export const steepest = (road) => Math.sqrt(2 * thin(road) * (1 - Math.exp(-EYE / H)));
/** The line of sight that leaves the eye b radians below level. y(x) is its height in meters, x meters ahead. */
export function sight(b, D) {
  const q = Math.sqrt(b * b + 2 * D * Math.exp(-EYE / H)), low = H * Math.log((2 * D) / (q * q)), turn = ((2 * H) / q) * Math.atanh(clamp(b / q, -0.9999999, 0.9999999));
  const y = (x) => { const u = Math.abs((q * (x - turn)) / (2 * H)); return low + 2 * H * (u + Math.log1p(Math.exp(-2 * u)) - Math.LN2); };
  return { q, low, turn, y, lands: low < 0 ? turn - ((2 * H) / q) * Math.acosh(Math.exp(-low / (2 * H))) : Infinity };
}
/** Draws a thing that stands d meters away as this air shows it: upright above, hung upside down below. thing(g) is drawn in meters,
 *  its foot on y = 0. x: how far to the side, meters. tall: its height. wave(Y) shifts it sideways, for the shimmer. */
export function seen(g, D, d, x, tall, thing, { wave = () => 0, n = 22, only } = {}) {
  const top = Math.sqrt(2 * D), k = F / d, far = 1e4, strip = (b0, b1) => {
    const Y0 = b0 * F, Y1 = b1 * F, v0 = -sight(b0, D).y(d), v1 = -sight(b1, D).y(d), dv = v1 - v0;
    if (Math.max(v0, v1) < -tall - 0.05 || Math.min(v0, v1) > 0.05 || Math.abs(dv) < 1e-3) return;
    // each strip leans so that its ends meet the next one
    const sy = (Y1 - Y0) / dv, calm = (Y) => wave(Y) * (b1 > 0 ? 1 : 0), w0 = calm(Y0), w1 = calm(Y1), lean = ((w1 - w0) / (Y1 - Y0)) * sy, c = g.ctx, px = g.px;
    g.with({ clip: [[-far, Y0], [far, Y0], [far, Y1 + 0.35], [-far, Y1 + 0.35]] }, () => { c.transform(k, 0, lean, sy, x * k + w0 - v0 * lean, Y0 - v0 * sy); g.px = px / Math.sqrt(Math.abs(k * sy)); thing(g); g.px = px; });
  };
  if (only !== "below") strip(-(tall + 1) / d, 0);
  if (only !== "above") for (let i = 0; i < n; i++) strip((top * i) / n, (top * (i + 1)) / n);
  if (only !== "above" && EYE / d > top) for (let i = 0; i < 4; i++) strip(lerp(top, (EYE + 0.05) / d, (i / 4) ** 2), lerp(top, (EYE + 0.05) / d, ((i + 1) / 4) ** 2)); // nearer than the water: plain sight
}

/** The truck from the front, in meters, its foot at 0,0. on: headlights. */
export function truck(g, look, on = 1) {
  const red = shade(look.enamel, -0.12), dark = shade(look.enamel, -0.45), line = { stroke: look.edge, width: 1 };
  g.rect(-1.16, -0.62, 0.36, 0.62, { fill: look.edge }).rect(0.8, -0.62, 0.36, 0.62, { fill: look.edge });
  // canvas over the load, then the cab
  g.poly(through([[-1.22, -0.75], [-1.24, -2.9], [-1.0, -3.3], [0, -3.42], [1.0, -3.3], [1.24, -2.9], [1.22, -0.75]], 6), { fill: g.linear([-1.2, 0], [1.2, 0], [[0, shade(look.bone, -0.2)], [0.5, shade(look.bone, -0.42)], [1, shade(look.bone, -0.55)]]), ...line });
  g.poly(through([[-1.02, -0.55], [-1.06, -1.5], [-0.98, -1.72], [-0.86, -2.5], [-0.6, -2.72], [0, -2.78], [0.6, -2.72], [0.86, -2.5], [0.98, -1.72], [1.06, -1.5], [1.02, -0.55]], 6), { fill: g.linear([-1, 0], [1, 0], [[0, shade(red, 0.14)], [0.45, red], [1, dark]]), ...line });
  for (const s of [-1, 1]) g.poly([[s * 0.05, -1.76], [s * 0.05, -2.46], [s * 0.62, -2.42], [s * 0.76, -1.76]], { fill: g.linear([0, -2.46], [0, -1.76], [[0, mix(look.glass, look.ground, 0.2)], [1, mix(look.glass, look.light, 0.35)]]), ...line });
  // hood, grille, lamps, bumper
  g.poly(through([[-0.56, -0.6], [-0.6, -1.36], [-0.42, -1.62], [0, -1.68], [0.42, -1.62], [0.6, -1.36], [0.56, -0.6]], 6), { fill: g.linear([-0.6, 0], [0.6, 0], [[0, shade(red, 0.26)], [0.5, shade(red, 0.02)], [1, dark]]), ...line });
  g.poly(through([[-0.34, -0.66], [-0.38, -1.2], [0, -1.42], [0.38, -1.2], [0.34, -0.66]], 6), { fill: shade(look.iron, -0.5), ...line }).line(range(7, (i) => [[-0.27 + i * 0.09, -0.7], [-0.27 + i * 0.09, -1.22 - 0.1 * Math.sin((i / 6) * Math.PI)]]), { stroke: look.silver, thick: 0.03, cap: "butt" });
  for (const s of [-1, 1]) {
    g.poly(through([[s * 0.6, -0.5], [s * 0.66, -0.92], [s * 0.9, -1.04], [s * 1.18, -0.86], [s * 1.24, -0.5]], 5), { fill: s < 0 ? shade(red, 0.12) : dark, ...line });
    g.circle([s * 0.84, -1.12], 0.17, { fill: mix(look.silver, look.light, on), ...line }).line([[s * 1.06, -1.7], [s * 1.34, -1.76]], { stroke: look.edge, thick: 0.05 }).rect(s * 1.34 - 0.07, -2.0, 0.14, 0.36, { fill: look.silver, ...line });
    if (on) g.glow([s * 0.84, -1.12], 0.95, look.light, 0.5 * on).glow([s * 0.84, -1.12], 0.3, look.ink, 0.8 * on);
  }
  g.rect(-1.2, -0.62, 2.4, 0.2, { fill: g.linear([0, -0.62], [0, -0.42], [[0, shade(look.silver, 0.2)], [1, shade(look.silver, -0.4)]]), ...line });
}
/** The same truck from its side, facing left, its front bumper at 0,0. Meters. */
export function truckSide(g, look) {
  const red = look.enamel, line = { stroke: look.edge, width: 1.2 };
  g.poly(through([[2.55, -0.8], [2.5, -3.05], [2.75, -3.34], [4.6, -3.42], [9, -3.42], [9, -0.8]], 6), { fill: g.linear([0, -3.4], [0, -0.8], [[0, shade(look.bone, 0.02)], [0.35, shade(look.bone, -0.16)], [1, shade(look.bone, -0.42)]]), ...line }).line(range(5, (i) => through([[3.5 + i * 1.1, -3.4], [3.46 + i * 1.1, -2.2], [3.5 + i * 1.1, -0.84]], 6)), { stroke: shade(look.bone, -0.55), width: 1, alpha: 0.7 });
  g.rect(0.3, -0.92, 9, 0.24, { fill: shade(look.iron, -0.4), ...line });
  g.poly(through([[0.06, -0.62], [0.05, -1.28], [0.2, -1.52], [0.92, -1.68], [1.02, -1.78], [1.22, -2.62], [1.42, -2.76], [2.3, -2.76], [2.44, -2.6], [2.46, -0.62]], 6), { fill: g.linear([0, -2.8], [0, -0.6], [[0, shade(red, 0.2)], [0.4, red], [1, shade(red, -0.4)]]), ...line });
  g.poly([[1.18, -1.8], [1.37, -2.52], [1.9, -2.52], [1.9, -1.8]], { fill: g.linear([1.2, -2.5], [1.9, -1.8], [[0, mix(look.glass, look.light, 0.4)], [1, mix(look.glass, look.ground, 0.4)]]), ...line });
  g.line([[1.08, -1.72], [1.1, -0.74], [1.98, -0.74], [1.98, -2.6]], { stroke: shade(red, -0.55), width: 1.1 }).line([[1.76, -1.5], [1.9, -1.5]], { stroke: look.silver, thick: 0.05 }).line([[[0.34, -1.3], [0.86, -1.36]], [[0.34, -1.16], [0.86, -1.2]], [[0.34, -1.02], [0.86, -1.04]]], { stroke: shade(red, -0.55), width: 1.1 });
  g.poly(through([[0.02, -0.56], [0.12, -0.98], [0.5, -1.16], [0.98, -1.0], [1.2, -0.56]], 6), { fill: shade(red, -0.14), ...line }).rect(-0.08, -0.64, 0.34, 0.2, { fill: look.silver, ...line });
  g.circle([0.12, -1.1], 0.17, { fill: look.light, ...line }).glow([0.06, -1.1], 1.2, look.light, 0.55);
  for (const x of [0.62, 5.1]) g.circle([x, -0.46], 0.46, { fill: shade(look.iron, -0.72), ...line }).circle([x, -0.46], 0.25, { fill: look.silver, ...line }).circle([x, -0.46], 0.08, { fill: look.iron, ...line });
}
/** Someone out walking, seen from the side, looking right. Meters. The eye is at [0, -1.6]. */
export function walker(g, look) {
  const line = { stroke: look.edge, width: 1.1 }, skin = mix(look.enamel, look.brass, 0.62), body = (p, fill) => g.poly(through(p, 7, true), { fill, ...line }), cloth = look.iron;
  // far leg and far arm, the pack, near leg
  body([[-0.2, -0.92], [-0.3, -0.52], [-0.46, -0.13], [-0.36, -0.08], [-0.2, -0.46], [-0.05, -0.86]], shade(cloth, -0.46)); body([[-0.5, -0.12], [-0.46, -0.02], [-0.33, 0], [-0.24, -0.04], [-0.35, -0.12]], shade(look.brass, -0.5));
  body([[-0.52, -1.36], [-0.56, -1.05], [-0.5, -0.9], [-0.27, -0.9], [-0.24, -1.4], [-0.38, -1.46]], look.enamel); g.line([[-0.52, -1.2], [-0.27, -1.2]], { stroke: shade(look.enamel, -0.5), width: 1.1 }).line([[-0.36, -1.26], [-0.36, -1.12]], { stroke: look.light, thick: 0.03 });
  g.with({ at: [-0.4, -1.52] }, () => { g.poly(through([[-0.17, -0.09], [0.13, -0.11], [0.17, 0], [0.13, 0.09], [-0.15, 0.09], [-0.2, 0]], 6, true), { fill: look.glass, ...line }).circle([-0.02, -0.01], 0.05, { stroke: look.edge, width: 1 }); });
  body([[-0.24, -0.94], [-0.12, -0.52], [-0.04, -0.1], [0.08, -0.1], [0.05, -0.54], [0.0, -0.92]], shade(cloth, -0.18)); body([[-0.07, -0.12], [-0.08, -0.01], [0.1, 0], [0.21, -0.01], [0.17, -0.07], [0.08, -0.12]], shade(look.brass, -0.3));
  // shirt, neck, head, hat, near arm
  body([[-0.27, -0.88], [-0.29, -1.2], [-0.24, -1.42], [-0.12, -1.47], [0.0, -1.4], [0.05, -1.18], [0.02, -0.88]], look.bone);
  g.line([[-0.05, -1.44], [-0.02, -1.2], [-0.16, -0.98]], { stroke: shade(look.enamel, -0.3), thick: 0.045 });
  body([[-0.19, -1.42], [-0.17, -1.55], [-0.06, -1.54], [-0.05, -1.42]], shade(skin, -0.16));
  body([[-0.2, -1.6], [-0.18, -1.74], [-0.02, -1.74], [0.0, -1.64], [0.045, -1.57], [0.005, -1.555], [-0.005, -1.49], [-0.09, -1.48], [-0.17, -1.53]], skin);
  body([[-0.36, -1.67], [-0.12, -1.7], [0.15, -1.65], [0.14, -1.625], [-0.1, -1.665], [-0.35, -1.64]], look.brass); body([[-0.22, -1.68], [-0.19, -1.8], [-0.1, -1.79], [-0.02, -1.8], [0.02, -1.67]], shade(look.brass, 0.12)); g.line([[-0.215, -1.695], [-0.09, -1.71], [0.012, -1.69]], { stroke: shade(look.enamel, -0.2), thick: 0.035 });
  body([[-0.2, -1.38], [-0.21, -1.16], [-0.08, -1.0], [0.08, -1.06], [0.07, -1.11], [-0.05, -1.1], [-0.1, -1.18], [-0.08, -1.38]], shade(look.bone, 0.14)); body([[0.07, -1.12], [0.15, -1.13], [0.15, -1.06], [0.07, -1.055]], skin);
}
