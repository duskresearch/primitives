// The slips of paper that carry a question to a cabinet and a reply back.
import { polar, rad, range, turn as spin } from "../../engine/math.mjs";
import { add3, turned } from "../../engine/solid.mjs";
import { shade } from "../../engine/color.mjs";
import { facing } from "./parts.mjs";

const SANS = '"Libre Franklin", sans-serif', slab = (W, H, r, n = 6) => { const x = W / 2, y = H / 2; return [[x - r, y - r, 0], [r - x, y - r, 90], [r - x, r - y, 180], [x - r, r - y, 270]].flatMap(([a, b, d]) => range(n + 1, (i) => polar(r, rad(d + (90 * i) / n), [a, b]))); };
export const POINTER = [[-40, -6], [8, -6], [8, -20], [44, 0], [8, 20], [8, 6], [-40, 6], [-47, 0]];
/** note(w, look, { at, k, color, turn: 1 facing the reader, 0 edge on, ask: the name it asks for, or arrow: radians on the page and text, or number, depth, layer, shadow, rise: how much of it has come up out of whatever it stands in, 0 to 1 }) */
export function note(w, look, { at: whole, k = 1, color, turn = 1, ask, arrow, text, number, depth, layer = 0, shadow, rise = 1 }) {
  if (rise < 0.01) return w;
  const W = number ? 134 : 100, H = number ? 84 : 124, T = facing(w, [["y", 90 * (1 - turn)]]), at = add3(whole, turned([0, 1, 0], T), (rise - 1) * H * k), foot = (0.5 - rise) * H * k, n = turned([0, 0, 1], T), t = 9 * k, D = depth ?? w.depth(at), pale = color !== look.coral, shape = slab(W * k, H * k, 8 * k).map(([x, y]) => [x, Math.max(y, foot)]);
  if (shadow) { const u = turned([1, 0, 0], T), v = turned([0, 1, 0], T), c = add3(at, turned([12 * k, -16 * k, 0], facing(w))); w.paint(at, () => w.g.poly(shape.map(([x, y]) => w.p(add3(add3(c, u, x), v, y))), { fill: look.shadow, alpha: 0.34 }), { layer, nudge: 1 }); }
  w.extrude({ at: add3(at, n, -t / 2), turn: T, shape, h: t, smooth: true, color, side: shade(color, -0.12), gloss: 0.2, depth: D, layer });
  if (turn < 0.03) return w;
  const o = add3(at, n, t / 2), ink = pale ? look.edge : look.paper;
  return w.decal(o, turned([1, 0, 0], T), turned([0, -1, 0], T), (g) => g.with({ scale: k }, () => g.with({ clip: [[-W, -H], [W, -H], [W, -foot / k], [-W, -foot / k]] }, () => {
    g.poly(slab(W - 12, H - 12, 5), { stroke: shade(color, -0.24), thick: 1.2 });
    if (ask) g.type("?", [0, 22], 104, { fill: ink, base: "alphabetic" }).type(ask, [0, 44], 9.4, { fill: ink, font: SANS, weight: 600 });
    else if (number) g.type(number, [0, 8], 18.6, { fill: ink, font: SANS, weight: 650, base: "alphabetic" }).line([[-50, 20], [50, 20]], { stroke: ink, thick: 1, alpha: 0.5 }).circle([0, -31], 2.6, { fill: shade(color, -0.4) });
    else g.poly(POINTER.map((p) => spin([p[0] * 0.86, p[1] * 0.86], arrow)).map(([x, y]) => [x, y + 12]), { fill: look.brass, stroke: look.edge, width: 1 }).type(text, [0, -28], text.length > 4 ? 24 : 32, { fill: ink, base: "alphabetic" });
  })), { nudge: D - 0.2 - w.depth(o), layer });
}
