// The front of a gondola, moored to the pole. Drawn from the side, with its bow to the left; [0, 0] is the top of the stem, where the steel comb sits.
import { add, range, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { dusk } from "./parts.mjs";

const WATER = 172, LONG = 900;
const sheer = (x) => 24 - 26 * Math.exp(-(x - 8) / 48) + 0.02 * x, far = (x) => sheer(x) - 17 * (1 - Math.exp(-(x - 8) / 70));
const xs = range(60, (i) => 8 + (i / 59) ** 1.7 * LONG), STEM = through([[3, 12], [4, 34], [13, 72], [38, 114], [82, 150], [122, WATER]], 8);
// The comb: six teeth forward, one for each district of Venice, one back for the island of Giudecca, and the doge's hat on top.
const tooth = (i) => -41 + i * 9.8, FERRO = [
  ...through([[-1, -45], [-9, -51], [-25, -58]], 6), ...through([[-25, -58], [-29, -78], [-21, -100], [2, -116]], 8), ...through([[2, -116], [6, -96], [4, -74], [9, -46]], 8),
  [9, -17], [27, -17], [27, -11], [9, -11], [10, 24], [1, 24], ...range(6, (i) => 5 - i).flatMap((i) => [[0, tooth(i) + 6.2], [-18, tooth(i) + 6.2], [-18, tooth(i)], [0, tooth(i)]]),
];
export function prow(g, look, at) {
  const black = mix(look.edge, look.shadow, 0.14), near = xs.map((x) => [x, sheer(x)]), hull = [...near, [LONG + 8, WATER + 8], [220, WATER + 5], ...[...STEM].reverse()], S = look.steel;
  g.with({ at }, () => {
    // the hull in the water, broken up
    range(6, (i) => { const y = WATER + 10 + i * 9, x0 = 104 + i * 15 - (i % 2) * 12, w = 420; g.poly([...range(13, (k) => [x0 + (w * k) / 12, y - 3 * Math.sin((k / 12) * Math.PI) ** 0.6]), ...range(13, (k) => [x0 + w - (w * k) / 12, y + 3 * Math.sin((k / 12) * Math.PI) ** 0.6])], { fill: black, alpha: 0.42 - i * 0.06 }); });
    g.poly([...xs.map((x) => [x, far(x)]), ...[...near].reverse()], { fill: g.linear([0, -10], [0, 26], [[0, shade(look.wood, -0.36)], [1, dusk(look, look.wood, 0.8)]]), stroke: look.edge, width: 1.2 });
    g.poly(hull, { fill: g.linear([0, 0], [0, WATER], [[0, shade(black, 0.2)], [0.16, black], [0.62, shade(black, -0.3)], [1, mix(black, look.ground, 0.22)]]), stroke: look.edge, width: 1.5 });
    g.with({ clip: hull }, () => {
      for (const [d, k] of [[17, 0.26], [46, 0.13], [78, 0.1]]) g.line(xs.map((x) => [x, sheer(x) + d + 0.0009 * d * Math.min(x, 240)]), { stroke: shade(black, k + 0.12), thick: d === 17 ? 2.4 : 1.2, alpha: 0.8 });
      g.poly([...STEM.map((p) => add(p, [15, 0])), ...STEM.map((p) => add(p, [27, -6])).reverse()], { fill: shade(black, 0.5), alpha: 0.22 }); // light off the water
    });
    g.line(near, { stroke: look.edge, thick: 5 }).line(near, { stroke: look.ochre, thick: 3 }).line(near.map((p) => add(p, [0, -0.9])), { stroke: shade(look.ochre, 0.5), thick: 0.9 });
    // the steel runs down the stem and gets narrower
    const inner = STEM.map((p, i) => { const d = unit(sub(STEM[Math.min(STEM.length - 1, i + 1)], STEM[Math.max(0, i - 1)])); return add(p, [d[1], -d[0]], 5.6 * (1 - i / STEM.length) + 1); });
    g.poly([...STEM, ...inner.reverse()], { fill: g.linear([0, 0], [60, 130], [[0, shade(S, 0.5)], [1, shade(S, -0.35)]]), stroke: look.edge, width: 1.3 });
    g.with({ scale: 0.88 }, () => g.poly(FERRO, { fill: g.linear([-28, 0], [22, 0], [[0, shade(S, 0.85)], [0.45, shade(S, 0.35)], [0.7, S], [1, shade(S, -0.45)]]), stroke: look.edge, width: 1.5 })
      .line(through([[-22, -62], [-25, -79], [-18, -97], [-1, -110]], 8), { stroke: shade(S, 0.95), thick: 1.6 }).line(through([[-15, -60], [-17, -78], [-11, -92], [0, -101]], 8), { stroke: shade(S, -0.42), thick: 1, alpha: 0.8 })
      .line([[6.4, -44], [6.6, 21]], { stroke: shade(S, -0.45), thick: 2, alpha: 0.6 }));
  });
}
