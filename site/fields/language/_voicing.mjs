// One slice of the throat, seen from above. It slides out of the neck like a drawer and tips up until we look down on it.
import { P, add, clamp, lerp, phase, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

/** Half the gap between the two small cartilages at the back that draw the folds together, in hundredths of the slice. */
export const apart = (rest) => 0.5 + 40 * Math.max(0, rest - 0.07);
/** Where the slice is while it comes out. cut: 0 still in the neck, 1 facing us at `to`. */
export function slide(cut, to, r) {
  const a = phase(cut, 0.08, 0.6), b = phase(cut, 0.34, 1), k = r / 100;
  return { at: P(P([-150, 178], [70, 178], a), to, b), k: lerp(lerp(0.3 * k, 0.55 * k, a), k, b), sq: lerp(0.07, 1, b), rot: (Math.PI / 2) * (1 - b) };
}
const N = 20, RING = through([[0, -112], [58, -84], [92, -30], [94, 36], [62, 88], [0, 100], [-62, 88], [-94, 36], [-92, -30], [-58, -84]], N, true);
const WALL = through([[0, -86], [44, -58], [66, -10], [62, 40], [34, 72], [0, 78], [-34, 72], [-62, 40], [-66, -10], [-44, -58]], N, true);
const SHIELD = through([[0, -106], [52, -78], [82, -30], [86, 24], [78, 26], [72, -26], [44, -68], [0, -92], [-44, -68], [-72, -26], [-78, 26], [-86, 24], [-82, -30], [-52, -78]], N, true);
const cartilage = (g, look, p) => { g.poly(p, { fill: shade(look.bone, -0.17) }); g.with({ clip: p }, () => g.poly(p.map((q) => add(q, [-3, -3.4])), { fill: look.bone })); g.poly(p, { stroke: look.edge, width: 1.4 }); };

/** rest: how far apart the folds are held. lens: how far the breath has blown them open, 0 to 9. flow: 0 to 1, how much breath comes up between them. */
export function larynx(g, look, { at, k, sq, rot }, { rest, lens, flow }) {
  const E = look.edge, ga = apart(rest), lay = (d, draw) => g.with({ at: add(at, d), scale: [k, k * sq] }, () => g.with({ rot }, draw));
  lay([9 * k, 11 * k], () => g.poly(RING, { fill: look.shadow, alpha: 0.28 }));
  const deep = 17 * k * Math.sqrt(Math.max(0, 1 - sq * sq)); if (deep > 0.4) for (let i = 8; i > 0; i--) lay([0, (deep * i) / 8], () => g.poly(RING, { fill: shade(look.skin, -0.34), ...(i === 8 ? { stroke: E, width: 1.5 } : {}) }));
  lay([0, 0], () => {
    g.poly(RING, { fill: g.linear([-80, -110], [80, 100], [[0, shade(look.skin, 0.16)], [0.5, look.skin], [1, shade(look.skin, -0.2)]]), stroke: E, width: 1.7 }).poly(WALL, { fill: look.hollow, stroke: E, width: 1.3 });
    const e = (u) => Math.max(0.4, ga * u + lens * Math.sin(Math.PI * clamp(u * 1.04)) ** 0.85), y = (u) => lerp(-85, 47, u), side = (sx, f) => range(37, (i) => [sx * (e(i / 36) + f(i / 36)), y(i / 36)]);
    g.with({ clip: WALL }, () => {
      // the breath coming up from below
      const f = clamp(flow), low = range(13, (i) => [ga * 0.86 * Math.cos((Math.PI * i) / 12), 50 + 24 * Math.sin((Math.PI * i) / 12)]), up = (sx) => range(31, (i) => { const u = lerp(0.05, 1, i / 30); return [sx * e(u) * 0.86 * smooth(clamp(f * 3)) * smooth(clamp((u - 0.05) * 5)), y(u)]; });
      if (f > 0.01) g.poly([...up(1), ...low, ...up(-1).reverse()], { fill: g.radial([0, 14], 74, [[0, shade(look.breath, 0.12)], [0.55, look.breath], [1, shade(look.breath, -0.42)]]) });
      for (const sx of [-1, 1]) {
        const band = (u) => 2 + 9.5 * smooth(clamp(u * 2)), roof = (u) => 13 - ga * 0.12 * u + 9 * Math.sin(Math.PI * u), out = [[sx * (30 + ga), 62], [sx * 80, 56], [sx * 88, -20], [sx * 52, -86], [0, -88]];
        g.poly([...side(sx, () => 0), ...out], { fill: shade(look.tongue, -0.3) });
        g.poly([...side(sx, () => 0), ...side(sx, band).reverse()], { fill: g.linear([-30, 0], [30, 0], [[0, shade(look.bone, 0.3)], [0.6, look.bone], [1, shade(look.bone, -0.12)]]), stroke: E, width: 1.2 });
        g.line(side(sx, (u) => band(u) * 0.42).slice(12, 25), { stroke: shade(look.bone, 0.8), width: 2.4, alpha: 0.9, cap: "round" });
        // the thicker folds above them, which stay out of the way
        g.poly([...side(sx, roof), ...out], { fill: g.linear([-60, -80], [50, 60], [[0, shade(look.tongue, 0.2)], [0.5, look.tongue], [1, shade(look.tongue, -0.24)]]), stroke: E, width: 1.3 });
        g.line(side(sx, (u) => roof(u) + 5).slice(9, 24), { stroke: shade(look.tongue, 0.5), width: 2.6, alpha: 0.55, cap: "round" });
      }
    });
    for (const sx of [-1, 1]) cartilage(g, look, through([[sx * ga, 45], [sx * (12 + ga), 40], [sx * (25 + ga), 55], [sx * (16 + ga), 71], [sx * (2.5 + ga), 66]], N, true));
    cartilage(g, look, SHIELD);
  });
}
