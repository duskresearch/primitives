// The songbird of this field in the air: two open wings around the bird that parts.mjs draws. Used by compound and logogram.
import { clamp, smooth, through } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { bird } from "./parts.mjs";

const FEATHERS = through([[16, 4], [6, -44], [-34, -112], [-82, -150], [-96, -128], [-84, -84], [-56, -34], [-26, 2]], 7, true);
function wing(g, look, [x, y], k, lift, flip, color) {
  g.with({ at: [x, y - 58 * k], scale: [flip ? -k : k, k * (Math.abs(lift) < 0.04 ? 0.04 : lift)] }, () => g.poly(FEATHERS, { fill: color, stroke: look.edge, width: 1.3 }).line([[[-4, -20], [-72, -128]], [[-10, -10], [-76, -96]], [[-16, -2], [-60, -52]]], { stroke: shade(color, -0.5), width: 1, alpha: 0.7 }));
}
/** flying(g, look, at, k, { air, beat, flip })  air: 0 perched, 1 in flight. beat: where the wings are in their stroke, in radians. */
export function flying(g, look, at, k, { air = 0, beat = 0, flip = false } = {}) {
  const open = smooth(clamp(air)), up = (b) => open * (0.42 + 0.62 * Math.sin(b)), c = look.leaf;
  if (open > 0.02) wing(g, look, [at[0] - (flip ? -5 : 5) * k, at[1] - 4 * k], k, up(beat), flip, shade(c, -0.36));
  bird(g, look, at, k, { awake: 1, flip, sing: 0 });
  if (open > 0.02) wing(g, look, [at[0] + (flip ? -4 : 4) * k, at[1] + 10 * k], k, up(beat + 0.35), flip, shade(c, -0.06));
}
