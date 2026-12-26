// A four-engined bomber seen from straight above, nose up the page, painted like a wooden model.
// About 20 units to the meter, with the proportions of a 1940s heavy bomber: 632 wide, 450 long. The middle of the body is x = 0.
import { TAU, arc, clamp, hash, lerp, range, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

const lead = (x) => -88 + 0.23 * (Math.abs(x) - 20), trail = (x) => 34 - 0.079 * (Math.abs(x) - 23); // front and back edges of the wing
export const ENGINES = [-176, -92, 92, 176];
const top = (x) => lead(x) - 45, both = (pts) => [...pts, ...[...pts].reverse().map(([x, y]) => [-x, y])];
const pod = (x, w = 16) => { const y = top(x); return [[x - w, y + 60], [x - w, y + 8], [x - w * 0.9, y + 3], [x - w * 0.72, y], [x + w * 0.72, y], [x + w * 0.9, y + 3], [x + w, y + 8], [x + w, y + 60], ...through([[x + w, y + 60], [x + w * 0.84, y + 70], [x + w * 0.46, y + 80], [x, y + 84], [x - w * 0.46, y + 80], [x - w * 0.84, y + 70], [x - w, y + 60]], 5)]; };
const wing = [[21, lead(20) - 5], [30, lead(30) + 0.5], [292, lead(292)], ...through([[292, lead(292)], [306, -20], [314, -9], [314, 3], [304, 10], [288, trail(288)]], 5), [34, trail(34)], [21, trail(21) + 7]];
const tail = [[7, 150], ...through([[88, 178], [100, 183], [106, 191], [102, 199], [90, 202]], 5), [9, 209]];
const hull = [...through([[0, -218], [9, -214.5], [16, -204], [20.5, -188], [22.6, -168], [23, -140], [23, -20], [22.4, 40], [19, 95], [14, 150], [10, 200], [8, 222], [5, 231], [0, 233]], 6)];
/** The plane's whole edge, as one closed line. */
export const EDGE = both([...hull.filter((p) => p[1] < lead(20) - 6), wing[0], wing[1],
  ...[92, 176].flatMap((x) => [[x - 16, lead(x - 16)], [x - 16, top(x) + 8], [x - 11, top(x)], [x + 11, top(x)], [x + 16, top(x) + 8], [x + 16, lead(x + 16)]]), ...wing.slice(2),
  ...hull.filter((p) => p[1] > 46 && p[1] < 146), ...tail, ...hull.filter((p) => p[1] > 211)]);
const EX = Float64Array.from(EDGE, (p) => p[0]), EY = Float64Array.from(EDGE, (p) => p[1]);
const inside = (x, y) => { let c = false; for (let i = 0, j = EX.length - 1; i < EX.length; j = i++) if (EY[i] > y !== EY[j] > y && x < ((EX[j] - EX[i]) * (y - EY[i])) / (EY[j] - EY[i]) + EX[i]) c = !c; return c; };
/** True where a round of radius r fits on the plane. */
export const onPlane = ([x, y], r = 5) => inside(x, y) && inside(x - r, y) && inside(x + r, y) && inside(x, y - r) && inside(x, y + r);
/** The parts a plane cannot lose: an engine or the cockpit. */
export const vital = ([x, y]) => (Math.abs(x) < 24 && y < -124) || ENGINES.some((e) => Math.abs(x - e) < 20 && y < top(e) + 86);

/** A plane too small for detail. o: { gone: an empty dashed place, parts: with its engines dashed in too } */
export function mini(g, look, o = {}) {
  const q = 632 / g.px;
  if (o.gone && o.parts) g.poly(ENGINES.map((x) => pod(x)), { fill: look.cream, alpha: 0.5 }).poly(ENGINES.map((x) => pod(x)), { stroke: look.edge, width: 1.1, dash: [2, 4], alpha: 0.6 }).line([[-23, -124], [23, -124]], { stroke: look.edge, width: 1.1, dash: [2, 4], alpha: 0.6 });
  if (o.gone) return g.poly(EDGE, { fill: look.cream, alpha: 0.28 }).poly(EDGE, { stroke: look.edge, width: clamp(q / 60, 0.7, 1.6), dash: q > 200 ? [5, 5] : q > 36 ? [3, 2.6] : undefined, alpha: q > 36 ? 0.8 : 0.4 });
  g.with({ at: [12, 22] }, () => g.poly(EDGE, { fill: look.shadow, alpha: 0.24 }));
  g.poly(EDGE, { fill: look.cream, stroke: look.edge, width: clamp(q / 70, 0.6, 1.3) });
  if (q > 24) g.poly(ENGINES.map((x) => [[x - 16, top(x)], [x + 16, top(x)], [x + 16, top(x) + 26], [x - 16, top(x) + 26]]), { fill: look.ochre }).poly([[-13, -172], [13, -172], [15, -146], [-15, -146]], { fill: shade(look.glass, -0.3) }).line([[0, 130], [0, 226]], { stroke: shade(look.cream, -0.4), thick: 8 });
  return g;
}

/** The plane in full. o: { shade: 0-1 for its shadow, spin: turns of the propellers } */
export function bomber(g, look, o = {}) {
  const C = look.cream, E = look.edge, dim = shade(C, -0.16), fine = { stroke: shade(C, -0.42), width: 0.8, alpha: 0.75 }, pen = { stroke: E, width: 1.2 }, near = g.px < 0.62, seams = (l, a = {}) => g.line(l, { ...fine, ...a });
  for (const [d, a] of [[[20, 34], 0.1], [[15, 26], 0.13]]) g.with({ at: d }, () => g.poly(EDGE, { fill: look.shadow, alpha: a * (o.shade ?? 1) }));
  for (const k of [-1, 1]) g.with({ scale: [k, 1] }, () => {
    const lit = k < 0 ? 0.35 : 0;
    // tail
    g.poly([...tail, [0, 209], [0, 150]], { fill: g.linear([0, 150], [0, 208], [[0, shade(C, lit)], [0.6, C], [1, dim]]), ...pen });
    seams([[[12, 192], [98, 188]], [[52, 190], [52, 205]]]);
    // wing: brighter along the front edge, where it curves up to the light
    g.poly([...wing, [0, 44], [0, -92]], { fill: g.linear([60, -84], [48, 40], [[0, shade(C, -0.05)], [0.1, shade(C, 0.6)], [0.42, C], [1, shade(C, k < 0 ? -0.12 : -0.2)]]), ...pen });
    const at = (x, t) => [x, lerp(lead(x), trail(x), t)];
    seams([[at(24, 0.24), at(300, 0.24)], [at(24, 0.58), at(296, 0.58)], [at(206, 0.77), at(292, 0.74)], [at(206, 0.77), at(206, 1)], [at(26, 0.8), at(196, 0.8)], [at(196, 0.8), at(196, 1)], [at(250, 0.755), at(250, 1)]]);
    seams([48, 70, 118, 134, 154, 200, 224, 248, 272].map((x) => [at(x, 0.03), at(x, x > 204 ? 0.74 : 0.79)]), { alpha: 0.38 });
    if (near) { g.line([0.27, 0.55, 0.61].map((t) => range(66, (i) => at(30 + i * 4, t))).flat().map((p) => [p, [p[0] + 0.01, p[1]]]), { stroke: shade(C, -0.45), thick: 1, alpha: 0.7 }); for (const [x, t] of [[56, 0.4], [142, 0.42], [214, 0.42]]) g.circle(at(x, t), 3.4, { fill: shade(C, -0.08), stroke: shade(C, -0.5), width: 0.8 }).line([[x - 1.8, at(x, t)[1]], [x + 1.8, at(x, t)[1]]], { stroke: shade(C, -0.55), width: 0.8 }); }
    g.circle([307, -8], 2.6, { fill: look.brass, stroke: E, width: 0.8 });
  });
  for (const x of ENGINES) engine(g, look, x, near, o.spin ?? 0);
  // body
  const body = both(hull), round = [[0, shade(C, -0.1)], [0.2, shade(C, 0.6)], [0.48, C], [0.78, shade(C, -0.14)], [1, shade(C, -0.32)]];
  g.with({ clip: [[-60, -240], [60, -240], [60, 240], [-60, 240]] }, () => g.poly(body.map(([x, y]) => [x + 5, y + 4]), { fill: look.shadow, alpha: 0.2 }));
  g.poly(body, { fill: g.linear([-23, 0], [23, 0], round), ...pen });
  const bow = (y, w, b = 3) => range(9, (i) => { const u = i / 4 - 1; return [u * w, y - b * (1 - u * u)]; });
  seams([bow(-186, 20.8), bow(-128, 23), bow(-92, 23), bow(-52, 23), bow(-4, 23), bow(44, 22.3), bow(92, 19.2), bow(136, 15.3), bow(176, 12)]);
  if (near) g.line([-131, -95, -49, 47, 95].flatMap((y) => range(12, (i) => { const u = i / 5.5 - 1; return [[u * 21, y - 3 * (1 - u * u)], [u * 21 + 0.01, y - 3 * (1 - u * u)]]; })), { stroke: shade(C, -0.45), thick: 1, alpha: 0.7 });
  // glass: nose, windshield, turret, roof window, tail gunner
  const G = look.glass, pane = (s, a, b) => g.poly(s, { fill: g.linear(a, b, [[0, shade(G, 0.5)], [0.35, G], [1, shade(G, -0.4)]]), stroke: E, width: 1.1 });
  const nose = body.filter((p) => p[1] < -196); pane([...nose.filter((p) => p[0] >= 0), ...nose.filter((p) => p[0] < 0)], [-14, -214], [16, -198]);
  g.line([[[-7, -197], [-4, -216]], [[7, -197], [4, -216]], bow(-206, 14, 2)], { stroke: E, width: 0.9 });
  pane([[-9, -178], [9, -178], [15.5, -166], [17, -150], [-17, -150], [-15.5, -166]], [-14, -178], [14, -150]);
  g.poly([[-11, -163], [11, -163], [12.5, -146], [-12.5, -146]], { fill: g.linear([-12, 0], [12, 0], round), stroke: E, width: 1 }); g.line([[[0, -178], [0, -163]], [[-9, -178], [-11, -163]], [[9, -178], [11, -163]]], { stroke: E, width: 0.9 });
  for (const x of [-3.2, 3.2]) g.line([[x, -112], [x, -86]], { stroke: E, thick: 2.6 }).line([[x, -112], [x, -86]], { stroke: look.iron, thick: 1.5 });
  g.circle([0, -112], 11, { fill: shade(look.iron, -0.1), stroke: E, width: 1.1 }); g.circle([0, -112], 8.6, { fill: g.radial([0, -112], 9, [[0, shade(G, 0.6)], [0.5, G], [1, shade(G, -0.45)]], [-3, -116]), stroke: E, width: 0.9 }).line([[[-8.4, -112], [8.4, -112]], [[0, -120.4], [0, -103.6]]], { stroke: E, width: 0.8 });
  pane([[-7, -34], [7, -34], [7, -12], [-7, -12]], [-7, -34], [7, -12]); g.line([[-7, -23], [7, -23]], { stroke: E, width: 0.9 });
  pane([[-6.5, 219], [6.5, 219], [5, 230], [0, 233], [-5, 230]], [-6, 219], [6, 232]);
  // the fin stands straight up, so from above it is an edge and a long shadow
  g.poly([[2, 118], [6, 128], [30, 196], [28, 210], [4, 214]], { fill: look.shadow, alpha: 0.17 });
  g.poly([[0, 108], [2.6, 134], [4.2, 172], [3.4, 206], [0, 216], [-3.4, 206], [-4.2, 172], [-2.6, 134]], { fill: g.linear([-4, 0], [4, 0], [[0, shade(C, 0.5)], [0.5, shade(C, 0.1)], [1, shade(C, -0.35)]]), stroke: E, width: 1 }).line([[0, 116], [0, 212]], { stroke: shade(C, 0.7), width: 1 });
  return g;
}

/** One engine: a round cowl with an ochre lip, its flaps, the exhaust, and the propeller seen from above as a thin blade. */
function engine(g, look, x, near, spin) {
  const C = look.cream, E = look.edge, y = top(x), shape = pod(x);
  g.poly(shape.map(([a, b]) => [a + 5, b + 5]), { fill: look.shadow, alpha: 0.2 });
  g.poly([[x - 12, y + 80], [x - 6, y + 74], [x + 6, y + 74], [x + 12, y + 80], [x + 9, trail(x) - 3], [x - 9, trail(x) - 3]], { fill: g.linear([0, y + 84], [0, trail(x)], [[0, shade(look.wood, -0.5)], [1, look.cream]]), alpha: 0.22 });
  g.poly(shape, { fill: g.linear([x - 16, 0], [x + 16, 0], [[0, shade(C, -0.1)], [0.22, shade(C, 0.65)], [0.5, C], [0.8, shade(C, -0.16)], [1, shade(C, -0.36)]]), stroke: E, width: 1.2 });
  const bow = (v, b = 2.4) => range(9, (i) => { const u = i / 4 - 1; return [x + u * 16, y + v - b * (1 - u * u)]; });
  g.poly([[x - 16, y + 9.5], [x - 16, y + 8], [x - 14.4, y + 3], [x - 11.5, y], [x + 11.5, y], [x + 14.4, y + 3], [x + 16, y + 8], [x + 16, y + 9.5], ...bow(9.5).reverse()], { fill: g.linear([x - 16, 0], [x + 16, 0], [[0, shade(look.ochre, -0.1)], [0.24, shade(look.ochre, 0.55)], [0.5, look.ochre], [1, shade(look.ochre, -0.42)]]), stroke: E, width: 1 });
  g.line([bow(31), bow(38)], { stroke: E, width: 0.9, alpha: 0.85 }); g.line(range(6, (i) => { const u = -0.72 + i * 0.288; return [[x + u * 16, y + 29.5], [x + u * 16, y + 36.5]]; }), { stroke: E, width: 0.8, alpha: 0.7 });
  if (near) g.line([14, 26, 43].flatMap((v) => range(9, (i) => { const u = (i / 4 - 1) * 0.9; return [[x + u * 16, y + v - 2.4 * (1 - u * u)], [x + u * 16 + 0.01, y + v - 2.4 * (1 - u * u)]]; })), { stroke: shade(C, -0.5), thick: 1, alpha: 0.75 }).line([[x, y + 46], [x, y + 78]], { stroke: shade(C, -0.42), width: 0.8, alpha: 0.7 });
  // propeller: three blades 120 degrees apart, turning about the line of flight, so from above each shows only its sideways reach
  g.rect(x - 4.4, y - 9, 8.8, 9, { fill: shade(look.iron, -0.15), stroke: E, width: 1 });
  range(3, (i) => 0.42 + spin * TAU + (i * TAU) / 3).sort((a, b) => Math.sin(a) - Math.sin(b)).forEach((a) => { const l = 39 * Math.cos(a), k = Math.sign(l) || 1, w = 2.9; g.poly([[x, y - 8.6], [x + l * 0.4, y - 7 - w], [x + l * 0.9, y - 7 - w * 0.8], [x + l, y - 6.4], [x + l * 0.9, y - 5.2], [x + l * 0.4, y - 4.4], [x, y - 4.6]], { fill: shade(look.iron, 0.12 * Math.sin(a)), stroke: E, width: 0.9 }).poly([[x + l * 0.84, y - 7 - w * 0.84], [x + l * 0.9, y - 7 - w * 0.8], [x + l, y - 6.4], [x + l * 0.9, y - 5.2], [x + l * 0.84, y - 5]], { fill: look.ochre }); });
  g.poly([[x - 5, y - 6], ...arc([x, y - 6], 5, Math.PI, TAU, 10).map(([a, b]) => [a, y - 6 + (b - y + 6) * 1.7]), [x + 5, y - 6]], { fill: g.linear([x - 5, 0], [x + 5, 0], [[0, shade(look.brass, 0.3)], [0.35, shade(look.brass, 0.5)], [1, shade(look.brass, -0.4)]]), stroke: E, width: 1 });
}
