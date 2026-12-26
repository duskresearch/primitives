import { TAU, range, clamp, through } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";

// The people of the crowd, 100 units tall with their feet at 0, looking at us. Each is a stack of cut shapes in one color, so the color can say what state they are in.
let fine = true; // people far away are cut with fewer corners
const oval = (cx, cy, rx, ry, lean = 0, n = fine ? 14 : 8) => range(n, (i) => { const a = (i / n) * TAU, x = Math.cos(a) * rx * (1 - 0.14 * Math.max(0, Math.sin(a))), y = Math.sin(a) * ry, c = Math.cos(lean), s = Math.sin(lean); return [cx + x * c - y * s, cy + x * s + y * c]; });
/** An arm or a leg: a smooth line with a thickness that changes on the way, round at both ends. */
const limb = (pts, r) => {
  const C = fine ? through(pts, 4) : pts, n = C.length, L = [], R = [], at = (i) => { const u = (i / (n - 1)) * (r.length - 1), k = Math.min(r.length - 2, Math.floor(u)); return r[k] + (r[k + 1] - r[k]) * (u - k); };
  C.forEach((p, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = at(i); L.push([p[0] - d[1] * w, p[1] + d[0] * w]); R.push([p[0] + d[1] * w, p[1] - d[0] * w]); if (i === 0) L.unshift([p[0] - d[0] * w, p[1] - d[1] * w]); if (i === n - 1) L.push([p[0] + d[0] * w, p[1] + d[1] * w]); });
  return [...L, ...R.reverse()];
};
const both = (f) => [f(-1), f(1)], half = (pts) => [...pts, ...pts.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => [-x, y]);
const SKIN = 0.42, HAIR = -0.46, SHOE = -0.52, TROUSERS = -0.24;
const legs = (w, r = [4.7, 3.7, 2.7], tone = TROUSERS, top = -50) => both((k) => [limb([[k * w, top], [k * (w + 0.4), -27], [k * (w + 0.6), -4]], r), tone]);
const shoes = (w, s = 1) => both((k) => [[[-3.8, -0.7], [-3, -3.2], [0, -4.6], [2.2, -3.6], [2.4, -0.4], [0, 0.6], [-2.8, 0.6]].map(([x, y]) => [k * (w + 0.6 - x * s), y * s]), SHOE]);
const arm = (pts, r = [3.3, 2.9, 2.2], tone = 0.05) => [[limb(pts, r), tone], [oval(...pts[pts.length - 1].map((v, i) => v + (i ? 1.8 : 0)), 2.1, 2.7), SKIN]];
const neck = (x = 0) => [[[x - 2.5, -88], [x + 2.5, -88], [x + 3.4, -81.5], [x, -79.6], [x - 3.4, -81.5]], SKIN - 0.24], cap = (p, x = 0) => [p.map(([a, b]) => [a + x, b]), HAIR];
const SHORT = [[-5.6, -91.4], [-6.2, -96], [-3.8, -100], [0.6, -101.4], [4.6, -99.8], [6.2, -96], [5.6, -91.4], [4.5, -95], [1.2, -96.4], [-2.8, -95.6], [-4.6, -94]];
const JACKET = half([[2.8, -84.4], [6, -82.8], [11.2, -80.4], [13, -76], [11.4, -66], [10.2, -56], [10.6, -46]]), SWEATER = half([[2.6, -84], [5.6, -82.6], [9.6, -80.2], [11, -75.8], [9, -65], [8.3, -57], [9.8, -46.6]]);
const people = () => [
  // a man in a jacket
  [...legs(4.8), ...shoes(4.8), neck(), [JACKET, 0], ...arm([[-11.2, -77], [-13.8, -63], [-13.2, -49]]), ...arm([[11.2, -77], [13.8, -63], [13.2, -49]]), [oval(0, -92.2, 5.2, 6.8), SKIN], cap(SHORT), [[[-2.8, -84], [0, -73], [2.8, -84], [0, -80.6]], -0.3], { lines: [[[0, -73], [0.3, -46.4]], [[-8.6, -55], [-4.4, -54.4]], [[4.4, -54.4], [8.6, -55]]] }],
  // a woman in a dress
  [...legs(3.6, [2.8, 2.7, 1.8], SKIN - 0.1, -32), ...shoes(3.6, 0.82), [half([[1, -102], [4.6, -100.8], [7, -96.4], [7.6, -89], [6.6, -84.4], [3, -83.4]]), HAIR], neck(), ...arm([[-9.4, -77], [-12.2, -63], [-12.4, -51]], [2.7, 2.2, 1.7]), ...arm([[9.4, -77], [12.2, -63], [12.4, -51]], [2.7, 2.2, 1.7]), [half([[3, -83.4], [6.4, -82], [9.8, -79.6], [10.6, -75], [8.6, -68], [6.7, -61], [8.8, -50], [12.8, -30.6], [7, -28.6], [2, -28]]), 0], [oval(0, -91.8, 4.8, 6.4), SKIN], cap([[-5.2, -90.4], [-5.8, -96], [-2.6, -99.6], [2.8, -99.8], [5.8, -96.4], [5.3, -90.4], [4, -94.6], [-0.6, -96.2], [-4, -94]]), { lines: [[[-6.7, -61], [0, -60], [6.7, -61]], [[-3.4, -56], [-5.6, -30.4]], [[2.6, -56], [4.4, -30]]] }],
  // a long coat, a scarf and a bag
  [...legs(4.4, [4, 3.4, 2.7], TROUSERS - 0.1, -26), ...shoes(4.4), neck(), [half([[3, -84], [6, -82.8], [11.4, -80.2], [13, -75.4], [10.8, -62], [11, -48], [13.8, -23], [7, -21.6], [2, -21.2]]), -0.08], ...arm([[-11.4, -77], [-14.2, -63], [-13.8, -49]], undefined, -0.04), [[[-17.6, -49], [-9.8, -49], [-9, -38.6], [-18.4, -38.6]], -0.5], ...arm([[11.4, -77], [14.2, -63], [13.8, -49]], undefined, -0.04), [oval(0, -92.2, 5.2, 6.8), SKIN], cap(SHORT.map(([x, y]) => [-x * 1.04, y - 0.3])), [[[-5.6, -85.4], [0, -83.6], [5.6, -85.4], [6.2, -81.4], [0, -78.8], [-6.2, -81.4]], 0.24], [[[1, -80.6], [4.8, -81], [5.4, -67], [1.8, -66.6]], 0.2], { lines: [[[0, -78], [0.4, -21.4]], [[-9.6, -57], [-4.6, -56]]] }],
  // a woman in a sweater, one hand on her hip
  [...legs(4.2, [4.5, 3.3, 2.3]), ...shoes(4.2, 0.9), [half([[1, -102], [5, -100.6], [7, -96], [7.6, -87], [8.8, -76], [5.6, -72.4], [2, -72]]), HAIR], neck(), [limb([[9.6, -77.4], [17.4, -66.6], [9.2, -55.4]], [2.8, 2.4, 1.9]), 0.05], [SWEATER, 0], ...arm([[-9.6, -77], [-12, -63], [-12.2, -50]], [2.8, 2.4, 1.8]), [oval(0, -92, 4.8, 6.5), SKIN], cap([[-5, -88], [-6, -95.4], [-3.4, -99.8], [1.6, -100.2], [5.4, -97.4], [5.7, -88], [4.4, -93.6], [0.8, -97], [-2.6, -95]]), { lines: [[[-9.2, -49.6], [0, -48.4], [9.2, -49.6]], [[-3.6, -83], [0, -80.6], [3.6, -83]]] }],
  // an old woman with a stick
  [...legs(3.8, [2.8, 2.5, 1.9], SKIN - 0.16, -18), ...shoes(3.8, 0.9), [oval(0, -96.6, 3.5, 3.2), HAIR + 0.2], neck().map((v, i) => (i ? v : v.map(([x, y]) => [x, y + 5]))), [half([[3, -58], [8.6, -56], [11.6, -36], [12.8, -16.6], [6, -14.8], [2, -14.6]]), TROUSERS], [half([[3, -78.6], [6, -77.4], [9.8, -74.8], [11.2, -70], [10, -59], [10.8, -44.6], [3, -43.6]]), 0], ...arm([[-9.8, -71.6], [-13.2, -59], [-11, -47]], [3, 2.6, 1.9]), [limb([[13.2, -46], [16.2, -47], [16.8, -44], [17.4, -0.4]], [0.9, 0.9, 0.9, 0.8]), SHOE], ...arm([[9.8, -71.6], [14, -59.6], [14.4, -48.6]], [3, 2.6, 1.9]), [oval(0, -86.4, 4.9, 6.4), SKIN], cap([[-5.2, -85.4], [-5.8, -90], [-3, -93.8], [1, -94.6], [4.6, -92.8], [5.8, -89.6], [5.2, -85.4], [3.6, -89.6], [0, -91.2], [-3.6, -89.6]]).map((v, i) => (i ? HAIR + 0.2 : v)), { lines: [[[0, -78], [0.2, -44]]] }],
  // a man in a cap, hands in his pockets
  [...legs(4.9, [5, 4, 2.9]), ...shoes(4.9, 1.05), neck(), [JACKET, 0.02], [limb([[-11.2, -77], [-16, -63.4], [-9.4, -51]], [3.4, 3, 2.4]), 0.08], [limb([[11.2, -77], [16, -63.4], [9.4, -51]], [3.4, 3, 2.4]), 0.08], [oval(0, -91.6, 5.3, 6.9), SKIN], [[[-5.2, -90.6], [-4.4, -87], [0, -84.2], [4.4, -87], [5.2, -90.6], [2.6, -89], [-2.6, -89]], HAIR + 0.1], cap([[-6.2, -94.6], [-5.6, -99.4], [-1, -101.8], [4.4, -100.4], [6.2, -96.2], [9.6, -94.4], [8.6, -93.2], [0, -94], [-6, -93.4]]), { lines: [[[-9.4, -48.8], [0, -47.8], [9.4, -48.8]]] }],
  // two children. They are drawn smaller, so in these units their heads are large
  [...legs(5, [3.4, 3.2, 2.7], SKIN - 0.08, -36), ...shoes(5, 1.2), neck().map((v, i) => (i ? v : v.map(([x, y]) => [x * 1.1, y + 10]))), ...both((k) => [limb([[k * 5, -48], [k * 5.8, -29]], [6, 5.8]), TROUSERS]), ...arm([[-11, -67], [-14.6, -55], [-14.4, -44.6]], [3.6, 2.8, 2.3], SKIN - 0.08), ...arm([[11, -67], [14.6, -55], [14.4, -44.6]], [3.6, 2.8, 2.3], SKIN - 0.08), [half([[4, -74.6], [8, -73.4], [13.4, -69], [14.8, -61], [10.8, -61], [10.8, -43.4]]), 0], [oval(0, -85.6, 7.6, 9), SKIN], cap([[-8, -84], [-8.8, -91], [-5, -96.4], [1, -98], [6.4, -96], [8.8, -91], [8, -84], [6, -89.6], [1, -91.4], [-3.8, -90.2], [-6.4, -88]])],
  [...legs(4.4, [3.2, 3, 2.5], SKIN - 0.08, -34), ...shoes(4.4, 1.1), [oval(-10, -84, 3.4, 5.6, 0.4), HAIR], [oval(10, -84, 3.4, 5.6, -0.4), HAIR], neck().map((v, i) => (i ? v : v.map(([x, y]) => [x * 1.1, y + 10]))), ...arm([[-9.4, -67], [-13.6, -55.4], [-13.6, -45]], [3.3, 2.6, 2.1], SKIN - 0.08), ...arm([[9.4, -67], [13.6, -55.4], [13.6, -45]], [3.3, 2.6, 2.1], SKIN - 0.08), [half([[4, -74.4], [8, -73], [11.6, -69], [9, -60], [10.4, -48], [14.4, -32], [8, -30], [2, -29.4]]), 0], [oval(0, -85.6, 7.5, 8.9), SKIN], cap([[-7.8, -83.6], [-8.6, -91], [-4.6, -96.6], [0, -97.6], [4.6, -96.6], [8.6, -91], [7.8, -83.6], [5, -90.4], [0, -93.6], [-5, -90.4]])],
  // someone holding a baby. The parts marked "baby" have a color of their own
  [...legs(4.4, [4.6, 3.5, 2.5]), ...shoes(4.4, 0.95), neck(-0.4), [SWEATER.map(([x, y]) => [x * 1.06, y]), 0],
    [[[-4.2, -73.6], [0.6, -76.4], [7, -76.8], [11.6, -73.4], [12.4, -66], [9.6, -58.6], [3.4, -54.8], [-2.6, -57.4], [-5.2, -65]], 0.02, "baby"], [oval(5.6, -80.6, 5.3, 5.7, 0.35), SKIN, "baby"], [[[0.4, -81.6], [1.2, -85.4], [4.6, -87.4], [8.6, -86.4], [10.6, -83], [8, -84.4], [4.4, -84.2]], HAIR + 0.12, "baby"], [[[-3, -72.8], [2, -75.4], [8, -75.6], [11.8, -73], [11.4, -70.8], [6, -73], [0, -72.6], [-3.8, -70.4]], 0.34, "baby"],
    [limb([[-9.8, -77], [-13.4, -65], [-7, -62.6], [2.4, -66.4]], [2.9, 2.5, 2.2, 1.8]), 0.06], [oval(4.4, -67.2, 2.8, 2, -0.35), SKIN], [limb([[10.4, -77], [15.6, -65], [11, -56.6], [0, -56.6]], [2.9, 2.6, 2.3, 1.9]), 0.06], [oval(-2, -56.8, 2.8, 2, 0.1), SKIN],
    [oval(-2.4, -92.2, 4.9, 6.5, 0.2), SKIN], cap([[-6.2, -88.4], [-7.4, -92], [-6.8, -97], [-3, -100.8], [1.6, -100.2], [4.2, -96.4], [3.8, -91.4], [1.8, -95.4], [-1.6, -96.6], [-4.8, -94]]), [oval(-5.4, -101, 3.2, 2.8), HAIR], { lines: [[[-9.4, -49.6], [0, -48.4], [9.4, -49.6]]] }],
];
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), wind = (p) => (area(p) < 0 ? [...p].reverse() : p), turnRound = (p) => p.map(([x, y]) => [-x, y]);
const sides = [(p) => p, turnRound], solid = (all) => all.filter((q) => Array.isArray(q));
const FIGURES = people().flatMap((all) => sides.map((side) => ({
  parts: solid(all).map(([p, tone, who]) => { const raw = wind(side(p)), xs = raw.map((q) => q[0]); return { near: through(raw, 4, true), tone, who, x0: Math.min(...xs), x1: Math.max(...xs) }; }),
  lines: (all.find((q) => q.lines)?.lines ?? []).map(side),
})));
// far away a person is four flat shapes: clothes, what is dark behind, skin, and what is dark in front
fine = false;
const SMALL = people().flatMap((all) => sides.map((side) => {
  const parts = solid(all).map(([p, tone, who]) => ({ p: wind(side(p)), tone, who })), face = parts.findIndex((q, i) => q.tone === SKIN && parts.slice(i).every((r) => r.tone !== SKIN || r === q)), of = (f) => parts.filter((q, i) => f(q, i)).map((q) => q.p), own = parts.filter((q) => q.who);
  return { all: parts.map((q) => q.p), runs: [[0, of((q) => q.tone > -0.15 && q.tone < 0.2 && !q.who)], [-0.28, of((q, i) => q.tone <= -0.15 && !(i > face) && !q.who)], [0.04, own.length ? [own[0].p] : [], 1], [SKIN, of((q) => q.tone >= 0.2 && !q.who)], [SKIN, own.length ? [own[1].p] : [], 1], [HAIR, of((q, i) => q.tone < -0.3 && i > face && !q.who)]].filter((q) => q[1].length) };
}));
export const KINDS = { adults: 6, child: 6, pair: 8 };

const inks = new Map(), ink = (c, tone) => { const key = c + tone; if (!inks.has(key)) { if (inks.size > 6000) inks.clear(); inks.set(key, shade(c, tone)); } return inks.get(key); };
/** One person of the crowd. kind picks the figure, flip mirrors it, baby is the color of the child in the arms of the last one. */
export function figure(g, look, { at, h, color, kind = 0, flip = false, far = false, baby = color }) {
  const F = FIGURES[kind * 2 + (flip ? 1 : 0)], tall = h / g.px, k = clamp((tall - 90) / 60), pen = Math.min(1.9, 0.3 + tall * 0.045), c = (q, d = 0) => ink(q.who ? baby : color, Math.round((q.tone + d) * 50) / 50);
  g.with({ at, scale: h / 100 }, () => {
    if (tall > 40) g.ellipse([4, 0.2], 17, 4, { fill: look.shadow, alpha: 0.32 * clamp((tall - 40) / 40) });
    g.ellipse([2, 0], 11, 2.6, { fill: look.shadow, alpha: 0.6 * clamp(tall / 45) });
    if (far || tall < 90) { const S = SMALL[kind * 2 + (flip ? 1 : 0)]; g.poly(S.all, { fill: look.edge, stroke: look.edge, width: pen, join: "round" }); for (const [tone, shapes, own] of S.runs) if (tall > 16 || tone !== -0.28) g.poly(shapes, { fill: ink(own ? baby : color, tone) }); return; }
    g.poly(F.parts.map((q) => q.near), { fill: look.edge, stroke: look.edge, width: 1.9 + 1.1 * k, join: "round" });
    for (const q of F.parts) { g.poly(q.near, { fill: k > 0 ? g.linear([q.x0, -60], [q.x1, -56], [[0, c(q, 0.16 * k)], [0.42, c(q)], [1, c(q, -0.24 * k)]]) : c(q) }); if (k > 0) g.poly(q.near, { stroke: look.edge, width: 0.9, alpha: 0.5 * k }); }
    if (k > 0.2) g.line(F.lines, { stroke: look.edge, width: 0.9, alpha: 0.45 * k });
  });
}
