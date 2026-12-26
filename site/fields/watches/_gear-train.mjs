// The pieces of the gear train that come and go: the lid of the drum, the first wheel on its rod, and the drum it would take to do it all in one step.
import { TAU, clamp, lerp, mesh, mod, part, polar, rad, range, smooth, smoother } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bar, barrel, circle, crossings, dial, hands, jewel, onPlane, postAngle, rounded, slab, watchCase, wheel } from "./parts.mjs";

export const GROW = 60; // one pair of wheels would need 60 times the teeth: 4,800
/** How far off the page something still is, 1 to 0, as its number p goes from 0 to 1. It has come to rest by the time 1 - p is `from`, and starts at `to`. */
export const away = (p, from, to) => smoother(part(1 - p, from, to));

const WIND = 0.72, LID = [circle(113, 120)], SQUARE = [rounded([[-10, -10], [10, -10], [10, 10], [-10, 10]], 2)];
/** The drum. An open one shows its spring. The lid slides in from `from`, then sinks over the square post until it closes. */
export function drum(w, K, { angle, lid, from }) {
  if (lid > 0.9995) return barrel(w, K, { at: [0, 0, 0], angle, lid: 1, wind: WIND });
  barrel(w, K, { at: [0, 0, 0], angle, lid: 0, wind: WIND, post: 0 });
  const off = 1 - lid, lift = 46 * smooth(part(off, 0, 0.3)), d = smoother(part(off, 0.16, 0.85)), z = 36 + lift, foot = d < 0.05 && z + 4 > 37 ? Math.min(z + 4, 64) : 37;
  if (foot < 63.9) slab(w, K, SQUARE, { at: [0, 0, foot], h: 64 - foot, color: K.steel, angle: postAngle(WIND, angle), layer: foot > 37 ? z + 4.6 : 40.6 });
  if (d < 0.999) slab(w, K, LID, { at: [from[0] * d, from[1] * d, z], h: 4, angle, grooves: [104, 100, 38, 30], cast: lift, layer: z + 4.3 });
}

/** The wide wheel and its rod, without the small gear on top. sink: how far below its place it still is. */
export function lower(w, K, { at: [x, y], top, z, sink, part: t, angle }) {
  z -= sink; const r = clamp(t.lm * t.leaves * 0.17, 2.4, 5);
  jewel(w, K, { at: [x, y, z - 26] }); bar(w, K, [x, y, z - 22], [x, y, z], r * 0.62, { layer: z - 20 }); wheel(w, K, { at: [x, y, z], teeth: t.teeth, m: t.m, angle });
  bar(w, K, [x, y, z + 7], [x, y, z + 13], r * 2, { layer: z + 7.2 }); bar(w, K, [x, y, z + 13], [x, y, top - sink], r, { layer: z + 7.4 });
}

const N = 80 * GROW, R = N * 1.5, TOOTH = [[-1.35, 0.3], [-0.1, 0.265], [0.45, 0.225], [0.85, 0.14], [1.1, 0.04]], FEW = 40, STEP = TAU / N; // the same teeth as on the small drum, three units to a tooth
const NEAR = [[...range(FEW * 2 + 1, (i) => [...TOOTH.map(([d, q]) => polar(R + d * 3, (i - FEW - q) * STEP)), ...[...TOOTH].reverse().map(([d, q]) => polar(R + d * 3, (i - FEW + q) * STEP))]).flat(), polar(R - 40, FEW * STEP), polar(R - 40, -FEW * STEP)]];
const RIM = [circle(R - 4, 480), ...crossings(6, R * 0.13, R * 0.88, R * 0.062), circle(R * 0.022, 40)], SPOKE = rad(-9);
/** The wheel you would need to do it in one step, on the other side of the small gear. 72 cm across, with a cup of coffee on one spoke. out: how far it still is from the small gear. k: the scale of the space. */
export function giant(w, K, { C, dir, angle, out, k }) {
  const { g } = w, o = polar(15 + R + out, dir, C), face = dir + Math.PI, z = -110, h = 122, turn = face + mod(mesh(angle, 10, N, dir) - face + STEP / 2, STEP) - STEP / 2, end = FEW * STEP;
  slab(w, K, NEAR, { at: [...o, z], h, angle: turn, shine: 0, light: false, width: clamp(k * 3, 0.1, 1.1) });
  slab(w, K, RIM, { at: [...o, z], h, angle: SPOKE, cast: 260, grooves: [R * 0.965, R * 0.905, R * 0.09], layer: z + h + 0.1 });
  w.paint([...o, z + h], () => onPlane(w, [...o, z + h], () => g.arc([0, 0], R - 0.6, face + end, face - end + TAU, { stroke: K.brass, thick: 8.4, dash: [STEP * R * 0.5, STEP * R * 0.5], cap: "butt" })), { layer: z + h + 0.2 });
  // a cup 8 cm wide on its saucer, a hand's width from the hub
  const at = polar(R * 0.52, SPOKE + (2 / 6) * TAU, o), top = z + h, put = (r0, up, high, color, shine, layer) => slab(w, K, [circle(r0, 96)], { at: [...at, top + up], h: high, color, shine, cast: up ? 0 : 160, layer: top + layer });
  put(760, 0, 40, shade(K.enamel, -0.14), 0.2, 1); put(1460, 40, 60, K.enamel, 0.24, 2); put(860, 101, 4, shade(K.enamel, -0.16), 0.2, 3);
  const ear = polar(1, dir - rad(32)), q = (d, up) => [at[0] + ear[0] * d, at[1] + ear[1] * d, top + up], loop = range(25, (i) => { const a = lerp(-1.75, 1.75, i / 24); return q(700 + 480 * Math.cos(a), 640 + 300 * Math.sin(a)); });
  w.paint(q(900, 600), () => { const p = loop.map(w.p); g.line(p, { stroke: K.edge, thick: 148 * k + 2.4 * g.px, cap: "butt" }).line(p, { stroke: shade(K.enamel, -0.16), thick: 148 * k, cap: "butt" }).line(p.map(([x, y]) => [x - 26 * k, y - 30 * k]), { stroke: shade(K.enamel, 0.3), thick: 44 * k, cap: "butt", alpha: 0.8 }); }, { layer: top + 4 });
  w.lathe({ at: [...at, top + 105], profile: [[430, 0], [480, 50], [640, 230], [745, 480], [790, 760], [800, 960]], open: true, color: K.enamel, inside: shade(K.enamel, -0.12), n: 72, gloss: 0.4, layer: top + 5 });
  const cup = [...at, top + 105];
  w.paint(cup, () => {
    const lip = range(97, (i) => w.p([...polar(800, (i / 96) * TAU, at), top + 1065])), drink = range(97, (i) => w.p([...polar(772, (i / 96) * TAU, at), top + 1065 - 190])), c = mix(K.leather, K.edge, 0.55), m = w.p([...at, top + 875]);
    g.with({ clip: lip }, () => g.poly(drink, { fill: g.radial(m, 800 * k, [[0, shade(c, 0.12)], [0.8, c], [1, shade(K.leather, 0.1)]]), stroke: K.edge, width: 0.8 }));
    g.line(lip, { stroke: shade(K.enamel, 0.5), width: 2.2 }).line(lip, { stroke: K.edge, width: 0.7, alpha: 0.6 });
  }, { layer: top + 6 });
}
/** The watch that the small drum comes from, lying beside it. */
export function wrist(w, K, [x, y, z]) {
  watchCase(w, K, { at: [x, y, z] }); dial(w, K, { at: [x, y, z + 108], r: 264 }); hands(w, K, { at: [x, y, z + 113], r: 264, hour: 10.15 / 12, minute: 0.15 });
}
