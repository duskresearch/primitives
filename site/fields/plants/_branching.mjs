// What Branching and the field page share, and the parts of Branching that would crowd its own file.
import { clamp, hash, lerp, polar, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { flow, holdLeaf } from "./parts.mjs";

/** A sunflower's first leaves stand in opposite pairs, each pair crosswise to the one below. Only the later ones follow one by one, by the golden turn.
 *  Changes the lowest leaves of a shoot from plantAt accordingly. first: the angle of leaf 0. */
export function pairs(Q, first, many = 2) {
  for (let i = 0; i < many * 2; i += 2) { const a = Q.nodes[i]; if (!a) break; a.az = first + (i / 2) * (Math.PI / 2); Q.nodes[i + 1] = { ...a, i: i + 1, az: a.az + Math.PI }; }
  return Q;
}
/** Sugar, from the middle of every leaf. A leaf whose own bud is growing feeds that. The others feed the tip, until the tip is cut off. cut: 0 to 1, how far that has gone. */
export function sugar(w, g, look, Q, { t, k, cut = 0 }) {
  for (const n of Q.nodes) {
    if (n.L < 260) continue; const h = holdLeaf(w, n), side = Math.sign(h.out[0]) || 1, way = [...[0.56, 0.42, 0.28, 0.14].map((u) => h.map.m3(u, 0)), ...[...h.stalk3].reverse()], o = { space: w, t: t + n.i * 0.31, speed: 380, gap: 230, size: 14, color: look.petal, taper: 0.1 };
    const own = n.shoot ? n.shoot.path : [[n.at[0] + h.out[0] * n.r * 1.1, n.at[1] + h.out[1] * n.r * 1.1, n.at[2] + n.r * 1.6]], up = Q.path.flatMap((p, i) => (Q.ss[i] > n.s ? [[p[0] + side * Q.radii[i] * 0.52, p[1], p[2]]] : []));
    if (n.busy) flow(g, look, [...way, ...own], { ...o, alpha: k }); else { if (cut < 0.99 && up.length > 1) flow(g, look, [...way, ...up], { ...o, alpha: k * (1 - cut) }); if (cut > 0.01) flow(g, look, [...way, ...own], { ...o, alpha: k * cut }); }
  }
}
/** Garden snips, pointing left, with their screw at `at`. open: how far each half is turned, in radians. */
export function snips(g, look, at, open) {
  const steel = mix(look.water, look.root, 0.6), grip = mix(look.soil, look.coral, 0.34), half = (d) => {
    const Y = (p) => p.map(([x, y]) => [x, y * d]);
    g.with({ rot: d * open }, () => {
      const ring = (k) => range(40, (i) => { const a = (i / 40) * TAU; return [560 + Math.cos(a) * 250 * k + (1 - k) * 10, (138 + Math.sin(a) * 118 * (k > 0.9 ? 1 : k * 0.86) + Math.cos(a) * 34) * d]; });
      g.poly(Y([[-30, -30], [70, -34], [210, 40], [350, 62], [330, 130], [180, 104], [40, 40], [-20, 30]]), { fill: shade(steel, -0.3), stroke: look.edge, width: 1.3 });
      g.poly([ring(1), ring(0.74)], { fill: grip, stroke: look.edge, width: 1.4, rule: "evenodd" });
      g.line(range(16, (i) => { const a = Math.PI * (1.08 + (i / 15) * 0.72); return [560 + Math.cos(a) * 222, 138 * d + Math.sin(a) * 104 + Math.cos(a) * 34 * d]; }), { stroke: shade(grip, 0.45), width: 2.4, alpha: 0.6, cap: "round" });
      const blade = Y([[60, -18], [20, -50], [-120, -84], [-300, -82], [-480, -46], [-610, 0], [-420, 7], [-150, 10], [40, 30]]);
      g.poly(blade, { fill: g.linear([0, -84 * d], [0, 20 * d], d > 0 ? [[0, shade(steel, 0.28)], [0.55, steel], [1, shade(steel, -0.18)]] : [[0, shade(steel, -0.38)], [0.6, shade(steel, -0.2)], [1, steel]]), stroke: look.edge, width: 1.4 });
      g.line(Y([[-600, -2], [-420, -13], [-150, -14], [0, -8]]), { stroke: shade(steel, 0.6), width: 1.6, alpha: 0.9 });
    });
  };
  g.with({ at, rot: 0.05 }, () => { half(-1); half(1); g.circle([0, 0], 27, { fill: shade(steel, -0.12), stroke: look.edge, width: 1.3 }).circle([-3, -4], 18, { fill: shade(steel, 0.25) }).line([polar(17, 0.7), polar(17, 0.7 + Math.PI)], { stroke: look.edge, width: 2.4 }); });
}
