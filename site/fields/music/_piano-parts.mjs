import { TAU, clamp, range, ring, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast } from "./parts.mjs";
import { BUTTON, EDGE, HINGE, JACK, LEVER, POST, ROLL, TOE, WIRE } from "./_piano-action.mjs";

// The parts of the piano action, drawn. Every outline is in millimeters with y up, about the part's own pin.
const up = (pts) => pts.map(([x, y]) => [x, -y]);
/** Draw with the part's pin at the origin, turned by a (counterclockwise). */
const on = (g, [x, y], a, fn) => g.with({ at: [x, -y], rot: -a }, fn);
const round = (pts, n = 6) => through([...pts, pts[0]], n);
function wood(g, look, pts, color, o = {}) {
  const p = up(pts), ys = p.map((q) => q[1]), xs = p.map((q) => q[0]), a = Math.min(...ys), b = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs), side = o.side;
  cast(g, look, p, o.by ?? [5, 7], 0.3);
  g.poly(p, { fill: side ? g.linear([x0, 0], [x1, 0], [[0, shade(color, 0.34)], [0.5, color], [1, shade(color, -0.24)]]) : g.linear([0, a], [0, b], [[0, shade(color, 0.34)], [0.4, color], [1, shade(color, -0.24)]]), stroke: look.edge, width: 1.3 });
  if (o.grain) g.with({ clip: p }, () => g.line(range(o.grain, (i) => { const u = (i + 0.6) / o.grain; return range(26, (k) => side ? [x0 + (x1 - x0) * u + Math.sin(k * 0.5 + i * 2.1) * 0.35, a + ((b - a) * k) / 25] : [x0 + ((x1 - x0) * k) / 25, a + (b - a) * u + Math.sin(k * 0.55 + i * 2.1) * 0.45]); }), { stroke: shade(color, -0.42), width: 0.8, alpha: 0.36 }));
}
const brassPin = (g, look, r = 2.6) => g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, shade(look.brass, 0.7)], [0.5, look.brass], [1, shade(look.brass, -0.35)]], [-r * 0.35, -r * 0.4]), stroke: look.edge, width: 1.1 });
const rod = (g, look, a, b, thick, color = look.brass) => { const [p, q] = up([a, b]); g.line([p, q], { stroke: look.edge, thick: thick + 2 * g.px, cap: "butt" }).line([p, q], { stroke: color, thick, cap: "butt" }).line([[p[0] - thick * 0.2, p[1]], [q[0] - thick * 0.2, q[1]]], { stroke: shade(color, 0.6), thick: thick * 0.24, cap: "butt" }); };

/** The bed, the rails and the felts that never move. */
export function bed(g, look, x0, x1) {
  wood(g, look, [[x0, -44], [x1, -44], [x1, -76], [x0, -76]], look.rosewood, { grain: 5, by: [0, 8] });
  wood(g, look, [[-24, -17], [24, -17], [32, -44], [-32, -44]], look.spruce, { grain: 3 });
  wood(g, look, [[-212, -27], [-168, -27], [-164, -44], [-216, -44]], look.spruce, { grain: 2 });
  wood(g, look, [[258, -17], [304, -17], [308, -44], [254, -44]], look.spruce, { grain: 3 });
  const felt = (x, y, w, h, c) => g.rect(x - w / 2, -y, w, h, { r: 1.4, fill: g.linear([0, -y], [0, -y + h], [[0, shade(c, 0.2)], [1, shade(c, -0.25)]]), stroke: look.edge, width: 1.1 });
  rod(g, look, [-190, -27], [-190, -10], 4); felt(-190, -21.2, 26, 6, look.ivory); felt(0, -11.4, 26, 6, look.ivory); felt(281, -11, 42, 6, look.ivory);
}
/** The rails above, which carry the hammer's hinge and the button. */
export function rails(g, look) {
  wood(g, look, [[52, 142], [86, 142], [86, 104], [52, 104]], look.rosewood, { grain: 4 });
  wood(g, look, round([[84, 133], [92, 132], [101, 131], [103, 125], [100, 119], [92, 119], [84, 118]], 4), look.spruce, { by: [3, 5] });
  wood(g, look, [[84, 112], [100, 112], [100, 101], [84, 101]], look.spruce, { grain: 2, by: [3, 5] });
  const [x, y] = BUTTON; rod(g, look, [x - 6, y + 8], [x - 6, 101], 3);
  g.rect(x - 12, -y - 9, 12, 7.4, { r: 1, fill: g.linear([x - 12, 0], [x, 0], [[0, shade(look.amber, 0.4)], [0.5, look.amber], [1, shade(look.amber, -0.25)]]), stroke: look.edge, width: 1.2 }).rect(x - 12, -y - 1.8, 12, 1.8, { fill: look.ivory, stroke: look.edge, width: 0.9 });
}
export function key(g, look, a) {
  on(g, [0, 0], a, () => {
    wood(g, look, [[-215, 11], [300, 11], [300, -9], [296, -11], [-212, -11], [-215, -8]], look.spruce, { grain: 5, by: [6, 9] });
    g.poly(up([[-219, 14.4], [-66, 14.4], [-66, 11], [-215, 11], [-215, -4], [-219, -4]]), { fill: g.linear([0, -14.4], [0, 4], [[0, shade(look.ivory, 0.5)], [0.3, look.ivory], [1, shade(look.ivory, -0.14)]]), stroke: look.edge, width: 1.2 });
    g.rect(-6, -11, 12, 22, { fill: shade(look.spruce, -0.5), stroke: look.edge, width: 1 });
    // the screw that lifts the lever
    rod(g, look, [120, 11], [120, 20], 5); g.poly(up(through([[112.5, 18.5], [113, 22], [116, 24.6], [120, 25], [124, 24.6], [127, 22], [127.5, 18.5]], 4)), { fill: g.linear([112, 0], [128, 0], [[0, shade(look.brass, 0.1)], [0.3, shade(look.brass, 0.65)], [0.6, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 });
    // the back check: a leather face on a bent wire
    g.line(up(through([[246, 11], [246.6, 38], [243, 68]], 8)), { stroke: look.edge, thick: 3.4 + 2 * g.px }).line(up(through([[246, 11], [246.6, 38], [243, 68]], 8)), { stroke: look.brass, thick: 3.4 });
    wood(g, look, [[239, 87], [249, 85], [250, 64], [239, 64]], look.rosewood, { side: 1, grain: 3, by: [4, 6] });
    g.poly(up(through([[239, 88], [236.6, 82], [236.3, 74], [237, 66], [239, 63]], 5)), { fill: look.amber, stroke: look.edge, width: 1.1 });
  });
  rod(g, look, [0, -17], [0, 17], 4.6); g.ellipse([0, -17], 2.3, 1.2, { fill: shade(look.brass, 0.6), stroke: look.edge, width: 1 });
}
export function lever(g, look, a) {
  wood(g, look, [[208, 50], [240, 50], [240, 27], [208, 27]], look.spruce, { grain: 3, by: [3, 5] });
  on(g, LEVER, a, () => {
    wood(g, look, [...through([[7, 0], [5, 6], [-2, 8], [-40, 8], [-88, 11], [-106, 14], [-116, 11], [-119, 3], [-116, -4]], 5), [-108, -8], [-107, -13], [-85, -13], [-83, -7], ...through([[-60, -6], [-4, -7], [4, -5], [7, 0]], 5)], look.rosewood, { grain: 4, by: [4, 6] });
    g.rect(-107, 11, 22, 2.4, { fill: look.ivory, stroke: look.edge, width: 0.9 }); brassPin(g, look, 3);
  });
}
export function jack(g, look, at, a) {
  on(g, at, a, () => {
    const e = EDGE, body = [[e, POST], [e - 7.4, POST], ...through([[e - 7.6, POST - 6], [-6.4, 26], [-6.2, 10], [-9, 3.6], [TOE[0] - 1, TOE[1]], [-22, TOE[1]]], 5), [-22.6, -3.4], ...through([[-20, -5], [-8, -5.6], [2, -6.4], [6, -2], [5.6, 8], [3, 30], [e + 0.2, POST - 6]], 5)];
    wood(g, look, body, look.cobalt, { side: 1, by: [4, 6] }); brassPin(g, look, 2.8);
  });
}
export function hammer(g, look, a) {
  on(g, HINGE, a, () => {
    const c = [17, 9], head = [...through([[124, -8], [123, -18], [126, -27], [133, -27.5], [138, -22], [138.6, -10], [137, 6], [135.5, 30]], 5), [124.5, 30]];
    g.poly(up([[11, -1], [23, -1], [21.4, -6], [12.6, -6]]), { fill: look.spruce, stroke: look.edge, width: 1 });
    wood(g, look, [[0, 4.6], [20, 4], [124, 2.6], [124, -2.6], [20, -4], [0, -4.6], [-4.6, -2], [-4.6, 2]], look.spruce, { grain: 2, by: [6, 9] });
    g.circle(c, ROLL, { fill: g.radial(c, ROLL, [[0, shade(look.amber, 0.35)], [0.6, shade(look.amber, -0.2)], [1, shade(look.amber, -0.5)]], [c[0] - 1.5, c[1] - 1.8]), stroke: look.edge, width: 1.2 }).circle(c, 1.7, { fill: look.ivory, stroke: look.edge, width: 0.8 });
    const felt = round([[130, 58.1], [134.6, 55.6], [139.6, 46], [142, 34], [140.6, 24], [135.8, 19.4], [130, 24], [124.2, 19.4], [119.4, 24], [118, 34], [120.4, 46], [125.4, 55.6]], 6);
    cast(g, look, up([...felt]), [6, 9], 0.3);
    wood(g, look, head, look.rosewood, { side: 1, grain: 3, by: [6, 9] });
    g.poly(up(felt), { fill: g.linear([118, 0], [142, 0], [[0, shade(look.ivory, 0.45)], [0.5, look.ivory], [1, shade(look.ivory, -0.24)]]), stroke: look.edge, width: 1.3 });
    g.line([[[121.4, -28], [124, -42], [130, -50], [136, -42], [138.6, -28]], [[123.6, -26], [126, -36], [130, -42], [134, -36], [136.4, -26]]].map((l) => through(l, 6)), { stroke: shade(look.ivory, -0.34), width: 0.9, alpha: 0.75 });
    g.poly(up([[125.6, 24], [134.4, 24], [130, 38]]), { fill: look.rosewood, stroke: look.edge, width: 1 }); brassPin(g, look, 2.8);
  });
}
export function damper(g, look, lift) {
  const y = lift; rod(g, look, [290, 24 + y], [290, WIRE + 12 + y], 2.4, mix(look.ebony, look.ground, 0.45));
  wood(g, look, [[279, 25 + y], [301, 25 + y], [301, 17.2 + y], [279, 17.2 + y]], look.rosewood, { by: [3, 5] });
  g.poly(up([[276, WIRE + 9 + y], [304, WIRE + 9 + y], [299, WIRE + 1.6 + y], [281, WIRE + 1.6 + y]]), { fill: g.linear([0, -WIRE - 9 - y], [0, -WIRE - y], [[0, look.ivory], [1, shade(look.ivory, -0.2)]]), stroke: look.edge, width: 1.2 });
  wood(g, look, [[274, WIRE + 27 + y], [306, WIRE + 27 + y], [306, WIRE + 9 + y], [274, WIRE + 9 + y]], look.ebony, { by: [4, 6] });
}
